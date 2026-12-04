/// Runtime configuration for the Zixflow Flutter SDK demo.
///
/// Prefer `--dart-define=ZIXFLOW_API_KEY=...` (see README). Falls back to
/// [zixflowApiKeyDefault] when the define is not set.
class AppConfig {
  /// Zixflow API key from Settings → Developers → API Keys.
  /// Prefer `--dart-define=ZIXFLOW_API_KEY=...` (see README) over editing this default.
  static const String zixflowApiKeyDefault = 'YOUR_API_KEY';

  static const String zixflowApiKey = String.fromEnvironment(
    'ZIXFLOW_API_KEY',
    defaultValue: zixflowApiKeyDefault,
  );

  static const bool enableLocation = true;

  /// When `true`, initializes Firebase + push handlers (FCM + action buttons).
  /// Defaults to `true` since `google-services.json` is bundled — see README.
  /// Override at run time with `--dart-define=ENABLE_PUSH=false`.
  static const bool enablePush = bool.fromEnvironment(
    'ENABLE_PUSH',
    defaultValue: true,
  );

  static const String demoDeviceToken = 'demo-fcm-device-token';

  /// Enables the in-app messaging + inbox module (`InAppConfig` in
  /// `ZixflowConfig`). Override with `--dart-define=ENABLE_INAPP=false`.
  static const bool enableInApp = bool.fromEnvironment(
    'ENABLE_INAPP',
    defaultValue: true,
  );

  /// Element id the inline message placeholder listens on. It must match the
  /// element id set on the inline message in the Zixflow dashboard.
  /// Override with `--dart-define=ZIXFLOW_INLINE_ELEMENT_ID=...`.
  static const String inlineElementId = String.fromEnvironment(
    'ZIXFLOW_INLINE_ELEMENT_ID',
    defaultValue: 'demo-inline',
  );
}
