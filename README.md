<p align="center">
  <img src="docs/banner.png" alt="Spotter: your private gym coach" width="100%">
</p>

<h3 align="center">A gym coach on your phone. It plans your week and tells you what to lift on every set.</h3>

<p align="center">
  <a href="https://github.com/Beemo12/Spotter/releases/latest"><b>Download for Android</b></a>
  &nbsp;·&nbsp;
  <a href="https://beemo12.github.io/Spotter/"><b>Open on iPhone or in your browser</b></a>
</p>

<p align="center">
  <img alt="Android 7.0+" src="https://img.shields.io/badge/Android-7.0%2B-3DDC84?logo=android&logoColor=white">
  <img alt="iPhone" src="https://img.shields.io/badge/iPhone-web%20%2B%20native-000000?logo=apple&logoColor=white">
  <img alt="Works offline" src="https://img.shields.io/badge/works-offline-D7FF3E">
  <img alt="6 languages" src="https://img.shields.io/badge/languages-6-D7FF3E">
  <img alt="No account" src="https://img.shields.io/badge/account-not%20needed-D7FF3E">
  <img alt="Version 3.4.0" src="https://img.shields.io/badge/version-3.4.0-lightgrey">
</p>

<p align="center">No account · No ads · No subscription · Everything stays on your phone</p>

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/today.png" width="190"><br><sub><b>Today</b></sub></td>
    <td align="center"><img src="docs/screenshots/focus-mode.png" width="190"><br><sub><b>Focus mode</b></sub></td>
    <td align="center"><img src="docs/screenshots/focus-rest.png" width="190"><br><sub><b>Rest timer</b></sub></td>
    <td align="center"><img src="docs/screenshots/plan.png" width="190"><br><sub><b>Your week</b></sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/muscle-map.png" width="190"><br><sub><b>Muscle map</b></sub></td>
    <td align="center"><img src="docs/screenshots/progress.png" width="190"><br><sub><b>Progress</b></sub></td>
    <td align="center"><img src="docs/screenshots/progress-lifts.png" width="190"><br><sub><b>Every lift, charted</b></sub></td>
    <td align="center"><img src="docs/screenshots/recap.png" width="190"><br><sub><b>Weekly recap</b></sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/food.png" width="190"><br><sub><b>Food tracker</b></sub></td>
    <td align="center"><img src="docs/screenshots/where-you-train.png" width="190"><br><sub><b>Gym, home or bodyweight</b></sub></td>
    <td align="center"><img src="docs/screenshots/hurts-today.png" width="190"><br><sub><b>Something hurts today</b></sub></td>
    <td align="center"><img src="docs/screenshots/today-light.png" width="190"><br><sub><b>Light mode</b></sub></td>
  </tr>
</table>

## Key features

<table>
  <tr>
    <td width="33%" valign="top">
      <b>🗓️ A plan that fits you</b><br>
      Your goal, level, days, time and the machines your gym actually has. 21 splits, famous programs like 5×5 and PHUL, a real strength plan and a "Stay fit" plan.
    </td>
    <td width="33%" valign="top">
      <b>🏋️ A weight for every set</b><br>
      Hit the top of your reps and that set gets heavier next time. Warm-up sets on your first heavy lift, a rest timer on your lock screen and a plate calculator.
    </td>
    <td width="33%" valign="top">
      <b>🎯 The right number of sets</b><br>
      19 muscle parts, each with enough sets to grow and never too many. Based on research, not guesswork, and it always fits the time you picked.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <b>🏠 Train anywhere</b><br>
      At a gym, at home or with bodyweight only. 179 exercises with steps and tips, and harder versions as you get stronger.
    </td>
    <td valign="top">
      <b>👂 Listens to your body</b><br>
      Rate how each muscle felt, tell it when something hurts, and it adapts. Deload weeks when you need them, and a body check for pelvic tilt or sore knees.
    </td>
    <td valign="top">
      <b>📈 Progress you can see</b><br>
      Muscle map, strength ranks, weekly recaps and before/now photos. Share any of them to your Instagram, WhatsApp or Snapchat story.
    </td>
  </tr>
  <tr>
    <td valign="top">
      <b>🥗 Food and extras</b><br>
      Calories and macros with a barcode scanner, water, sleep, supplements, cardio and steps. All off until you want them.
    </td>
    <td valign="top">
      <b>🌍 Your language, your look</b><br>
      English, Dutch, German, French, Spanish and Russian. Light or dark, colours, text size, and simple or full mode.
    </td>
    <td valign="top">
      <b>🔒 Private by design</b><br>
      No account, no tracking, no server. Daily backups on your phone, and progress photos behind a PIN.
    </td>
  </tr>
