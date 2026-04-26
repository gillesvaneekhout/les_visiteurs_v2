import { test, expect } from "@playwright/test";

/**
 * Auth-gate redirect tests.
 *
 * Without a session, every protected route should bounce to /login.
 * These tests run with no cookies (Playwright's fresh context default).
 */
const GATED_ROUTES = ["/", "/onboarding", "/session", "/settings"];

for (const path of GATED_ROUTES) {
  test(`unauth visit to ${path} redirects to /login`, async ({ page }) => {
    await page.goto(path);
    // The path part of the URL should be /login; query params (e.g. ?next=)
    // are allowed.
    await expect(page).toHaveURL(/\/login(\?.*)?$/);
  });
}
