import {
  InAppEvents,
  type ColorScheme,
  type Integrations,
  type InAppPluginSettings,
} from '@zixflow/analytics-browser'

export const INAPP_PLUGIN_NAME = 'Zixflow In-App Plugin'

export type InAppEnv = 'prod' | 'dev' | 'local'

export type InAppConfig = {
  env: InAppEnv
  colorScheme: ColorScheme
  anonymous: boolean
}

const STORAGE_KEY = 'zixflow-inapp-config'

const envDefaults: InAppConfig = {
  env: (import.meta.env.VITE_ZIXFLOW_INAPP_ENV as InAppEnv) || 'prod',
  colorScheme:
    (import.meta.env.VITE_ZIXFLOW_INAPP_COLOR_SCHEME as ColorScheme) ||
    'default',
  anonymous: import.meta.env.VITE_ZIXFLOW_INAPP_ANONYMOUS === 'true',
}

// The plugin reads these once, when AnalyticsBrowser.load runs, so the demo
// stores changes and reloads the page instead of mutating a running SDK.
export function loadInAppConfig(): InAppConfig {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')
    return { ...envDefaults, ...saved }
  } catch {
    return envDefaults
  }
}

export function saveInAppConfig(config: InAppConfig) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(config))
}

// The message the plugin reported as shown most recently, so the demo can
// dismiss it from outside (the plugin hands out `message.dismiss()` on events).
let currentMessage: { dismiss: () => void } | null = null

export function dismissCurrentMessage(): boolean {
  if (!currentMessage) return false
  currentMessage.dismiss()
  currentMessage = null
  return true
}

export function buildInAppSettings(
  config: InAppConfig,
  log: (message: string) => void
): InAppPluginSettings {
  return {
    _env: config.env,
    _logging: true,
    anonymousInApp: config.anonymous,
    colorScheme: config.colorScheme,
    // Receives in-app:message-opened | -dismissed | -error | -action and the
    // in-app-inbox:* events as CustomEvents.
    events: (event) => {
      const detail = (event as CustomEvent).detail ?? {}
      if (event.type === InAppEvents.MessageOpened) {
        currentMessage = detail.message ?? null
      } else if (event.type === InAppEvents.MessageDismissed) {
        currentMessage = null
      }
      const { message: _message, ...info } = detail
      log(`${event.type} ${JSON.stringify(info)}`)
    },
  }
}

// `integrations` is typed as JSON, but the plugin takes a function (`events`), so it needs a cast.
export function inAppIntegration(
  config: InAppConfig,
  log: (message: string) => void
): Integrations {
  return {
    [INAPP_PLUGIN_NAME]: buildInAppSettings(config, log) as unknown as Record<
      string,
      never
    >,
  }
}
