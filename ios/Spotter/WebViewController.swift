import UIKit
import WebKit
import AVFoundation
import UserNotifications

/// Serves the app's web files from the app bundle at spotter://app/...
final class SchemeHandler: NSObject, WKURLSchemeHandler {
    func webView(_ webView: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url, let base = Bundle.main.resourceURL?.appendingPathComponent("web") else { return }
        var path = url.path
        if path.isEmpty || path == "/" { path = "/index.html" }
        let file = base.appendingPathComponent(String(path.dropFirst()))
        guard let data = try? Data(contentsOf: file) else {
            task.didFailWithError(NSError(domain: "Spotter", code: 404, userInfo: nil))
            return
        }
        let mime: String
        switch file.pathExtension.lowercased() {
        case "html": mime = "text/html; charset=utf-8"
        case "js": mime = "application/javascript; charset=utf-8"
        case "png": mime = "image/png"
        case "webp": mime = "image/webp"
        case "jpg", "jpeg": mime = "image/jpeg"
        case "css": mime = "text/css; charset=utf-8"
        case "json": mime = "application/json; charset=utf-8"
        default: mime = "application/octet-stream"
        }
        let headers = ["Content-Type": mime, "Content-Length": String(data.count)]
        if let response = HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: headers) {
            task.didReceive(response)
        }
        task.didReceive(data)
        task.didFinish()
    }

    func webView(_ webView: WKWebView, stop task: WKURLSchemeTask) {}
}

final class WebViewController: UIViewController, WKScriptMessageHandler, WKNavigationDelegate, WKUIDelegate {
    private var web: WKWebView!
    private var secure = false
    private var shield: UIView?
    /// Notification texts in the app's language (English to translation), sent by the web app at start
    private var texts: [String: String] = [:]
    private var darkBars = false
    private func tr(_ s: String) -> String { return texts[s] ?? s }

    override var preferredStatusBarStyle: UIStatusBarStyle { return darkBars ? .lightContent : .darkContent }

    /// Gives the web app the same `Android` helper object it uses in the Android app,
    /// so one set of app code works on both phones.
    private static let shim = """
    window.SPOTTER_IOS = true;
    (function () {
      function post(fn, args) { try { window.webkit.messageHandlers.spotter.postMessage({ fn: fn, args: args || [] }); } catch (e) {} }
      window.Android = {
        isDark: function () { return window.matchMedia('(prefers-color-scheme: dark)').matches; },
        setBars: function () {},
        vibrate: function (ms) { post('vibrate', [ms]); },
        keepAwake: function (on) { post('keepAwake', [!!on]); },
        setSecure: function (on) { post('setSecure', [!!on]); },
        copy: function (t) { post('copy', [String(t)]); },
        askNotify: function () { post('askNotify'); },
        scheduleRest: function (end, text) { post('scheduleRest', [String(end), String(text)]); },
        cancelRest: function () { post('cancelRest'); },
        saveBackup: function (json, name) { post('saveBackup', [String(json), String(name)]); },
        lookupBarcode: function (code) { post('lookupBarcode', [String(code)]); },
        scanNative: function () { post('scanNative'); },
        scheduleDaily: function (id, supp, h, m, days, title, text) { post('scheduleDaily', [String(id), String(supp), String(h), String(m), String(days), String(title), String(text)]); },
        cancelDaily: function (id) { post('cancelDaily', [String(id)]); },
        suppTaken: function () {},
        setTexts: function (json) { post('setTexts', [String(json)]); },
        setBarColor: function (hex, dark) { post('setBarColor', [String(hex), !!dark]); },
        shareImage: function (b64, text) { post('shareImage', [String(b64), String(text || '')]); }
      };
      window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', function () { if (window.applyTheme) window.applyTheme(); });
    })();
    """

    override func loadView() {
        let config = WKWebViewConfiguration()
        config.setURLSchemeHandler(SchemeHandler(), forURLScheme: "spotter")
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.websiteDataStore = WKWebsiteDataStore.default()
        let content = WKUserContentController()
        content.addUserScript(WKUserScript(source: WebViewController.shim, injectionTime: .atDocumentStart, forMainFrameOnly: true))
        content.add(self, name: "spotter")
        config.userContentController = content

        web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.bounces = false
        web.isOpaque = false
        let bg = UIColor { traits in
            traits.userInterfaceStyle == .dark
                ? UIColor(red: 0.082, green: 0.094, blue: 0.106, alpha: 1)
                : UIColor(red: 0.949, green: 0.953, blue: 0.937, alpha: 1)
        }
        web.backgroundColor = bg
        web.scrollView.backgroundColor = bg
        view = web
    }

