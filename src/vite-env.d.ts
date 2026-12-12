/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_USE_MOCKS?: string;
  readonly VITE_SHOW_DEV_TOOLS?: string;
  /* Firebase (configuración PÚBLICA del cliente web; no son secretos). */
  readonly VITE_FIREBASE_API_KEY?: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN?: string;
  readonly VITE_FIREBASE_PROJECT_ID?: string;
  readonly VITE_FIREBASE_APP_ID?: string;
  readonly VITE_FIREBASE_USE_EMULATOR?: string;
  readonly VITE_FIREBASE_EMULATOR_HOST?: string;
  /* Google Maps JavaScript API (clave de navegador restringida por dominio). */
  readonly VITE_GOOGLE_MAPS_API_KEY?: string;
  readonly VITE_GOOGLE_MAPS_MAP_ID?: string;
  /* Eva: URL pública de la función de servidor (la clave de la IA vive en el servidor). */
  readonly VITE_EVA_API_URL?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
