import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright config for the Le Grimoire de Montmirail PWA.
 *
 * Wave 1c-2 will add authed-flow tests once we have a stable test-user
 * helper. For now this config auto-starts `npm run dev` and runs against
 * stubbed API hooks so the screen flows can be smoke-tested.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 1 : undefined,

  reporter: [
    ["list"],
    ["html", { outputFolder: "playwright-report", open: "never" }],
  ],

  use: {
    baseURL: "http://localhost:3000",
    // Trace on first retry — useful when CI flakes
    trace: "on-first-retry",
    // Locale matches the app
    locale: "fr-FR",
    timezoneId: "Europe/Paris",
    // Screenshot on failure to make debugging visible without a TUI
    screenshot: "only-on-failure",
  },

  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      // PWA target — phone-shaped viewport per the design (390×844)
      name: "mobile-chrome",
      use: {
        ...devices["iPhone 13"],
      },
    },
  ],

  webServer: {
    command: "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    // Pipe dev-server logs to test output for easier debug
    stdout: "pipe",
    stderr: "pipe",
  },
});
