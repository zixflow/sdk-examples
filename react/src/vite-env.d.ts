/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ZIXFLOW_WRITE_KEY?: string
  readonly VITE_ZIXFLOW_INAPP_ENV?: string
  readonly VITE_ZIXFLOW_INAPP_COLOR_SCHEME?: string
  readonly VITE_ZIXFLOW_INAPP_ANONYMOUS?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
