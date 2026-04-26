/**
 * /compagnie/new — sealing a new compagnie.
 *
 * Wave 2b. Walks an authed user through the create form and asserts
 * we land back on / with the new compagnie's name visible.
 *
 * Why we stub /api/compagnie + /api/profile here
 * ──────────────────────────────────────────────
 * The backend agent (feature/wave-2a-compagnies-api) is shipping the
 * route handlers in parallel — they aren't merged on main yet. To
 * test the screen flow in isolation we intercept all `/api/compagnie*`
 * and `/api/compagnie` requests at the network layer, returning a
 * deterministic response that matches the locked contract in
 * lib/api/types.ts.
 *
 * Also stubbed:
 *   - /api/profile  → returns has_onboarded:true so the home page
 *                     doesn't redirect to /onboarding before our
 *                     assertions run.
 *   - /api/ration/today → minimal payload so the home renders.
 */

import { test as base, expect } from "./auth-helpers";

const MOCK_PROFILE = {
  id: "test-user-id-placeholder",
  display_name: "Pèlerin de test",
  devise: null,
  favorite_character: null,
  voice_pref: "jacquouille",
  notifs_on: true,
  ration_hour: 20,
  has_onboarded: true,
} as const;

const MOCK_COMPAGNIE = {
  id: "00000000-0000-0000-0000-000000000001",
  name: "LES VISITEURS",
  sigil: "⚜",
  ration_hour: 20,
  invite_code: "TWIST",
  created_at: new Date().toISOString(),
  created_by: "test-user-id-placeholder",
};

const test = base.extend({
  page: async ({ page }, use) => {
    // /api/profile — pretend the user has finished onboarding.
    await page.route("**/api/profile", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_PROFILE),
      });
    });

    // /api/ration/today — minimal stub so the home page can render
    // (used after the redirect home).
    await page.route("**/api/ration/today", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ration_id: 1,
          date: new Date().toISOString().slice(0, 10),
          theme: "Initiation",
          quote_ids: ["v1-q01"],
          already_completed: false,
        }),
      });
    });

    // /api/compagnie GET + POST + DELETE — toggled by an in-test flag.
    // Before POST: GET returns null (no compagnie). After POST: GET
    // returns the freshly-created compagnie + the test user as leader.
    let hasCompagnie = false;

    await page.route("**/api/compagnie", async (route) => {
      const method = route.request().method();
      if (method === "GET") {
        if (hasCompagnie) {
          await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
              compagnie: MOCK_COMPAGNIE,
              members: [
                {
                  user_id: MOCK_PROFILE.id,
                  display_name: MOCK_PROFILE.display_name,
                  favorite_character: null,
                  role: "leader",
                  joined_at: new Date().toISOString(),
                },
              ],
            }),
          });
        } else {
          await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({ compagnie: null, members: [] }),
          });
        }
      } else if (method === "POST") {
        // Create the compagnie. We don't validate the request body in
        // the stub — the contract test belongs to the backend agent's
        // wave; here we only assert the screen flow.
        hasCompagnie = true;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ compagnie: MOCK_COMPAGNIE }),
        });
      } else {
        await route.continue();
      }
    });

    // Feed/leaderboard — empty, in case the home renders them
    // before assertions complete.
    await page.route("**/api/compagnie/*/feed*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ events: [], next_cursor: null }),
      });
    });
    await page.route("**/api/compagnie/*/leaderboard*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ sort: "xp", entries: [] }),
      });
    });

    await use(page);
  },
});

test.describe("/compagnie/new (authed)", () => {
  test("sealing a compagnie redirects home and shows the name", async ({
    authed,
  }) => {
    const { page } = authed;

    await page.goto("/compagnie/new");
    await expect(page).toHaveURL(/\/compagnie\/new(\?.*)?$/);

    // Heading
    await expect(
      page.getByText(/Sceller une compagnie/i)
    ).toBeVisible();

    // Default name is pre-filled. Clear and type our test value.
    const nameInput = page.getByLabel("Nom de la compagnie");
    await nameInput.fill("LES VISITEURS");

    // Sigil — first option (⚜) is selected by default; we don't change it.
    await expect(
      page.getByRole("radio", { name: /Fleur de lys/ })
    ).toHaveAttribute("aria-checked", "true");

    // Submit — clicks the gold CTA.
    await page
      .getByRole("button", { name: /Sceller la compagnie/i })
      .click();

    // We land back on / with the compagnie home.
    await expect(page).toHaveURL(/\/$/, { timeout: 10_000 });
    // CompagnieHero renders the compagnie name. The name appears in
    // two places (kicker strip + hero title) on the home — `.first()`
    // dodges the strict-mode collision.
    await expect(
      page.getByText(/LES VISITEURS/i).first()
    ).toBeVisible({ timeout: 5_000 });
    // The invite code from the mock should be visible.
    await expect(page.getByText(/TWIST/)).toBeVisible();
  });
});
