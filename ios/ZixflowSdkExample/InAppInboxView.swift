import SwiftUI
import ZixflowDataPipelines
import ZixflowMessagingInApp
import ZixflowMessagingInbox

/// Backs the inbox section: the SDK's change listener drives the counts, and the list is read back
/// through `getMessages(topic:)` so the topic filter is the SDK's own.
@available(iOS 15.0, *)
@MainActor
final class InboxDemoModel: ObservableObject, NotificationInboxChangeListener {
    @Published private(set) var messages: [InboxMessage] = []
    @Published private(set) var total = 0
    @Published private(set) var unopened = 0
    @Published var topic = ""

    private var inbox: NotificationInbox { MessagingInApp.shared.inbox }

    func start() {
        // Calls `onMessagesChanged` right away with the current messages.
        inbox.addChangeListener(self)
    }

    func stop() {
        inbox.removeChangeListener(self)
    }

    func onMessagesChanged(messages: [InboxMessage]) {
        total = messages.count
        unopened = messages.filter { !$0.opened }.count
        Task { await reload() }
    }

    func reload() async {
        let trimmed = topic.trimmingCharacters(in: .whitespaces)
        messages = await inbox.getMessages(topic: trimmed.isEmpty ? nil : trimmed)
    }

    func toggleOpened(_ message: InboxMessage) {
        if message.opened {
            inbox.markMessageUnopened(message: message)
        } else {
            inbox.markMessageOpened(message: message)
        }
    }

    func delete(_ message: InboxMessage) {
        inbox.markMessageDeleted(message: message)
    }

    func trackClick(_ message: InboxMessage) {
        inbox.trackMessageClicked(message: message, actionName: "demo_click", actionValue: nil)
        InAppDemoLog.shared.record("tracked click queueId=\(message.queueId) action=demo_click")
    }
}

/// "In-app messaging" and "Inbox" demo, separate from the identify/track demo on the home screen.
@available(iOS 15.0, *)
@MainActor
struct InAppInboxView: View {
    private enum SchemeChoice: String, CaseIterable, Identifiable {
        case light = "Light"
        case dark = "Dark"
        case auto = "Auto"

        var id: String { rawValue }

        // `ColorScheme` also exists in SwiftUI, so qualify the SDK's type.
        var sdkValue: ZixflowMessagingInApp.ColorScheme {
            switch self {
            case .light: return .light
            case .dark: return .dark
            case .auto: return .auto
            }
        }
    }

    @ObservedObject private var log = InAppDemoLog.shared
    @StateObject private var inbox = InboxDemoModel()

    @State private var route = "sale"
    @State private var scheme = SchemeChoice.auto
    @State private var anonymousId = Zixflow.shared.anonymousId
    @State private var showInboxSheet = false
    @State private var showOverlay = false

