import { defineConfig } from '@playwright/test';

// Usa el Google Chrome instalado en el sistema (no descarga navegadores).
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 90_000,
  // El paso 1 crea cuenta y perfil reales (emulador): damos margen a las aserciones.
  expect: { timeout: 15_000 },
  use: { baseURL: 'http://localhost:5173', channel: 'chrome', reducedMotion: 'reduce' },
  projects: [
    { name: 'movil-390', use: { viewport: { width: 390, height: 844 }, hasTouch: true } },
    { name: 'escritorio-1440', use: { viewport: { width: 1440, height: 900 } } },
  ],
  // Autenticación real contra Firebase Emulator Suite (proyecto demo, sin credenciales).
  webServer: [
    { command: 'npm run emulators', url: 'http://127.0.0.1:9099', reuseExistingServer: true, timeout: 120_000 },
    { command: 'npm run dev', url: 'http://localhost:5173', reuseExistingServer: true },
  ],
});
