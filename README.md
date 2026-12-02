<p align="center">
  <img src="docs/banner.png" alt="Spotter: your private gym coach" width="100%">
</p>

<p align="center">
  <a href="https://github.com/Beemo12/Spotter/releases/latest"><b>⬇ Download for Android</b></a>
  &nbsp;|&nbsp;
  <a href="https://beemo12.github.io/Spotter/"><b>▶ Try it in your browser</b></a>
</p>

<p align="center">
  <img alt="Android" src="https://img.shields.io/badge/Android-7.0%2B-3DDC84?logo=android&logoColor=white">
  <img alt="No frameworks" src="https://img.shields.io/badge/framework-none-D7FF3E">
  <img alt="Works offline" src="https://img.shields.io/badge/works-offline-1D7F47">
  <img alt="License" src="https://img.shields.io/badge/license-all%20rights%20reserved-lightgrey">
</p>

# Spotter

A gym coach for your phone. Spotter plans your week, tells you exactly how much to lift on every set, times your rest, and keeps every muscle in the right range of sets. It runs completely offline with **no account and no ads**: everything is saved on your phone.

I built it because every gym app I tried was either a blank logbook or wanted a subscription and an account. I wanted something that tells me what to do at the gym, explains why, and fits the machines at my own gym.

## Screenshots

| Today | Focus mode | Your week | Your split |
|:-:|:-:|:-:|:-:|
| <img src="docs/screenshots/today.png" width="200"> | <img src="docs/screenshots/focus-mode.png" width="200"> | <img src="docs/screenshots/plan.png" width="200"> | <img src="docs/screenshots/split.png" width="200"> |
| **Muscle map** | **Progress** | **Look and feel** | **Light mode** |
| <img src="docs/screenshots/profile.png" width="200"> | <img src="docs/screenshots/progress.png" width="200"> | <img src="docs/screenshots/look.png" width="200"> | <img src="docs/screenshots/today-light.png" width="200"> |

## What's new in 3.2
- **Find your best split:** a short story with questions about you, then a plain-words explanation of the split that fits you best.
- **Knows when you're at the gym** (Android): a nudge when you arrive, the right gym's equipment, and a reminder to finish when you leave. Off by default, locations stay on your phone.
- **Smarter sets:** minimums first, room on once-a-week leg days, safe "too easy" tweaks, and fixes Spotter has actually tested.
- **Easy comeback:** 2 lighter weeks after a break.

## What's new in 3.1
- **One menu**, top right on every main screen, for settings, your split, your gyms and recaps.
- **Edit past workouts** or log one you did without your phone.
- **Recaps** for every week, month and year, with a yearly heatmap.
- **Recovery** on the muscle map.
- **Rest-pause and pyramid sets**, and optional reps-in-reserve logging.
- **Several gyms**, each with its own equipment.
- **CSV export**, and import from Strong, Hevy and FitNotes.
- **56 new exercises**, like single-arm pushdowns and cable curls, chin-ups, deadlifts, front squats, Nordic curls and more.

## What's new in 3.0
- **A new look:** dark first, a Volt accent, real gym photos, and every button at least 48 px so it's easy to tap mid-set.
- **Make it yours:** accent colour, light or dark, corners, tab order, which cards show on Today, and three styles (Default, Light, Effects).
- **Splits:** 13 known splits (full body, upper/lower, push/pull/legs, Arnold, bro split, Sam Sulek style and more), build your own, or let Spotter pick the best one for your days, goal and priority muscles.
- **Research-based sets:** per muscle part per week, per muscle per workout, and per workout. Nobody gets overworked, and nothing gets left out.
- **Early warnings:** if lifts go down, workouts feel too hard, or sleep drops, Spotter suggests a lighter week.
- **Focus mode:** one exercise at a time, big numbers, tap a finished set to fix it.
- **Muscle map** with 19 muscle parts, front and back, on one Iron to Diamond scale.
- **Your plan, your way:** your own exercises, edits that stay, several plans, supersets and drop sets.
- **kg or lbs**, a **plate calculator**, a machine's own weight, and **Just let me log** mode.

## Features

