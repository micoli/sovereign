import { defineConfig } from '@playwright/test'

const PORT = 4183

// The reference screen is a small phone, held in portrait.
export default defineConfig({
  testDir: 'e2e',
  timeout: process.env.CI ? 240_000 : 90_000,
  fullyParallel: true,
  workers: 3,
  use: {
    baseURL: `http://localhost:${PORT}`,
    locale: 'fr-FR',
    viewport: { width: 375, height: 667 },
    hasTouch: true,
    trace: 'retain-on-failure',
    launchOptions: { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] },
  },
  webServer: {
    command: `npx vite build && npx vite preview --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
  },
})
