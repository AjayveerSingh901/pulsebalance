# Document 4: Step-by-Step Build & Launch Roadmap (v1.0)

> **Companion to:** [PRD.md](./PRD.md), [SCREEN_FLOW.md](./SCREEN_FLOW.md), & [SYSTEM_AND_DB_DESIGN.md](./SYSTEM_AND_DB_DESIGN.md)  
> **Target Timeline:** ~6–8 weeks part-time for a solo developer learning mobile development

---

## Visual Milestone Flow

```mermaid
flowchart LR
    M0["M0: Setup & Scaffold"] --> M1["M1: SQLite & Navigation"]
    M1 --> M2["M2: Home & Activities"]
    M2 --> M3["M3: Set & Rep Engine"]
    M3 --> M4["M4: Timers & Logger"]
    M4 --> M5["M5: Progress & Backup"]
    M5 --> M6["M6: Real-Workout Testing"]
    M6 --> M7["M7: Pre-Launch Upgrades"]
    M7 --> M8["M8: EAS Build & Play Store"]
```

---

## Milestone 0: Environment & Project Setup *(Days 1–2)*
- **Tools Already Ready on Your PC:** Node.js (`v22.20.0`), npm (`10.9.3`), Git, VS Code, GitHub.
- **Remaining Installs:**
  - Install **Expo Go** on your Android phone (for instant QR-code live preview).
  - Install **Android Studio** + **Android SDK** + create 1 **Android Virtual Device** (Pixel emulator) and configure `ANDROID_HOME`.
- **Scaffold Project:**
  - Initialize Expo TypeScript app (`npx create-expo-app@latest`) inside your project folder and push initial commit to GitHub.
  - Install core libraries: `expo-sqlite`, `zustand`, `expo-haptics`, `expo-audio`, `expo-keep-awake`, `expo-notifications`, `expo-file-system`, `expo-sharing`, plus styling (`nativewind` or `StyleSheet` theme tokens).
- **Done Check:** App runs on both Expo Go and Android Emulator showing the 4-tab placeholder layout in OLED dark mode (`#0F1115`).

---

## Milestone 1: Database, Seed Content & Core Navigation *(Week 1)*
- Build `db/client.ts` with `WAL` mode, `foreign_keys = ON`, and `PRAGMA user_version` migrations for all 7 tables.
- Build `db/seed.ts` with starter exercises and **1–2 guided programs per category** across all 9 workout categories.
- Build **Onboarding (`onboarding.tsx`)** (weekly goal, favorite activities, units) and **Settings (`settings.tsx`)** backed by `user_settings`.
- **Done Check:** Launching a fresh install completes Onboarding once, seeds SQLite cleanly, and persists unit/goal settings across app restarts.

---

## Milestone 2: Home Dashboard, Activities & Smart Suggestion Engine *(Week 2)*
- Implement `streakService.ts` (Weekly 4-Pillar Balance + Zero-Guilt Streak math) and `suggestionEngine.ts` (Time `10m`/`25m`/`45m` × Energy `High`/`Normal`/`Tired` + pillar deficit).
- Build **Home Tab (`/(tabs)/index.tsx`)** with the Weekly Balance Card, Mood/Time filter pills, Suggested for Today card, and 2-tap Quick Actions.
- Build **Activities Tab (`/(tabs)/activities.tsx`)** (search bar, 9 category filter chips, quick-start grid, guided programs list) and **Program Preview (`program/[id].tsx`)**.
- **Done Check:** Tapping Time/Energy pills updates the suggested workout instantly offline; tapping any program opens its exercise breakdown.

---

## Milestone 3: Engine A (Set & Rep Tracker) + Crash Recovery *(Week 3)*
- Build `store/workoutStore.ts` with `active_draft` SQLite snapshot persistence and Home's `"Resume Unfinished Workout"` banner.
- Build **Engine A (`workout/strength.tsx`)**:
  - Exercise card + form tip + previous logged weight/reps hint.
  - Editable Set Table (`Set`, `Weight`, `Reps`, `Done ✓`), `+ Add Set`, `+ Add Exercise`.
  - Sticky **bottom-40% Rest Timer Bar** (`-15s` / `+15s` / `Skip`) + extra-large `Complete Set` CTA.
- Implement `sessionRepo.ts` transactional save + automatic **PR detection** (`is_pr`).
- **Done Check:** Complete a full multi-exercise workout; also test swipe-killing the app mid-set and confirming `"Resume"` restores your progress intact.

---

## Milestone 4: Engine B (Guided Timer), Engine C (Session Logger) & Background Polish *(Week 4)*
- Implement `timerService.ts` using **epoch timestamp math**, `AppState` foreground reconciliation, `expo-keep-awake`, `expo-haptics`, `expo-audio`, and `expo-notifications`.
- Build **Engine B (`workout/timer.tsx`)**: circular countdown ring, step progress, form cue, `Up Next` card, and bottom-40% `Previous / Pause / Skip` controls.
- Build **Engine C (`workout/session.tsx`)**: Live Stopwatch + Laps mode, Manual Past-Session toggle, Distance input, Perceived Effort pills (`Easy`/`Moderate`/`Hard`), and notes.
- Build **Quick Log Hub (`/(tabs)/log.tsx`)**, **Custom Template Builder (`builder.tsx`)**, and **Workout Summary (`workout/summary.tsx`)**.
- **Done Check:** Lock your phone screen during a 60-second timer; verify the local notification fires on time and the countdown syncs accurately when unlocked.

---

## Milestone 5: Progress, Calendar, History & JSON Backup *(Week 5)*
- Build **Progress Tab (`/(tabs)/progress.tsx`)**:
  - Weekly Streak card (Mon–Sun indicator bar).
  - Monthly Calendar with pillar-colored dots (tapping a day filters sessions).
  - 2×2 Summary Stats + Personal Records strip + Recent Sessions list.