### Training
- **A plan built around you:** experience, goal, days per week, time per workout, priority muscles and the equipment your gym actually has.
- **Every set progresses on its own** (dynamic double progression). Hit the top of the rep range and that set gets heavier next time.
- **Sets that fit you:** weekly ranges per muscle part from training research (minimum, ideal, maximum), at most 6–8 sets per muscle in one workout, 22 sets on upper days and 18 on leg days, 7 exercises at most. Big lifts first.
- **Rest timer on the lock screen** with a vibration when rest is over.
- **Warm-up, test and drop sets** that never mess up your progress or records.
- **Deload weeks** when lifts stall or red flags show up: lighter weights and half the sets.
<<<<<<< Updated upstream
- **93 exercises** with step-by-step instructions, the science on why each one works, and common mistakes.
=======
- **149 exercises** with step-by-step instructions, the science on why each one works, and common mistakes.
>>>>>>> Stashed changes
- **Body check:** pelvic tilt, rounded shoulders, sensitive knees, lower back or shoulders change your warm-up and swap out exercises that tend to hurt.

### Food and recovery
- **Calorie and macro tracker** with 100+ common foods, saved meals and water.
- **Barcode scanner** for food and pre-workouts, using Open Food Facts.
- **Pre-workout caffeine tracking** that warns above EU safety limits and when caffeine could hurt your sleep.
- **Supplements** with reminders, and **sleep, cardio and body weight** logging.

### Progress
- **Strength ranks** per muscle, compared with standards for your body weight, height, age and sex.
- **Your review** and a **weekly recap** with a score out of 100 and one thing to focus on.
- **Private progress photos** behind a PIN, never in your gallery.
- **Copy for AI:** export your profile in a format an AI understands, to ask for feedback.

### Privacy
- No account, no ads, no tracking, no server.
- Everything is stored on your phone, with automatic daily backups to `Downloads/Spotter`.
- The only time Spotter goes online is to look up a barcode you scan.

## How it works

The app is plain HTML, CSS and vanilla JavaScript, split into about 45 small files in `app/` (no frameworks). `tools/build.py` bundles them into one HTML file. The Android app is a thin native shell that loads it and adds what a web page can't do on its own: notifications, vibration, a barcode scanner and saving files.

```mermaid
flowchart LR
  A[app/ html, css, js] --> B[tools/build.py<br>one HTML file]
  B --> P[tools/platform_patch.py]
  P --> AN[Android<br>Java + WebView]
  P --> WEB[Web app<br>GitHub Pages]
  AN -- window.Android bridge --> N1[Notifications, vibration,<br>backups, barcode lookup]
```

**Progression.** Each exercise has a rep range, like 8–12. Every set gets its own target: if it reached the top of the range, it gets the smallest weight jump your gym allows; otherwise you try to beat its reps.

**Volume.** Each exercise trains a main muscle part (1 set) and helpers (½ set each), the counting method that best predicted growth in the largest meta-regression on volume so far (Pelland et al., 2024). Every part has a weekly minimum, ideal range and maximum. The plan builder fills sets in two fair rounds, keeps every workout under its limits, and never plans above the maximum.

**Splits.** "Let Spotter choose" builds every split that fits your days and scores it: muscles in their ideal range, muscles trained twice a week, priority muscles counting double.

**Strength ranks.** Your best set becomes an estimated one-rep max (Epley), compared with a standard per exercise scaled to body weight to the power 0.67, and adjusted for sex and age.

Read the full technical write-up in **[docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md)**.

## Install

