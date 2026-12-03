# Zixflow JavaScript (Browser) SDK Example

Plain HTML/CSS/JS feature demo for [`@zixflow/analytics-browser@1.1.9`](https://cdn.jsdelivr.net/npm/@zixflow/analytics-browser@1.1.9) via jsDelivr UMD (no npm, Vite, or build step). Covers core analytics, in-app messaging, inbox and web push.

Docs: [Quick Start](https://docs.zixflow.com/documentation/sdk/javascript/quick-start) · [Core Features](https://docs.zixflow.com/documentation/sdk/javascript/core-features) · [Web Push](https://docs.zixflow.com/documentation/sdk/javascript/web-push-notifications) · [Installation](https://docs.zixflow.com/documentation/sdk/javascript/installation)

## Prerequisites

- A Zixflow **write key** from **Settings → Developers → Write Keys**
- Optional: Python 3 if you want web push (`./serve.sh`)

## Setup

1. Edit `config.js` and replace `YOUR_WRITE_KEY` with your write key.
2. Open `index.html` in your browser (double-click or File → Open).

Core identify / track / page works over `file://`. Web push does **not** — browsers block service workers on `file://`. For push:

```bash
cd sdk-examples/javascript
./serve.sh
```

Then open [http://localhost:8080](http://localhost:8080). Optional: `PORT=3000 ./serve.sh`

## What you can try

| Button | SDK API |
|--------|---------|
| Identify / Track / Page / Screen / Group / Alias / Reset | Core features |
| Ready / User / Set anonymous ID / Toggle debug | Browser helpers |
| Page (route) / Dismiss current message | `analytics.page(route)` / `message.dismiss()` |
| Refresh inbox, Mark opened / unopened, Track click, Delete | `analytics.inbox(...topics)` and `InboxMessage` methods |
| Subscribe / Unsubscribe | `subscribeToPush(analytics)` / `unsubscribeFromPush(analytics)` |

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

Edit `config.js`:

```js
window.ZIXFLOW_WRITE_KEY = 'YOUR_WRITE_KEY'
window.ZIXFLOW_INAPP = { env: 'prod', colorScheme: 'default', anonymous: false }
```

Changing a select on the page stores the choice in `localStorage` and reloads, because the plugin reads its settings once when the SDK loads. The SDK is loaded with:

```js
AnalyticsBrowser.load(
  { writeKey },
  {
    integrations: {
      'Zixflow In-App Plugin': {
        _env: 'prod', // 'prod' | 'dev' | 'local'
        _logging: true,
        anonymousInApp: false,
        colorScheme: 'default', // 'default' | 'system' | 'auto'
        events: (event) => console.log(event.type, event.detail),
      },
    },
  }
)
```

The logic is in `inapp.js`; `app.js` only passes its `integrations()` to `load` and calls `attach(analytics)`.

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
3. For web push: use `./serve.sh`, grant notification permission, then Subscribe.
4. Send a push with `action_buttons` (JSON string, max 2). Click the body and each button; confirm **Opened** / **Action Clicked** in campaign metrics.

Example `action_buttons` payload value:

```json
"[{\"name\":\"Shop Now\",\"deeplink\":\"https://example.com/sale\"},{\"name\":\"Remind Me\",\"deeplink\":\"\"}]"
```

`sw.js` maps these to Web Notification actions `ACTION_0` / `ACTION_1`, keeps the full payload in `notification.data`, and tracks via CDP when the WebPush plugin posts `SDK_CONFIG` (write key). After **Identify**, the page also posts `SET_USER_ID` to the worker.

## Notes

- Loads `https://cdn.jsdelivr.net/npm/@zixflow/analytics-browser@1.1.9/dist/umd/index.js`, then calls `AnalyticsBrowser.load` and `analytics.page()` on load.
- `cdn-path-fix.js` rewrites UMD lazy-chunk URLs from the broken `cdp.zixflow.com/analytics-next/bundles/` path to the jsDelivr UMD folder.
- In-app messaging and inbox: `inapp.js`.
- Web push uses `sw.js` in this folder (action buttons + delivery/open/action tracking).
- For a React + npm demo, see [`../react`](../react).
