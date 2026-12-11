/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_USE_MOCKS?: string;
  readonly VITE_SHOW_DEV_TOOLS?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
