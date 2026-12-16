# Product Requirements Document (PRD) — All-in-One Mobile Workout App (v1.0)

> **App Name:** PulseBalance  
> **Platform:** Mobile App — Android first (cross-platform iOS-ready via React Native + Expo)  
> **Release Scope:** Version 1.0 (MVP)  
> **Monetization in v1.0:** 100% Free & Ad-Free *(growth-first; Monthly/Annual Pro planned for v2)*

---

## 1. Vision & Problem Statement

### The Problem
Most workout apps today suffer from three major frustrations:
1. **Intrusive Ads:** Free workout apps interrupt sets and timers with full-screen video ads.
2. **Activity Silos:** Users who lift weights, run, stretch, and play sports have to juggle 3–4 separate apps.
3. **High Friction & Burnout:** Forced account sign-ups before the first workout, cluttered social feeds, and strict daily streaks that punish rest days cause users to quit.

### The Vision
Build **one fast, distraction-free, 100% ad-free mobile app** that unites **all 9 workout categories** (Gym, Strength, Bodyweight, Home Workout, Cardio, Running, Yoga, Stretching, Sports) around **weekly training balance** and a **2-tap workout start**.

---

## 2. Target Audience & User Personas

| Persona | Profile | Primary Need |
| :--- | :--- | :--- |
| **1. The Hybrid Mover** | Lifts at the gym 2–3x/week, runs or plays sports on weekends, stretches occasionally. | One unified logger and a clear view of weekly balance across Strength, Cardio, Mobility, and Sports. |
| **2. The Busy Beginner / Home Exerciser** | Works out 10–30 minutes at home with minimal or no equipment; energy varies day to day. | Guided timers, simple form cues, and smart "low energy / short time" suggestions without ads or intimidation. |

---

## 3. Core Product Principles (Non-Negotiable)

1. **Zero Ads Forever:** No banners, interstitials, or rewarded video ads anywhere in the app.
2. **No Login Wall on Day 1:** Users open the app and start or log a workout in **2 taps** without creating an account.
3. **Offline-First Reliability:** Gyms, basements, and parks often have poor signal. Every v1 feature works 100% offline.
4. **One-Thumb / Sweaty-Hand Ergonomics:** Active workout controls live in the **bottom 40% of the screen** with large, high-contrast tap targets.
5. **Zero-Guilt Consistency:** Progress rewards **weekly active-day goals** (where any activity counts, including a 10-minute stretch) rather than fragile daily streaks.

---

## 4. Functional Requirements (Version 1.0 Scope)

### FR-1: Lightweight Onboarding (First Launch Only, ~30 Seconds)
- Select **Weekly Goal** (e.g., 2 to 7 active days/week; default: 4).
- Pick **Favorite Activities** (multi-select across the 9 categories).
- Choose **Units** (`kg` / `lbs` and `km` / `miles`).
- *Constraint:* No email, password, or phone verification required.

### FR-2: Home Dashboard & Smart Balance Engine
- **Weekly 4-Pillar Balance Card:** Groups all 9 activities into 4 visual pillars and tracks weekly progress:
  - **Strength** *(Coral `#FF6B6B`)*: Gym, Strength, Bodyweight
  - **Cardio** *(Cyan `#38BDF8`)*: Cardio, Running
  - **Mobility** *(Lavender `#A78BFA`)*: Yoga, Stretching, Home Mobility
  - **Sports** *(Amber `#FBBF24`)*: Sports
- **Mood & Time Quick Filter:** Selectable pills for **Time** (`10m`, `25m`, `45m`) and **Energy** (`High`, `Normal`, `Tired`).
- **Offline Smart Suggestion Card:** Rule-based daily recommendation using the user's last 3–5 days of logged pillars + selected Time/Energy (e.g., *2 recent Strength days + Tired → suggests 15-Min Hip & Back Recovery Flow*).
- **Quick Actions:** One-tap start on the suggested workout, `+ Log Custom Workout`, or `Browse Activities`.

### FR-3: Activities & Guided Programs Library
- **Search & Category Chips:** Filter by `All`, `Gym`, `Strength`, `Bodyweight`, `Home`, `Cardio`, `Running`, `Yoga`, `Stretching`, `Sports`.
- **Quick-Start Activity Tiles:** Launch a blank logger or quick timer for any of the 9 categories immediately.
- **Starter Guided Programs:** Ships with curated, offline-stored routines (1–2 starter routines per category in v1) showing:
  - Title, pillar badge, duration, difficulty (`Beginner` / `Intermediate` / `All Levels`), and equipment (`None`, `Mat`, `Dumbbells`, `Full Gym`).
  - Step-by-step exercise list with brief written form cues.

### FR-4: Three Reusable Workout Execution Engines
All 9 workout categories run on **3 unified mobile engines**:

1. **Engine A — Set & Rep Tracker** *(Gym, Strength, Bodyweight)*
   - Displays current/all exercises with previous logged weight/reps hint.
   - Editable rows per set: `Set #`, `Weight (kg/lbs)`, `Reps`, and `Done` checkmark.
   - Add/remove sets (`+ Add Set`), swap or add exercises mid-workout.
   - **Auto-Rest Timer:** Starts automatically on set completion with `-15s` / `+15s` / `Skip` buttons.
2. **Engine B — Guided Interval & Hold Timer** *(Home Workouts, HIIT, Yoga, Stretching)*
   - Large circular countdown timer readable from a floor mat.
   - Shows current movement/pose name, concise form/breathing cue, step progress (`Step 4 of 10`), and `"Up Next"` preview.
   - Controls: `Previous`, `Pause / Resume`, `Skip / Next`.
