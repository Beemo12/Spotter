# Spotter for iPhone

A native iPhone app (Swift + WKWebView) around the same Spotter web app. It adds a native barcode scanner,
silent rest-timer notifications, haptics, backups to the Files app, and hides progress photos in the app switcher.

## Build and install (Mac with Xcode, free Apple ID)

1. Regenerate the app files: `python3 tools/platform_patch.py ios ios/Spotter/web/index.html`
2. Open `ios/Spotter.xcodeproj` in Xcode.
3. **Xcode → Settings → Accounts**: sign in with your Apple ID.
4. Select the **Spotter** target → **Signing & Capabilities**: set **Team** to your Personal Team and change the
   Bundle Identifier to something unique, like `com.yourname.spotter`.
5. Connect your iPhone, tap **Trust**, and enable **Settings → Privacy & Security → Developer Mode**.
6. Choose your iPhone at the top of Xcode and press **▶ Run**.
7. On the iPhone: **Settings → General → VPN & Device Management** → your Apple ID → **Trust**.

With a free Apple ID the app needs to be reinstalled every 7 days (press ▶ Run again; data stays).

## Files

| File | What it does |
|---|---|
| `Spotter/AppDelegate.swift` | App start, notification behaviour |
| `Spotter/WebViewController.swift` | Hosts the web app, serves it from `spotter://app`, the native bridge |
| `Spotter/ScannerViewController.swift` | Full-screen barcode scanner using AVFoundation |
| `Spotter/web/index.html` | The web app, generated from `app/index.html` |
