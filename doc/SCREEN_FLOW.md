# Document 2: Screen Flow & Wireframe Map (v1.0)

> **Companion to:** [PRD.md](./PRD.md)  
> **Navigation Framework:** Expo Router (4 Bottom Tabs + Full-Screen Workout Stack & Modals)  
> **Design System:** OLED Charcoal (`#0F1115`), Elevated Card (`#1A1E26`), Electric Lime CTA (`#C8F550`), Pillar Colors (Coral `#FF6B6B`, Cyan `#38BDF8`, Lavender `#A78BFA`, Amber `#FBBF24`)

---

## 1. End-to-End Navigation Map

```mermaid
flowchart TD
    Launch["App Launch"] --> CheckOnboard{"First Launch?"}
    CheckOnboard -- Yes --> Onboard["Onboarding (3 Steps)"]
    Onboard --> Tabs
    CheckOnboard -- No --> Tabs["Main Bottom Tabs"]

    subgraph Tabs ["4-Tab Navigation"]
        Home["Tab 1: Home"]
        Activities["Tab 2: Activities"]
        Log["Tab 3: Log"]
        Progress["Tab 4: Progress"]
    end

    Home --> Settings["Settings Modal / Screen"]
    Home --> Preview["Program Preview"]
    Home --> PlayerA["Engine A: Set & Rep Player"]
    Home --> PlayerB["Engine B: Guided Timer Player"]
    Home --> PlayerC["Engine C: Session Logger"]

    Activities --> Preview
    Activities --> Builder["Custom Template Builder"]
    Preview --> PlayerA
    Preview --> PlayerB
    Preview --> PlayerC

    Log --> PlayerA
    Log --> PlayerB
    Log --> PlayerC
    Log --> Builder

    PlayerA --> Summary["Workout Complete Summary"]
    PlayerB --> Summary
    PlayerC --> Summary
    Summary --> Home

    Progress --> SessionDetail["Past Session Detail / Edit"]
```

---

## 2. Screen-by-Screen Wireframe Specifications

### Screen 0: Onboarding Flow *(First Launch Only)*
*Goal: Personalize Weekly Balance and units in under 30 seconds with zero login wall.*

| Step | Screen Content | Actions |
| :--- | :--- | :--- |
| **Step 1 — Weekly Goal** | Title: *"How many days a week do you want to move?"* + Visual selector (`2` to `7` days, default `4`) + note: *"Every activity counts, even a 10-min stretch."* | `Next` / `Skip Setup` |
| **Step 2 — Favorite Activities** | Multi-select chips for all 9 categories (`Gym`, `Strength`, `Bodyweight`, `Home`, `Cardio`, `Running`, `Yoga`, `Stretching`, `Sports`). | `Next` |
| **Step 3 — Units & Cues** | Segmented toggles for Weight (`kg` / `lbs`), Distance (`km` / `miles`), Sound & Vibration cues (`On` by default). | `Start Moving` (Lime CTA) → lands on **Home** |

---

### Screen 1: Home Tab (`/(tabs)/index`)
*Goal: Show weekly balance at a glance and launch a workout in **2 taps**.*

- **Top Bar:**
  - Left: Greeting (`"Ready to move"`) + today's date.
  - Right: **Weekly Goal Pill** (`2/4 Days • 5w Streak`) + **Settings Gear** icon.
- **Recovery Banner *(conditional)*:**
  - Appears only if an interrupted active workout exists in local storage: `"Unfinished Upper Body Push • Resume / Discard"`.
- **Card 1 — Weekly Activity Balance:**
  - 4-segment ring or 4 clean pillar progress bars:
    - **Strength** (Coral) • **Cardio** (Cyan) • **Mobility** (Lavender) • **Sports** (Amber)
  - Subtle caption showing which pillar needs attention this week.
- **Mood & Time Quick Filter Row:**
  - **Time Pills:** `10m` | `25m` | `45m`
  - **Energy Pills:** `High` | `Normal` | `Tired`
  - Changing either pill updates the **Suggested for Today** card immediately (100% offline).
- **Card 2 — Suggested for Today:**
  - Pillar badge + Title (e.g., *"15-Min Hip & Back Recovery Flow"*) + 1-line reason (*"Balances yesterday's Strength session"*).
  - Primary Lime CTA: **`Start Now`** (launches directly into the matching Workout Player).
- **Bottom Quick Actions:**
  - **`+ Log Custom Workout`** (jumps to Log Hub) | **`Browse Activities`** (jumps to Activities Tab).

---

