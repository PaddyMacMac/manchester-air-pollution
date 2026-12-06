import { defineConfig, devices } from '@playwright/test'

const PORT = 4174

/**
 * End-to-end tests in a real browser against the demo build, which runs the whole app on the
 * bundled sample export with no backend. `npm run e2e` builds it and starts `vite preview`.
 *
 * Playwright's own Chromium is used by default (`npm run e2e:install` fetches it). To use an
 * installed Chrome instead, set MTP_E2E_CHANNEL=chrome.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'en-GB',
    timezoneId: 'Europe/London',
  },
  // Where `npm run build:demo` writes the static site, for the test that serves it from a sub-folder.
  metadata: { staticDir: 'dist-demo' },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 }, channel: process.env.MTP_E2E_CHANNEL },
      grepInvert: /@mobile/,
    },
    {
      name: 'mobile',
      use: { ...devices['Pixel 7'], channel: process.env.MTP_E2E_CHANNEL },
      grep: /@mobile/,
    },
  ],
  webServer: {
    command: 'npm run build:demo && npm run preview:demo',
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
})