3. **Engine C — Session & Activity Logger** *(Cardio, Running, Sports)*
   - Supports **Live Stopwatch Mode** (Start / Pause / Lap / Finish) and **Quick Past-Session Log** (for logging a football match or run afterward).
   - Fields: Activity type, duration, optional distance (`km`/`miles`), Perceived Effort (`Easy`, `Moderate`, `Hard`), and short notes.

### FR-5: Custom Workout Templates
- Users can build custom routines (picking exercises or interval blocks) and save them as reusable **My Templates** for 1-tap repeat launches.

### FR-6: Mobile Hardware & Background Behavior
- **Screen Keep-Awake:** Option (enabled by default during active workouts) to prevent screen auto-lock mid-set or mid-pose.
- **Audio & Haptic Cues:** Distinct vibration (`expo-haptics`) and soft sound cues (`expo-audio`) for `3-2-1` transitions and rest-timer completion (independently toggleable).
- **Lock-Screen / Background Timer Accuracy:** Timers compute elapsed time from real system timestamps (not fragile UI intervals) and schedule local notifications when a rest or interval finishes while backgrounded.
- **Crash / Swipe-Kill Recovery:** In-progress workout state is saved incrementally so reopening the app offers `"Resume Workout"` instead of losing data.

### FR-7: Progress, History & Zero-Guilt Streaks
- **Weekly Streak Card:** Counts consecutive weeks hitting the user's weekly active-day target (e.g., `4/4 Days This Week`).
- **Color-Coded Monthly Calendar:** Displays pillar-colored dots on active days; tapping a day shows sessions logged.
- **Summary Stats & Personal Records (PRs):** Total sessions, active minutes, top category, weekly balance breakdown, and automatic PR badges (heaviest weight per exercise, longest run/session).
- **Session History Management:** View full workout summary, edit notes/reps, or delete a mistakenly logged session.

### FR-8: Settings & Local Backup
- Theme preference (OLED Dark default + Light option).
- Units (`kg`/`lbs`, `km`/`miles`), default rest duration, sound/vibration toggles, and weekly goal adjustment.
- **Local Export / Import (JSON):** Lets users back up and restore their workout history manually without needing cloud accounts in v1.

---

## 5. Out of Scope for Version 1.0 *(Deferred to v1.5 / v2.0)*

To ship a polished first version quickly and keep complexity manageable:
- **Subscriptions & Paywall (v2.0):** Monthly/Annual Pro plans via RevenueCat + Google Play Billing. *v1 schema will keep clean capability hooks so Pro features can be added cleanly later without breaking free features for early adopters.*
- **User Accounts & Cloud Sync (v2.0):** Google/Apple Sign-In and multi-device sync (e.g., Supabase).
- **Live Background GPS Route Mapping (v1.5/v2.0):** Map trails and real-time GPS pace splits.
- **Video Streaming & Social Feeds:** No heavy HD exercise videos, follower feeds, or chat.
- **Wearable Sync:** Health Connect / Apple Health integration deferred post-v1.

---

## 6. Non-Functional Requirements

| Area | Requirement |
| :--- | :--- |
| **Performance** | Cold app startup < 2 seconds; instant offline read/write via local SQLite; smooth 60fps scrolling on exercise lists. |
| **Mobile Ergonomics** | Primary active-workout tap targets at least `48–56dp`; key controls anchored in lower 40% of screen; OLED charcoal theme (`#0F1115`) for gym readability and battery efficiency. |
| **Navigation** | 4-tab bottom navigation (`Home`, `Activities`, `Log`, `Progress`) with clean modal/stack transitions for Active Workout Player. |
| **Reliability** | Zero data loss if screen locks, phone call interrupts, or app is backgrounded mid-workout. |
| **Privacy & Play Store Readiness** | Zero ad SDKs or trackers; all data remains on device in v1; includes a simple public Privacy Policy URL and accurate Google Play Data Safety declaration. |

---

## 7. Technical Direction Summary

- **Framework:** React Native + Expo (TypeScript) + Expo Router
- **Local Storage:** `expo-sqlite` (structured relational history, templates, programs)
- **Active Session State:** Zustand (persisted draft session state for crash recovery)
- **Styling:** NativeWind / StyleSheet matching the OLED Dark + Electric Lime (`#C8F550`) design system
- **Device APIs:** `expo-haptics`, `expo-audio`, `expo-keep-awake`, `expo-notifications`, `expo-file-system` / `expo-sharing`
- **Build & Distribution:** Expo EAS Build (`.aab` release) → Google Play Console (Internal Testing → Closed Testing → Production)

---

## 8. Launch Criteria & Success Metrics

### Version 1.0 Definition of Done
- [ ] All 9 activity categories accessible via guided starter routines and flexible logging.
- [ ] All 3 workout engines (Set/Rep, Guided Timer, Session Logger) verified end-to-end offline on a real Android device.
- [ ] Timer accuracy and local notifications verified with screen locked and app backgrounded.
- [ ] Weekly Balance card, Monthly Calendar, and Weekly Streak update accurately after each workout.
- [ ] Signed `.aab` release passes Google Play Internal & Closed Testing without crashes.

### Post-Launch Validation Goals (First 90 Days)
- **Quality:** >= 4.5★ Play Store rating with < 1% crash-free session issues.
- **Retention Signal:** Users completing at least 3 workouts in their first 14 days and hitting multi-week streaks—validating product-market fit before introducing v2 Pro subscriptions.
