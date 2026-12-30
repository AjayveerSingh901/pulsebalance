# PulseBalance — Google Play Console Submission & Data Safety Worksheet

> **App Package:** `com.pulsebalance.app`  
> **Version:** `1.0.0` (`versionCode: 1`)  
> **Contact Email:** `pulsebalance.in@gmail.com`  
> **Privacy Policy URL (after enabling GitHub Pages):**  
> `https://ajayveersingh901.github.io/pulsebalance/privacy.html`

---

## 1. Enable Free GitHub Pages Hosting (One-Time, 1 Minute)

1. Open your GitHub repository: `https://github.com/AjayveerSingh901/pulsebalance`
2. Go to **Settings → Pages** (left sidebar).
3. Under **Build and deployment**:
   - **Source:** `Deploy from a branch`
   - **Branch:** `master` → folder **`/docs`**
   - Click **Save**.
4. Wait ~1–2 minutes, then verify both live HTTPS URLs open cleanly:
   - `https://ajayveersingh901.github.io/pulsebalance/`
   - `https://ajayveersingh901.github.io/pulsebalance/privacy.html`

*(Note: Using `/docs` plural keeps your internal planning files in `/doc` singular completely unexposed.)*

---

## 2. Google Play Data Safety Form (Exact Answers)

| Play Console Question | Exact Answer | Notes |
| :--- | :--- | :--- |
| Does your app collect or share any of the required user data types? | **No** | PulseBalance has zero developer servers, accounts, analytics, or ads. All workouts and optional local profile details (name, gender, DOB, height, current/target weight, diet preference) stay strictly locally in SQLite on the user's device. |
| Is all data encrypted in transit? | **N/A** (no data transmitted to developer) | Zero network calls for user data. |
| Do you provide a way for users to request that their data is deleted? | **N/A** (no developer-collected data) | Privacy Policy explicitly tells users how to erase local data via Clear Storage or uninstall. |
| OS-managed Backup Disclosure (`android.allowBackup: true`) | Disclosed in **Privacy Policy Section 3** | Android's OS-managed Auto Backup is controlled by the user's Google account, not by the developer. Play Console does *not* treat OS-managed Auto Backup as developer data collection, and disclosing it openly keeps the listing 100% transparent. |

---

## 3. App Content Declarations

