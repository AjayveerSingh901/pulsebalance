# PulseBalance — Project Status & Master Step Checklist

> **Living Status Document:** Updated automatically whenever files, features, or environment settings change in `pulsebalance`.  
> **Planning Docs:** [PRD.md](./PRD.md) • [SCREEN_FLOW.md](./SCREEN_FLOW.md) • [SYSTEM_AND_DB_DESIGN.md](./SYSTEM_AND_DB_DESIGN.md) • [ROADMAP.md](./ROADMAP.md)

---

## 1. Live Project Snapshot

| Field | Current Value |
| :--- | :--- |
| **App Name** | PulseBalance (v1.0 — 100% Free, Ad-Free, Offline-First) |
| **Current Phase** | Phase 7 — Pre-Launch Upgrades & Hardening |
| **Next Active Step** | `7.4` Library Expansion, Warm-Up Sets & DB Migration Tests |
| **Progress** | **28 / 32 steps complete** (Step `7.3` reviewed, tested & pushed — `35/35` tests passing!) |
| **GitHub Repo** | `https://github.com/AjayveerSingh901/pulsebalance.git` (`origin/master`) |
| **Last Committed Hash** | `02602c6` (`feat(step-7.3): add lightweight SVG weekly and exercise trend charts`) |
| **Environment Health** | Expo SDK `~58.1.4` • `expo-doctor` `20/20` • Emulator `Medium_Phone_API_37.0` verified |

---

## Standing 5-Stage Feature Workflow
Every step follows this exact loop in order:
1. **Discuss** — Align on requirements, UI/data details, and edge cases before coding.
2. **Code** — Implement the feature and verify `tsc`, `lint`, and `expo-doctor`.
3. **Code Review** — Inspect all modified files for bugs, types, and cleanup; fix findings.
4. **Manual Test** — Test interactions, filters, scrolling, tabs, and logs live on `Medium_Phone_API_37.0` (or physical phone) before committing.
5. **Commit & Push** — Update `PROJECT_STATUS.md`, commit cleanly, and push to GitHub.

---

## 2. Master Step-by-Step Checklist

### Phase 0: Planning, Environment & Repo Setup
- [x] **`0.1` Planning & Design Documents** — Created & approved `PRD.md`, `SCREEN_FLOW.md`, `SYSTEM_AND_DB_DESIGN.md`, and `ROADMAP.md` inside `doc/`.
- [x] **`0.2` Laptop Tools & Extensions** — Installed Android Studio (`2026.2.3.6`), Microsoft OpenJDK 17 (`17.0.21.103`), EAS CLI (`28.4.1`), VS Code extensions (`expo.vscode-expo-tools`, `dbaeumer.vscode-eslint`, `bradlc.vscode-tailwindcss`), and configured `ANDROID_HOME` + `Path`.
- [x] **`0.3` Expo SDK 58 Project & Feature Packages** — Scaffolded `pulsebalance` (`expo ~58.1.3`, `expo-router ~58.1.0`, `react 19.3.0`, `react-native 0.88.2`, `typescript ~6.0.3`), installed `expo-sqlite`, `zustand`, `expo-haptics`, `expo-audio`, `expo-asset`, `expo-keep-awake`, `expo-notifications`, `expo-file-system`, `expo-sharing`, `expo-document-picker`, `react-native-svg`, `lucide-react-native`, and verified `npx expo-doctor` (`20/20`).
- [x] **`0.4` GitHub Repository Synced** — Initialized & pushed commits `7caa14d` and `8f39cb2` to `AjayveerSingh901/pulsebalance`.
- [x] **`0.5` Android Emulator & Starter Boot** — Downloaded SDK components, booted `Medium_Phone_API_37.0`, installed Expo Go `58.0.7`, and verified live Metro bundle (`1803 modules`).

### Phase 1: Foundation, Database & Core Navigation
- [x] **`1.1` OLED Dark Theme & 4-Tab Skeleton** — Define PulseBalance OLED Charcoal (`#0F1115`), Card (`#1A1E26`), Electric Lime (`#C8F550`), and 4 Pillar colors (`Strength`, `Cardio`, `Mobility`, `Sports`) in `src/constants/theme.ts`, and replace default starter tabs with `Home`, `Activities`, `Log`, and `Progress`.
- [x] **`1.2` SQLite Client, Migrations & Repositories** — Implement `src/db/client.ts` (`WAL` mode, `foreign_keys = ON`, `PRAGMA user_version` migrations for all 7 tables) and typed repositories (`settingsRepo.ts`, `programRepo.ts`, `sessionRepo.ts`).
- [x] **`1.3` Starter Seed Content (`src/db/seed.ts`)** — Seed starter exercises and 1–2 guided programs per category across all 9 categories (`Gym`, `Strength`, `Bodyweight`, `Home`, `Cardio`, `Running`, `Yoga`, `Stretching`, `Sports`).
- [x] **`1.4` 3-Step Onboarding & Settings Screen** — Build no-login first-launch onboarding (`src/app/onboarding.tsx`) and Settings (`src/app/settings.tsx`) persisted in `user_settings`.

### Phase 2: Home Dashboard, Activities & Smart Suggestions
- [x] **`2.1` Weekly 4-Pillar Balance & Zero-Guilt Streak Logic** — Implement `src/services/streakService.ts` and `src/services/unitConverter.ts`.
- [x] **`2.2` Offline Smart Suggestion Engine** — Implement `src/services/suggestionEngine.ts` (7-day pillar deficit + Time `10m`/`25m`/`45m` × Energy `High`/`Normal`/`Tired` ranking).
- [x] **`2.3` Home Tab Dashboard** — Build `src/app/(tabs)/index.tsx` (Weekly Goal pill, 4-Pillar Balance card, Mood/Time pills, Suggested for Today card, Quick Actions, and Resume banner).
- [x] **`2.4` Activities Library & Program Preview** — Build `src/app/(tabs)/activities.tsx` (search, 9 category chips, quick-start grid, guided programs, saved templates) and `src/app/program/[id].tsx`.

### Phase 3: Engine A (Set & Rep Tracker) + Crash Recovery
- [x] **`3.1` Active Workout Store & Crash Recovery** — Build `src/store/workoutStore.ts` with `active_draft` SQLite snapshot persistence and Home's `"Resume Unfinished Workout"` banner.
- [x] **`3.2` Engine A Player (`src/app/workout/strength.tsx`)** — Exercise card + form tip, editable Set/Weight/Reps table, previous-session hints, `+ Add Set`/`+ Add Exercise`, and sticky bottom-40% Rest Timer (`-15s`/`+15s`/`Skip`) + `Complete Set` CTA.
- [x] **`3.3` Transactional Save & PR Detection** — Save completed sessions + sets atomically in `sessionRepo.ts` and flag new personal records (`is_pr`).

### Phase 4: Engine B (Guided Timer), Engine C (Session Logger) & Background Polish
- [x] **`4.1` Background-Safe Timer & Hardware Service** — Implement `src/services/timerService.ts` using epoch timestamp math, `AppState` foreground reconciliation, `expo-notifications`, `expo-haptics`, `expo-audio`, and `expo-keep-awake`.
- [x] **`4.2` Engine B Player (`src/app/workout/timer.tsx`)** — Large circular countdown ring, movement title + breathing/form cue, `Up Next` card, and bottom-40% `Previous / Pause / Skip` controls.
- [x] **`4.3` Engine C Player (`src/app/workout/session.tsx`)** — Live Stopwatch + Laps mode, Manual Past-Session toggle, Distance input, Perceived Effort pills (`Easy`/`Moderate`/`Hard`), and notes.
- [x] **`4.4` Quick Log Hub, Custom Template Builder & Summary** — Build `src/app/(tabs)/log.tsx`, `src/app/builder.tsx`, and `src/app/workout/summary.tsx`.

### Phase 5: Progress, Calendar, History & Backup
- [x] **`5.1` Progress Tab (`src/app/(tabs)/progress.tsx`)** — Weekly Streak card, Mon–Sun bar, pillar-dot Monthly Calendar, 2×2 Stats grid, PR strip, and Recent Sessions list.
- [x] **`5.2` Past Session Detail / Edit / Delete (`src/app/session/[id].tsx`)** — Inspect completed workouts, edit notes/reps, or delete entries safely.
- [x] **`5.3` Local JSON Export & Import Backup** — Add full JSON backup export (`expo-file-system` + `expo-sharing`) and restore (`expo-document-picker`) in Settings.

