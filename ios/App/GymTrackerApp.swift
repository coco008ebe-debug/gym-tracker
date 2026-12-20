import SwiftUI
import WebKit
import ActivityKit

@main struct GymTrackerApp: App {
    var body: some Scene {
        WindowGroup { GymWeb().ignoresSafeArea(edges: .bottom).preferredColorScheme(.dark) }
    }
}

struct GymWeb: UIViewRepresentable {
    func makeCoordinator() -> Bridge { Bridge() }
    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.userContentController.add(context.coordinator, name: "gymActivity")
        let view = WKWebView(frame: .zero, configuration: config)
        view.navigationDelegate = context.coordinator
        view.isOpaque = false
        view.backgroundColor = .black
        view.load(URLRequest(url: URL(string: "https://coco008ebe-debug.github.io/gym-tracker/?native=1")!))
        return view
    }
    func updateUIView(_ uiView: WKWebView, context: Context) {}
}

final class Bridge: NSObject, WKScriptMessageHandler, WKNavigationDelegate {
    private var activity: Activity<WorkoutAttributes>?
    private var pending: Task<Void, Never>?
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        let url = navigationAction.request.url
        decisionHandler(url?.scheme == "https" && url?.host == "coco008ebe-debug.github.io" ? .allow : .cancel)
    }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, message.frameInfo.securityOrigin.host == "coco008ebe-debug.github.io",
              let p = message.body as? [String: Any] else { return }
        let previous = pending
        pending = Task { @MainActor in
            await previous?.value
            if p["active"] as? Bool != true {
                for a in Activity<WorkoutAttributes>.activities { await a.end(nil, dismissalPolicy: .immediate) }
                activity = nil
                return
            }
            guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
            let start = Date(timeIntervalSince1970: (p["start"] as? Double ?? 0)/1000)
            let end = Date(timeIntervalSince1970: (p["end"] as? Double ?? 0)/1000)
            let state = WorkoutAttributes.ContentState(exercise: p["exercise"] as? String ?? "", mode: p["mode"] as? String ?? "ready", start: start, end: end, done: p["done"] as? Int ?? 0, total: p["total"] as? Int ?? 1, accent: p["accent"] as? String ?? "#ff8736")
            let content = ActivityContent(state: state, staleDate: nil)
            if let a = activity ?? Activity<WorkoutAttributes>.activities.first {
                activity = a
                await a.update(content)
            } else {
                do { activity = try Activity.request(attributes: WorkoutAttributes(session: p["session"] as? String ?? "GYM TRACKER"), content: content, pushType: nil) }
                catch { print("Live Activity: \(error)") }
            }
        }
    }
}
