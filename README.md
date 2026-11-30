<p align="center">
  <img src="docs/banner.png" alt="Spotter: your private gym coach" width="100%">
</p>

<p align="center">
  <a href="https://github.com/Beemo12/Spotter/releases/latest"><b>⬇ Download for Android</b></a>
  &nbsp;|&nbsp;
  <a href="https://beemo12.github.io/Spotter/"><b>▶ Try it in your browser</b></a>
  &nbsp;|&nbsp;
  <a href="ios/README.md"><b> Build for iPhone</b></a>
</p>

<p align="center">
  <img alt="Android" src="https://img.shields.io/badge/Android-7.0%2B-3DDC84?logo=android&logoColor=white">
  <img alt="iOS" src="https://img.shields.io/badge/iOS-15%2B-000000?logo=apple&logoColor=white">
  <img alt="No frameworks" src="https://img.shields.io/badge/framework-none-1F4FD1">
  <img alt="Works offline" src="https://img.shields.io/badge/works-offline-1D7F47">
  <img alt="License" src="https://img.shields.io/badge/license-all%20rights%20reserved-lightgrey">
</p>

# Spotter

A gym coach for your phone. Spotter plans your week, tells you exactly how much to lift on every set, times your rest, and learns what works for your body. It runs completely offline with **no account and no ads**: everything is saved on your phone.

I built it because every gym app I tried was either a blank logbook or wanted a subscription and an account. I wanted something that tells me what to do at the gym, explains why, and fits the machines at my own gym.

## Screenshots

| Today | Workout | Plan | Food |
|:-:|:-:|:-:|:-:|
| <img src="docs/screenshots/today.png" width="200"> | <img src="docs/screenshots/workout.png" width="200"> | <img src="docs/screenshots/plan.png" width="200"> | <img src="docs/screenshots/food.png" width="200"> |
| **Profile and strength map** | **Your review** | **What works for you** | **Weekly check-in** |
| <img src="docs/screenshots/profile.png" width="200"> | <img src="docs/screenshots/review.png" width="200"> | <img src="docs/screenshots/insights.png" width="200"> | <img src="docs/screenshots/checkin.png" width="200"> |
| **How to do every exercise** | **Pre-workout caffeine** | **Calendar and cardio** | **Dark mode** |
| <img src="docs/screenshots/learn.png" width="200"> | <img src="docs/screenshots/preworkout.png" width="200"> | <img src="docs/screenshots/calendar.png" width="200"> | <img src="docs/screenshots/profile-dark.png" width="200"> |

## Features

### Training
- **A plan built around you:** your experience, goal, days per week, time per workout, priority muscles and the equipment your gym actually has. It plans by weekday, so you always know what today is.
- **Every set progresses on its own** (dynamic double progression). Hit the top of the rep range and that set gets heavier next time. The others keep beating their reps.
- **Guided sets:** tap Start, lift, tap Stop, adjust the reps, and the rest timer starts. When rest is over, the panel turns green and says "Start next set." No sound.
- **Rest timer on the lock screen:** a live countdown notification and a vibration when rest is over, even with your phone in your pocket.
- **Warm-up and test sets** that never mess up your progress or records.
- **Every muscle part, every week:** Spotter tracks 19 muscle parts, like upper chest, rear delts and traps, and makes sure 14 of them get their own exercise every week, with enough sets.
- **Swap or remove any exercise.** Pick a different muscle and Spotter explains what that does to your week first.
- **93 exercises** with step-by-step instructions, the science on why each one works, breathing, tempo and common mistakes.
- **Body check:** anterior or posterior pelvic tilt, rounded shoulders, sensitive knees, lower back or shoulders change your warm-up and swap out exercises that tend to hurt.
- - **Profile settings:** choose your own split, rep ranges, rest times, how hard to push, free weights or machines, up to 3 priority muscles, favourite exercises and exercises to never use.

### Food and recovery
- **Calorie and macro tracker** with 100+ common foods, meals, saved meals, water and a 7-day chart.
- **Barcode scanner** for food and pre-workouts, using Open Food Facts.
- **Pre-workout tracking** with caffeine for 22 popular pre-workouts (Redcon1 Total War, Ghost, C4, ABE, XXL Nutrition, Body & Fit, Upfront, Basic-Fit and more). It warns you above the EU safety limits and when caffeine could hurt your sleep.
- **Pre-workout snack timer:** when your banana or dates kick in, when to start, and whether you need carbs during your workout.
- **Sleep, cardio and body weight** logging, plus a 10-minute massage chair timer.
- **Two-tap feedback after every workout:** tell Spotter how it felt and which exercises you didn't like or loved, and your next workouts adjust.
- **Deload weeks:** when several lifts stall at once, Spotter suggests an easy week with lighter weights and half the sets.
- **Supplement tracker** for creatine and more, with a daily streak and reminders at the times you choose.

