import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// Pruebas contra la pila local de Supabase (npx supabase start).
export default defineConfig({
  resolve: {
    alias: { '@shared': fileURLToPath(new URL('./supabase/functions/_shared', import.meta.url)) },
  },
  test: {
    include: ['tests/integration/**/*.test.ts'],
    environment: 'node',
    globalSetup: ['./tests/integration/global-setup.ts'],
    fileParallelism: false,
    testTimeout: 30000,
  },
})
