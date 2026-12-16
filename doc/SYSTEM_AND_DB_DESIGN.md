# Document 3: System Architecture & Database Design (v1.0)

> **Companion to:** [PRD.md](./PRD.md) & [SCREEN_FLOW.md](./SCREEN_FLOW.md)  
> **Runtime:** React Native + Expo (TypeScript) • **Local DB:** `expo-sqlite` • **State:** Zustand

---

## 1. Layered Mobile System Architecture

```mermaid
flowchart TD
    UI["UI Layer (Expo Router Screens & 3 Engine Players)"]
    State["Active Session Store (Zustand)"]
    Domain["Domain Logic (Balance Engine, Streak Calculator, PR Detector)"]
    Repo["Data Repository Layer (Typed SQLite Queries & Seed Loader)"]
    DB["Local Database (expo-sqlite WAL Mode)"]
    Hardware["Device APIs (Notifications, Haptics, Audio, Keep-Awake, FileSystem)"]

    UI --> State
    UI --> Domain
    UI --> Hardware
    State --> Hardware
    State --> Repo
    Domain --> Repo
    Repo --> DB
```

### Layer Responsibilities
1. **UI Layer (`app/` & `components/`):** Renders screens, handles bottom-40% thumb gestures, converts canonical DB units (`kg`, `meters`) to display units (`kg`/`lbs`, `km`/`miles`).
2. **Active Session Store (`store/workoutStore.ts`):** Holds the live workout in progress (current exercise, completed sets, active rest/interval timestamps) so switching screens or minimizing never loses state.
3. **Domain Logic (`services/`):** Pure TypeScript modules (easy to unit-test) for:
   - Offline Smart Suggestion ranking
   - Zero-guilt Weekly Streak calculation
   - Personal Record (PR) detection
   - JSON Export / Import validation
4. **Repository & SQLite Layer (`db/`):** All SQL queries live in typed repositories—screens never write raw SQL directly.
5. **Hardware & OS Layer:** Wraps `expo-keep-awake`, `expo-haptics`, `expo-audio`, `expo-notifications`, and `expo-file-system`.

---

## 2. Database Design (`expo-sqlite`)

### Entity-Relationship Diagram

```mermaid
erDiagram
    EXERCISES ||--o{ PROGRAM_ITEMS : "used_in"
    PROGRAMS ||--o{ PROGRAM_ITEMS : "contains"
    PROGRAMS ||--o{ WORKOUT_SESSIONS : "starts"
    WORKOUT_SESSIONS ||--o{ SET_LOGS : "records"
    EXERCISES ||--o{ SET_LOGS : "referenced_by"

    USER_SETTINGS {
        integer id PK
        integer weekly_goal
        text weight_unit
        text distance_unit
        integer default_rest_sec
        integer sound_enabled
        integer haptics_enabled
        integer keep_awake_enabled
        text theme
        integer onboarding_done
    }

    EXERCISES {
        text id PK
        text name
        text category_9
        text pillar_4
        text engine_type
        text equipment
        text form_cue
        integer is_custom
    }

    PROGRAMS {
        text id PK
        text title
        text description
        text category_9
        text pillar_4
        text engine_type
        integer duration_min
        text difficulty
        text equipment
        integer is_custom
        integer is_seed
    }

    PROGRAM_ITEMS {
        text id PK
        text program_id FK
        text exercise_id FK
        integer order_index
        integer target_sets
        integer target_reps
        integer work_sec
        integer rest_sec
    }

    WORKOUT_SESSIONS {
        text id PK
        text program_id FK
        text title
        text category_9
        text pillar_4
        text engine_type
        integer started_at
        integer ended_at
        integer duration_sec
        real distance_meters
        text effort
        text notes
    }

    SET_LOGS {
        text id PK
        text session_id FK
        text exercise_id FK
        text exercise_name_snap
        integer set_number
        real weight_kg
        integer reps
        integer duration_sec
        integer is_completed
        integer is_pr
    }

    ACTIVE_DRAFT {
        integer id PK
        text engine_type
        text payload_json
        integer updated_at
    }
```

### Key Schema Design Decisions
- **UUID Primary Keys (`TEXT`):** Every entity (`exercises`, `programs`, `workout_sessions`, `set_logs`) uses UUID strings so merging or syncing data to a cloud DB in v2.0 has zero ID collisions.
- **Canonical Storage Units:**
  - Weights are always stored in **`weight_kg` (`REAL`)**.
  - Distances are always stored in **`distance_meters` (`REAL`)**.
  - Timestamps are Unix epoch milliseconds (`INTEGER`).
  - *Why:* If a user switches `kg → lbs` or `km → miles` in Settings, every historical chart and PR updates cleanly with zero data corruption.
- **Name Snapshots (`exercise_name_snap`):** `set_logs` stores a snapshot of the exercise name so editing or deleting a custom exercise later never breaks past workout history.
- **Enum Mappings Across All 9 Categories:**
  - `category_9`: `'gym' | 'strength' | 'bodyweight' | 'home' | 'cardio' | 'running' | 'yoga' | 'stretching' | 'sports'`
  - `pillar_4`: `'strength' | 'cardio' | 'mobility' | 'sports'`
  - `engine_type`: `'set_rep' | 'guided_timer' | 'session_log'`
