# Zixflow React (Browser) SDK Example

Simple Vite + React + TypeScript demo for [`@zixflow/analytics-browser`](https://www.npmjs.com/package/@zixflow/analytics-browser). Covers core analytics, in-app messaging, inbox and web push with action buttons.

Docs: [Quick Start](https://docs.zixflow.com/documentation/sdk/javascript/quick-start) · [Core Features](https://docs.zixflow.com/documentation/sdk/javascript/core-features) · [Web Push](https://docs.zixflow.com/documentation/sdk/javascript/web-push-notifications) · [Push Tracking](https://docs.zixflow.com/documentation/sdk/javascript/push-notification-tracking)

## Setup

```bash
cp .env.example .env
# Set VITE_ZIXFLOW_WRITE_KEY (required)

npm install
npm run dev
```

Open the printed local URL (default `http://localhost:5174`). Use HTTPS or localhost for service workers.

## What it shows

| Button | SDK API |
|--------|---------|
| Identify | `analytics.identify(...)` |
| Track | `analytics.track(...)` |
| Page | `analytics.page(...)` |
| Page (route) / Dismiss current message | `analytics.page(route)` / `message.dismiss()` |
| Refresh inbox, Mark opened / unopened, Track click, Delete | `analytics.inbox(...topics)` and `InboxMessage` methods |
| Subscribe / Unsubscribe | `subscribeToPush(analytics)` / `unsubscribeFromPush(analytics)` |

Init enables the webPush plugin:

```ts
const [analytics] = await AnalyticsBrowser.load(
  { writeKey },
  {
    webPush: {
      enabled: true,
      swUrl: '/sw.js',
      autoSubscribe: false,
    },
  }
)
```

`public/sw.js` mirrors the JavaScript example worker: parses `action_buttons` into `ACTION_0` / `ACTION_1`, tracks Delivered / Opened / Action Clicked when the plugin posts `SDK_CONFIG`, and opens button or payload deeplinks.

## In-app messaging and Inbox

Both demos use only the public `@zixflow/analytics-browser` API: the `Zixflow In-App Plugin` integration option passed to `AnalyticsBrowser.load`, and `analytics.inbox(...topics)`.

### What the demo does

**In-app messaging**

- Registers an `events` listener and logs `in-app:message-opened`, `in-app:message-dismissed`, `in-app:message-error` and `in-app:message-action` (with `actionName` / `actionValue`). Inbox activity arrives as `in-app-inbox:*` events.
- **Page (route)** calls `analytics.page(route)` for the chosen route. The plugin uses the page name as the route that message page rules are matched against.
- **Dismiss current message** calls `message.dismiss()` from the last `message-opened` event.
- `#inapp-slot` is the placeholder for inline messages; **Help** (`#help-button`) is a tooltip target.
- Color scheme (`default` / `system` / `auto`) and anonymous visitors (`anonymousInApp`) are selectable. `auto` follows the page's CSS `color-scheme`, which the "Page CSS color-scheme" select changes.
- Formats served: modal, inline, tooltip, floating overlay. Forms are not supported.

**Inbox**

- Lists messages with type, topics, opened state and sent time, plus total and unopened counts, and stays in sync through `inbox.onUpdates(...)`.
- Per message: `markOpened()`, `markUnopened()`, `markDeleted()` and `trackClick(response)`.
- A topic filter (comma separated) is passed to `analytics.inbox(...topics)`.
- The browser SDK has no ready-made inbox UI (bell / list), so the list is rendered by the demo.

### Config

Optional values in `.env` (see `.env.example`):

```
VITE_ZIXFLOW_INAPP_ENV=prod              # prod | dev | local
VITE_ZIXFLOW_INAPP_COLOR_SCHEME=default  # default | system | auto
VITE_ZIXFLOW_INAPP_ANONYMOUS=false       # true = also serve visitors that are not identified
```

Changing a select on the page stores the choice in `localStorage` (it overrides `.env`) and reloads, because the plugin reads its settings once when the SDK loads. The SDK is loaded with:

```ts
AnalyticsBrowser.load(
  { writeKey },
  {
    integrations: {
      'Zixflow In-App Plugin': {
        _env: 'prod',
        _logging: true,
        anonymousInApp: false,
        colorScheme: 'default',
        events: (event) => console.log(event.type, (event as CustomEvent).detail),
      },
    },
  }
)
```

The code is in `src/inapp.ts` (settings, event listener) and `src/InAppPanel.tsx` (In-app and Inbox sections).

### Dev vs prod

The plugin option `_env` selects the environment: `prod`, `dev` or `local`. Once the release described in the note below is published, these map to:

| Env | In-app service | Renderer |
|-----|----------------|----------|
| `prod` | `https://inapp-message.zixflow.com` | `https://inapp-renderer.zixflow.com/v1` |
| `dev` | `https://inapp-message.zixflow.in` | `https://inapp-renderer.zixflow.in/v1` |
| `local` | `http://localhost:8080` | the dev renderer |

Use a write key that belongs to the environment you pick.

### What to expect

- On load the log shows the plugin settings and `inbox: N messages, M unopened`.
- Messages appear when a template targets the current user (or anonymous visitor) and route. Send one from the Zixflow dashboard, then press **Page (route)**.
- Identified users: press **Identify**; the plugin then polls for that user. With **Anonymous visitors** on, visitors that are not identified are served as well.

> **Important:** in-app messages and inbox items only arrive against the production (and dev) service URLs above once a `@zixflow/analytics-browser` release that bundles the updated `zixflow-gist-web` is published. Until then the plugin still depends on the old Gist hosts, and `1.1.9` also does not send the workspace API key to the in-app service. With the published `1.1.9` the demo runs and every button calls the SDK, but no real message is expected.

## Verify

1. Click **Identify**, then **Track** / **Page**.
2. Confirm events in the Zixflow dashboard.
3. Click **Subscribe to push**, grant permission, then send a campaign push with `action_buttons`.
4. Click the notification body and each action button; confirm **Opened** / **Action Clicked** metrics.

Example `action_buttons` value:

```json
"[{\"name\":\"Shop Now\",\"deeplink\":\"https://example.com/sale\"},{\"name\":\"Remind Me\",\"deeplink\":\"\"}]"
```

## Notes

- The SDK loads once in `App.tsx` (guarded so React StrictMode does not register the in-app plugin twice) via `AnalyticsBrowser.load`.
- Service worker is served from Vite `public/sw.js` at `/sw.js`.
- For a vanilla (non-React) browser demo, see [`../javascript`](../javascript).
