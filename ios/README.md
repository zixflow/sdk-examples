# Zixflow iOS SDK Example

SwiftUI feature demo for `ZixflowDataPipelines` with optional push (APNs) and location pods.

Docs: [Quick Start](https://docs.zixflow.com/documentation/sdk/ios/quick-start) · [Core Features](https://docs.zixflow.com/documentation/sdk/ios/core-features) · [Installation](https://docs.zixflow.com/documentation/sdk/ios/installation)

## Setup

1. Install CocoaPods dependencies (creates the `.xcworkspace`):

```bash
cd sdk-examples/ios
pod install
open ZixflowSdkExample.xcworkspace
```

If Xcode asks about signing, select your team under Signing & Capabilities.

2. Set your API key in `ZixflowSdkExample/Config.swift` (`YOUR_API_KEY`).
3. Select an iOS 13+ simulator or device and Run.

### Optional modules

The `Podfile` includes push APN and location pods. `AppDelegate` initializes them when `Config.enableOptionalModules` is `true`.

For real push:
- Enable Push Notifications + Background Modes capabilities
- Use a physical device
- Do not commit provisioning profiles or APNs keys

### Push action buttons

When optional modules are enabled, `AppDelegate` registers the `ZX_2BTN` notification category (`ACTION_0` / `ACTION_1`) and handles action taps:

1. Tracks **Opened** via `MessagingPush.shared.trackMetric` (action taps are not auto-tracked as opens)
2. Tracks **Push Notification Action Clicked** with delivery ID/token, `action_index`, `action_name`, `action_deeplink`
3. Opens the button deeplink with `UIApplication.shared.open` when non-empty

Send a test push with `aps.category` = `ZX_2BTN` and an `action_buttons` JSON array (max 2 buttons). Tap a button on a physical device and confirm both events in the dashboard.

## What you can try

| Action | SDK API |
|--------|---------|
| Identify / Track / Screen | Core |
| Profile / device attributes | `setProfileAttributes` / `setDeviceAttributes` |
| Alias | `alias(newId:)` |
| Flush | `flush` |
| Clear identify / Reset | Logout helpers |
| Device token | `registeredDeviceToken` |
| In-app messages and Inbox | See [In-app messaging & Inbox](#in-app-messaging--inbox) |

## In-app messaging & Inbox

Open **In-app messaging & Inbox → Open In-app & Inbox demo** on the home screen (iOS 15+). The code is in `InAppDemo.swift` (listeners and log) and `InAppInboxView.swift` (screen). The push/identify/track demo is unchanged.

### Setup

1. The `Podfile` adds `ZixflowMessagingInApp` (messages) and `ZixflowMessagingInbox` (bell / list UI). Run `pod install` as above.
2. `AppDelegate` initializes the module right after `Zixflow.initialize`, using the same API key. There is no separate key for in-app: the SDK sends the key you gave `SDKConfigBuilder(apiKey:)` as `Authorization: Bearer <key>` on every in-app, inbox and SSE request.
3. Set your API key in `Config.apiKey` (placeholder `YOUR_API_KEY`; never commit a real key).

### Pointing the example at a local SDK build

`Podfile` resolves the Zixflow pods from `../../zixflow-ios` (a folder next to this repo that holds the `Zixflow*.podspec` files and their built XCFrameworks). To use another checkout, such as a sibling `zixflow-ios-fresh` folder, set `ZIXFLOW_IOS_PATH`; every Zixflow pod, including the internal ones, then comes from that folder:

```bash
# 1. In the SDK checkout, build the XCFrameworks and put them next to the podspecs (untracked, do not commit)
cd ../../zixflow-ios-fresh   # your SDK checkout
./scripts/build-xcframework.sh
cp -R build/xcframeworks/*.xcframework .

# 2. In this example
cd -   # back to this example's ios/ folder
ZIXFLOW_IOS_PATH=../../zixflow-ios-fresh pod install
open ZixflowSdkExample.xcworkspace
```

`pod install` rewrites `Podfile.lock` with that path; do not commit that change. SDK releases before the one that adds `MessagingInAppConfigBuilder.setEnvironment(_:)` have no such option, so this build is needed to use `Config.inAppEnvironment`.

### Choosing the in-app service

The module defaults to the development service (`https://inapp-message.zixflow.in`, renderer `https://inapp-renderer.zixflow.in/v1`). To use production, set in `Config.swift`:

```swift
static let inAppEnvironment: GistEnvironment = .production
```

| `inAppEnvironment` | Service (queue, content, SSE) | Renderer |
|---|---|---|
| `.production` | `https://inapp-message.zixflow.com` | `https://inapp-renderer.zixflow.com/v1` |
| `.development` | `https://inapp-message.zixflow.in` | `https://inapp-renderer.zixflow.in/v1` |
| `.local` | `http://localhost:8080` | the dev renderer |

Use an API key from the **dev** workspace for `.development` / `.local`, and send the test messages from that workspace. The identify / track events still go to the CDP host the SDK is configured with.

### How to run

1. Run the app and open the demo screen. Tap **Identify as inapp-demo-user**: inbox and the live stream need an identified user. Anonymous visitors only get broadcast messages (use **Back to anonymous (reset)** to try that).
2. Send messages from the dashboard to that user: modal, inline (`elementId` `inline`), tooltip, floating overlay; inbox types `basic`, `image`, `cta`.
3. For page-targeted messages, tap **Send screen** (or `home` / `sale` / `dashboard`) so the route matches the campaign's page rule.

### What to expect

| Part | Behaviour |
|------|-----------|
| Event log | `shown`, `dismissed`, `error` (with reason and detail), and `action` (action name and value) for each message; inbox shown / opened / dismissed / action too. The top line is the latest status. |
| Dismiss current message | `MessagingInApp.shared.dismissMessage()` |
| Colour scheme | Light / Dark / Auto, applied with `setColorScheme` |
| Inline slot | The dashed box holds `InlineMessage(elementId: "inline")`; it stays empty until a message targets that element |
| Inbox list | Type, topics, opened state, sent time, with total and unopened counts from the SDK's change listener |
| Inbox actions | Mark opened / unopened, delete, track click (`demo_click`), and a topic filter (`getMessages(topic:)`) |
| Ready-made UI | The bell in the navigation bar opens `NotificationInboxView` in a sheet; **Floating bell overlay** (iOS 16+) shows `NotificationInboxOverlay` |

Forms are not supported.

## Verify

Identify → Track → Screen, then confirm events in the Zixflow dashboard for `user@example.com`.

## Push Test Matrix (gorush FCM/APNs cases)

Test cases: [`ios-push-test-cases-v2.md`](../../ios-push-test-cases-v2.md) (19 cases, direct gorush `/api/v1/push` payloads, `platform: 1`).

Two distinct handling paths exist in this app — no code change needed to switch between them, just the **app's foreground/background state** and whether the payload has `aps.alert` content:

| Path | When it fires | Code involved | What you'll see |
|---|---|---|---|
| **Solely handled by APNs** | App backgrounded/killed + payload has `aps.alert` (Cases 1–7, 9–17, 19) | None — `AppDelegate` is never invoked | System banner/Lock Screen notification renders exactly what APNs sent (title/subtitle/badge/sound/category actions), with zero app code touching it |
| **Custom handled, no UI** | Payload has **no** `aps.alert` (`content-available` only — Case 8, 18) — any app state | `application(_:didReceiveRemoteNotification:fetchCompletionHandler:)` (added) | Nothing appears in the tray. Xcode console logs `[PushHandlers] Silent/background push received (no UI)`, Delivered is tracked, `completionHandler(.newData)` is called |

Foreground delivery is a third, pre-existing case: `willPresent` always fires for alert pushes while the app is open (iOS never auto-shows a banner in foreground regardless of app code) — this app's `willPresent` returns `[.banner, .sound, .badge, .list]` so testing feels the same as background. This is the existing "custom UI" feature area (action buttons, tracking) and is unchanged here.

### Running each case

0. Use the **Custom handling** toggle on the home screen (persisted via `PushSettings`) to make `willPresent`/the silent-push handler do nothing at all, regardless of app state — proves "solely handled by APNs" even in foreground (with the toggle off, foreground alert pushes show *nothing*, exactly like a zero-push-code app; only backgrounding still shows the OS banner).
1. Run the app once, grab the APNs device token via `MessagingPush.shared.registeredDeviceToken` (or Xcode console — token is printed on registration).
2. Send the corresponding payload from `ios-push-test-cases-v2.md` to your own gorush instance (never embed gorush/admin credentials in this app).
3. For Cases 1–7, 9–17, 19: **background the app** (press Home) before sending, to observe the pure-APNs path.
4. For Case 8 and 18 (silent/data-only): app state doesn't matter — watch Xcode console for the silent-push log line instead of the tray.
5. Case 19 (kitchen sink): background the app; all `aps` fields should render as APNs defines them.

### Notification Service Extension (Case 7 — image / `mutable_content`)

Attaching a remote image to a push is **only** possible via a Notification Service Extension — there's no zero-code way to do this on iOS. Source is provided at [`ZixflowNotificationService/`](../ios/ZixflowNotificationService) but Xcode targets can't be safely wired by hand-editing `project.pbxproj`, so add it via Xcode:

1. Xcode → **File → New → Target… → Notification Service Extension**.
2. Name it `ZixflowNotificationService`, same team/bundle-id prefix as the app, do not activate the new scheme when prompted.
3. Xcode generates `NotificationService.swift` + `Info.plist` in a new folder — **replace both** with the versions already in [`ZixflowNotificationService/`](../ios/ZixflowNotificationService).
4. Build. The extension needs no CocoaPods (uses only `UserNotifications`/`Foundation`).
5. Send Case 7's payload (`mutable_content: true` + `data.image_url` = a reachable HTTPS image) — background the app first — long-press/expand the notification to see the image.

**The extension also tracks `Delivered` on the lock screen.** `NotificationService.didReceive` runs the instant a push arrives — even when the device is locked or the app is killed — which is the only client-side hook iOS provides for that state (`willPresent`/`didReceive` in `AppDelegate` only fire in the foreground or on tap). `trackDelivered(...)` posts the `Delivered` event directly to the Zixflow tracking API from the extension. Set `NSEConfig.writeKey` in `NotificationService.swift` to a **write-only** event-ingestion key (never a service-account/admin credential); it's left blank by default, which disables the call. See [Tracking Delivery When the Device Is Locked](../../event-module-docs/10-push-notification-endtoend.md#tracking-delivery-when-the-device-is-locked) for the full rationale.

### Custom sound, `click_action`, `priority`, `analytics_label`, `ttl` (custom-handled fields)

iOS is fundamentally different from Android/Flutter/RN here: almost all of these are either **server-side APNs headers/payload keys with no client-visible effect**, or require **manual Xcode project changes** that can't be safely scripted (no `pbxproj` editing). What's implemented in this sample, and what isn't possible at all:

| Field | Native (zero app code) | Custom-handled (this app) |
|---|---|---|
| Custom sound | ✅ `aps.sound: "notification_tone.wav"` — but **only if the file is bundled in the app target** (see step below) | Same requirement — this is an Xcode project membership issue, not a code issue |
| `click_action` | ❌ Not a real APNs field — iOS has no client-visible equivalent at all | ✅ `data.click_action` read in `AppDelegate`'s body-tap handler (`"OPEN_SALE"` / `"OPEN_DASHBOARD"` → `NavigationRouter.shared.openClickAction(_:)`), takes priority over `deeplink_url` |
| `priority` | `apns-priority` is an HTTP/2 **header**, not a payload key — invisible to any client code, no way to read it | ✅ `data.priority` logged diagnostically in `willPresent` (`[PushHandlers] Diagnostics — priority: ...`) — informational only, does not change how the notification is presented |
| `analytics_label` | Real field is Firebase Analytics-only (`fcm_options.analytics_label`), never delivered to APNs/iOS at all | ✅ `data.analytics_label` logged diagnostically in `willPresent`, same as above — our own convenience field, not part of the official Zixflow payload schema |
| `ttl` | `apns-expiration` is also an HTTP/2 header (delivery-queue expiry) — no client-visible effect on a normally-delivered push | Not implemented on iOS (unlike Android/Flutter/RN's `ttl_seconds` self-destruct convention) — local notification cancellation isn't meaningful here since APNs pushes don't go through `UNUserNotificationCenter.add(request:)` on this app; would require re-scheduling via the NSE instead |

**Bundling the custom sound file** (`notification_tone.wav`, already copied to [`ZixflowSdkExample/notification_tone.wav`](../ios/ZixflowSdkExample/notification_tone.wav)):

1. In Xcode, right-click the `ZixflowSdkExample` group → **Add Files to "ZixflowSdkExample"…**.
2. Select `notification_tone.wav`, ensure **"Copy items if needed"** is checked and the main app target's checkbox is ticked under "Add to targets".
3. Send a payload with `aps.sound: "notification_tone.wav"` (exact filename, extension included) — background the app first to test the pure-APNs path.

Without this step, `aps.sound` referencing a name with no matching bundled file **silently falls back to the default system sound** — there's no error, no crash, just the default tone playing instead.

### Template-based custom rendering (`template_id`)

When a customer creates a notification template in the Zixflow dashboard (Push Notifications → Templates), the template gets a unique **Template ID** (shown in the templates list) that's automatically included as `data.template_id` on every push sent from it. Since iOS's default banner comes from `aps.alert` (server-side), the bespoke per-template rendering happens in the **Notification Service Extension**: `NotificationService.didReceive` checks `userInfo["template_id"]` and, for `"template_id": "469935"`, calls `applyTemplateExampleCustomization(to:userInfo:)` — which applies `data.badge` directly, since that's one of the template's known fields and most others (`large_icon_url`, `sticky`, `action_buttons`) have no client-side equivalent on iOS — before the generic image-attachment logic runs. `AppDelegate`'s `willPresent` also logs `template_id` diagnostically (foreground-only; the NSE is what actually runs while the device is locked). See [Template-Based Custom Rendering](../../event-module-docs/10-push-notification-endtoend.md#template-based-custom-rendering-template_id) for the full pattern and per-platform code.