- **Migrations & Seeding:** On boot, `db/init.ts` enables `PRAGMA journal_mode = WAL;` and `PRAGMA foreign_keys = ON;`, runs versioned migrations via `PRAGMA user_version`, and seeds starter exercises + guided programs (`is_seed = 1`) idempotently.

---

## 3. Core Mobile Engine & Lifecycle Mechanics

### A. Background-Safe Timers (No Drift When Screen Locks)
In mobile apps, `setInterval` pauses or throttles when the phone locks or the user switches to Spotify.
1. **Timestamp Math:** Instead of decrementing a counter every second, store:
   - `startedAtMs` (for live stopwatch / workout elapsed clock)
   - `timerTargetEndMs` (for rest timers & guided intervals)
   - `pausedRemainingMs` (when paused)
2. **AppState Listener:** Whenever the app returns to foreground (`AppState === 'active'`), recalculate `remainingMs = Math.max(0, timerTargetEndMs - Date.now())` immediately.
3. **Local Notification Backup:** When a rest timer or guided step starts, schedule a local notification (`expo-notifications`) at `timerTargetEndMs`. If the user stays inside the app, cancel that notification right before/as the timer finishes and play the in-app chime + haptic buzz instead.

### B. Crash & Swipe-Kill Recovery (`active_draft`)
- Whenever the user completes a set, finishes a timer step, or pauses a stopwatch, the Zustand store writes the lightweight session JSON into `active_draft (id = 1)`.
- On normal workout completion, `workout_sessions` + `set_logs` are saved inside **one SQLite transaction**, and `active_draft` is cleared.
- If the OS kills the app mid-workout, reopening the app detects `active_draft` and shows a `"Resume Unfinished Workout"` banner on the Home tab.

### C. Offline Smart Suggestion Algorithm
1. Query completed `workout_sessions` from the last **7 days** grouped by `pillar_4`.
2. Score each of the 4 pillars by **deficit** (pillars with fewer recent sessions score higher; user's onboarding favorites get a small tie-breaker boost).
3. Apply the Home tab's **Time (`10m` / `25m` / `45m`)** and **Energy (`High` / `Normal` / `Tired`)** filters:
   - `Tired` → strongly weights `mobility` (`yoga`, `stretching`) and shorter durations (`<= 20m`).
   - `Normal` → balances the lowest pillar within the chosen duration window.
   - `High` → weights `strength`, `cardio`, or `sports` matching the chosen duration.
4. Pick the top matching program from `programs` (avoiding repeating yesterday's exact program) and generate a human-readable 1-line reason (e.g., *"2 Strength days logged — 15m Mobility keeps your week balanced"*).

### D. Zero-Guilt Weekly Streak Logic
- Weeks run **Monday → Sunday** in the device's local timezone.
- Count distinct calendar dates with at least 1 completed `workout_session` per week.
- A week is **"Hit"** if `distinctActiveDays >= user_settings.weekly_goal`.
- The streak counts consecutive "Hit" weeks walking backward from last completed week (plus `+1` immediately as soon as the current week hits its goal—without resetting to `0` on Monday morning!).

---

## 4. Target Source Code Architecture

```text
src/
├── db/
│   ├── client.ts          # SQLite connection, WAL mode & migration runner
│   ├── seed.ts            # Starter exercises & guided programs across all 9 categories
│   ├── settingsRepo.ts    # Read/update user_settings
│   ├── programRepo.ts     # Filter programs, custom templates CRUD
│   └── sessionRepo.ts     # Transactional session save, calendar, PRs & JSON backup
├── services/
│   ├── suggestionEngine.ts # Offline 4-pillar + Time/Energy recommendation logic
│   ├── streakService.ts   # Weekly streak & 4-pillar balance calculation
│   ├── timerService.ts    # Timestamp math + local notification scheduling
│   └── unitConverter.ts   # kg <-> lbs, meters <-> km/miles formatting
├── store/
│   └── workoutStore.ts    # Zustand active workout state + active_draft persistence
└── components/
    ├── engines/           # Reusable UI blocks for Set/Rep, Guided Timer, Session Log
    └── ui/                # Shared OLED cards, pillar badges, bottom thumb bars
```

---

## 5. Built-In v2.0 Upgrade Hooks *(Zero Rewrite Required)*
When you are ready to introduce **Monthly/Annual Pro** and **Cloud Sync** in Version 2.0:
- **Cloud Sync (Supabase):** Add `updated_at` and `synced_at` columns to the UUID tables and push/pull diffs in the repository layer—UI and workout engines stay untouched.
- **Subscriptions (RevenueCat + Google Play Billing):** Add an `entitlementStore` gating only *new* v2 Pro programs/analytics while leaving all v1 core logging and starter routines 100% free.
