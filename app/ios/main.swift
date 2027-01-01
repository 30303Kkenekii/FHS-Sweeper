// Duel for iPhone: one web view that shows the game straight from the site, so the app and the site always have the same version and can play each other.
// Without internet it shows the copy that came with the app (app/build.py packs it into duel.html).
import AVFoundation
import UIKit
import WebKit

// The copy is shown under the same address, so the login and saved games are the same either way
let home = URL(string: "https://30303kkenekii.github.io/FHS-Sweeper/duel.html")!
let night = UIColor(red: 0x17 / 255, green: 0x13 / 255, blue: 0x1f / 255, alpha: 1)

final class Game: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    private var web: WKWebView!
    private let tap = UIImpactFeedbackGenerator(style: .light), hit = UIImpactFeedbackGenerator(style: .medium), out = UIImpactFeedbackGenerator(style: .heavy)

    override var prefersStatusBarHidden: Bool { true } // the game has the whole screen: no clock, no battery
    override var prefersHomeIndicatorAutoHidden: Bool { false } // the bar at the bottom only dims: hiding it would switch off the next line
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all } // a thumb near the edge plays, it doesn't leave the game
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .allButUpsideDown }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = night
        let set = WKWebViewConfiguration()
        set.allowsInlineMediaPlayback = true
        set.mediaTypesRequiringUserActionForPlayback = []
        set.userContentController.add(self, name: "buzz")
        set.userContentController.addUserScript(WKUserScript(source: "window.NOVA_APP = true;", injectionTime: .atDocumentStart, forMainFrameOnly: true)) // tells the page that it's in the app
        #if targetEnvironment(simulator)
        set.userContentController.add(self, name: "test")
        #endif
        web = WKWebView(frame: .zero, configuration: set)
        web.isOpaque = false
        web.backgroundColor = night
        web.scrollView.backgroundColor = night
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.allowsLinkPreview = false
        web.navigationDelegate = self
        web.uiDelegate = self
        web.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(web)
        // the page reaches every edge. It keeps its buttons clear of the notch and the home bar by itself (viewport-fit=cover in duel.html)
        NSLayoutConstraint.activate([web.topAnchor.constraint(equalTo: view.topAnchor), web.bottomAnchor.constraint(equalTo: view.bottomAnchor), web.leadingAnchor.constraint(equalTo: view.leadingAnchor), web.trailingAnchor.constraint(equalTo: view.trailingAnchor)])
        start()
    }

    private func start() {
        #if targetEnvironment(simulator)
        if ProcessInfo.processInfo.environment["DUEL_PACKED"] != nil { return packed() }
        #endif
        inside = false
        web.load(URLRequest(url: home, cachePolicy: .reloadRevalidatingCacheData, timeoutInterval: 8))
    }
    private var inside = false // showing the copy from the app
    private func packed() {
        inside = true
        guard let file = Bundle.main.url(forResource: "duel", withExtension: "html"), let page = try? String(contentsOf: file, encoding: .utf8) else { return }
        web.loadSimulatedRequest(URLRequest(url: home), responseHTML: page)
    }

    // no internet, or the site is down
    func webView(_ w: WKWebView, didFailProvisionalNavigation n: WKNavigation!, withError e: Error) { if !inside && (e as NSError).code != NSURLErrorCancelled { packed() } }
    func webView(_ w: WKWebView, decidePolicyFor r: WKNavigationResponse, decisionHandler: @escaping (WKNavigationResponsePolicy) -> Void) {
        if r.isForMainFrame, let h = r.response as? HTTPURLResponse, h.statusCode >= 400 { decisionHandler(.cancel); DispatchQueue.main.async { self.packed() } } else { decisionHandler(.allow) }
    }

    // A reload (after logging in or out) of the copy tries the site again. Everything that isn't the game opens in Safari.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard action.targetFrame?.isMainFrame ?? true, let url = action.request.url else { return decisionHandler(.allow) }
        if action.navigationType == .reload && inside { decisionHandler(.cancel); DispatchQueue.main.async { self.start() }; return }
        if url.host == home.host && url.path == home.path || url.scheme == "about" { return decisionHandler(.allow) }
        decisionHandler(.cancel)
        if action.navigationType == .linkActivated, url.scheme == "https" { UIApplication.shared.open(url) }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { start() } // the phone needed the memory while you were away

    // the small buzzes: 1 a tap, 2 a hit, 3 you got hit
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
        if m.name == "test" { try? "\(m.body)".write(to: FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("test.txt"), atomically: true, encoding: .utf8); return }
        switch m.body as? Int { case 2: hit.impactOccurred(); case 3: out.impactOccurred(); default: tap.impactOccurred(); tap.prepare() }
    }

    // questions the page asks with alert, confirm and prompt
    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage text: String, initiatedByFrame f: WKFrameInfo, completionHandler done: @escaping () -> Void) {
        let a = UIAlertController(title: nil, message: text, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in done() })
        present(a, animated: true)
    }
    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage text: String, initiatedByFrame f: WKFrameInfo, completionHandler done: @escaping (Bool) -> Void) {
        let a = UIAlertController(title: nil, message: text, preferredStyle: .alert)
        a.addAction(UIAlertAction(title: "No", style: .cancel) { _ in done(false) })
        a.addAction(UIAlertAction(title: "Yes", style: .default) { _ in done(true) })
        present(a, animated: true)
    }
    func webView(_ w: WKWebView, runJavaScriptTextInputPanelWithPrompt text: String, defaultText: String?, initiatedByFrame f: WKFrameInfo, completionHandler done: @escaping (String?) -> Void) {
        let a = UIAlertController(title: nil, message: text, preferredStyle: .alert)
        a.addTextField { $0.text = defaultText }
        a.addAction(UIAlertAction(title: "OK", style: .default) { _ in done(a.textFields?.first?.text) })
        present(a, animated: true)
    }

    #if targetEnvironment(simulator)
    // Only in the test build: runs the script from DUEL_TEST in the page and writes what it returns to the log
    func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
        guard let js = ProcessInfo.processInfo.environment["DUEL_TEST"] else { return }
        w.evaluateJavaScript("(async () => { \(js) })().then(r => String(r), e => 'FAILED ' + e).then(r => webkit.messageHandlers.test.postMessage(r)); 0", completionHandler: nil)
    }
    #endif
}

final class App: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        try? AVAudioSession.sharedInstance().setCategory(.ambient, mode: .default) // quiet when the phone is on silent, and your own music keeps playing
        window = UIWindow(frame: UIScreen.main.bounds)
        window?.rootViewController = Game()
        window?.makeKeyAndVisible()
        return true
    }
}

UIApplicationMain(CommandLine.argc, CommandLine.unsafeArgv, nil, NSStringFromClass(App.self))