- Build **Past Session Detail (`session/[id].tsx`)** to view, edit notes/reps, or delete sessions.
- Implement **JSON Export / Import** in Settings using `expo-file-system` and `expo-sharing`.
- **Done Check:** Export your workout history to JSON, delete a session, re-import the JSON file, and confirm calendar, PRs, and streaks match.

---

## Milestone 6: Real-Workout Field Testing & Hardening *(Week 6)*
- **Unit Tests:** Add Jest tests for pure logic (`suggestionEngine`, `streakService`, `unitConverter`).
- **Real-Device Sweat Tests:** Carry your Android phone through at least 1 gym/strength workout, 1 yoga/stretching timer, and 1 run/sport session.
- **Mobile Edge-Case Audit:**
  - Verify numeric keyboard never hides active set inputs (`KeyboardAvoidingView`).
  - Test incoming phone call or switching to a music app mid-workout.
  - Check small-screen (`360dp` width) layout overflow and empty states (fresh install with 0 sessions).

---

## Milestone 7: Pre-Launch Upgrades & Hardening *(Week 7)*
- **Quick Polish & Safety Net (`7.1`):** Clarify Home `This Week (Mon–Sun)` vs `last 7 days` wording, add `last_backup_at` reminder nudge + Android `allowBackup: true`, and build a reusable OLED/Light `<ConfirmModal />` replacing key native `Alert.alert` dialogs.
- **Edit Past Sets & PR Recalculation (`7.2`):** Inline set editing (`weight`, `reps`, `completed`) in `session/[id].tsx` with transactional `recomputePrsForExercise()` + unit tests.
- **Lightweight SVG Progress Charts (`7.3`):** 8-week Active Minutes bar chart on Progress and a per-exercise Strength/Progress trend line chart using `react-native-svg`.
- **Library Expansion, Warm-Up Sets & DB Tests (`7.4`):** Expand `seed.ts` (`~85` exercises / `~28` routines via safe `INSERT OR IGNORE`), add optional Warm-up tag (`W`, excluded from PRs) + per-exercise notes, and add SQLite migration smoke tests.

---

## Milestone 8: Build, Compliance & Google Play Launch *(Weeks 8–9)*
- **Brand Assets & Real-Phone APK (`8.1`):** Finalize app name, adaptive Android icon, splash screen, `expo-notifications` production config, Play Store feature graphic + screenshots, and install an EAS **Preview APK** on a real Android phone for full sweat testing (chimes, haptics, hardware lock, Doze mode).
- **Store Compliance (`8.2`):**
  - Publish a simple **Privacy Policy** webpage (e.g., GitHub Pages) stating local-only storage, zero ads/trackers, and OS-managed Android Auto Backup (`allowBackup: true`).
  - Complete the Google Play **Data Safety** form accurately.
- **Free `v1.0.0` APK Pre-Launch (`8.3`):** Finalize & clean up Option A store graphics, rebuild the final `v1.0.0` Android APK on EAS (`preview` profile, including Step `8.2`'s `Support & Legal` card), publish a permanent **GitHub Release `v1.0.0`** (`PulseBalance-v1.0.0.apk`), upgrade the live GitHub Pages landing page (`docs/index.html`) with a visual showcase & download CTA, and replace the starter `README.md`.
- **Optional Local Profile & Goals (`8.4`):** Add 100% local, optional onboarding/Settings profile fields (`displayName`, `gender`, `dateOfBirth`, `heightCm`, `currentWeightKg`, `targetWeightKg`, `dietType`, SQLite `v6`, backup/restore, Home greeting, optional Progress `Body & Goal` card). No APK rebuild yet.
- **Curated Exercise Library Pack & `v1.0.0` APK Refresh (`8.5`):** Added `+160` new exercises (`84 → 244`), **`488` offline Male & Female diagrams** (`7.71 MB`), `+8` starter routines (`28 → 36`), **8 Body-Area Collections** in `Activities`, **Edit Custom Routine** (`DB v7`), upgraded Exercise Picker, full 2-pass audit hardening, `53/53` tests, and live QA — **next: rebuild `PulseBalance-v1.0.0.apk` and update GitHub Release `v1.0.0` first** before Google Play.
- **Google Play Production Build & Launch (`8.6`):** Configure `eas.json` and run `eas build --platform android --profile production` to generate a signed **`.aab`** file.
  1. Register **Google Play Console** account (one-time \$25 fee).
  2. Upload `.aab` to **Internal Testing** and test install directly from Play Store.
  3. Complete **Closed Testing** (required by Google for new personal developer accounts before Production approval: 12 testers × 14 days).
  4. Submit for **Production** review and launch v1.0!
- **Apple App Store (iOS) Launch (`8.7` — Optional Future):** When ready (\$99/year + real iPhone test), add iOS metadata in `app.json` (`bundleIdentifier: "com.pulsebalance.app"`, `buildNumber`, `icon`, `supportsTablet: false`, `ITSAppUsesNonExemptEncryption: false`), guard Android-only notification trigger options, expand `docs/privacy.html` for iOS/iCloud Backup, render `6.7"`/`6.9"` iOS Option A screenshots, and ship via EAS Build + EAS Submit.

---

## Post-Launch Horizon *(v1.5 / v2.0 — Only After Real User Traction)*
1. **v1.5:** Polish top user requests (more guided programs, optional background GPS route tracking for runs).
2. **v2.0:** Add **Google Sign-In + Supabase Cloud Sync** and introduce **Monthly & Annual Pro Subscriptions** (via RevenueCat) for advanced analytics and adaptive plans—keeping all v1 core logging and starter programs free and ad-free forever.
