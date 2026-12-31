<div align="center">

<img src="./docs/images/icon-192.png" alt="PulseBalance icon" width="88" height="88" />

# PulseBalance

**100% Free • Ad-Free • Offline-First Workout Tracker**

Track gym, strength, bodyweight, cardio, running, yoga, stretching, and sports in one calm OLED app — with zero accounts, zero subscriptions, and zero tracking.

[![Download v1.0.0 APK](https://img.shields.io/badge/Download-Android%20APK%20v1.0.0-C8F550?style=for-the-badge&labelColor=0F1115)](https://github.com/AjayveerSingh901/pulsebalance/releases/tag/v1.0.0)
[![Live Landing Page](https://img.shields.io/badge/Website-GitHub%20Pages-1A1E26?style=for-the-badge&labelColor=0F1115)](https://ajayveersingh901.github.io/pulsebalance/)
[![Privacy Policy](https://img.shields.io/badge/Privacy-No%20Data%20Collected-38BDF8?style=for-the-badge&labelColor=0F1115)](https://ajayveersingh901.github.io/pulsebalance/privacy.html)

</div>

<p align="center">
  <img src="./docs/images/feature-graphic.jpg" alt="PulseBalance — Free, Ad-Free, Offline-First" width="100%" />
</p>

---

## Screenshots

| Home | Activities | Strength | Guided Timer | Form Diagrams | Progress | Style & Privacy |
| :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| <img src="./docs/images/01-hero.jpg" width="120" /> | <img src="./docs/images/02-library.jpg" width="120" /> | <img src="./docs/images/03-strength.jpg" width="120" /> | <img src="./docs/images/04-timer.jpg" width="120" /> | <img src="./docs/images/07-diagrams.jpg" width="120" /> | <img src="./docs/images/05-progress.jpg" width="120" /> | <img src="./docs/images/06-privacy.jpg" width="120" /> |

---

## Download (Android `v1.0.0`)

- **Direct APK:** [`PulseBalance-v1.0.0.apk`](https://github.com/AjayveerSingh901/pulsebalance/releases/download/v1.0.0/PulseBalance-v1.0.0.apk) *(via [GitHub Releases](https://github.com/AjayveerSingh901/pulsebalance/releases/tag/v1.0.0))*
- **Landing Page & Install Guide:** <https://ajayveersingh901.github.io/pulsebalance/>
- **Google Play Store:** Coming soon (*Step `8.6`*)

> **Switching to Google Play later?** Export your workout history via **Settings → Export JSON**, uninstall this APK, install from Google Play once live, and tap **Settings → Restore** to keep every session and PR.

---

## Highlights

- **4 Balanced Fitness Pillars:** Strength, Cardio, Mobility, and Sports across 9 categories
- **3 Purpose-Built Workout Engines:**
  - **Engine A (Set & Rep Tracker):** Weights (`kg`/`lbs`), reps, warm-up tags (`W`), per-exercise notes, `PREV` hints, automatic PR detection, crash recovery, tap-to-zoom form diagrams, and exact lock-screen rest timers
  - **Engine B (Guided Timer):** Circular SVG countdown ring, offline form diagrams, 3-2-1 audio ticks, chimes, haptics, pause/resume/skip, and *Up Next* cues — tuned to exact routine durations
  - **Engine C (Session Logger):** Live stopwatch with lap splits, manual past-session entry, distance (`km`/`mi`), live pace, and perceived effort pills
- **488 Offline Exercise Diagrams:** Every starter exercise (`244` total) includes crisp **Male & Female** OLED two-pose form diagrams bundled offline (`7.71 MB` total) — switch anytime in **Settings** or **Onboarding** with a live side-by-side preview
- **8 Body-Area Collections & Custom Builder:** `244` exercises across **Abs & Core**, **Butt & Legs**, **Arms**, **Chest**, **Back**, **Neck & Shoulder**, **Stretching**, and **Office & Desk**, `36` guided starter routines, visual Exercise Picker with thumbnails, custom exercises, full **Edit Custom Routine** & **Edit Copy**, one-tap **Repeat Workout**, and **Save as Template**
- **Zero-Guilt Progress & Charts:** Mon–Sun weekly frequency streak, offline smart suggestions (`10m`/`25m`/`45m` × `High`/`Normal`/`Tired`), 8-week Active Minutes SVG bar chart, per-exercise strength/rep trend line chart, and cross-session PR recalculation when editing past sets
- **Privacy First:** Local SQLite database, manual JSON export/restore, zero ads, zero analytics, zero accounts — **OLED Dark** & **Light** themes

---

## Tech Stack

- **Framework:** React Native + Expo SDK 58 + Expo Router + TypeScript
- **Storage & State:** `expo-sqlite` (`WAL` mode, versioned `PRAGMA user_version` migrations) + Zustand
- **Timers & Hardware:** Epoch-based zero-drift math, `expo-notifications` (`delivery: 'alarmClock'` on Android), `expo-audio`, `expo-haptics`, `expo-keep-awake`
- **Charts & UI:** `react-native-svg`, `lucide-react-native`, OLED Charcoal (`#0F1115`) & Electric Lime (`#C8F550`) design system
- **Backups:** `expo-file-system`, `expo-sharing`, `expo-document-picker`
- **Testing:** Built-in zero-dependency `node:test` runner (`npm test` — `53/53` passing)

---

## Local Development

```bash
npm install
npx expo start --android --port 8081
```

Run checks & unit tests:

```bash
npm test
npx tsc --noEmit
npm run lint
npx expo-doctor
```

---

## Roadmap Status

- **Phases 0–7:** Complete (Core app, 3 workout engines, SQLite `v5`, SVG charts, warm-up sets, Repeat Workout, `168` offline diagrams, full audit hardening)
- **Step `8.1`:** Custom brand icons, exact lock-screen alarms & real-phone Preview APK ✅
- **Step `8.2`:** Privacy Policy site, Play Data Safety guide & Settings `Support & Legal` ✅
- **Step `8.3`:** Free `v1.0.0` APK pre-launch via GitHub Releases *(verified on real Android phone)* ✅
- **Step `8.4`:** Optional local Profile & Goals (`DB v6`, zero BMI) ✅
- **Step `8.5`:** `244` exercises, `488` offline diagrams, `8` Collections, `36` routines, Edit Custom Routine (`DB v7`) & full audit fixes *(code & QA complete; APK refresh next)* ✅
- **Step `8.6`:** Google Play Store `.aab` build & release *(upcoming)*
- **Step `8.7`:** Apple App Store (iOS) launch *(optional future)*

See [doc/PROJECT_STATUS.md](./doc/PROJECT_STATUS.md) for full details.

---

## Support & Feedback

Found a bug or have an idea for `v1.1`? Email **[pulsebalance.in@gmail.com](mailto:pulsebalance.in@gmail.com)** (or tap **Settings → Send Feedback** inside the app).