    private static let dateFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.dateStyle = .medium
        formatter.timeStyle = .short
        return formatter
    }()

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 12) {
                Text(log.status)
                    .font(.footnote)
                    .foregroundColor(.secondary)
                Text("Environment: \(String(describing: Config.inAppEnvironment))")
                    .font(.caption)
                    .foregroundColor(.secondary)

                inAppSection
                inboxSection
                logSection
            }
            .padding()
        }
        .overlay(overlayLayer)
        .navigationTitle("In-app & Inbox")
        .toolbar {
            ToolbarItem(placement: .navigationBarTrailing) {
                NotificationInboxBell { showInboxSheet = true }
            }
        }
        .sheet(isPresented: $showInboxSheet) {
            NotificationInboxView()
        }
        .onAppear {
            anonymousId = Zixflow.shared.anonymousId
            inbox.start()
            Task { await inbox.reload() }
        }
        .onDisappear { inbox.stop() }
    }

    // MARK: - In-app messaging

    private var inAppSection: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("In-app messaging")
                .font(.title3.bold())
            Text("Modal, tooltip and floating messages appear over the app. Events show in the log below.")
                .font(.footnote)
                .foregroundColor(.secondary)

            Text("Page / route targeting")
                .font(.headline)
            HStack {
                TextField("route", text: $route)
                    .textFieldStyle(.roundedBorder)
                    .autocapitalization(.none)
                    .disableAutocorrection(true)
                Button("Send screen") { sendScreen(route) }
                    .buttonStyle(.borderedProminent)
            }
            HStack {
                ForEach(["home", "sale", "dashboard"], id: \.self) { name in
                    Button(name) { sendScreen(name) }
                        .buttonStyle(.bordered)
                        .frame(maxWidth: .infinity)
                }
            }

            action("Dismiss current message") {
                MessagingInApp.shared.dismissMessage()
                log.record("dismissMessage() called")
            }

            Text("Colour scheme")
                .font(.headline)
            Picker("Colour scheme", selection: $scheme) {
                ForEach(SchemeChoice.allCases) { Text($0.rawValue).tag($0) }
            }
            .pickerStyle(.segmented)
            .onChange(of: scheme) { newValue in
                MessagingInApp.shared.setColorScheme(newValue.sdkValue)
                log.record("colour scheme: \(newValue.rawValue)")
            }

            Text("Visitor")
                .font(.headline)
            Text("Anonymous id: \(anonymousId)")
                .font(.system(.footnote, design: .monospaced))
            Text("Anonymous visitors get broadcast messages. The live stream (SSE) is only used for identified users.")
                .font(.footnote)
                .foregroundColor(.secondary)
            action("Identify as inapp-demo-user") {
                Zixflow.shared.identify(userId: "inapp-demo-user")
                log.record("identify inapp-demo-user")
            }
            action("Back to anonymous (reset)") {
                Zixflow.shared.reset()
                anonymousId = Zixflow.shared.anonymousId
                log.record("reset(): anonymous visitor again")
            }

            Text("Inline message")
                .font(.headline)
            Text("Embedded message for elementId \"inline\" renders in the box below (empty until the campaign targets it).")
                .font(.footnote)
                .foregroundColor(.secondary)
            VStack(spacing: 4) {
                Text("▼ InlineMessage(elementId: \"inline\")")
                    .font(.caption2)
                    .foregroundColor(.secondary)
                InlineMessage(elementId: "inline") { message, value, name in
                    log.record("inline action message=\(message.messageId) name=\(name) value=\(value)")
                }
                .frame(maxWidth: .infinity)
                Text("▲ end of inline slot")
                    .font(.caption2)
                    .foregroundColor(.secondary)
            }
            .padding(8)
            .overlay(RoundedRectangle(cornerRadius: 8).stroke(Color.secondary, style: StrokeStyle(lineWidth: 1, dash: [4])))
        }
    }

    private func sendScreen(_ name: String) {
        let trimmed = name.trimmingCharacters(in: .whitespaces)
        guard !trimmed.isEmpty else { return }
        Zixflow.shared.screen(title: trimmed)
        log.record("screen(\"\(trimmed)\") sent: route-targeted messages for \"\(trimmed)\" can show")
    }

    // MARK: - Inbox

    private var inboxSection: some View {
        VStack(alignment: .leading, spacing: 8) {
            Text("Inbox")
                .font(.title3.bold())
                .padding(.top, 8)
            Text("Total: \(inbox.total)   Unopened: \(inbox.unopened)")
                .font(.subheadline)

            HStack {
                TextField("topic filter (empty = all)", text: $inbox.topic)
                    .textFieldStyle(.roundedBorder)
                    .autocapitalization(.none)
                    .disableAutocorrection(true)
                Button("Apply") { Task { await inbox.reload() } }
                    .buttonStyle(.borderedProminent)
            }

            if inbox.messages.isEmpty {
                Text("No inbox messages for this user.")
                    .font(.footnote)
                    .foregroundColor(.secondary)
            }
            ForEach(inbox.messages, id: \.queueId) { message in
                messageRow(message)
            }

            Text("Ready-made inbox UI")
                .font(.headline)
            Text("The bell in the navigation bar opens NotificationInboxView in a sheet.")
                .font(.footnote)
                .foregroundColor(.secondary)
            action("Open NotificationInboxView") { showInboxSheet = true }
            if #available(iOS 16.0, *) {
                Toggle("Floating bell overlay (NotificationInboxOverlay)", isOn: $showOverlay)
            }
        }
    }

    private func messageRow(_ message: InboxMessage) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Circle()
                    .fill(message.opened ? Color.clear : Color.blue)
                    .overlay(Circle().stroke(Color.secondary, lineWidth: 1))
                    .frame(width: 10, height: 10)
                Text(summary(of: message))
                    .font(.subheadline.bold())
                    .lineLimit(2)
            }
            Text("type: \(message.type)   topics: \(message.topics.isEmpty ? "-" : message.topics.joined(separator: ", "))")
                .font(.caption)
            Text("\(message.opened ? "opened" : "unopened")   sent: \(Self.dateFormatter.string(from: message.sentAt))")
                .font(.caption)
                .foregroundColor(.secondary)
            HStack {
                Button(message.opened ? "Mark unopened" : "Mark opened") {
                    inbox.toggleOpened(message)
                }
                Button("Click") { inbox.trackClick(message) }
                Button("Delete") { inbox.delete(message) }
                    .foregroundColor(.red)
            }
            .buttonStyle(.bordered)
            .font(.caption)
        }
        .padding(8)
        .frame(maxWidth: .infinity, alignment: .leading)
        .background(Color.secondary.opacity(0.1))
        .cornerRadius(8)
    }

    /// Inbox payloads are free-form `properties`; show the first familiar text field, else the keys.
    private func summary(of message: InboxMessage) -> String {
        for key in ["title", "heading", "header", "body", "message", "text"] {
            if let value = message.properties[key] as? String, !value.isEmpty {
                return value
            }
        }
        return message.properties.keys.sorted().joined(separator: ", ")
    }

    // MARK: - Log

    private var logSection: some View {
        VStack(alignment: .leading, spacing: 4) {
            HStack {
                Text("Event log")
                    .font(.headline)
                Spacer()
                Button("Clear") { log.clear() }
                    .font(.caption)
            }
            if log.lines.isEmpty {
                Text("Nothing yet.")
                    .font(.footnote)
                    .foregroundColor(.secondary)
            }
            ForEach(Array(log.lines.enumerated()), id: \.offset) { _, line in
                Text(line)
                    .font(.system(.caption2, design: .monospaced))
                    .frame(maxWidth: .infinity, alignment: .leading)
            }
        }
        .padding(.top, 8)
    }

    @ViewBuilder
    private var overlayLayer: some View {
        if showOverlay {
            if #available(iOS 16.0, *) {
                NotificationInboxOverlay()
            }
        }
    }

    private func action(_ title: String, perform: @escaping () -> Void) -> some View {
        Button(action: perform) {
            Text(title)
                .frame(maxWidth: .infinity)
        }
        .buttonStyle(.borderedProminent)
    }
}
