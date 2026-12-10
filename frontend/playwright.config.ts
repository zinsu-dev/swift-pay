import { defineConfig } from '@playwright/test';

/**
 * E2E suite runs against the Vite dev server with MSW mocks enabled
 * (VITE_USE_MOCKS=true), so no real backend or network is required.
 *
 * Browser note: we reuse the system Chrome (`channel: 'chrome'`) instead
 * of downloading Playwright's bundled Chromium. Override with
 * PW_CHANNEL=chromium (plus `npx playwright install chromium`) on
 * machines without Chrome, e.g. CI runners.
 */
const channel = (process.env.PW_CHANNEL ?? 'chrome') as 'chrome' | 'chromium' | undefined;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 1,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  outputDir: 'test-results',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    channel,
  },
  webServer: {
    command: 'npm run dev -- --port 5173 --strictPort',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      VITE_USE_MOCKS: 'true',
      VITE_REQUIRE_PIN: 'true',
      VITE_PAYSTACK_TEST_MODE: 'true',
      VITE_DEMO_EMAIL: 'demo@swiftpay.ng',
      VITE_DEMO_PASSWORD: 'Demo1234',
    },
  },
  projects: [{ name: 'e2e' }],
});