### Screen 2: Activities & Guided Programs Tab (`/(tabs)/activities`)
*Goal: Explore all 9 workout categories, guided programs, and saved user templates.*

- **Top Search & Filter:**
  - Search input: *"Search gym, yoga, running, sports..."*
  - Horizontal scrollable chips: `All`, `Gym`, `Strength`, `Bodyweight`, `Home`, `Cardio`, `Running`, `Yoga`, `Stretching`, `Sports`.
- **Section A — Quick-Start Activity Grid (2 columns):**
  - Compact tiles for fast unguided starts (tapping `Running` opens Engine C; tapping `Yoga` opens quick timer; tapping `Gym` opens Engine A).
- **Section B — My Templates *(collapsed/hidden until user creates one)*:**
  - Saved custom routines with 1-tap `Start` or `Edit`.
- **Section C — Guided Programs List:**
  - Vertical cards displaying:
    - Pillar color strip, Program Title, Duration (`25 min`), Difficulty (`Beginner` / `Intermediate`), Equipment (`None` / `Mat` / `Dumbbells` / `Full Gym`), and Play arrow.
  - Tapping a card opens **Program Preview** (`program/[id]`).

---

### Screen 3: Quick Log Hub Tab (`/(tabs)/log`)
*Goal: Zero-friction starting point when the user already knows what they want to do or wants to log a completed session.*

- **Header:** `"Start or Log a Workout"`
- **3 Engine Launcher Cards:**
  1. **Gym / Strength / Bodyweight** *(Coral)* — `"Track sets, reps, weight & rest timers"` → Opens Engine A (blank or from template).
  2. **Home / HIIT / Yoga / Stretching** *(Lavender)* — `"Run custom interval or hold timers"` → Opens quick timer setup / Engine B.
  3. **Cardio / Running / Sports** *(Cyan / Amber)* — `"Live stopwatch or quick past-session log"` → Opens Engine C.
- **Secondary Action:** **`+ Build Custom Template`** → Opens **Template Builder** (`builder`).

---

### Screen 4: Program / Routine Preview (`program/[id]`)
*Goal: Let the user inspect exercises, equipment, and timing before committing.*

- **Header:** Back button, Pillar Badge, Program Title, Metadata row (`25 min • Beginner • Dumbbells`).
- **Brief Overview:** 2-line description of what the routine targets.
- **Exercise / Step Breakdown List:**
  - Ordered list showing each exercise/pose, target sets × reps or hold duration (e.g., `3 × 10` or `45s work / 15s rest`), and a short form tip.
- **Sticky Bottom Bar:**
  - Secondary icon button: `Save / Customize Copy`
  - Primary Lime CTA: **`Start Workout`**

---

### Screen 5: Active Workout Players *(Bottom Tabs Hidden)*

#### 5A: Engine A — Set & Rep Tracker (`workout/strength`)
*Built for one-handed gym use.*
- **Top Header:** Back/Minimize button, Workout Title, live elapsed timer (`14:22`), compact **`Finish`** pill.
- **Scrollable Exercise List (Top 60%):**
  - Active Exercise Card (e.g., *Incline Dumbbell Press*) + 1-line form tip + `Swap` / `Info` button.
  - Clean Set Table: `Set` | `Previous` | `kg/lbs` | `Reps` | `Done ✓`
  - Completed sets highlight subtly in lime; active set has clear numeric input fields; **`+ Add Set`** button below; **`+ Add Exercise`** at list bottom.
- **One-Thumb Control Zone (Bottom 40%, Sticky):**
  - **Rest Timer Bar:** Live countdown (`01:15`), **`-15s`**, **`+15s`**, **`Skip Rest`**.
  - **Extra-Large Primary Lime CTA:** **`Complete Set 2`** (checks off current active set and auto-starts rest timer).

#### 5B: Engine B — Guided Interval & Hold Timer (`workout/timer`)
*Built for yoga mats, stretching, and home circuits—readable from across the room.*
- **Top Bar:** Minimize/Exit button, Progress (`Step 4 of 10`) + thin top progress bar, Audio Toggle icon, Vibration Toggle icon, Keep-Awake indicator.
- **Center Stage:**
  - **Large Circular Countdown Ring** (`00:38`) in bold high-contrast numerals (Lavender during work/hold, Cyan during rest/transition).
  - Current Movement Name (`Downward Dog Hold`) + 1-line breathing/form cue.
  - Compact **`Up Next: Cobra Stretch (30s)`** card.
- **One-Thumb Control Zone (Bottom 40%):**
  - Large control row: **`Previous`** | **Large Lime Circle `Pause / Resume`** | **`Skip / Next`**.