### Android
1. Download **Spotter.apk** from the [Releases](https://github.com/Beemo12/Spotter/releases/latest) page.
2. Open it on your phone and allow installing from your browser or file manager.
3. If Play Protect warns you, tap **More details → Install anyway**. It warns about every app that isn't from the Play Store.

New versions install straight over the old one and keep your data.

### iPhone
The iPhone app isn't updated to 3.0 for now: it's still 2.3. You need a Mac with Xcode and a free Apple ID. See **[ios/README.md](ios/README.md)**.

### Web
Open **[beemo12.github.io/Spotter](https://beemo12.github.io/Spotter/)** in Chrome or Safari and choose **Add to Home Screen**. It works offline. Lock-screen rest alerts and barcode scanning need the Android or iPhone app.

## Build from source

```
Spotter/
├── app/                      The app: index.html, css/, js/ (see app/README.md), img/
├── tools/build.py            Bundles app/ into one HTML file
├── tools/platform_patch.py   Makes the Android and web versions from that file
├── android/                  Android app: Java, manifest, icons, build script
├── ios/                      iPhone app (still 2.3)
├── web/                      Web app manifest, offline service worker, icons
├── docs/                     Banner, screenshots, technical docs
└── .github/workflows/        Automatic Android builds and GitHub Pages
```

### Android
No Gradle or Android Studio needed. On Ubuntu:

```bash
sudo apt install openjdk-17-jdk-headless aapt apksigner zipalign dalvik-exchange android-sdk-platform-23
bash android/build.sh
```

Or with an Android SDK, set `ANDROID_HOME` and run the same script. The APK ends up in `android/build/Spotter.apk`.

To sign with your own key (needed so updates install over the app on your phone):

```bash
export SPOTTER_KEYSTORE=/path/to/spotter-signing-key.jks
export SPOTTER_KEYSTORE_PASSWORD=your-password
bash android/build.sh
```

Without a key, it signs with a throwaway debug key.

### Automatic builds with GitHub Actions
Every push builds the APK. Pushing a tag like `v2.0.1` also creates a Release with the APK attached.

To sign with your real key, add two repository secrets under **Settings → Secrets and variables → Actions**:

| Secret | Value |
|---|---|
| `SPOTTER_KEYSTORE_BASE64` | Output of `base64 -w0 spotter-signing-key.jks` |
| `SPOTTER_KEYSTORE_PASSWORD` | Your keystore password |

> ⚠️ Never commit your `.jks` file. It's in `.gitignore` for that reason. Anyone with your key and password can publish updates that your phone trusts.

### Web on GitHub Pages
Go to **Settings → Pages → Source** and choose **GitHub Actions**. Every push to `main` publishes the web app.

## Built with
- **HTML, CSS and vanilla JavaScript.** No frameworks and no build step for the app itself.
- **Java** and Android's WebView, AlarmManager, notifications and MediaStore.
- **Swift** with WKWebView, AVFoundation (barcode scanner) and UserNotifications.
- **Browser storage:** localStorage for your data, IndexedDB for private photos, a Service Worker for offline use.
- **[ZXing](https://github.com/zxing-js/library)** for reading barcodes and **[Open Food Facts](https://world.openfoodfacts.org)** for product data.
- **Python** and **GitHub Actions** for builds.

## What I learned
- Designing one codebase that runs as a website, an Android app and an iPhone app.
- Connecting JavaScript to native code with a bridge (`window.Android`) on both Android and iOS.
- Building and signing an Android app by hand with `javac`, `d8`/`dx`, `aapt`, `zipalign` and `apksigner`, and why losing a signing key means users have to reinstall.
- Scheduling exact alarms and notifications that still fire when the phone is asleep.
- Turning training science into code: progressive overload, rep ranges, strength standards and allometric scaling.
- Finding patterns in my own data, like how sleep and food affect performance, without overclaiming from too few data points.
- Making an app feel simple: big buttons, one thing per screen, and wording a 12-year-old understands.
- Splitting a 5,000-line single file into small modules with a tiny build script, and a DOM-diffing renderer so screens update without flicker.
- Turning sports science papers into rules a plan generator can follow, and testing every split against them.

## Roadmap
- [ ] iPhone app on 3.0
- [ ] Exercise pictures for the most common exercises
- [ ] Dutch translation
- [ ] Play Store release

## Disclaimer
Spotter gives general fitness information, not medical advice. If something hurts, stop and see a doctor or physiotherapist. Caffeine amounts come from product labels and can differ between countries. Spotter isn't affiliated with any gym chain or supplement brand.

## License
All rights reserved. You can read the code and use the official app, but you may not copy, change, republish or sell it without permission. See [LICENSE](LICENSE), and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for the libraries and data Spotter uses.

## Acknowledgements
Gym photos from [Unsplash](https://unsplash.com) (credits in [app/img/CREDITS.md](app/img/CREDITS.md)). Muscle map artwork based on MuscleMap (MIT), see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Built with help from [Claude](https://claude.ai) by Anthropic.