</table>

## Get it

| | How |
|---|---|
| **Android** | Download **Spotter.apk** from [Releases](https://github.com/Beemo12/Spotter/releases/latest) and open it. If Play Protect warns you, tap **More details › Install anyway**. Updates install over the old version and keep your data. |
| **iPhone** | Open [beemo12.github.io/Spotter](https://beemo12.github.io/Spotter/) in Safari and tap **Share › Add to Home Screen**. It works like an app, offline too. There's also a native iPhone app you can build with Xcode: see [ios/README.md](ios/README.md). |
| **Browser** | Open [beemo12.github.io/Spotter](https://beemo12.github.io/Spotter/) on any device. |

<details>
<summary><b>For developers</b></summary>

### How it works
Plain HTML, CSS and JavaScript (no frameworks) in small files in `app/`, bundled into one HTML file. Android and iPhone are thin native shells around a WebView that add what a web page can't: notifications, backups, the barcode scanner and sharing.

```mermaid
flowchart LR
  A[app/ html, css, js] --> B[tools/build.py<br>one HTML file]
  B --> P[tools/platform_patch.py]
  P --> AN[Android<br>Java + WebView]
  P --> IOS[iPhone<br>Swift + WKWebView]
  P --> WEB[Web app<br>GitHub Pages]
```

- **Sets per muscle:** main muscle counts as 1 set, helpers as ½ ([Pelland et al., 2024](docs/HOW-IT-WORKS.md)). Every muscle part has a weekly minimum, ideal range and maximum.
- **Progression:** every set has its own target; at the top of the rep range it gets the smallest jump your gym allows.
- **Splits:** "Let Spotter choose" builds every split for your days and scores them on volume, frequency and your priority muscles.

More in [docs/HOW-IT-WORKS.md](docs/HOW-IT-WORKS.md) and [app/README.md](app/README.md).

### Build
```bash
python3 tools/build.py        # web app → dist/index.html
bash android/build.sh          # Android → android/build/Spotter.apk (no Gradle needed)
bash tools/ios_sync.sh         # iPhone → then open ios/Spotter.xcodeproj in Xcode
```
Android build needs `openjdk-17-jdk-headless aapt apksigner zipalign dalvik-exchange android-sdk-platform-23`. Sign with your own key by setting `SPOTTER_KEYSTORE` and `SPOTTER_KEYSTORE_PASSWORD`.

### Tests
```bash
npm install jsdom
for t in tests/*.test.js; do node "$t"; done
```
Includes a plan audit over thousands of random profiles and persona tests. See [tests/README.md](tests/README.md).

### Releases
Every push to `main` builds the APK and publishes the web app. Pushing a tag like `v3.4.0` creates a Release with the APK. Add `SPOTTER_KEYSTORE_BASE64` and `SPOTTER_KEYSTORE_PASSWORD` as Actions secrets to sign it. Never commit the `.jks` file.

### Project structure
```
app/        the app: index.html, css/, js/, i18n/, img/
android/    Java shell, manifest, icons, build script
ios/        Swift shell and Xcode project
web/        manifest and offline service worker
tools/      build, translation and platform scripts
tests/      jsdom and Playwright tests
docs/       banner, screenshots, technical docs
```

### Built with
HTML, CSS, vanilla JavaScript · Java (Android) · Swift (iOS) · localStorage and IndexedDB · Service Worker · Python and GitHub Actions · jsdom and Playwright

</details>

## Roadmap
- [x] iPhone app on 3.x
- [x] Six languages
- [x] Home and bodyweight training
- [ ] Play Store release
- [ ] Wear OS app
- [ ] Exercise pictures or animations

## Credits
Gym photos from [Unsplash](https://unsplash.com) ([credits](app/img/CREDITS.md)) · Muscle map based on [MuscleMap](https://github.com/melihcolpan/MuscleMap) by Melih Colpan (MIT) · Font: Plus Jakarta Sans (OFL) · Barcodes: [ZXing](https://github.com/zxing-js/library) · Food data: [Open Food Facts](https://world.openfoodfacts.org) · Built with help from [Claude](https://claude.ai). Full list: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Spotter gives general fitness information, not medical advice. If something hurts, stop and see a doctor or physio.

## License
All rights reserved. You can read the code and use the official app, but you may not copy, change, republish or sell it without permission. See [LICENSE](LICENSE).
