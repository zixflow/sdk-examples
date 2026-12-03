import { useCallback, useEffect, useState } from 'react'
import type {
  Analytics,
  ColorScheme,
  InboxMessage,
} from '@zixflow/analytics-browser'
import {
  dismissCurrentMessage,
  saveInAppConfig,
  type InAppConfig,
  type InAppEnv,
} from './inapp'

const ROUTES = ['/home', '/products', '/contact/support', '/admin/dashboard']

type Props = {
  analytics: Analytics | null
  config: InAppConfig
  log: (message: string) => void
}

function errorText(err: unknown) {
  return err instanceof Error ? err.message : String(err)
}

export default function InAppPanel({ analytics, config, log }: Props) {
  const [route, setRoute] = useState(ROUTES[0])
  const [pageScheme, setPageScheme] = useState('')
  const [topicsText, setTopicsText] = useState('')
  const [messages, setMessages] = useState<InboxMessage[]>([])

  const topics = topicsText
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
  const topicsKey = topics.join(',')

  // Plugin settings are read when the SDK loads: store the change and reload.
  const changeConfig = (patch: Partial<InAppConfig>) => {
    saveInAppConfig({ ...config, ...patch })
    window.location.reload()
  }

  // Only affects colorScheme 'auto', which follows the page's CSS color-scheme.
  useEffect(() => {
    document.documentElement.style.colorScheme = pageScheme
  }, [pageScheme])

  const refreshInbox = useCallback(async () => {
    if (!analytics?.inbox) return
    try {
      const inbox = analytics.inbox(...(topicsKey ? topicsKey.split(',') : []))
      const [list, total, unopened] = await Promise.all([
        inbox.messages(),
        inbox.total(),
        inbox.totalUnopened(),
      ])
      setMessages(list)
      log(`inbox: ${total} messages, ${unopened} unopened`)
    } catch (err) {
      log(`Error: ${errorText(err)}`)
      console.error(err)
    }
  }, [analytics, topicsKey, log])

  // Keep the list in sync: the SDK calls back whenever the inbox changes.
  useEffect(() => {
    if (!analytics?.inbox) return
    let unsubscribe: (() => void) | undefined
    try {
      const inbox = analytics.inbox(...(topicsKey ? topicsKey.split(',') : []))
      unsubscribe = inbox.onUpdates(setMessages)
    } catch (err) {
      log(`Error: ${errorText(err)}`)
    }
    void refreshInbox()
    return () => unsubscribe?.()
  }, [analytics, topicsKey, log, refreshInbox])

  const run = async (label: string, fn: () => Promise<void> | void) => {
    try {
      await fn()
      log(label)
    } catch (err) {
      log(`Error: ${errorText(err)}`)
      console.error(err)
    }
  }

  const sendPage = () =>
    run(`page: ${route}`, async () => {
      // The plugin uses the page name (falling back to the URL) as the route
      // that the message page rules are matched against.
      await analytics?.page(route)
    })

  const dismiss = () => {
    if (!dismissCurrentMessage()) {
      log('no message is showing')
      return
    }
    log('dismiss current message')
  }

  const unopened = messages.filter((m) => !m.opened).length
  const disabled = !analytics

  return (
    <>
      <section className="panel">
        <h2>In-app messaging</h2>
        <div className="fields">
          <label>
            Environment
            <select
              value={config.env}
              onChange={(e) => changeConfig({ env: e.target.value as InAppEnv })}
            >
              <option value="prod">prod</option>
              <option value="dev">dev</option>
              <option value="local">local</option>
            </select>
          </label>
          <label>
            Color scheme
            <select
              value={config.colorScheme}
              onChange={(e) =>
                changeConfig({ colorScheme: e.target.value as ColorScheme })
              }
            >
              <option value="default">default (light)</option>
              <option value="system">system (OS)</option>
              <option value="auto">auto (page CSS)</option>
            </select>
          </label>
          <label>
            Page CSS color-scheme (for auto)
            <select
              value={pageScheme}
              onChange={(e) => setPageScheme(e.target.value)}
            >
              <option value="">unset</option>
              <option value="light">light</option>
              <option value="dark">dark</option>
            </select>
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={config.anonymous}
              onChange={(e) => changeConfig({ anonymous: e.target.checked })}
            />
            Anonymous visitors (anonymousInApp)
          </label>
        </div>
        <p className="hint">
          Changing environment, color scheme or anonymous mode reloads the page,
          because the plugin reads them once when the SDK loads.
        </p>

        <div className="grid">
          <select
            aria-label="Route"
            value={route}
            onChange={(e) => setRoute(e.target.value)}
          >
            {ROUTES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <button disabled={disabled} onClick={() => void sendPage()}>
            Page (route)
          </button>
          <button
            className="secondary"
            disabled={disabled}
            onClick={dismiss}
          >
            Dismiss current message
          </button>
          <button id="help-button" className="secondary" type="button">
            Help
          </button>
        </div>
        <p className="hint">
          <strong>Page (route)</strong> calls <code>analytics.page(route)</code>
          , which makes the plugin poll for messages whose page rules match that
          route. The Help button is a tooltip target (<code>#help-button</code>
          ).
        </p>

        <div id="inapp-slot" className="slot">
          Inline slot (<code>#inapp-slot</code>): inline in-app messages render
          here.
        </div>
      </section>

      <section className="panel">
        <h2>Inbox</h2>
        <div className="fields">
          <label>
            Topics (comma separated, empty = all)
            <input
              value={topicsText}
              placeholder="offers, news"
              onChange={(e) => setTopicsText(e.target.value)}
            />
          </label>
        </div>
        <div className="grid">
          <button disabled={disabled} onClick={() => void refreshInbox()}>
            Refresh inbox
          </button>
          <span className="count">
            {messages.length} total · {unopened} unopened
          </span>
        </div>
        {messages.length === 0 ? (
          <p className="hint">No inbox messages.</p>
        ) : (
          <ul className="inbox">
            {messages.map((m) => (
              <li key={m.messageId} className={m.opened ? '' : 'unopened'}>
                <div>
                  <strong>{m.type || 'message'}</strong>{' '}
                  <span className="meta">
                    {m.opened ? 'opened' : 'unopened'} · topics:{' '}
                    {m.topics.join(', ') || 'none'} · sent{' '}
                    {m.sentAt.toLocaleString()}
                  </span>
                  <div className="meta">{m.messageId}</div>
                </div>
                <div className="grid">
                  <button
                    onClick={() =>
                      void run(`markOpened ${m.messageId}`, () =>
                        m.markOpened()
                      )
                    }
                  >
                    Mark opened
                  </button>
                  <button
                    className="secondary"
                    onClick={() =>
                      void run(`markUnopened ${m.messageId}`, () =>
                        m.markUnopened()
                      )
                    }
                  >
                    Mark unopened
                  </button>
                  <button
                    className="secondary"
                    onClick={() =>
                      void run(`trackClick ${m.messageId}`, () =>
                        m.trackClick('example-action')
                      )
                    }
                  >
                    Track click
                  </button>
                  <button
                    className="danger"
                    onClick={() =>
                      void run(`delete ${m.messageId}`, () => m.markDeleted())
                    }
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <p className="hint">
          Uses <code>analytics.inbox(...topics)</code>. The browser SDK has no
          ready-made inbox UI, so the list above is rendered by this demo.
        </p>
      </section>
    </>
  )
}
