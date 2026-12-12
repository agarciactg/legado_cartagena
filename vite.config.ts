/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 5173,
    allowedHosts: ['breezy-amuck-scientist.ngrok-free.dev'],
    // COOP relajado en desarrollo para que el popup de Google OAuth pueda cerrarse.
    headers: {
      'Cross-Origin-Opener-Policy': 'unsafe-none',
      'Cross-Origin-Embedder-Policy': 'unsafe-none',
    },
    proxy: {
      // Redirige /api/v1/* al backend FastAPI (docker compose up en :8000).
      // En producción este proxy no existe: el servidor real resuelve /api/v1.
      '/api/v1': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    // Las pruebas de formularios escriben muchos campos: margen bajo carga en paralelo.
    testTimeout: 15_000,
    include: ['src/**/*.test.{ts,tsx}', 'functions/src/**/*.test.ts'],
    css: false,
  },
});