### Progress and motivation
- **Levels, XP and 14 badges.**
- **Strength map:** a body diagram where each muscle is Iron, Bronze, Silver, Gold or Diamond, compared with standards for your body weight, height, age and sex.
- **Your review:** weight change, strength per exercise, sleep, and personal insights like "You lift about 6% more after sleeping 7+ hours."
- **Weekly check-in** with a score out of 100 and one thing to focus on next week.
- **Private progress photos** behind a PIN, with a big side-by-side compare. Never in your gallery, screenshots blocked.
- **Copy for AI:** one tap exports your whole profile in a format an AI understands, so you can ask for feedback.
- **Your week, wrapped:** a Spotify Wrapped-style story with your workouts, total weight lifted, sets that beat last time, records and sets per muscle.

### Privacy
- No account, no ads, no tracking, no server.
- Everything is stored on your phone. Automatic daily backups go to `Downloads/Spotter`.
- The only time Spotter goes online is to look up a barcode you scan.

## How it works

The whole app is **one HTML file** (`app/index.html`, about 3,200 lines of HTML, CSS and vanilla JavaScript, no frameworks). The Android and iPhone apps are thin native shells that load that file and add what a web page can't do on its own, like notifications, vibration, a barcode scanner and saving files.

```mermaid
flowchart LR
  A[app/index.html<br>the whole app] --> P[tools/platform_patch.py]
  P --> AN[Android<br>Java + WebView]
  P --> IO[iPhone<br>Swift + WKWebView]
  P --> WEB[Web app<br>GitHub Pages]
  AN -- window.Android bridge --> N1[Notifications, vibration,<br>backups, barcode lookup]
  IO -- same bridge --> N2[Notifications, haptics,<br>Files app, native scanner]
```

**Progression.** Each exercise has a rep range, like 8–12. Spotter stores your last working sets and gives every set its own target: if a set reached the top of the range, it gets the smallest weight jump your gym allows; otherwise you try to beat its reps.

**The plan.** Spotter picks a split for your number of days (full body, upper/lower, push/pull/legs), fills it with exercises your gym has, then trims to your time or exercise limit. It drops a muscle's second exercise before its only one. Then it checks the whole week, and if a muscle got cut from every day, it swaps it back in somewhere it fits.

**Strength ranks.** Your best set becomes an estimated one-rep max (Epley: weight × (1 + reps / 30)). That's compared with a standard for each exercise, scaled to your body weight to the power 0.67 (heavier people are stronger, but not in a straight line), and adjusted for sex and age.

**Insights.** For every workout, Spotter measures how strong you were compared with your best so far, then compares groups of workouts: after 7+ hours of sleep or less, with or without food beforehand, with or without a pre-workout. It only reports a difference when there are at least two workouts on each side.

Read the full technical write-up in **[docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md)**.

## Install

### Android
1. Download **Spotter.apk** from the [Releases](https://github.com/Beemo12/Spotter/releases/latest) page.
2. Open it on your phone and allow installing from your browser or file manager.
3. If Play Protect warns you, tap **More details → Install anyway**. It warns about every app that isn't from the Play Store.

New versions install straight over the old one and keep your data.

### iPhone
You need a Mac with Xcode and a free Apple ID. See **[ios/README.md](ios/README.md)**.

### Web
Open **[beemo12.github.io/Spotter](https://beemo12.github.io/Spotter/)** in Chrome or Safari and choose **Add to Home Screen**. It works offline. Lock-screen rest alerts and barcode scanning need the Android or iPhone app.

## Build from source

```
Spotter/
├── app/index.html            The whole app (edit this)
├── android/                  Android app: Java, manifest, icons, build script
├── ios/                      iPhone app: Xcode project, Swift
├── web/                      Web app manifest, offline service worker, icons
├── tools/platform_patch.py   Makes the Android, iPhone and web versions from app/index.html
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

## Roadmap
- [ ] Exercise pictures for the most common exercises
- [x] Deload weeks when several lifts stall at once
- [x] Creatine and supplement tracker with reminders
- [ ] Compare strength with friends by QR code
- [ ] Dutch translation
- [ ] Play Store release

## Disclaimer
Spotter gives general fitness information, not medical advice. If something hurts, stop and see a doctor or physiotherapist. Caffeine amounts come from product labels and can differ between countries. Spotter isn't affiliated with any gym chain or supplement brand.

## License
All rights reserved. You can read the code and use the official app, but you may not copy, change, republish or sell it without permission. See [LICENSE](LICENSE), and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for the libraries and data Spotter uses.

## Acknowledgements
Some parts of Spotter were made with help from **[Claude](https://www.anthropic.com/)**, like the 93 exercises and 21 warm-up drills, which would have taken a long time to write by hand.
