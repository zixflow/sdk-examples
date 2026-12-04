import {
  ZixflowConfig,
  ZixflowLogLevel,
  PushClickBehaviorAndroid,
  ZixflowColorScheme,
} from 'zixflow-reactnative';

/**
 * Set your API key here after copying from .env.example.
 * Do not commit real keys to version control.
 */
export const ZIXFLOW_API_KEY = 'YOUR_API_KEY';

/**
 * Enables the in-app messaging + inbox module (`inApp` in the SDK config).
 * The module reuses the API key above; there is no separate key.
 */
export const ENABLE_INAPP = true;

/** Initial in-app color scheme (changeable at runtime on the In-app screen). */
export const INAPP_COLOR_SCHEME = ZixflowColorScheme.Auto;

/**
 * Element id the inline message placeholder listens on. It must match the
 * element id set on the inline message in the Zixflow dashboard.
 */
export const INLINE_ELEMENT_ID = 'demo-inline';

export function isApiKeyConfigured(): boolean {
  return Boolean(ZIXFLOW_API_KEY) && ZIXFLOW_API_KEY !== 'YOUR_API_KEY';
}

export function buildZixflowConfig(): ZixflowConfig {
  return {
    apiKey: ZIXFLOW_API_KEY,
    logLevel: ZixflowLogLevel.Debug,
    autoTrackDeviceAttributes: true,
    trackApplicationLifecycleEvents: true,
    // Presence of `inApp` enables the in-app messaging + inbox module.
    inApp: ENABLE_INAPP ? { colorScheme: INAPP_COLOR_SCHEME } : undefined,
    // Registers ModuleMessagingPushFCM on Android. Action buttons are attached
    // in native code (PushActionButtonsInstaller) because the RN bridge does
    // not expose setNotificationCallback from JS.
    push: {
      android: {
        pushClickBehavior: PushClickBehaviorAndroid.ActivityPreventRestart,
      },
    },
  };
}