### Phase 6: Testing & Mobile Polish
- [x] **`6.1` Unit Tests for Domain Logic** — Add permanent `npm test` suite (`node:test` + `tsc`) covering `unitConverter`, `streakService`, `suggestionEngine`, `sessionRepo` PR engine, `timerService`, and `backupService`.
- [x] **`6.2` Real-Device / Emulator Field & Edge-Case Audit** — Test real workouts, screen lock during timers, `KeyboardAvoidingView` on set inputs, small-screen (`360dp`) layouts, and empty states. *(Hardware audio/haptics/power-button lock check pending on user's physical Android phone.)*

### Phase 7: Pre-Launch Upgrades & Hardening
- [x] **`7.1` Quick Polish & Safety Net** — Clarify Home wording (`This Week (Mon–Sun)` vs `last 7 days`), add `last_backup_at` reminder nudge + Android `allowBackup: true`, and replace key native `Alert.alert` dialogs with a themed OLED/Light `<ConfirmModal />`.
- [x] **`7.2` Edit Past Sets & PR Recalculation** — Allow inline editing of `weight`, `reps`, and `completed` in `src/app/session/[id].tsx` + atomic `recomputePrsForExercise()` + unit tests.
- [x] **`7.3` Lightweight SVG Progress Charts** — Add an 8-week Active Minutes bar chart on Progress and a per-exercise Strength/Progress trend line chart using existing `react-native-svg`.
- [ ] **`7.4` Library Expansion, Warm-Up Sets & DB Migration Tests** — Expand starter catalog (`~85` exercises / `~28` routines via safe `INSERT OR IGNORE`), add optional Warm-up set tag (`W`, excluded from PRs) + per-exercise notes, and add SQLite migration smoke tests.

### Phase 8: Play Store Build & Launch
- [ ] **`8.1` Brand Assets, Production Notifications & Real-Phone Preview APK** — Finalize app icon, adaptive Android icon, splash screen, `expo-notifications` production config, Play Store screenshots, and real Android phone Preview APK sweat test.
- [ ] **`8.2` Privacy Policy & Play Data Safety** — Publish Privacy Policy page and complete Google Play Data Safety declarations (zero ads, local-only data, disclosing OS-managed `allowBackup: true`).
- [ ] **`8.3` EAS Production `.aab` Build & Play Store Release** — Configure `eas.json`, build signed `.aab`, run Google Play Internal & Closed Testing, and submit to Production.

---

## 3. Running Change Log

| Date | Step | Change Summary | Files Touched | Commit |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-16 | `0.1`–`0.4` | Scaffolded Expo SDK 58 app, installed latest feature packages (`expo-doctor` 20/20), added 4 planning docs in `doc/`, and pushed to GitHub. | `app.json`, `package.json`, `package-lock.json`, `doc/PRD.md`, `doc/SCREEN_FLOW.md`, `doc/SYSTEM_AND_DB_DESIGN.md`, `doc/ROADMAP.md` | `7caa14d`, `8f39cb2` |
| 2026-12-16 | `0.2`, `0.5` | Configured Windows `ANDROID_HOME` & `Path`, verified Android SDK & `Medium_Phone_API_37.0` emulator, installed Expo Go `58.0.7`, and verified live Metro starter boot. | *(System & Emulator setup; no repo file changes)* | `—` |
| 2026-12-16 | `—` | Created living `PROJECT_STATUS.md` tracking all 26 steps and future project changes. | `doc/PROJECT_STATUS.md` | `Step 1.1 push` |
| 2026-12-16 | `1.1` + Review | Installed 3 Stitch Google Fonts (`Lexend`, `Sofia Sans Semi Condensed`, `Source Code Pro`), configured ESLint, updated `app.json` + `.gitignore` + strict `AppTheme` OLED tokens, extracted `ScreenContainer` & `SurfaceCard`, added `SafeAreaProvider` + splash/tab polish, removed 12 unused starter files, built 4-tab OLED skeleton, and verified `tsc`, `lint`, `expo-doctor` (20/20), and all 4 tabs live on `emulator-5554`. | `.gitignore`, `app.json`, `package.json`, `package-lock.json`, `eslint.config.js`, `src/constants/theme.ts`, `src/hooks/use-theme.ts`, `src/components/ui/screen-container.tsx`, `src/components/ui/surface-card.tsx`, `src/app/_layout.tsx`, `src/app/(tabs)/_layout.tsx`, `src/app/(tabs)/*.tsx`, `doc/PROJECT_STATUS.md` | `4fbce0d` |
| 2026-12-16 | `1.2` + Review | Added domain types (`src/types/workout.ts`), offline UUID helper (`src/utils/id.ts`), SQLite client with 7-table schema migration (`src/db/client.ts`), typed repositories (`settingsRepo.ts`, `programRepo.ts`, `sessionRepo.ts`), applied 4 code-review fixes (workout-order `rowid` sorting, single-PR-per-exercise detection, shared `ensureDefaultSettings`, input clamping/validation), wired DB startup into `_layout.tsx`, and verified `tsc`, `lint`, and `expo-doctor` (20/20). | `src/types/workout.ts`, `src/utils/id.ts`, `src/db/client.ts`, `src/db/settingsRepo.ts`, `src/db/programRepo.ts`, `src/db/sessionRepo.ts`, `src/app/_layout.tsx`, `doc/PROJECT_STATUS.md` | `b2d7cf2` |
| 2026-12-16 | `1.3` + Review + Test | Created `src/db/seed.ts` (43 starter exercises + 18 guided programs across all 9 categories with count-check short-circuit), wired `seedStarterCatalog` into `src/db/client.ts`, added `CATEGORY_LABELS` / `DIFFICULTY_LABELS` in `src/types/workout.ts`, updated `src/app/(tabs)/activities.tsx` with clean labels, error/empty states, narrow-screen header flex, and live SQLite filters (`18 Routines`), passed `tsc`/`lint`/`expo-doctor`, and passed live manual testing on `emulator-5554`. Added 5-stage workflow rule to `PROJECT_STATUS.md`. | `src/types/workout.ts`, `src/db/seed.ts`, `src/db/client.ts`, `src/app/(tabs)/activities.tsx`, `doc/PROJECT_STATUS.md` | `00bbf64` |
| 2026-12-16 | `1.4` + Review + Test | Added `SettingsContext` (with serialized write queue), live `useTheme` reading `settings.theme`, 3-step no-login `onboarding.tsx` (with `BackHandler`, `gestureEnabled: false`, responsive 3-col goal grid), full `settings.tsx`, shared `SegmentedControl` & `SettingSwitchRow` UI primitives (with Android Electric Lime switch thumb polish), Home gear button + live goal pill, and RootLayout first-launch onboarding gate; verified `tsc`, `lint`, `expo-doctor` (20/20), and passed live manual testing on `emulator-5554` (onboarding flow, Light/Dark theme, unit & stepper updates, and restart persistence). | `src/context/settings-context.tsx`, `src/hooks/use-theme.ts`, `src/components/ui/segmented-control.tsx`, `src/components/ui/setting-switch-row.tsx`, `src/app/onboarding.tsx`, `src/app/settings.tsx`, `src/app/(tabs)/index.tsx`, `src/app/_layout.tsx`, `doc/PROJECT_STATUS.md` | `6239ab2` |
| 2026-12-17 | `2.1` + Review + Test | Implemented pure unit/time conversion helpers (`src/services/unitConverter.ts`), DST-safe Monday–Sunday Zero-Guilt Weekly Streak + 4-Pillar Balance engine (`src/services/streakService.ts`), added 3 Stage 3 defensive guards (`resolveNowMs`, finite timestamp/duration & runtime `pillar4` checks, `getWeekStartKey` cleanup), updated 5 SDK 58 packages (`npx expo install --fix`), passed `tsc`/`lint`/`expo-doctor` (20/20), and passed 8/8 manual behavioral test groups. | `src/services/unitConverter.ts`, `src/services/streakService.ts`, `package.json`, `package-lock.json`, `doc/PROJECT_STATUS.md` | `a000d9e` |
| 2026-12-17 | `2.2` + Review + Test | Implemented offline rule-based smart workout recommendation engine (`src/services/suggestionEngine.ts`) combining 7-day 4-pillar deficit, Time (`10m`/`25m`/`45m`) and Energy (`High`/`Normal`/`Tired`) scoring, onboarding favorite boosts, anti-repeat guard, and 1-line explanations; applied Stage 3 runtime `pillar4` guard + single `focusPillar` cleanup, passed `tsc`/`lint`/`expo-doctor` (20/20), and passed 7/7 manual test scenarios. | `src/services/suggestionEngine.ts`, `doc/PROJECT_STATUS.md` | `01c1f84` |
| 2026-12-17 | `2.3` + Review + Test | Built live Home Dashboard (`src/app/(tabs)/index.tsx`) and Routine Preview Modal (`src/components/home/routine-preview-modal.tsx`) wired to SQLite sessions/programs/active draft, weekly streak pill, 4-pillar balance bars with inline session counts, Time (`10m`/`25m`/`45m`) & Energy (`High`/`Normal`/`Tired`) instant filters, and Resume/Discard draft recovery banner; applied 4 Stage 3 fixes (Android bottom safe-area inset + stacked card rx row, `formatWorkDuration` precision, `Discard` confirmation dialog, backdrop tap-to-dismiss) plus focus-synced `nowMs` purity fix, passed `tsc`/`lint`/`expo-doctor` (20/20), and passed live emulator testing on `emulator-5554`. | `src/app/(tabs)/index.tsx`, `src/components/home/routine-preview-modal.tsx`, `doc/PROJECT_STATUS.md` | `6cd9400` |
| 2026-12-17 | `2.4` + Review + Test | Upgraded Activities Library (`src/app/(tabs)/activities.tsx`) with focus-synced SQLite queries, live search input, 2×2 Quick Focus pillar tiles (`Pillar4` filtering + Clear pill), conditional `My Templates` section, and tappable cards; created `src/app/program/[id].tsx` with ordered movement breakdown, shared `formatWorkDuration`, real `Save Copy` (`createCustomProgram`) & custom `Delete` (`deleteCustomProgram`); added `keyboardShouldPersistTaps="handled"` to `ScreenContainer` (`src/components/ui/screen-container.tsx`) and `slide_from_right` default transition in `_layout.tsx`; passed `tsc`/`lint`/`expo-doctor` (20/20) and live emulator flow (`Quick Focus`, search with open keyboard, `Save Copy`, `My Templates`, `Delete`) on `emulator-5554`. | `src/services/unitConverter.ts`, `src/components/home/routine-preview-modal.tsx`, `src/components/ui/screen-container.tsx`, `src/app/_layout.tsx`, `src/app/(tabs)/activities.tsx`, `src/app/program/[id].tsx`, `doc/PROJECT_STATUS.md` | `51799e4` |
| 2026-12-18 | `3.1` + Review + Test | Built Zustand active workout store (`src/store/workoutStore.ts`) with serialized SQLite `active_draft` persistence, debounced input saving + flush/discard race protection, epoch rest timers, previous-set hints, transactional `finishWorkout()`, and draft schema parser/summarizer; wired Home's Unfinished Workout recovery banner (`src/app/(tabs)/index.tsx`) to `formatActiveDraftSummary`, `hydrateFromDraft`, and `discardDraft`; applied Stage 3 fixes (async `draftId`/`blockId` guards in `addExercise`/`swapExercise`, `saving` double-tap guard in `finishWorkout`, `sanitizeNullableNonNegative` + `manualDurationSec` validation), passed `tsc`/`lint`/`expo-doctor` (20/20), passed 7/7 store behavioral test groups, and verified live bundle render on `emulator-5554` (`3895 modules`). | `src/store/workoutStore.ts`, `src/app/(tabs)/index.tsx`, `doc/PROJECT_STATUS.md` | `227a1a1` |
| 2026-12-18 | `3.2` + Review + Test | Built Engine A Set & Rep Player (`src/app/workout/strength.tsx`) with elapsed clock, `AppState` resync, Keep-Awake & Haptics, editable Weight (`kg`/`lbs`) & Reps table (`SetNumericInput`), `PREV` hints, `+ Add Set`/`Remove Set`/`Swap`/`+ Add Exercise`, sticky `-15s`/`+15s`/`Skip` Rest Timer + `Complete Set` CTA, and Finish flow; created searchable full-screen `ExercisePickerModal` (`src/components/workout/exercise-picker-modal.tsx`); wired `Start Workout` (`src/app/program/[id].tsx`) and `Resume` (`src/app/(tabs)/index.tsx`); applied Stage 3 & live emulator fixes (`sanitizeNumericText` single-dot + `0` display, fresh set IDs in `swapExercise`, `pillarFilter = 'all'`, clean `dismissAll` back stack, Android `adjustResize` fix, full-screen `FlatList` Exercise Picker, and singular/plural set alert label); passed `tsc`/`lint`/`expo-doctor` (20/20) and full end-to-end Engine A → SQLite → Home Balance live flow on `emulator-5554`. | `src/app/workout/strength.tsx`, `src/components/workout/exercise-picker-modal.tsx`, `src/app/program/[id].tsx`, `src/app/(tabs)/index.tsx`, `src/store/workoutStore.ts`, `doc/PROJECT_STATUS.md` | `ba56deb` |
| 2026-12-19 | `3.3` + Review + Test | Hardened transactional save & PR detection in `src/db/sessionRepo.ts` (`selectBestPrSetForExercise`, completed-session `ws.is_completed = 1 AND ws.id != ?` join, finite/non-negative sanitization, weight + bodyweight/top-weight rep PRs, and `prHighlights[]`); propagated `prHighlights` through `src/store/workoutStore.ts`; added live in-set `PR` Trophy badge and detailed PR summary in `src/app/workout/strength.tsx`; applied Stage 3 fixes (block `0`-rep fake Weight PRs allowing weighted holds via `durationSec > 0`, split `colPrevHeader` style); passed `tsc`/`lint`/`expo-doctor` (20/20), 6/6 PR & save behavioral tests, and live `PR` trophy + `Workout Complete` PR alert flow on `emulator-5554`. | `src/db/sessionRepo.ts`, `src/store/workoutStore.ts`, `src/app/workout/strength.tsx`, `doc/PROJECT_STATUS.md` | `e4f62df` |
| 2026-12-19 | `4.1` + Review + Test | Created local synthesized audio cues (`assets/sounds/cue_chime.wav`, `assets/sounds/tick_beep.wav`) and unified `src/services/timerService.ts` (epoch math, `expo-notifications` backup alert slots, lazy-cached `expo-audio` playback, `expo-haptics`, `expo-keep-awake`); wired Engine A (`src/app/workout/strength.tsx`) to `timerService`; applied 5 Stage 3 review fixes (guard Skip/Finish against false rest chime, monotonic `slotGenerations` race guard, `options.sound` honoring `settings.soundEnabled`, `hasDraft` dependency for `keepAwake`, reset `notificationHandlerConfigured` on catch); passed `tsc`/`lint`/`expo-doctor` (20/20), 7/7 Node behavioral tests, and live `emulator-5554` verification (permission prompt, foreground suppression, real background `RTC_WAKEUP` **Rest Complete** notification delivery, zero-drift `00:41` → `02:38` resume). | `assets/sounds/cue_chime.wav`, `assets/sounds/tick_beep.wav`, `src/services/timerService.ts`, `src/app/workout/strength.tsx`, `doc/PROJECT_STATUS.md` | `6d79be9` |
| 2026-12-20 | `4.2` + Review + Test | Added Engine B guided-timer store actions (`pauseGuidedTimer`, `resumeGuidedTimer`, `advanceGuidedStep`, `prevGuidedStep`), auto-start on Step 1, and exact `restSec` preservation in `src/store/workoutStore.ts`; built full-screen Guided Timer Player (`src/app/workout/timer.tsx`) with circular `react-native-svg` countdown ring, segmented progress bar, `WORK`/`REST` phases, `formCue`, `Up Next` card, `Previous / Pause / Skip` transport dock, `3–2–1` audio ticks, chimes, haptics, keep-awake, and `'guided'` background notification backup; wired launch/resume routing in `src/app/program/[id].tsx` and `src/app/(tabs)/index.tsx`; applied 5 Stage 3 review fixes + Stage 4 `startBlankWorkout` `workSec ?? 45` fix; passed `tsc`/`lint`/`expo-doctor` (20/20), 6/6 Node state-machine tests, and live `10-Min Desk & Neck Reset` → `Pause` → `REST` (`RTC_WAKEUP` alarm) → `Workout Complete` → Home `Mobility (1) • 2m` flow on `emulator-5554`. | `src/store/workoutStore.ts`, `src/app/workout/timer.tsx`, `src/app/program/[id].tsx`, `src/app/(tabs)/index.tsx`, `doc/PROJECT_STATUS.md` | `908bd6a` |
| 2026-12-20 | `4.3` + Review + Test | Built Engine C Session Logger (`src/app/workout/session.tsx`) with `Live Stopwatch` (start/pause/reset/laps with split deltas, zero-drift `timerService` epoch math, keep-awake) + `Log Past Session` toggle (`Minutes`/`Seconds`), canonical `km`/`mi` Distance input with live pace calculation, toggleable Perceived Effort pills (`Easy`/`Moderate`/`Hard`), debounced Notes, and sticky `Finish & Save Session` CTA; wired `session_log` launch/resume routing in `src/app/program/[id].tsx` and `src/app/(tabs)/index.tsx`; applied 4 Stage 3 review fixes (empty `sets: []` for `session_log` saves, persist formatted `Laps:` block into saved notes, normalize `Seconds >= 60` on blur, gate `keepAwake` on `isStopwatchRunning`); passed `tsc`/`lint`/`expo-doctor` (20/20), 2/2 Node save/lap tests, and live `30-Min Zone 2 Cardio Session` → `Laps (2)` → `Log Past Session` (`25m`, `5 km`, live `5:00 / km` pace) → `Session Saved` → Home `4 • 43m`, `Cardio (1) • 25m` & Sports rotation on `emulator-5554`. | `src/app/workout/session.tsx`, `src/store/workoutStore.ts`, `src/app/program/[id].tsx`, `src/app/(tabs)/index.tsx`, `doc/PROJECT_STATUS.md` | `1dacbb1` |
| 2026-12-20 | `4.4` + Review + Test | Added `lastCompletedSummary` & `clearLastCompletedSummary()` to `src/store/workoutStore.ts`; built OLED Workout Summary screen (`src/app/workout/summary.tsx`) with stats, PR cards, and live weekly goal dots, replacing completion `Alert` popups across Engines A, B, and C; built Custom Template Builder (`src/app/builder.tsx`) supporting `Set & Rep`, `Guided Timer`, and `Session Log` routines via `ExercisePickerModal` and `createCustomProgram()`; upgraded Quick Log Hub (`src/app/(tabs)/log.tsx`) with Resume banner, empty Strength launcher, Guided Flows shortcut, quick Cardio/Running/Sports Engine C launchers, and `Create Custom Template` CTA; applied 3 Stage 3 review fixes (`BuilderNumInput` focus-buffered numeric inputs, `Add First Exercise` CTA in empty Strength sessions, corrupted-draft recovery alert in `log.tsx`); passed `tsc`/`lint`/`expo-doctor` (20/20) and full live flow on `emulator-5554` (`Log` tab → Custom Builder `Quick Test Push` `3×12` → Save & Delete → Empty Strength `Add First Exercise` → `Log` Resume banner → quick `Sports Session` `15m` → **Workout Summary** `3/7 Days` → Home all 4 pillars live `5 • 58m`). | `src/store/workoutStore.ts`, `src/app/workout/summary.tsx`, `src/app/builder.tsx`, `src/app/(tabs)/log.tsx`, `src/app/workout/strength.tsx`, `src/app/workout/timer.tsx`, `src/app/workout/session.tsx`, `doc/PROJECT_STATUS.md` | `921a815` |
| 2026-12-21 | `5.1` + Review + Test | Added `PersonalRecordItem`, `listPersonalRecords(limit)`, and `getPersonalRecordCount()` in `src/db/sessionRepo.ts`; built live Progress Tab (`src/app/(tabs)/progress.tsx`) with zero-guilt Weekly Streak card + Mon–Sun completion bar, all-time 2×2 Stats Grid (`Workouts`, `Active Time`, `Distance`, `Records`), Monthly Pillar-Dot Calendar with month switcher & day tap filter, horizontal Personal Records trophy strip, and Recent Sessions list ready for Step `5.2`; applied 3 Stage 3 review fixes (uncapped `listSessions()` + SQL `getPersonalRecordCount()` for accurate all-time totals, consistent `0 km`/`0 mi` unit display, clear `selectedDateKey` when switching calendar months); passed `tsc`/`lint`/`expo-doctor` (20/20) and live `emulator-5554` verification (`5`, `58m`, `5 km`, `1` Record, Dec 18/19/20 pillar dots, `Dec 20` filter → 3 sessions, month switch clearing filter, PR trophy `Bulgarian Split Squat 15 kg × 10`). | `src/db/sessionRepo.ts`, `src/app/(tabs)/progress.tsx`, `doc/PROJECT_STATUS.md` | `e9a9f76` |
| 2026-12-21 | `5.2` + Review + Test | Built Past Session Detail / Edit / Delete screen (`src/app/session/[id].tsx`) displaying summary metadata, pace, PR badges, grouped Engine A/B exercise & set tables, saved Notes/Laps, inline session-metadata edit mode (`updateSessionDetails`), and cascading delete (`deleteSession`); wired both Recent Sessions rows and Personal Records trophy cards in `src/app/(tabs)/progress.tsx` to `/session/[id]`; applied 3 Stage 3 review fixes (consecutive grouping for repeated exercises, preserve exact `durationSec`/`distanceMeters` when untouched during edit, display timed holds in Engine A `REPS` column); passed `tsc`/`lint`/`expo-doctor` (20/20) and live `emulator-5554` verification across all 3 engines (Engine A PR card → `1 PR` badge & set table, Engine C `25m • 5 km • 5:00 / km` → Edit Effort `Moderate` & Notes `Easy morning pace` → Delete confirmation dialog, Engine B completed hold durations `00:45 / 01:00 / 00:45`). | `src/app/session/[id].tsx`, `src/app/(tabs)/progress.tsx`, `doc/PROJECT_STATUS.md` | `18da3d0` |
| 2026-12-21 | `5.3` + Review + Test | Built offline versioned backup/restore service (`src/services/backupService.ts`) using SDK 58 `expo-file-system` (`File` + `Paths`), `expo-sharing`, and `expo-document-picker` with strict `parseBackupPayload()` validation and atomic FK-safe `INSERT OR IGNORE` merge restore; added `refreshSettings()` to `src/context/settings-context.tsx`; replaced the `"Soon"` placeholder in `src/app/settings.tsx` with live `Export JSON` and `Restore` buttons + confirmation summary alert; applied 3 Stage 3 review fixes (enum guards for `category_9`/`pillar_4`/`engine_type`/`difficulty`, non-negative clamping for `distance_meters`/`weight_kg`/`reps`/`duration_sec`, strict `requireOptionalArray` checks); passed `tsc`/`lint`/`expo-doctor` (20/20), 3/3 Node validation/merge tests, and live `emulator-5554` verification (Settings `Export JSON` → real Android Share Sheet sharing `pulsebalance-backup-2026-12-21.json`, `Restore` → real Android Document Picker). | `src/services/backupService.ts`, `src/context/settings-context.tsx`, `src/app/settings.tsx`, `doc/PROJECT_STATUS.md` | `79ac9ed` |
| 2026-12-21 | `6.1` + Review + Test | Added zero-dependency `npm test` runner (`scripts/run-tests.cjs` using Node built-in `node:test` + existing `tsc`), added `.test-dist/` to `.gitignore`, and wrote 6 permanent domain unit test suites in `__tests__/` covering `unitConverter`, `streakService`, `suggestionEngine`, `sessionRepo` PR detection, `timerService`, and `backupService`; applied 2 Stage 3 polish items (DST-boundary tests and `after()` `Module._load` restoration); verified `npm test` (`28/28`), `tsc`, `lint`, and `expo-doctor` (20/20). | `package.json`, `.gitignore`, `scripts/run-tests.cjs`, `__tests__/*.test.cjs`, `doc/PROJECT_STATUS.md` | `7e6cb29` |
| 2026-12-21 | `6.2` + Review + Test | Audited all tabs, players, Builder, Session Detail, Program Preview, and Settings at `360dp` (`720×1600`, `320` dpi), Light Mode, and with live keyboards on `emulator-5554`; added `PillarsLight` + `usePillarColors()` pastel tokens across 10 screens, fixed `1 Routine` singular grammar, single-line Home/Activities subtitles, single-row Settings rest timer pills, `SegmentedControl` scaling for `"Sets & Reps"`, Builder placeholder, Light Mode Engine B `Up Next` contrast (`pillar.onContainer`), header/bottom/set-row spacing, 2-line Progress `Recent Sessions` titles, and hiding sticky bottom docks while IME is open in Builder & Engine A; verified `npm test` (`28/28`), `tsc`, `lint` (0/0), `expo-doctor` (20/20), and live post-fix emulator checks; restored `OLED Dark` & `1080×2400`/`420` dpi. | `src/constants/theme.ts`, `src/hooks/use-theme.ts`, `src/components/ui/segmented-control.tsx`, `src/app/settings.tsx`, `src/app/builder.tsx`, `src/app/(tabs)/*.tsx`, `src/app/program/[id].tsx`, `src/app/session/[id].tsx`, `src/app/workout/*.tsx`, `doc/PROJECT_STATUS.md` | `5e0e32d` |
| 2026-12-22 | `7.1` + Review + Test | Renumbered roadmap cleanly to **Phase 7 (`7.1`–`7.4`)** & **Phase 8 (`8.1`–`8.3`)**; updated Home Balance title to `This Week (Mon–Sun)` and `suggestionEngine` reason copy to `in the last 7 days` (+ unit test); set explicit `android.allowBackup: true` in `app.json`; added idempotent SQLite migration `v2` (`last_backup_at` on `user_settings`), Settings `Last backed up` metadata, and Progress backup reminder banner (`>= 5` workouts, `>= 30` days); created reusable OLED/Light `<ConfirmModal />` replacing core native `Alert.alert` dialogs across 8 screens; applied 2 Stage 3 review fixes (removed duplicate `lastBackupLabel` in Settings, `#DC2626`/`#FFFFFF` destructive contrast); verified `npm test` (`29/29`), `tsc`, `lint` (0/0), `expo-doctor` (20/20), and live `emulator-5554` checks. | `app.json`, `doc/ROADMAP.md`, `doc/PROJECT_STATUS.md`, `src/components/ui/confirm-modal.tsx`, `src/db/client.ts`, `src/db/settingsRepo.ts`, `src/types/workout.ts`, `src/services/suggestionEngine.ts`, `__tests__/suggestionEngine.test.cjs`, `src/app/settings.tsx`, `src/app/(tabs)/*.tsx`, `src/app/program/[id].tsx`, `src/app/session/[id].tsx`, `src/app/workout/*.tsx` | `e82ae34` |
| 2026-12-22 | `7.2` + Review + Test | Added pure `computePrFlagsForExerciseTimeline()` and transactional `updateSessionAndSets()` (+ PR recalculation in `deleteSession()`) in `src/db/sessionRepo.ts`; added inline `Edit Logged Sets` (`WEIGHT`/`REPS`/`STATUS` toggle, drift-free `kg`/`lbs` edit tracking, read-only timed holds) in `src/app/session/[id].tsx`; added 3 timeline PR unit tests in `__tests__/sessionRepoPr.test.cjs`; applied 2 Stage 3 review fixes (`saveSession()` prior-best `duration_sec` / `(r > 0 || dur > 0)` parity, clear `is_pr = 0` on unchecked orphaned `exercise_id = null` sets); verified `npm test` (`32/32`), `tsc`, `lint` (0/0), `expo-doctor` (20/20), and live cross-session PR recalculation on `emulator-5554` (`Plank Shoulder Taps` `12 → 16` reps → `🏆 PR` & Progress `Records: 1`). | `src/db/sessionRepo.ts`, `src/app/session/[id].tsx`, `__tests__/sessionRepoPr.test.cjs`, `doc/PROJECT_STATUS.md` | `78f4c55` |
| 2026-12-23 | `7.3` + Review + Test | Built pure `src/services/chartService.ts` (DST-safe 8-week Monday–Sunday minute buckets & auto-metric exercise trend aggregator), added `listTrackedStrengthExercises()` & `getExerciseHistorySets()` in `src/db/sessionRepo.ts`, created responsive OLED/Light `WeeklyMinutesBarChart` & `ExerciseTrendLineChart` SVG components (`src/components/progress/progress-charts.tsx`), wired both into `src/app/(tabs)/progress.tsx`, and added 3 unit tests in `__tests__/chartService.test.cjs`; applied 2 Stage 3 review fixes (tagged `exerciseHistoryState` to eliminate stale pill flash, single-bar `isSelected` highlight); verified `npm test` (`35/35`), `tsc`, `lint` (0/0), and live Light + OLED Dark emulator checks (noting 7 upstream SDK 58 patch bumps left for Step `8.1`). | `src/services/chartService.ts`, `src/components/progress/progress-charts.tsx`, `src/db/sessionRepo.ts`, `src/app/(tabs)/progress.tsx`, `__tests__/chartService.test.cjs`, `scripts/run-tests.cjs`, `doc/PROJECT_STATUS.md` | `02602c6` |

---

## 4. Implemented Feature Details

### Step `1.1` — OLED Dark Theme, Stitch Typography & 4-Tab Skeleton
- **Design System Tokens (`src/constants/theme.ts`, `src/hooks/use-theme.ts`):**
  - Defaulted app theme to OLED Charcoal (`#0F1115`), Card Surface (`#1A1E26`), Elevated Container (`#232833`), Borders (`#2F3035` / `#5F6064`), Primary Electric Lime (`#C8F550` / `#151F00`), and Light Mode fallback tokens for Settings.
  - Defined 4 Pillar theme pairs (`Strength` `#FF6B6B`, `Cardio` `#38BDF8`, `Mobility` `#A78BFA`, `Sports` `#FBBF24`) with matching pill container & text tokens.
  - Added mobile ergonomics constants (`Radii.lg = 20`, `TouchTargets.minTap = 48`, `TouchTargets.primaryCtaHeight = 56`).
- **Google Fonts & Splash Setup (`src/app/_layout.tsx`, `app.json`):**
  - Installed and preloaded `SofiaSansSemiCondensed` (`600`, `700`), `Lexend` (`400`, `500`, `600`), and `SourceCodePro` (`600`, `700`) via `useFonts`, keeping the `#0F1115` splash screen visible until fonts finish loading.
  - Replaced starter overlay with a root `<Stack>` (`headerShown: false`) so future full-screen workout players slide cleanly above the bottom tabs.
- **4-Tab Navigation & Skeleton Screens (`src/app/(tabs)/`):**
  - `_layout.tsx`: Styled bottom bar (`#1A1E26` background, `#2F3035` top border, `#C8F550` active tint, `lucide-react-native` icons, safe-area inset handling).
  - `index.tsx` (**Home**): Greeting header, `0/4 Days` pill, 4-Pillar Weekly Balance preview bars, Mobility suggestion preview card, and quick navigation buttons.
  - `activities.tsx` (**Activities**): Color-coded category chips for all 9 activities + Guided Programs placeholder card.
  - `log.tsx` (**Log**): Launcher preview cards for all 3 workout engines (Set & Rep, Guided Timer, Session Logger).
  - `progress.tsx` (**Progress**): Zero-Guilt Weekly Streak preview card (`0 Weeks` + M–S day boxes).
  - Added shared UI primitives (`src/components/ui/screen-container.tsx`, `src/components/ui/surface-card.tsx`) and strict `AppTheme` typing (`satisfies Record<'dark' | 'light', AppTheme>` with zero type casts).
  - Removed all unused Expo starter template files (`src/app/index.tsx`, `src/app/explore.tsx`, `src/components/app-tabs*`, `animated-icon*`, `external-link.tsx`, `hint-row.tsx`, `themed-text.tsx`, `themed-view.tsx`, `web-badge.tsx`, `ui/collapsible.tsx`, `global.css`, `hooks/use-color-scheme*`).

### Step `1.2` — SQLite Client, Migrations & Repositories
- **Domain Types & Offline IDs (`src/types/workout.ts`, `src/utils/id.ts`):**
  - Defined strict TypeScript models for all 9 categories, 4 pillars (`CATEGORY_TO_PILLAR` map), 3 engines (`set_rep`, `guided_timer`, `session_log`), `UserSettings`, `Exercise`, `Program`, `ProgramItem`, `WorkoutSession`, `SetLog`, and `ActiveDraft`.
  - Added zero-dependency UUID v4 `createId()` helper using `crypto.randomUUID` / `crypto.getRandomValues` with fallback.
- **SQLite Client & Versioned Migration (`src/db/client.ts`):**
  - Opens `pulsebalance.db` via `expo-sqlite`, enables `PRAGMA journal_mode = WAL` and `PRAGMA foreign_keys = ON`, and runs an exclusive transactional v1 migration (`PRAGMA user_version = 1`) creating all 7 tables (`user_settings`, `exercises`, `programs`, `program_items`, `workout_sessions`, `set_logs`, `active_draft`) and 5 query indexes.
  - Seeds default `user_settings (id = 1)` row (`4 days/week`, `kg`, `km`, `90s` rest, `sound/haptics/keep_awake = on`, `theme = 'dark'`, `onboarding_done = 0`).
- **Typed Repositories (`src/db/settingsRepo.ts`, `src/db/programRepo.ts`, `src/db/sessionRepo.ts`):**
  - `settingsRepo.ts`: Reads/updates singleton `user_settings`, reuses shared `ensureDefaultSettings(db)`, and clamps `weeklyGoal` (`1–7`) and `defaultRestSec` (`0–600`).
  - `programRepo.ts`: Queries exercises & programs by category, pillar, duration, or search text; loads ordered `program_items`; supports custom exercise and custom program template creation/deletion with non-empty title/item validation.
  - `sessionRepo.ts`: Atomically saves completed `workout_sessions` + `set_logs` inside `withExclusiveTransactionAsync`, flags only the single heaviest PR set per exercise when beating a prior session best (`priorBest > 0`), preserves workout set order via `ORDER BY rowid ASC`, clears `active_draft`, fetches previous exercise set hints, supports session edits/deletes, and persists `active_draft` for crash recovery.
- **App Startup Integration (`src/app/_layout.tsx`):**
  - Initializes `initDatabase()` alongside Google Font preloading before hiding the splash screen, with an OLED-styled retry screen if database startup fails.

### Step `1.3` — Starter Seed Content & Live Activities Preview
- **Starter Catalog (`src/db/seed.ts`):**
  - Seeded **43 starter exercises** with equipment tags and concise 1-line `formCue` tips across all 9 categories and 3 workout engines.
  - Seeded **18 guided programs** (2 per category across `Gym`, `Strength`, `Bodyweight`, `Home`, `Cardio`, `Running`, `Yoga`, `Stretching`, `Sports`) covering `10m`–`45m` durations, including `15-Min Hip & Back Recovery Flow`.
  - Uses deterministic `seed-*` IDs, count-check short-circuiting on repeat boots, and `INSERT OR IGNORE` inside `withExclusiveTransactionAsync` so seeding is fast, idempotent, and never overwrites user-created routines.
- **Database Boot Seeding (`src/db/client.ts`):**
  - Runs `seedStarterCatalog(db)` inside `openAndMigrate()` on app startup.
- **Live Activities Preview (`src/app/(tabs)/activities.tsx`, `src/types/workout.ts`):**
  - Added `CATEGORY_LABELS` and `DIFFICULTY_LABELS` maps for consistent UI labels (`Home Workout`, `All Levels`, etc.).
  - Replaced the static placeholder with live `listPrograms()` SQLite queries, horizontal category filter chips (`All` + all 9 categories), a live `18 Routines` counter pill, narrow-screen header flex, inline error/empty state cards, and OLED cards showing pillar badges, duration, description, category, difficulty, and equipment.

### Step `1.4` — 3-Step Onboarding & Settings Screen
- **Live Settings State & Theme (`src/context/settings-context.tsx`, `src/hooks/use-theme.ts`):**
  - Created `SettingsProvider`, `useSettings()`, and `useOptionalSettings()` backed by SQLite `user_settings`, with a serialized write queue preventing rapid-toggle race conditions.
  - Updated `useTheme()` to reactively read `settings.theme` (`'dark'` OLED default or `'light'`).
- **3-Step No-Login Onboarding (`src/app/onboarding.tsx`, `src/app/_layout.tsx`):**
  - Preloads `initDatabase()` + `getSettings()` before hiding the splash screen so first-launch users route cleanly to `/onboarding` without flashing the Home tab, with Android `BackHandler` step navigation and `gestureEnabled: false`.
  - Step 1: Responsive 3-column weekly goal (`2–7`, default `4`); Step 2: Multi-select favorite categories across all 9 activities; Step 3: Weight (`kg`/`lbs`), Distance (`km`/`miles`), and Audio/Haptic switches, plus `Skip Setup` and `Start Moving`.
- **Settings Screen, Shared Controls & Home Link (`src/app/settings.tsx`, `src/components/ui/`, `src/app/(tabs)/index.tsx`):**
  - Extracted shared `SegmentedControl` and `SettingSwitchRow` UI components reused across Onboarding and Settings.
  - Added Settings gear button and live `0/${settings.weeklyGoal} Days` pill on Home.
  - Built `/settings` with Weekly Goal stepper (`2–7`), Weight/Distance toggles, Default Rest Timer (`30s`–`180s`), Keep Screen Awake / Audio / Haptics switches, live `OLED Dark` / `Light` toggle, `JSON Backup & Restore (Soon)` preview, and `Re-run Onboarding Setup`.

### Step `2.1` — Weekly 4-Pillar Balance & Zero-Guilt Streak Logic
- **Unit & Clock Conversions (`src/services/unitConverter.ts`):**
  - Converts canonical SQLite weights (`weight_kg`) and distances (`distance_meters`) to/from display units (`kg`/`lbs` rounded to `0.5`, `km`/`miles` up to 2 decimals) with non-negative/NaN guards.
  - Formats workout timers (`formatClockSec` → `MM:SS` / `H:MM:SS`) and summary durations (`formatDurationLabel` → `15m`, `1h 10m`).
- **Streak & Weekly Balance Engine (`src/services/streakService.ts`):**
  - Uses local-timezone Monday–Sunday calendar math (`getMondayStartDate`, `shiftDate`) safe across DST transitions.
  - `calculateWeeklyStreak`: Counts distinct active days per week, populates Monday–Sunday `weekDayCompleted` flags, and counts consecutive weeks hitting `weeklyGoal` without breaking mid-week.
  - `calculateWeeklyBalance`: Aggregates this week's sessions and active minutes across `strength`, `cardio`, `mobility`, and `sports` against `targetPerPillar = Math.max(1, Math.ceil(weeklyGoal / 4))`, returning `fillRatio` (`0..1`) and `neededPillar` (ties broken by lowest `totalMinutes`, then pillar order).
  - Defensive guards & SDK updates: Normalized non-finite `nowMs` (`resolveNowMs`), skipped non-finite `startedAt`/unknown `pillar4` entries, clamped non-finite `durationSec`, verified 8/8 unit & streak behavioral test groups, and updated 5 Expo SDK 58 dependencies (`@expo/ui`, `expo`, `expo-notifications`, `expo-router`, `react-native-worklets`) for `expo-doctor` 20/20.

### Step `2.2` — Offline Smart Suggestion Engine
- **Smart Suggestion Scorer (`src/services/suggestionEngine.ts`):**
  - Pure offline `suggestWorkout(programs, recentSessions, options)` ranking catalog programs using rolling 7-day completed session counts per `Pillar4`, soft duration fit (`10m` / `25m` / `45m`), Energy alignment (`high` / `normal` / `tired`), onboarding `favoriteCategories` tie-breakers, and an anti-repeat penalty against the most recently logged `programId`.
  - Returns `{ primary, alternatives, windowCounts, focusPillar }` along with dynamic 1-line explanations tailored to recent pillars, energy state, and chosen time slot (plus runtime `pillar4` lookup fallbacks verified across 7/7 test scenarios).

### Step `2.3` — Home Tab Dashboard
- **Live Home Dashboard (`src/app/(tabs)/index.tsx`):**
  - Reloads `listSessions({ limit: 200 })`, `listPrograms()`, and `getActiveDraft()` on screen focus (`useFocusEffect`) with inline retry recovery on failure.
  - Displays live local date, tappable Weekly Streak/Goal pill (`{active}/{goal} Days • {streakWeeks}w` linking to Progress), Settings gear button, conditional unfinished-draft Recovery Banner (`Resume` / `Discard`), Weekly 4-Pillar Balance card with inline counts and minutes, reusable `SegmentedControl` Time (`10m`/`25m`/`45m`) and Energy (`High`/`Normal`/`Tired`) filters, and live Suggested for Today card powered by `suggestWorkout`.
- **In-Screen Routine Preview Modal (`src/components/home/routine-preview-modal.tsx`):**
  - Fetches ordered exercises and form cues via `getProgramWithItems(program.id)` cleanly with race-condition guards, applies `useSafeAreaInsets().bottom` padding, stacks exercise titles cleanly on narrow `360dp` widths, formats mixed-minute intervals (`formatWorkDuration`), supports backdrop dismissal, and navigates to `Activities` or closes back to Home (verified live on `emulator-5554`).

### Step `2.4` — Activities Library & Program Preview
- **Activities Library (`src/app/(tabs)/activities.tsx`, `src/components/ui/screen-container.tsx`):**
  - Reloads all SQLite routines on screen focus (`useFocusEffect`), supports live search (by title, description, equipment, or category label) with a clear button and first-tap Android keyboard handling (`keyboardShouldPersistTaps="handled"`), horizontal 9-category filter chips, 2×2 `Quick Focus` tiles filtering by `Pillar4` with an active Clear pill, a conditional `My Templates` section when custom routines exist, and tappable cards linking to `/program/[id]`.
- **Program Preview (`src/app/program/[id].tsx`, `src/app/_layout.tsx`):**
  - Loads ordered exercises via `getProgramWithItems(id)` using derived `loadedId` loading state with error/retry recovery, displays sets × reps or exact mixed-minute intervals via shared `formatWorkDuration` in `src/services/unitConverter.ts`, sets root `<Stack>` `animation: 'slide_from_right'`, and wires sticky bottom actions for `Save Copy` (`createCustomProgram`), `Delete` (`deleteCustomProgram` with confirmation), and `Start Workout` (verified live on `emulator-5554`).

### Step `3.1` — Active Workout Store & Crash Recovery
- **Zustand Workout Store (`src/store/workoutStore.ts`):**
  - Unified `ActiveWorkoutDraft` (`version: 1`) state across Engine A (`exercises[]`, canonical `weightKg`/`reps`, `prevWeightKg`/`prevReps` hints), epoch rest timer (`restTimer`), guided cursor (`guidedCursor`), and stopwatch (`stopwatch`).
  - Serialized SQLite write queue (`persistQueue`) with `400ms` debounce on rapid text inputs, immediate persistence on structural changes (`toggleSetComplete`, `addSet`, `removeSet`, `addExercise`, `swapExercise`, `startRestTimer`, `adjustRestTimer`, `skipRestTimer`), `flushDraftPersistence()`, race-safe `discardDraft()`, `hydrateFromDraft()`, and transactional `finishWorkout()` calling `saveCompletedSession()`.
  - Exports `parseActiveDraftPayload()` and `formatActiveDraftSummary()` with corrupted-JSON fallback, plus async `draftId`/`blockId` race guards, double-tap `saving` protection, and `sanitizeNullableNonNegative` input clamping (verified 7/7 store test groups + live `emulator-5554` bundle boot).
- **Home Recovery Integration (`src/app/(tabs)/index.tsx`):**
  - Displays dynamic draft title + progress (`"4/12 sets done"`, `"Step X of Y"`, or logged duration) on Home's Recovery Banner and routes **`Resume`** / **`Discard`** cleanly through `useWorkoutStore`.

### Step `3.2` — Engine A Player (Set & Rep Tracker)
- **Engine A Workout Player (`src/app/workout/strength.tsx`):**
  - Top bar with Minimize (flushes draft to SQLite cleanly), routine title, live elapsed timer (`formatClockSec`), set progress counter, and `Finish` CTA.
  - Scrollable exercise cards displaying equipment, rest target, `formCue`, `Swap` action, and `SET | PREV | KG/LBS | REPS | ✓` rows with `SetNumericInput` decimal/integer focus buffering and canonical `kg` conversion (`toDisplayWeight`/`toCanonicalKg`).
  - Sticky bottom control dock with epoch-based `Rest Timer` (`-15s`, `+15s`, `Skip`, and manual `Start`), `expo-keep-awake` support, `expo-haptics` chimes/taps, and primary `56dp` `Complete Set X • Exercise` CTA.
- **Exercise Picker Modal (`src/components/workout/exercise-picker-modal.tsx`):**
  - Shared full-screen OLED `<Modal>` with `FlatList` for `+ Add Exercise` and `Swap`, supporting live search above the Android keyboard, 4-pillar chips (`All` default), and quick custom exercise creation via `createCustomExercise()`.
- **Launch & Resume Entry Wiring (`src/app/program/[id].tsx`, `src/app/(tabs)/index.tsx`, `src/store/workoutStore.ts`):**
  - Launches `/workout/strength` for `set_rep` routines (guarding against overwriting an existing active draft), routes `set_rep` draft `Resume` directly into Engine A, generates fresh set IDs on `swapExercise`, and verified the entire Launch → Set Log → Swap → Minimize/Resume → Finish → Home Balance update live on `emulator-5554`.

### Step `3.3` — Transactional Save & PR Detection
- **Hardened Save & PR Engine (`src/db/sessionRepo.ts`):**
  - Added pure `selectBestPrSetForExercise()` supporting Weight PRs (`weightKg > bestWeightKg`) and Rep PRs (same top weight or bodyweight for more reps), flagging at most 1 peak PR set per exercise per session and never flagging a first-ever session.
  - Joined `workout_sessions` (`ws.is_completed = 1 AND ws.id != ?`) so abandoned/incomplete rows never skew PR history, sanitized all numeric/name fields against `NaN` and negatives, and returned structured `prHighlights[]` alongside `newPrCount`.
- **Store & Engine A PR Feedback (`src/store/workoutStore.ts`, `src/app/workout/strength.tsx`):**
  - Passed `prHighlights` through `FinishWorkoutResult`, added a live `PR` trophy badge on completed set rows beating their `PREV` hint (requiring `reps > 0` or `durationSec > 0` for Weight PRs), separated `colPrevHeader`, and listed exact broken PRs formatted in `kg`/`lbs` inside the Workout Complete alert (verified 6/6 behavioral tests + live `emulator-5554` PR save flow).

### Step `4.1` — Background-Safe Timer & Hardware Service
- **Local Synthesized Audio Assets (`assets/sounds/`):**
  - `cue_chime.wav` (`15920` bytes): Offline double-tone C5 → E5 chime (`360ms`, PCM 16-bit mono `22050Hz`, peak `49%`) played when a rest timer or guided phase completes.
  - `tick_beep.wav` (`4012` bytes): Short `880Hz` countdown pip (`90ms`, PCM 16-bit mono `22050Hz`, peak `36%`) ready for Engine B's `3–2–1` transition cues.
- **Unified Timer & Hardware Service (`src/services/timerService.ts`):**
  - **Pure Epoch Timestamp Math:** `getRemainingMs`, `getRemainingSec`, `getElapsedMs`, `getElapsedSec`, and `getTimerProgress` with finite/non-negative sanitization so backgrounding or locking the phone never drifts timers.
  - **Background Notification Backup (`expo-notifications`):** `configureTimerNotifications` (resets flag on error), `ensureNotificationPermission`, `scheduleTimerAlert(slot, targetEndMs, title, body, { sound })`, `cancelTimerAlert(slot)`, and `cancelAllTimerAlerts()` with independent `'rest' | 'guided'` slots, monotonic `slotGenerations` race-condition protection (canceling orphaned IDs if superseded mid-await), `SchedulableTriggerInputTypes.DATE`, and silent foreground suppression.
  - **Audio Cues (`expo-audio`):** `playCueChime(enabled)` and `playCountdownTick(enabled)` using lazy-cached `createAudioPlayer` instances and `setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'duckOthers', shouldPlayInBackground: false })`.
  - **Haptics & Keep-Awake Helpers:** `triggerHaptic('tap' | 'complete' | 'warning', enabled)` and `setKeepAwake(tag, enabled)`.
- **Engine A Wiring (`src/app/workout/strength.tsx`):**
  - Replaced direct `expo-haptics` / `expo-keep-awake` imports and raw timer math with `timerService` helpers (`getElapsedSec`, `getRemainingSec`, `playCueChime`, `triggerHaptic`, `setKeepAwake`).
  - Added a `useEffect` on `restTargetEndMs` + `settings.soundEnabled` that schedules/updates the `'rest'` OS backup notification and cancels it when skipped, completed, or finished (leaving it scheduled if minimized during rest).
  - Guarded rest completion chime/haptic with `restTargetEndMs !== null` so tapping `Skip` or finishing mid-rest stays silent, and changed `keepAwake` effect dependency to `hasDraft` to avoid bridge churn on set edits.
- **Verification Summary:** Passed `tsc`, `lint`, `expo-doctor` (20/20), 7/7 Node behavioral tests (epoch math, handler retry, permission/lead-time skip, independent slots + sound flag, mid-permission & orphaned-ID async race guards, audio lazy-cache, haptics/keep-awake), and live `emulator-5554` verification (Android notification prompt, foreground suppression, real background `RTC_WAKEUP` **Rest Complete** notification delivery, zero-drift `00:41` → `02:38` resume, clean test-draft discard).

### Step `4.2` — Engine B Player (Guided Timer)
- **Guided Timer Store Actions (`src/store/workoutStore.ts`):**
  - Preserved exact `item.restSec` (including `0s` for seamless Yoga flows) and recorded `durationSec = workSec` on `guided_timer` sets across both `startFromProgram()` and `startBlankWorkout()`.
  - Auto-started Step 1's epoch countdown (`targetEndMs`) inside `createInitialDraft()` for `guided_timer` sessions.
  - Added immediate-persisting actions: `pauseGuidedTimer()`, `resumeGuidedTimer()`, `advanceGuidedStep()` (marks current movement complete, flows `WORK → REST → Next WORK`, skips `REST` when `restSec === 0` or on the final step, returns `true` on completion), and `prevGuidedStep()` (restarts current work phase from `REST` or steps back to previous movement).
- **Guided Timer Screen (`src/app/workout/timer.tsx`):**
  - Top bar with Minimize (draft flush), routine title, elapsed clock (`formatClockSec`), `Step X of Y`, `Finish` button, and a segmented step progress bar.
  - Center stage with phase badge (`ACTIVE HOLD / WORK` or `REST & TRANSITION`), `216dp` `react-native-svg` circular countdown ring colored by Pillar accent or Electric Lime, monospace `MM:SS` readout (`PAUSED` indicator when paused), 2-line clamped movement title, and breathing/form cue.
  - Bottom-40% ergonomic dock with `Up Next` preview card and `Previous / Pause–Resume / Skip` controls (`78dp` primary lime button), safe-area padding, `250ms` foreground tick + `AppState` resync, `keepAwake`, `3–2–1` `playCountdownTick` pips, transition `playCueChime` + haptics, background `'guided'` OS alert scheduling via primitive deps, expired-phase clean pause at `00:00`, and `completionPromptedRef` double-save protection.
- **Verification Summary:** Passed `tsc`, `lint`, `expo-doctor` (20/20), 6/6 Node state-machine tests (including Stage 4 catch fixing `startBlankWorkout`'s `workSec ?? 45` fallback), and live `emulator-5554` verification (`10-Min Desk & Neck Reset` → auto-start violet ring `00:44` → `Pause` `00:10` → `REST` lime ring `00:09` with real `RTC_WAKEUP` alarm → final-step save `Workout Complete (2m)` → Home updated to `3/7 Days`, `Mobility (1) • 2m`, and rotated suggestion to `Beginner 5K Walk-Run Interval`).

### Step `4.3` — Engine C Player (Session Logger)
- **Session Logger Screen (`src/app/workout/session.tsx`):**
  - Top bar with Minimize (draft flush), session title, category/pillar badge, and `Save` action pill.
  - Reuses `SegmentedControl` to switch between **`Live Stopwatch`** (default, auto-running from `00:00` with `timerService` zero-drift epoch math, Start/Pause/Reset, Lap recording with split & total times, `keepAwake` active only while running) and **`Log Past Session`** (`Minutes` + optional `Seconds` manual duration entry normalizing `>= 60s` on blur).
  - Optional Distance input honoring `settings.distanceUnit` (`km`/`mi`) via `toCanonicalMeters`/`toDisplayDistance`, live pace readout (`min/km` or `min/mi`), toggleable Perceived Effort pills (`Easy`/`Moderate`/`Hard`), debounced multiline Notes, Android-safe `KeyboardAvoidingView`, and sticky bottom `56dp` `Finish & Save Session` CTA.
- **Store Save Hardening (`src/store/workoutStore.ts`):**
  - Skips saving placeholder `set_logs` (`sets: []`) for `session_log` sessions and preserves live stopwatch splits by appending a formatted `Laps:` block onto saved `notes` cleanly.
- **Verification Summary:** Passed `tsc`, `lint`, `expo-doctor` (20/20), 2/2 Node save/lap tests (empty `sets[]`, non-duplicated `Laps:` block on retry, manual duration ignoring stale live laps), and live `emulator-5554` verification (`30-Min Zone 2 Cardio Session` → `Laps (2)` → `Log Past Session` carrying over `01:31` → `25:00` + `5 km` showing live **`5:00 / km`** pace → `Session Saved (25m • 5 km)` → Home updated to `4 • 43m`, `Cardio (1) • 25m`, and rotated suggestion to `25-Min Agility & Footwork Drills`).

### Step `4.4` — Quick Log Hub, Custom Template Builder & Summary
- **Workout Summary Screen (`src/app/workout/summary.tsx`, `src/store/workoutStore.ts`):**
  - Added `lastCompletedSummary` & `clearLastCompletedSummary()` to `workoutStore` so all 3 workout players (`strength.tsx`, `timer.tsx`, `session.tsx`) navigate via `router.replace('/workout/summary')` instead of native `Alert` dialogs.
  - Displays hero check badge, category pill, Duration + Sets/Steps/Distance/Effort cards, PR highlights card (when new PRs are earned), live updated Weekly Goal (`X/Y Days`) + Mon–Sun dots, and `Done — Back to Home` button.
- **Custom Template Builder (`src/app/builder.tsx`):**
  - Creates offline reusable routines via `createCustomProgram()` across all 9 categories and 3 engines (`Sets & Reps`, `Timer`, `Session`).
  - Reuses `ExercisePickerModal` to add movements, supports reordering (`↑`/`↓`), deletion, focus-buffered `BuilderNumInput` fields (`Sets / Reps / Rest` or `Work / Rest`), auto-estimated duration, and routes straight into Program Preview on save.
- **Quick Log Hub (`src/app/(tabs)/log.tsx`, `src/app/workout/strength.tsx`):**
  - Focus-synced Resume banner with corrupted-draft recovery alert, `Empty Strength Workout` launcher (showing `Add First Exercise` CTA in Engine A when `0` sets exist), `Guided Timer Flows` link to Activities, quick `Cardio` / `Running` / `Sports` Engine C pills, and `Create Custom Template` card (with replace-draft guards).
- **Verification Summary:** Passed `tsc`, `lint`, `expo-doctor` (20/20), and full live `emulator-5554` verification (`Log` Hub → `New Custom Template` `"Quick Test Push"` adding `Bodyweight Squat`, editing `10` → `12` reps with zero snap-back, saving & opening Program Preview `3 × 12 reps • 60s rest`, then deleting test template → `Empty Strength Workout` showing **`+ Add First Exercise`** → `Log` Resume banner → quick `Sports` `15m Moderate` session → **`Workout Summary`** showing `15m`, `Moderate`, `3/7 Days` `F S S` dots → Home showing **all 4 pillars active** `5 • 58m`).

### Step `5.1` — Progress Tab
- **Personal Records Repository Queries (`src/db/sessionRepo.ts`):**
  - Added `PersonalRecordItem`, `listPersonalRecords(limit = 12)`, and `getPersonalRecordCount()` joining `set_logs` (`sl.is_pr = 1`) with completed `workout_sessions` (`ws.is_completed = 1`) so all-time PR counts stay exact even beyond the 20-card strip.
- **Progress Screen (`src/app/(tabs)/progress.tsx`):**
  - Focus-synced SQLite loader (`listSessions()` uncapped + `listPersonalRecords(20)` + `getPersonalRecordCount()`) with loading and retry states.
  - **Weekly Streak Card:** Zero-guilt streak badge (`X Weeks`), `{active}/{goal} days this week`, and Mon–Sun Electric Lime completion boxes.
  - **2×2 All-Time Stats Grid:** Total `Workouts`, `Active Time`, `Distance` (`formatDistance` always includes `km`/`mi`), and `Records`.
  - **Monthly Pillar-Dot Calendar:** Prev/Next month controls (clearing `selectedDateKey` when switching months), 7-column Mon–Sun grid, up to 4 colored pillar dots per active day, legend, and tap-to-filter integration with the session list below (plus `Clear` pill).
  - **PR Strip & Recent Sessions:** Horizontal scrollable PR trophy cards and chronological tappable workout rows (ready to route into `/session/[id]` in Step `5.2`).
- **Verification Summary:** Passed `tsc`, `lint`, `expo-doctor` (20/20), and live `emulator-5554` verification (`0/7 days` new week streak, **`5`** Workouts / **`58m`** Active Time / **`5 km`** Distance / **`1`** Record, December 2026 pillar dots on `18` / `19` / `20`, PR card `Dec 19 • Bulgarian Split Squat 15 kg × 10`, tapping `20` filtered to exact 3 `Sun, Dec 20` sessions with `Clear` pill, and switching to November 2026 cleared the filter automatically).

### Step `5.2` — Past Session Detail / Edit / Delete
- **Session Detail Screen (`src/app/session/[id].tsx`):**
  - Displays category/pillar badge, PR count badge, title, formatted date & time, engine tag, Duration, Distance + Pace (`min/km` or `min/mi`), and Perceived Effort.
  - Groups consecutive logged sets by exercise (preserving repeated non-adjacent HIIT/cardio steps): Engine A renders `SET | WEIGHT | REPS | STATUS` (with `BW` fallback, timed-hold display, & glowing `PR` trophy chips), Engine B renders completed movements with hold durations, and Engine C notes preserve saved `Laps:` splits cleanly.
  - Toggleable **Edit Mode** updates Title, Duration (min), Distance (`km`/`mi`), Perceived Effort (`Easy`/`Moderate`/`Hard`), and Notes via `updateSessionDetails()` (preserving untouched exact durations/distances) while keeping historical set rows read-only to protect PR history.
  - Destructive **Delete Session** button with confirmation dialog calls `deleteSession()` (cascading cleanly to `set_logs` via `ON DELETE CASCADE`).
- **Progress Tab Integration (`src/app/(tabs)/progress.tsx`):**
  - Wired both **Recent Sessions** rows and **Personal Records** trophy cards to `/session/[id]`.
- **Verification Summary:** Passed `tsc`, `lint`, `expo-doctor` (20/20), and live `emulator-5554` verification across all 3 engines (PR card opened Engine A `10-Min Bodyweight Express` showing `1 PR` badge & `Bulgarian Split Squat 15 kg × 10 PR`; Cardio `30-Min Zone 2 Cardio Session` showed `25m • 5 km • 5:00 / km`, edited live to `Moderate` + `Easy morning pace`, verified `Delete Workout Session?` confirmation dialog & Cancel; Engine B `10-Min Desk & Neck Reset` showed `00:45`, `01:00`, `00:45` completed holds).

### Step `5.3` — Local JSON Export & Import Backup
- **Backup & Restore Service (`src/services/backupService.ts`):**
  - Exports versioned JSON (`app: "pulsebalance"`, `schemaVersion: 1`) containing `userSettings`, custom `exercises`, custom `programs` + `programItems`, all `workoutSessions`, and all `setLogs` using SDK 58 `expo-file-system` (`File`, `Paths.cache`) and `expo-sharing`.
  - Pure `parseBackupPayload()` validator verifies JSON syntax, app marker, schema version, strict array types (`requireOptionalArray`), valid enums (`category_9`, `pillar_4`, `engine_type`, `difficulty`), and clamps all numeric values to non-negative safe bounds.
  - `restoreBackupMerge()` uses `withExclusiveTransactionAsync` + `INSERT OR IGNORE` in FK parent → child order (nulling missing optional references safely and skipping orphaned `program_items`/`set_logs` so restore never fails or overwrites existing workouts).
- **Settings UI & Live Context Refresh (`src/context/settings-context.tsx`, `src/app/settings.tsx`):**
  - Added `refreshSettings()` to `SettingsContext` (respecting the serialized save queue).
  - Replaced the `"Soon"` badge in Settings with live **`Export JSON`** and **`Restore`** buttons, busy spinners, and a confirmation alert listing backup workout/set/template/exercise counts before merging.
- **Verification Summary:** Passed `tsc`, `lint`, `expo-doctor` (20/20), 3/3 Node tests (bad JSON/app/version/non-array rejection, enum sanitization + negative clamping + favorite filter, atomic FK-safe merge nulling missing refs & skipping orphans), and live `emulator-5554` verification (Settings `Data & Setup` card → `Export JSON` opened Android Share Sheet with **`pulsebalance-backup-2026-12-21.json`** → `Restore` opened Android Document Picker cleanly).

### Step `6.1` — Unit Tests for Domain Logic
- **Zero-Dependency Test Runner (`scripts/run-tests.cjs`, `package.json`, `.gitignore`):**
  - Uses Node 22's built-in `node:test` + `node:assert/strict` with existing `typescript` (`tsc` compiles target modules to `.test-dist/` and cleans up automatically in `finally`).
  - Zero extra packages installed — preserves Expo SDK 58 compatibility and `expo-doctor` `20/20`.
- **6 Permanent Test Suites (`__tests__/` — `28/28` passing):**
  - `unitConverter.test.cjs` (5) • `streakService.test.cjs` (6 incl. DST) • `suggestionEngine.test.cjs` (6) • `sessionRepoPr.test.cjs` (5) • `timerService.test.cjs` (3) • `backupService.test.cjs` (3), with `after()` `Module._load` cleanup in mocked suites.

### Step `6.2` — Real-Device / Emulator Field & Edge-Case Audit
- **Light Mode Pastel Pillar Palette (`src/constants/theme.ts`, `src/hooks/use-theme.ts`):**
  - Added `PillarPalette` & `PillarsLight` with soft high-contrast pastel containers/foregrounds and `usePillarColors()` hook (leaving `Pillars` intact for OLED Dark).
  - Wired `usePillarColors()` across all 10 screens (`index.tsx`, `activities.tsx`, `log.tsx`, `progress.tsx` incl. calendar dots/legend, `builder.tsx`, `program/[id].tsx`, `session/[id].tsx`, `workout/timer.tsx`, `workout/session.tsx`, `workout/summary.tsx`).
- **`360dp` Layout, Contrast & IME Polish:**
  - Fixed `1 Routine` vs `Routines` singular/plural pill in `src/app/(tabs)/activities.tsx` and tightened subtitles (`9 categories • Offline library`, `{todayLabel} • Offline`) to 1 line at `360dp`.
  - Updated `Default Rest Timer` chips (`30s`–`180s`) in `src/app/settings.tsx` to a single balanced `nowrap` row.
  - Added `paddingHorizontal: 8` + `numberOfLines={1}` + `adjustsFontSizeToFit` (`minimumFontScale={0.85}`) in `src/components/ui/segmented-control.tsx` so `"Sets & Reps"` fits cleanly; shortened Builder description placeholder to `"Short focus or goal"`.
  - Fixed Light Mode `Up Next` duration contrast in `src/app/workout/timer.tsx` (`pillar.onContainer`), added `paddingHorizontal: 8` on Engine A/B header titles, `+6dp` Engine B bottom dock padding, `paddingHorizontal: 8` on Engine A `setRow`, and 2-line titles on Progress `Recent Sessions`.
  - Hidden sticky bottom action bars in `src/app/builder.tsx` and `src/app/workout/strength.tsx` while the soft keyboard is visible (`Keyboard.addListener`), maximizing scroll space on compact phones.
- **Verification Summary:** Passed `npm test` (`28/28`, `265.7ms`), `npx tsc --noEmit` (0), `npm run lint` (0 errors, 0 warnings), `npx expo-doctor` (`20/20`), and live post-fix `emulator-5554` checks across `360dp` Dark, Light Mode, Engine A/B with keyboard, and expired-timer clean `00:00 PAUSED` recovery; restored `OLED Dark` & `1080×2400`/`420` dpi cleanly. Physical-device audible chimes, haptics, and hardware screen-lock remain for testing on the user's real Android phone.
- **Launch & Resume Wiring (`src/app/program/[id].tsx`, `src/app/(tabs)/index.tsx`):**
  - Wired all `session_log` programs (Cardio, Running, Sports) to `/workout/session` with replace-draft confirmation, and routed saved `session_log` drafts from Home's Recovery Banner straight back to Engine C.
- **Launch & Resume Wiring (`src/app/program/[id].tsx`, `src/app/(tabs)/index.tsx`):**
  - Generalized `launchProgramWorkout()` in Program Preview to open `/workout/timer` for `guided_timer` routines (keeping the existing-draft replace warning).
  - Wired Home's Recovery Banner `Resume` button to reopen `/workout/timer` for saved `guided_timer` drafts.

### Step `7.1` — Quick Polish & Safety Net
- **Home & Suggestion Wording Clarity (`src/app/(tabs)/index.tsx`, `src/services/suggestionEngine.ts`):**
  - Updated Balance card title to **`This Week (Mon–Sun)`** and suggestion reason copy to explicit **`in the last 7 days`** (covered in `__tests__/suggestionEngine.test.cjs`).
- **Backup Safety Net (`app.json`, `src/db/client.ts`, `src/db/settingsRepo.ts`, `src/types/workout.ts`, `src/app/settings.tsx`, `src/app/(tabs)/progress.tsx`):**
  - Set `"android.allowBackup": true` explicitly in `app.json` (to be disclosed honestly in Play Data Safety during Step `8.2`).
  - Added idempotent SQLite **migration `v2`** (`PRAGMA table_info` check + `ALTER TABLE user_settings ADD COLUMN last_backup_at INTEGER`).
  - Tracked `nowMs` in state inside `settings.tsx` (React Compiler purity), persisted `lastBackupAt` after successful `Export JSON`, displayed `Not backed up yet` / `Last backed up: ...` inside *Data & Setup*, and added a dismissible **`Keep your history safe`** backup reminder banner on Progress (`>= 5` workouts and never backed up or `>= 30` days old).
- **Reusable Themed `<ConfirmModal />` (`src/components/ui/confirm-modal.tsx`):**
  - Built 1- or 2-button OLED Dark / Light modal with high-contrast `#DC2626`/`#FFFFFF` destructive button styling, backdrop tap & Android Back dismiss, replacing core confirmation `Alert.alert` flows across 8 screens (`index.tsx`, `log.tsx`, `program/[id].tsx`, `session/[id].tsx`, `settings.tsx`, `workout/strength.tsx`, `workout/timer.tsx`, `workout/session.tsx`).
- **Verification Summary:** Passed `npm test` (`29/29`), `npx tsc --noEmit` (0), `npm run lint` (0 errors, 0 warnings), `npx expo-doctor` (`20/20`), and live `emulator-5554` verification (DB `v2` upgrade, Home wording, Settings single `Not backed up yet`, Progress reminder card + `Later` dismiss, OLED `<ConfirmModal />` `Discard`).

### Step `7.2` — Edit Past Sets & PR Recalculation
- **Pure PR Timeline Recalculator & Transactional Save (`src/db/sessionRepo.ts`):**
  - Added pure helper `computePrFlagsForExerciseTimeline()` replaying completed sessions chronologically (`started_at ASC, session_id ASC`) using `selectBestPrSetForExercise()`.
  - Added `updateSessionAndSets()` updating session metadata + modified `set_logs` (`weight_kg`, `reps`, `is_completed`) and atomically recomputing `is_pr` across all completed sessions for affected exercises (plus clearing `is_pr = 0` when unchecking orphaned `exercise_id = null` sets).
  - Updated `deleteSession()` to recompute PRs for affected exercises, and aligned `saveSession()` prior-best queries with `duration_sec` / `(reps > 0 || dur > 0)` parity.
- **Inline Set Editing UI (`src/app/session/[id].tsx`):**
  - Added `Edit Logged Sets` inside Edit Mode for Engine A (`set_rep`) sessions with inline `WEIGHT` (`kg`/`lbs`, drift-free change tracking, blank = `BW`), `REPS` (or read-only timed holds), and tappable `Done`/`Open` `STATUS` pills.
- **Verification Summary:** Passed `npm test` (`32/32`, incl. 3 new timeline PR tests in `__tests__/sessionRepoPr.test.cjs`), `npx tsc --noEmit` (0), `npm run lint` (0 errors, 0 warnings), `npx expo-doctor` (`20/20`), and live cross-session verification on `emulator-5554` (`Plank Shoulder Taps` `12 → 16` reps → `🏆 PR` badge & Progress `Records: 1`).

### Step `7.3` — Lightweight SVG Progress Charts
- **Pure Chart Data Service (`src/services/chartService.ts`):**
  - `buildWeeklyMinutesSeries(sessions, 8, nowMs)` aggregates completed sessions into 8 DST-safe Monday–Sunday buckets reusing `getMondayStartDate` / `toLocalDateKey`.
  - `buildExerciseTrendSeries(rows)` aggregates completed sets into one best point per session, auto-picking `weight` when any set has `weightKg > 0` or `reps` for bodyweight movements, ignoring incomplete / 0-rep fake sets.
- **SQLite Queries & Responsive SVG Charts (`src/db/sessionRepo.ts`, `src/components/progress/progress-charts.tsx`, `src/app/(tabs)/progress.tsx`):**
  - Added `listTrackedStrengthExercises()` and `getExerciseHistorySets()` and tagged `exerciseHistoryState` by `exerciseId` to eliminate stale flashes when switching pills.
  - Built `WeeklyMinutesBarChart` (8 bars, single-bar `isSelected` highlight, tap overlay readout) and `ExerciseTrendLineChart` (scrollable exercise pills, `Best` pill, translucent area + polyline + dot markers, single-session hint) placed between the 2×2 Stats Grid and Monthly Calendar.
- **Verification Summary:** Passed `npm test` (`35/35`, incl. 3 new tests in `__tests__/chartService.test.cjs`), `npx tsc --noEmit` (0), `npm run lint` (0 errors, 0 warnings), and live Light + OLED Dark checks on `emulator-5554` (`Plank Shoulder Taps` `12 → 16 reps`, `Bodyweight Squat` `Best 15 kg`, bar tap `Now`). Noted 7 upstream SDK 58 patch bumps (`expo-doctor` `19/20`) deferred to Step `8.1`.