#### 5C: Engine C — Session & Activity Logger (`workout/session`)
*Built for cardio, running, and sports.*
- **Top Bar:** Back button, Activity Title (e.g., `Running` or `Football`), Mode Switch (`Live Stopwatch` | `Log Past Session`).
- **Live Stopwatch View:**
  - Large elapsed timer (`00:28:14`), **`Lap / Split`** button, and lap list.
- **Session Details Card:**
  - Optional Distance input (`5.0 km/mi`) — or Duration input when in `Log Past Session` mode.
  - **Perceived Effort Pills:** `Easy` | `Moderate` | `Hard`
  - Quick Notes field (e.g., *"Evening park run, felt strong"*).
- **One-Thumb Control Zone (Bottom):**
  - Pause/Resume (in live mode) + Full-width Lime CTA: **`Finish & Save Session`**.

---

### Screen 6: Workout Complete Summary (`workout/summary`)
*Goal: Give immediate visual payoff and reinforce the Weekly Balance habit.*

- **Hero Header:** Checkmark + `"Workout Complete!"` + Activity Title & Total Duration.
- **Key Highlights Row:** Exercises/Sets Completed or Distance/Effort + **New PR Badge** (if any personal record was beaten).
- **Weekly Balance Update Card:** Shows the updated 4-pillar progress bars and updated Weekly Goal status (e.g., `"3 of 4 Days Done This Week"`).
- **Sticky Bottom CTA:** **`Back to Home`** (Lime CTA) + secondary `Edit Details`.

---

### Screen 7: Progress & History Tab (`/(tabs)/progress`)
*Goal: Visualize consistency without daily-streak guilt.*

- **Weekly Streak Card:** `"Weekly Streak: 5 Weeks"` + Mon–Sun indicator bar showing days completed against weekly goal.
- **Monthly Calendar Heatmap:** Clean month grid with pillar-colored dots (`Coral`, `Cyan`, `Lavender`, `Amber`) on active days. Tapping a date filters the session list below to that day.
- **2×2 Summary Grid:** `Total Sessions` | `Active Minutes` | `Top Pillar` | `Weekly Balance %`.
- **Personal Records Strip:** Top lifts and longest cardio/sport sessions.
- **Recent Sessions List:** Tappable cards (`Push Day Gym • 45m • Hard`) opening **Past Session Detail (`session/[id]`)** where users can view full breakdown, edit notes/reps, or delete.
- **Empty State *(before first workout)*:** Clean motivational prompt with 1-tap `Start Your First Workout` button.

---

### Screen 8: Settings (`settings`)
- **Training Preferences:** Weekly active-day goal (`2–7`), Weight unit (`kg`/`lbs`), Distance unit (`km`/`miles`), Default rest timer (`30s`–`180s`).
- **Workout Player Controls:** Keep screen awake (`On`/`Off`), Audio chimes (`On`/`Off`), Haptic vibrations (`On`/`Off`).
- **Appearance:** Theme (`OLED Dark` default / `Light`).
- **Data Management:** `Export Backup (JSON)` and `Import Backup (JSON)`.
- **About:** App version + `"100% Ad-Free & Offline-First"` note.

---

## 3. Target Expo Router Folder Structure

This screen map translates directly into the following clean Expo Router structure:

```text
app/
├── _layout.tsx                 # Root stack, SQLite provider, theme & crash-recovery check
├── onboarding.tsx              # Screen 0 (shown on first launch only)
├── (tabs)/
│   ├── _layout.tsx             # 4-Tab Bar (Home, Activities, Log, Progress)
│   ├── index.tsx               # Screen 1: Home Dashboard
│   ├── activities.tsx          # Screen 2: Activities & Guided Programs
│   ├── log.tsx                 # Screen 3: Quick Log Hub
│   └── progress.tsx            # Screen 7: Progress, Calendar & History
├── program/
│   └── [id].tsx                # Screen 4: Program / Routine Preview
├── workout/
│   ├── strength.tsx            # Screen 5A: Engine A (Set & Rep Tracker)
│   ├── timer.tsx               # Screen 5B: Engine B (Guided Interval Timer)
│   ├── session.tsx             # Screen 5C: Engine C (Cardio/Running/Sports Logger)
│   └── summary.tsx             # Screen 6: Workout Complete Summary
├── session/
│   └── [id].tsx                # Past Session Detail / Edit
├── builder.tsx                 # Custom Template Builder modal/screen
└── settings.tsx                # Screen 8: App Preferences & JSON Backup
```