    override func viewDidLoad() {
        super.viewDidLoad()
        if let url = URL(string: "spotter://app/index.html") { web.load(URLRequest(url: url)) }
        NotificationCenter.default.addObserver(self, selector: #selector(willResign), name: UIApplication.willResignActiveNotification, object: nil)
        NotificationCenter.default.addObserver(self, selector: #selector(didBecomeActive), name: UIApplication.didBecomeActiveNotification, object: nil)
    }

    // MARK: Messages from the web app

    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let fn = body["fn"] as? String else { return }
        let args = body["args"] as? [Any] ?? []
        func str(_ i: Int) -> String { return i < args.count ? "\(args[i])" : "" }
        func bool(_ i: Int) -> Bool { return i < args.count ? ((args[i] as? Bool) ?? false) : false }

        switch fn {
        case "vibrate":
            UINotificationFeedbackGenerator().notificationOccurred(.warning)
        case "keepAwake":
            UIApplication.shared.isIdleTimerDisabled = bool(0)
        case "setSecure":
            secure = bool(0)
        case "copy":
            UIPasteboard.general.string = str(0)
        case "askNotify":
            // No .sound on purpose: the rest timer alert is silent.
            UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .badge]) { _, _ in }
        case "scheduleRest":
            scheduleRest(endMs: Double(str(0)) ?? 0, text: str(1))
        case "cancelRest":
            let c = UNUserNotificationCenter.current()
            c.removePendingNotificationRequests(withIdentifiers: ["rest"])
            c.removeDeliveredNotifications(withIdentifiers: ["rest"])
        case "saveBackup":
            saveBackup(json: str(0), name: str(1))
        case "lookupBarcode":
            lookupBarcode(str(0))
        case "scanNative":
            openScanner()
        case "scheduleDaily":
            scheduleDaily(id: Int(str(0)) ?? 0, hour: Int(str(2)) ?? 9, minute: Int(str(3)) ?? 0, days: Int(str(4)) ?? 127, title: str(5), text: str(6))
        case "cancelDaily":
            cancelDaily(id: Int(str(0)) ?? 0)
        case "setTexts":
            if let data = str(0).data(using: .utf8), let obj = try? JSONSerialization.jsonObject(with: data) as? [String: String] { texts = obj }
        case "setBarColor":
            setBarColor(hex: str(0), dark: bool(1))
        case "shareImage":
            shareImage(b64: str(0), text: str(1))
        default:
            break
        }
    }

    private func js(_ code: String) {
        web.evaluateJavaScript(code, completionHandler: nil)
    }

    /// Turns a Swift string into a safe JavaScript string literal.
    private static func quote(_ s: String) -> String {
        guard let data = try? JSONSerialization.data(withJSONObject: [s], options: []),
              let arr = String(data: data, encoding: .utf8), arr.count >= 2 else { return "\"\"" }
        return String(arr.dropFirst().dropLast())
    }

    // MARK: Rest timer notification

    private func scheduleRest(endMs: Double, text: String) {
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: ["rest"])
        let seconds = endMs / 1000 - Date().timeIntervalSince1970
        guard seconds > 1 else { return }
        let content = UNMutableNotificationContent()
        content.title = tr("Rest is over")
        content.body = text.isEmpty ? tr("Start your next set") : text
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: seconds, repeats: false)
        center.add(UNNotificationRequest(identifier: "rest", content: content, trigger: trigger), withCompletionHandler: nil)
    }

    // MARK: Status bar and background follow the app's theme

    private func setBarColor(hex: String, dark: Bool) {
        darkBars = dark
        let h = hex.trimmingCharacters(in: CharacterSet(charactersIn: "# "))
        if h.count == 6, let v = UInt32(h, radix: 16) {
            let c = UIColor(red: CGFloat((v >> 16) & 0xFF) / 255, green: CGFloat((v >> 8) & 0xFF) / 255, blue: CGFloat(v & 0xFF) / 255, alpha: 1)
            web.backgroundColor = c
            web.scrollView.backgroundColor = c
            view.window?.backgroundColor = c
        }
        setNeedsStatusBarAppearanceUpdate()
    }

    // MARK: Share to your story (recaps and before/now photos): the iPhone share sheet

    private func shareImage(b64: String, text: String) {
        guard let data = Data(base64Encoded: b64, options: .ignoreUnknownCharacters), let image = UIImage(data: data) else { return }
        var items: [Any] = [image]
        if !text.isEmpty { items.append(text) }
        let vc = UIActivityViewController(activityItems: items, applicationActivities: nil)
        // iPad: the share sheet needs an anchor
        vc.popoverPresentationController?.sourceView = view
        vc.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.maxY - 80, width: 1, height: 1)
        present(vc, animated: true, completion: nil)
    }

    // MARK: Supplement reminders (repeat every chosen weekday at the chosen time)

    private func scheduleDaily(id: Int, hour: Int, minute: Int, days: Int, title: String, text: String) {
        let center = UNUserNotificationCenter.current()
        cancelDaily(id: id)
        center.requestAuthorization(options: [.alert, .badge, .sound]) { _, _ in }
        let content = UNMutableNotificationContent()
        content.title = title
        content.body = text
        content.sound = .default
        for weekday in 0..<7 where days & (1 << weekday) != 0 {
            var when = DateComponents()
            when.hour = hour
            when.minute = minute
            when.weekday = weekday + 1
            let trigger = UNCalendarNotificationTrigger(dateMatching: when, repeats: true)
            center.add(UNNotificationRequest(identifier: "supp-\(id)-\(weekday)", content: content, trigger: trigger), withCompletionHandler: nil)
        }
    }

    private func cancelDaily(id: Int) {
        let ids = (0..<7).map { "supp-\(id)-\($0)" }
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: ids)
    }

    // MARK: Backups (Files app > On My iPhone > Spotter > Backups)

    private func saveBackup(json: String, name: String) {
        DispatchQueue.global(qos: .utility).async {
            var ok = false
            do {
                let fm = FileManager.default
                let docs = try fm.url(for: .documentDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
                let dir = docs.appendingPathComponent("Backups", isDirectory: true)
                try fm.createDirectory(at: dir, withIntermediateDirectories: true, attributes: nil)
                if let data = json.data(using: .utf8) {
                    try data.write(to: dir.appendingPathComponent(name), options: .atomic)
                    let old = try fm.contentsOfDirectory(atPath: dir.path).filter { $0.hasPrefix("spotter-backup-") }.sorted(by: >)
                    for f in old.dropFirst(7) { try? fm.removeItem(at: dir.appendingPathComponent(f)) }
                    ok = true
                }
            } catch {
                ok = false
            }
            DispatchQueue.main.async {
                self.js("window.onBackupSaved && onBackupSaved(\(ok), \(WebViewController.quote(name)))")
            }
        }
    }

    // MARK: Barcode lookup (Open Food Facts)

    private func lookupBarcode(_ raw: String) {
        let code = raw.filter { "0123456789".contains($0) }
        guard let url = URL(string: "https://world.openfoodfacts.org/api/v2/product/\(code).json?fields=product_name,brands,nutriments,serving_quantity") else { return }
        var request = URLRequest(url: url, cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 10)
        request.setValue("Spotter/1.4 (iOS; personal gym app)", forHTTPHeaderField: "User-Agent")
        URLSession.shared.dataTask(with: request) { data, _, _ in
            let body = data.flatMap { String(data: $0, encoding: .utf8) } ?? ""
            DispatchQueue.main.async {
                self.js("window.onBarcode && onBarcode(\(WebViewController.quote(code)), \(WebViewController.quote(body)))")
            }
        }.resume()
    }

    // MARK: Native barcode scanner

    private func openScanner() {
        let present = { [weak self] in
            guard let self = self else { return }
            let vc = ScannerViewController()
            vc.modalPresentationStyle = .fullScreen
            vc.onResult = { [weak self] code in
                guard let self = self, let code = code else { return }
                self.js("window.onScanned && onScanned(\(WebViewController.quote(code)))")
            }
            self.present(vc, animated: true, completion: nil)
        }
        switch AVCaptureDevice.authorizationStatus(for: .video) {
        case .authorized:
            present()
        case .notDetermined:
            AVCaptureDevice.requestAccess(for: .video) { granted in
                DispatchQueue.main.async {
                    if granted { present() } else { self.cameraDenied() }
                }
            }
        default:
            cameraDenied()
        }
    }

    private func cameraDenied() {
        js("window.toast && toast('Allow camera access for Spotter in your iPhone Settings, or type the number.')")
    }

    // MARK: Hide progress photos in the app switcher

    @objc private func willResign() {
        guard secure, shield == nil else { return }
        let blur = UIVisualEffectView(effect: UIBlurEffect(style: .systemMaterial))
        blur.frame = view.bounds
        blur.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(blur)
        shield = blur
    }

    @objc private func didBecomeActive() {
        shield?.removeFromSuperview()
        shield = nil
    }

    // MARK: Open web links (like Open Food Facts) in Safari

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        if let url = navigationAction.request.url, let scheme = url.scheme, scheme == "http" || scheme == "https" {
            UIApplication.shared.open(url, options: [:], completionHandler: nil)
            decisionHandler(.cancel)
            return
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration, for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url { UIApplication.shared.open(url, options: [:], completionHandler: nil) }
        return nil
    }
}
