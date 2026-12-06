// Smoke tests for www.hydholidays.com. Serves the repo locally (scripts/serve.js) unless BASE_URL is set,
// e.g. BASE_URL=https://<preview>.vercel.app npx playwright test
const { defineConfig, devices } = require('@playwright/test');
const local = !process.env.BASE_URL;
module.exports = defineConfig({
  testDir: '.',
  timeout: 30_000,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: process.env.BASE_URL || 'http://localhost:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  webServer: local ? { command: 'node ../scripts/serve.js 4173', url: 'http://localhost:4173/', reuseExistingServer: true } : undefined,
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
    { name: 'mobile-chrome', use: { ...devices['Pixel 7'] } },
    { name: 'mobile-safari', use: { ...devices['iPhone 13'] } },
  ],
});
