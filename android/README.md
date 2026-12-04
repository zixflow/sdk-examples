# Zixflow Android SDK Example

Kotlin feature demo for `com.zixflow.com.android:datapipelines` plus optional FCM push and location modules.

Docs: [Quick Start](https://docs.zixflow.com/documentation/sdk/android/quick-start) · [Core Features](https://docs.zixflow.com/documentation/sdk/android/core-features) · [Installation](https://docs.zixflow.com/documentation/sdk/android/installation)

## Setup

1. Open this folder in Android Studio (Meerkat+ / AGP 8.9.1+).
2. Copy `local.properties.example` → `local.properties` and set `sdk.dir` (Android Studio usually creates this).
3. Set your API key in `app/src/main/java/com/zixflow/demo/Config.kt` (replace `YOUR_API_KEY`).
4. Sync Gradle and run on an emulator or device (API 21+; project uses `compileSdk` / `targetSdk` 36).

### Optional: push / Firebase

```bash
# Place your Firebase file (do not commit):
cp app/google-services.json.example app/google-services.json
# Replace with a real google-services.json from Firebase Console
```

Then uncomment the Google Services plugin lines in `build.gradle.kts` files (see comments).

## What you can try

| Action | SDK API |
|--------|---------|
| Identify | `Zixflow.instance().identify` |
| Track | `track` |
| Screen | `screen` |
| Profile / device attributes | `setProfileAttributes` / `setDeviceAttributes` |
| Device token | `registerDeviceToken` / `deleteDeviceToken` / `registeredDeviceToken` |
| Logout | `clearIdentify()` |

Init enables `ModuleMessagingPushFCM` and `ModuleLocation` when `Config.enableOptionalModules` is true (default). Push action buttons are wired via `MessagingPushModuleConfig.setNotificationCallback` → `PushActionButtons.attach` (parses `action_buttons`, `NotificationCompat.addAction`) and `NotificationActionReceiver` (tracks Opened then `Push Notification Action Clicked`).

## In-app messaging and Inbox

The home screen has an **In-app messaging & Inbox** section with three screens. They use the `messaging-in-app` and `messaging-inbox` modules; `ModuleMessagingInApp` is registered in `MainApplication` with an `InAppEventListener` and an `InboxEventListener`, and every event is written to the on-screen log (`DemoLog`) and to Logcat (tag `ZixflowDemo`).

| Screen | What it shows |
|--------|---------------|
| **In-app messaging demo** | Environment line; identify / anonymous visitor (`clearIdentify`, shows `userId` and `anonymousId`); `screen(route)` for page-targeted messages; **Dismiss current message** (`dismissMessage`); light / dark / auto (`setColorScheme`); an `InlineInAppMessageView` placeholder with `elementId="demo-inline"`; live log of shown, dismissed, error and action (name + value) events |
| **Inbox demo (API)** | `NotificationInbox`: message list (type, topics, opened state, sent time), total and unopened counts, topic filter, fetch, mark opened / unopened, delete, track click |
| **Inbox UI (bell + sheet)** | The SDK's ready-made Compose inbox (`NotificationInboxOverlay`) hosted in a `ComposeView`. The bell only shows when the workspace has the inbox enabled and the user has messages |

Formats served to the demo: modal, inline, tooltip and floating overlay in-app messages, and inbox messages of type `basic`, `image` and `cta`. Forms are not supported. Inbox messages and the realtime (SSE) connection are for identified users, so tap **Identify demo user** first. The SDK authenticates to the in-app service with the API key from `Config.apiKey`, the same key used for tracking; nothing else to configure.

### Target the dev, production or a local service

The SDK talks to the dev service unless told otherwise. Pick the environment at build time:

| Environment | Service (queue, engine, SSE) | Renderer |
|-------------|------------------------------|----------|
| `DEV` (default) | `https://inapp-message.zixflow.in` | `https://inapp-renderer.zixflow.in/v1` |
| `PROD` | `https://inapp-message.zixflow.com` | `https://inapp-renderer.zixflow.com/v1` |
| `LOCAL` | `http://localhost:8080` | the DEV renderer |

```bash
./gradlew :app:installDebug -PzixflowInAppEnv=PROD
# or, once, in local.properties (not committed):
#   zixflow.inapp.env=PROD
```

The value becomes the manifest meta-data `com.zixflow.sdk.inapp.environment`, which the SDK reads at startup (change it and rebuild). For `LOCAL` the build also enables cleartext traffic, and the service must be reachable as `localhost:8080` from the device: run `adb reverse tcp:8080 tcp:8080` for an emulator or USB device. Use an API key that belongs to a workspace on that environment.

### Publish the SDK locally first

The example resolves the SDK from `mavenLocal()` with version `local`. From the SDK repository (`zixflow-android`) publish the modules it uses:

```bash
IS_DEVELOPMENT=true ./gradlew publishToMavenLocal
```

This publishes every module as `com.zixflow.com.android:<artifact>:local`, including `messaging-in-app` and `messaging-inbox`. Requires JDK 17+. Then build the example with `./gradlew :app:assembleDebug` (it also needs a `google-services.json`, see Optional: push / Firebase above).

### What to expect

1. Open **In-app messaging demo**, tap **Identify demo user**, then **Screen(route)** with a route that a campaign targets.
2. A modal, tooltip or floating overlay appears; the log shows `SHOWN`, then `ACTION` (with name and value) on a tap and `DISMISSED` on close. The inline message renders inside the framed placeholder when one targets `demo-inline`.
3. In **Inbox demo (API)** tap **Fetch messages**; select a message and use mark opened / unopened, delete or track click, and watch the counts change.
4. **Inbox UI** shows the bell with its unread badge; tapping it opens the message sheet.

## Verify

1. Tap **Identify**, then **Track** / **Screen**.
2. Confirm events in the Zixflow dashboard for `user@example.com`.
3. Push requires a physical device + real `google-services.json`.

### Action buttons

1. Identify a user and confirm the device token is registered (use **Show token**).
2. From the Zixflow dashboard, send a push with two action buttons (payload includes `action_buttons` JSON).
3. On the device, expand the notification and tap a button.
4. Confirm in the dashboard: **Opened** metric, then event `Push Notification Action Clicked` with `action_index` / `action_name` / `action_deeplink`.
5. If the button has a non-empty deeplink, the app opens it via `Intent.ACTION_VIEW`.

## Push Test Matrix (gorush FCM cases)

Test cases: [`android-fcm-push-test-cases-v2.md`](../../android-fcm-push-test-cases-v2.md) (13 cases, direct gorush `/api/v1/push` payloads, `platform: 2`).

> **Native vs. Custom payload modes:** a Zixflow campaign can send in **Native** mode (display content in the `notification`/`android.notification` blocks, `data` carries only tracking + routing keys — the OS renders it) or **Custom** mode (no `notification` block; the full content is in `data`, sent as a high-priority data message so this app renders it). High priority is also what lets `onMessageReceived` track `Delivered` while the device is **locked**. See the [payload wire format](../../event-module-docs/10-push-notification-endtoend.md#fcm-android-wire-format) and [Tracking Delivery When the Device Is Locked](../../event-module-docs/10-push-notification-endtoend.md#tracking-delivery-when-the-device-is-locked).

Two distinct handling paths exist in this app — no build flag needed to switch, just the **app's foreground/background state** and whether the payload has a `notification` block:

| Path | When it fires | Code involved | What you'll see |
|---|---|---|---|
| **Solely handled by FCM** | App backgrounded/killed + payload has a `notification` block (Cases 1–11, 13) | None — `CustomFirebaseMessagingService.onMessageReceived` is never invoked by Android/Play Services for this combination | System tray shows exactly what FCM sent, zero app code touching it |
| **Custom handled, no UI** | Payload has **no** `notification` block and no `title`/`body` in `data` (pure data-only/silent sync — Case 12) — any app state | `onMessageReceived` → `handlePushManually()` (fixed) | Nothing appears in the tray. Logcat tag `CustomFCMService` logs `Silent/data-only push (no notification content) — processing data, showing no UI`; Delivered is still tracked |

Foreground delivery is a third, pre-existing case: `onMessageReceived` always fires for every message type while the app is open (Android never auto-shows a notification in foreground regardless of app code) — this app then builds a rich notification itself (image, actions, sound, sticky). That's the existing "custom UI" feature area and is unchanged here.

### Running each case

0. Use the **Custom handling** switch on the home screen (persisted via `PushSettings`) to force `CustomFirebaseMessagingService.onMessageReceived` to do nothing at all, regardless of app state — the cleanest way to prove "solely handled by FCM" even in foreground (with the switch off, foreground notification-block pushes now show *nothing*, exactly like a zero-push-code app; only backgrounding still shows the OS tray version).
1. Run the app once, tap **Show token** to get the FCM registration token (also printed to Logcat).
2. Send the corresponding payload from `android-fcm-push-test-cases-v2.md` to your own gorush instance (never embed gorush/admin credentials in this app).
3. For Cases 1–11, 13: **background the app** (Home button) before sending, to observe the pure-FCM path in the system tray.
4. For Case 12 (data-only/silent): app state doesn't matter — watch Logcat (`CustomFCMService` tag) for the silent-push log line instead of the tray.
5. Case 13 (kitchen sink): background the app; every `notification`/`android.notification` field should render exactly as FCM defines it.

### Custom icon, sound, priority, `click_action`, `analytics_label`, `ttl_seconds`

`CustomFirebaseMessagingService.showNotification()` (the custom-handled/foreground path) supports every one of these fields:

| Field | Behaviour |
|---|---|
| `icon` | The notification always uses the bundled `R.drawable.ic_notification` and `default_notification_icon` / `default_notification_color` manifest meta-data — a status-bar icon that isn't a matching bundled drawable renders as a blank icon on the native path, so this app ships a ready-made one instead of relying on a downloaded name. |
| `sound` | `data.sound` is played from a matching file in `res/raw/` (bare name, no extension) — a bundled `notification_tone.wav` is included for testing (`"sound": "notification_tone"`). |
| `priority` | `data.priority == "normal"` routes the notification to a second, lower-importance channel (`zixflow_normal`, no heads-up banner) instead of the default `zixflow_default` channel. This is a demo convention to make the difference visible — the real FCM `android.priority` header only affects delivery timing and isn't readable by app code. |
| `click_action` | `data.click_action` (`"OPEN_SALE"` / `"OPEN_DASHBOARD"`) is resolved on tap via `DeeplinkRouter.openClickAction()`, taking priority over `deeplink_url` when both are present. This is a custom convention — it's unrelated to FCM's own `android.notification.click_action`, which requires an exact matching `<intent-filter>` action string on the native path or the tap does nothing at all. |
| `analytics_label` | Logged via `Log.i` for visibility during testing — the real `fcm_options.analytics_label` is Firebase Analytics-only and never reaches app code. |
| `ttl_seconds` | Self-cancels the notification N seconds after it's shown (`Handler.postDelayed` + `NotificationManagerCompat.cancel`) — a demo-only convenience, distinct from FCM's real `android.ttl` delivery-queue expiry (which has no client-visible effect on a normal online send). |

Send a payload with any combination of these fields in `data` (with the app in the foreground) to see them applied.

### Template-based custom rendering (`template_id`)

When a customer creates a notification template in the Zixflow dashboard (Push Notifications → Templates), the template gets a unique **Template ID** (shown in the templates list) that's automatically included as `data.template_id` on every push sent from it. `CustomFirebaseMessagingService.showNotification()` checks `data["template_id"]` against a small registry before falling back to the generic renderer above — send a push with `"template_id": "469935"` to see it render via the dedicated `showTemplateExampleNotification()` (its own `zixflow_template_example` channel) instead, built from every field a real dashboard template defines. See [Template-Based Custom Rendering](../../event-module-docs/10-push-notification-endtoend.md#template-based-custom-rendering-template_id) for the full pattern and per-platform code.

