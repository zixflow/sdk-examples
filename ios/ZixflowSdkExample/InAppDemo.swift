import Foundation
import ZixflowInternalCommon
import ZixflowMessagingInApp

/// Shared status + event log shown on the "In-app & Inbox" screen. The listeners below feed it from
/// app launch, so the lifecycle is captured even before the screen is opened.
final class InAppDemoLog: ObservableObject {
    static let shared = InAppDemoLog()

    @Published private(set) var status = "In-app ready"
    @Published private(set) var lines: [String] = []

    private static let maxLines = 60
    private static let timeFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateFormat = "HH:mm:ss"
        return formatter
    }()

    private init() {}

    /// Updates the status line and appends the same text to the log. Safe to call from any thread.
    func record(_ text: String) {
        DispatchQueue.main.async {
            let line = "\(Self.timeFormatter.string(from: Date())) \(text)"
            self.status = text
            self.lines.insert(line, at: 0)
            if self.lines.count > Self.maxLines {
                self.lines.removeLast(self.lines.count - Self.maxLines)
            }
            print("[InAppDemo] \(text)")
        }
    }

    func clear() {
        DispatchQueue.main.async {
            self.lines.removeAll()
        }
    }
}

/// In-app message lifecycle: shown, dismissed, error, action/click.
final class InAppDemoListener: InAppEventListener {
    static let shared = InAppDemoListener()

    private init() {}

    func messageShown(message: InAppMessage) {
        InAppDemoLog.shared.record("shown \(describe(message))")
    }

    func messageDismissed(message: InAppMessage) {
        InAppDemoLog.shared.record("dismissed \(describe(message))")
    }

    func errorWithMessage(message: InAppMessage) {
        InAppDemoLog.shared.record("error \(describe(message))")
    }

    func errorWithMessage(message: InAppMessage, error: InAppMessageError) {
        InAppDemoLog.shared.record(
            "error \(describe(message)) reason=\(error.reason.rawValue) detail=\(error.detail ?? "-")"
        )
    }

    func messageActionTaken(message: InAppMessage, actionValue: String, actionName: String) {
        InAppDemoLog.shared.record(
            "action \(describe(message)) name=\(actionName) value=\(actionValue)"
        )
    }

    private func describe(_ message: InAppMessage) -> String {
        var text = "message=\(message.messageId)"
        if let elementId = message.elementId {
            text += " element=\(elementId)"
        }
        return text
    }
}

/// Inbox UI events (the SDK's own bell / list). Returning `false` lets the SDK run its default
/// handling of the tapped action (open URL / deep link).
final class InboxDemoListener: InboxEventListener {
    static let shared = InboxDemoListener()

    private init() {}

    func messageActionTaken(message: InboxMessage, actionName: String, actionValue: String) -> Bool {
        InAppDemoLog.shared.record("inbox action queueId=\(message.queueId) name=\(actionName) value=\(actionValue)")
        return false
    }

    func messageShown(message: InboxMessage) {
        InAppDemoLog.shared.record("inbox shown queueId=\(message.queueId)")
    }

    func messageOpened(message: InboxMessage) {
        InAppDemoLog.shared.record("inbox opened queueId=\(message.queueId)")
    }

    func messageDismissed(message: InboxMessage) {
        InAppDemoLog.shared.record("inbox dismissed queueId=\(message.queueId)")
    }
}
