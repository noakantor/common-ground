import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests',
  timeout: 25_000,
  fullyParallel: true,
  expect: { timeout: 4_000 },
  maxFailures: 6,
  workers: 4,
  use: { baseURL: 'http://localhost:4317', channel: 'chrome', actionTimeout: 4_000, viewport: { width: 1440, height: 900 } },
  webServer: { command: 'npm run build && npx vite preview --port 4317 --strictPort', url: 'http://localhost:4317', reuseExistingServer: false },
})
