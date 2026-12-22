import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ mode }) => ({
  // The online copy may sit in any folder, so its files are found relative to the page.
  base: mode === 'online' ? './' : '/',
  plugins: [react()],
  test: { include: ['src/**/*.test.ts'] },
}))

export default defineConfig({
  base: '/common-ground/',
  plugins: [react()],
})