| Section | Exact Answer |
| :--- | :--- |
| **Privacy Policy** | `https://ajayveersingh901.github.io/pulsebalance/privacy.html` |
| **Ads** | **No**, my app does not contain ads. |
| **App Access** | **All functionality is available without special access** (no login or account required). |
| **Content Rating (IARC)** | Category: *Reference, News, or Educational* / *Utility, Productivity, Communication, or Other* — **No** violence, sexual content, profanity, gambling, drugs, or user-generated sharing. Expected rating: **Everyone (E)**. |
| **Target Audience** | **18 and over** *(or **13+** — avoid selecting under-13 so you don't trigger Families Policy requirements).* |
| **News App** | **No** |
| **COVID-19 Contact Tracing** | **No** |
| **Health Apps Declaration** | Select **Activity and Fitness** only (general workout tracking & exercise logging; no medical advice, diagnosis, or disease tracking). |
| **Data Safety** | **No data collected / No data shared** (see Section 2). |
| **Advertising ID** | **No** |
| **Government Apps** | **No** |
| **Financial Features** | **No** |

---

## 4. `SCHEDULE_EXACT_ALARM` Permission Justification

If Google Play Console asks why your app declares `android.permission.SCHEDULE_EXACT_ALARM`, copy and paste this explanation:

> *PulseBalance is a workout and interval training app. Users optionally enable "Exact Lock-Screen Timers" in Settings so rest countdowns and guided exercise interval alerts fire precisely at 00:00 when the device screen is locked during a workout. The app does not use `USE_EXACT_ALARM` and falls back gracefully to standard notifications if the user does not grant exact alarm permission.*

*(Also note: `RECORD_AUDIO`, `FOREGROUND_SERVICE`, and `FOREGROUND_SERVICE_MEDIA_PLAYBACK` are explicitly blocked via `android.blockedPermissions` in `app.json`.)*

---

## 5. Store Listing Draft (Ready to Copy-Paste)

- **App Name** *(12 / 30 chars)*:  
  `PulseBalance`

- **Short Description** *(77 / 80 chars)*:  
  `Free offline workout tracker for gym, cardio, yoga & sports. No ads or login.`

- **Full Description** *(under 4,000 chars)*:

```text
PulseBalance is a 100% free, ad-free, offline-first workout tracker designed to keep your training simple, balanced, and private.

No accounts. No subscriptions. No ads. Open the app and start moving in seconds — even with zero internet connection.

ALL 4 FITNESS PILLARS IN ONE APP
• Strength — Gym, barbell, dumbbell, kettlebell & bodyweight workouts
• Cardio — HIIT, steady-state cardio, walking & running
• Mobility — Guided yoga, stretching & spine/hip recovery flows
• Sports — Match play, agility & footwork sessions

3 PURPOSE-BUILT WORKOUT ENGINES
• Set & Rep Tracker (Engine A): Log weights (kg/lbs), reps, warm-up sets (W), exercise notes, previous-session hints, automatic PR detection, and exact lock-screen rest timers.
• Guided Timer (Engine B): Large circular countdown ring with audio chimes, 3-2-1 beeps, haptics, pause/resume/skip, and "Up Next" cues.
• Session Logger (Engine C): Live stopwatch with lap splits, manual past-session entry, distance (km/mi), live pace calculation, effort pills, and notes.

ZERO-GUILT PROGRESS & SMART SUGGESTIONS
• Weekly Frequency Streak (Mon-Sun): Stay consistent without losing motivation over a single rest day.
• Smart Offline Suggestions: Pick your time (10m / 25m / 45m) and energy (High / Normal / Tired) to balance your weakest pillar.
• Honest Progress Charts: 8-week Active Minutes bar chart, per-exercise strength/rep trend chart, monthly pillar-dot calendar, and cross-session PR recalculation when you edit past sets.

YOUR LIBRARY, YOUR WAY
• 84 starter exercises & 28 guided routines across 9 categories
• Create custom exercises and reusable templates
• Repeat any past workout in one tap or save it as a template
• OLED Dark & Light themes

PRIVATE & 100% YOURS
• All data stays locally on your device
• Export & restore your full history anytime via local JSON backup
• Zero tracking, zero analytics, zero ads

Support: pulsebalance.in@gmail.com
```

- **App Category:** `Health & Fitness`
- **Tags (choose up to 5):** `Fitness`, `Workout`, `Gym`, `Yoga`, `Exercise`
- **Developer Contact Email:** `pulsebalance.in@gmail.com`
- **Website (optional):** `https://ajayveersingh901.github.io/pulsebalance/`

---

## 6. Store Listing Graphics Checklist (for Step `8.6`)

- [x] **App Icon:** `512 × 512` PNG (32-bit, no alpha transparency — `store-assets/icon-512.png`)
- [x] **Feature Graphic:** `1024 × 500` PNG (`store-assets/feature-graphic.png` — OLED `#0F1115` Option A + PulseBalance lime emblem + tagline)
- [x] **Phone Screenshots (6 designed Option A slides, `1080 × 1920`, in `store-assets/slides/`):**
  1. `01-hero.png` — Home Dashboard (Weekly Balance + Suggested Routine)
  2. `02-library.png` — Activities Library (`28 Routines` / `84 Exercises`)
  3. `03-strength.png` — Engine A Set & Rep Tracker (`W` warm-up badge + Rest Timer)
  4. `04-timer.png` — Engine B Guided Timer Ring
  5. `05-progress.png` — Progress Tab (8-week Bar Chart + Exercise Trend Line Chart)
  6. `06-privacy.png` — Settings, Privacy & Offline Backup
  *(Spotless Android Demo Mode `9:00` captures saved in `store-assets/raw/`.)*
