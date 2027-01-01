// Duel for iPhone: one web view that shows the game from inside the app. The game itself is the same code as on the site (app/build.py packs it into duel.html).
import AVFoundation
import UIKit
import WebKit

// The page is shown under the site's own address, without loading anything from there. That way the login and saved games work the same as in a browser.
let home = URL(string: "https://30303kkenekii.github.io/FHS-Sweeper/duel.html")!
let night = UIColor(red: 0x17 / 255, green: 0x13 / 255, blue: 0x1f / 255, alpha: 1)

final class Game: UIViewController, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler {
    private var web: WKWebView!
    private let tap = UIImpactFeedbackGenerator(style: .light), hit = UIImpactFeedbackGenerator(style: .medium), out = UIImpactFeedbackGenerator(style: .heavy)

    override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }
    override var prefersHomeIndicatorAutoHidden: Bool { false }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .all } // a thumb near the edge plays, it doesn't leave the game
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .allButUpsideDown }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = night
        let set = WKWebViewConfiguration()
        set.allowsInlineMediaPlayback = true
        set.mediaTypesRequiringUserActionForPlayback = []
        set.userContentController.add(self, name: "buzz")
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
        let safe = view.safeAreaLayoutGuide // never under the notch or the home bar
        NSLayoutConstraint.activate([web.topAnchor.constraint(equalTo: safe.topAnchor), web.bottomAnchor.constraint(equalTo: safe.bottomAnchor), web.leadingAnchor.constraint(equalTo: safe.leadingAnchor), web.trailingAnchor.constraint(equalTo: safe.trailingAnchor)])
        start()
    }

    private func start() {
        guard let file = Bundle.main.url(forResource: "duel", withExtension: "html"), let page = try? String(contentsOf: file, encoding: .utf8) else { return }
        web.loadSimulatedRequest(URLRequest(url: home), responseHTML: page)
    }

    // A reload (after logging in or out) starts the packed page again instead of the one on the site. Everything else opens in Safari.
    func webView(_ webView: WKWebView, decidePolicyFor action: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard action.targetFrame?.isMainFrame ?? true, let url = action.request.url else { return decisionHandler(.allow) }
        if action.navigationType == .reload { decisionHandler(.cancel); DispatchQueue.main.async { self.start() }; return }
        if url.host == home.host && url.path == home.path || url.scheme == "about" { return decisionHandler(.allow) }
        decisionHandler(.cancel)
        if action.navigationType == .linkActivated, url.scheme == "https" { UIApplication.shared.open(url) }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { start() } // the phone needed the memory while you were away

    // the small buzzes: 1 a tap, 2 a hit, 3 you got hit
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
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
        w.callAsyncJavaScript(js, arguments: [:], in: nil, in: .page) { r in
            let t: String
            switch r { case .success(let v): t = "\(v)"; case .failure(let e): t = "FAILED \(e)" }
            try? t.write(to: FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0].appendingPathComponent("test.txt"), atomically: true, encoding: .utf8)
        }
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
