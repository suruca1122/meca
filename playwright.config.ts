import { defineConfig } from '@playwright/test';
import { localEnv } from './tests/integration/env';

// Prueba completa contra la pila local de Supabase (npx supabase start + npx supabase functions serve).
const env = localEnv();

export default defineConfig({
  testDir: 'tests/e2e',
  globalSetup: './tests/integration/global-setup.ts',
  timeout: 60_000,
  workers: 1, // comparten la base de datos local
  use: { baseURL: 'http://127.0.0.1:5199', locale: 'es-ES', timezoneId: 'Europe/Madrid' },
  webServer: {
    command: 'npx vite --port 5199 --strictPort --host 127.0.0.1',
    url: 'http://127.0.0.1:5199',
    reuseExistingServer: false,
    env: { VITE_SUPABASE_URL: env.API_URL, VITE_SUPABASE_ANON_KEY: env.ANON_KEY },
  },
});
