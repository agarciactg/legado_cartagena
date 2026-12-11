import { defineConfig } from '@playwright/test';

// Usa el Google Chrome instalado en el sistema (no descarga navegadores).
export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  use: { baseURL: 'http://localhost:5173', channel: 'chrome', reducedMotion: 'reduce' },
  projects: [
    { name: 'movil-390', use: { viewport: { width: 390, height: 844 }, hasTouch: true } },
    { name: 'escritorio-1440', use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: { command: 'npm run dev', url: 'http://localhost:5173', reuseExistingServer: true },
});
