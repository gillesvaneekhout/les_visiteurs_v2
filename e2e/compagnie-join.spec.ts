/**
 * /compagnie/join — joining a compagnie by code.
 *
 * Wave 2b. Two-flow spec:
 *   1. Type a 5-letter code → live preview appears (name + member count).
 *   2. Confirm with "S'asseoir au feu" → POST → redirect to /.
 *
 * Stubs (same rationale as compagnie-create.spec.ts):
 *   - /api/profile           → has_onboarded: true
 *   - /api/ration/today      → minimal ration
 *   - /api/compagnie GET     → flips from null → compagnie post-join
 *   - /api/compagnie/[code]  → preview (200 for "TWIST", 404 otherwise)
 *   - /api/compagnie/[code]/join (POST) → success, returns compagnie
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
  id: "00000000-0000-0000-0000-000000000002",
  name: "LES VISITEURS",
  sigil: "⚜",
  ration_hour: 20,
  invite_code: "TWIST",
  created_at: new Date().toISOString(),
  created_by: "another-user-id",
};

const test = base.extend({
  page: async ({ page }, use) => {
    await page.route("**/api/profile", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_PROFILE),
      });
    });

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

    let hasJoined = false;

    // Preview lookup. 200 for TWIST, 404 for anything else.
    // The route MUST come before the join handler because Playwright
    // matches in registration order; the join URL also matches this
    // pattern but POST gets handled below first.
    await page.route(
      "**/api/compagnie/*",
      async (route) => {
        const url = new URL(route.request().url());
        const segments = url.pathname.split("/").filter(Boolean);
        // /api/compagnie/[code] OR /api/compagnie/[code]/join OR
        // /api/compagnie/[id]/feed?... — only the bare [code] is the
        // preview. Skip if there's anything after the code.
        // segments: ["api", "compagnie", "<code>"] (3) → preview
        // segments: [..., "<code>", "join"] (4) → join
        // segments: [..., "<id>", "feed"] (4) → feed
        // segments: [..., "<id>", "leaderboard"] (4) → leaderboard
        if (segments.length !== 3) {
          await route.continue();
          return;
        }
        const code = segments[2];
        if (route.request().method() !== "GET") {
          await route.continue();
          return;
        }
        if (code === "TWIST") {
          await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
              compagnie: {
                id: MOCK_COMPAGNIE.id,
                name: MOCK_COMPAGNIE.name,
                sigil: MOCK_COMPAGNIE.sigil,
                ration_hour: MOCK_COMPAGNIE.ration_hour,
              },
              member_count: 3,
              is_member: false,
            }),
          });
        } else {
          await route.fulfill({
            status: 404,
            contentType: "application/json",
            body: JSON.stringify({
              error: "not_found",
              message: "Aucune compagnie sous ce sceau, ribaud.",
            }),
          });
        }
      }
    );

    // Join POST.
    await page.route("**/api/compagnie/*/join", async (route) => {
      if (route.request().method() === "POST") {
        hasJoined = true;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ compagnie: MOCK_COMPAGNIE }),
        });
      } else {
        await route.continue();
      }
    });

    // /api/compagnie GET — null before join, populated after.
    await page.route("**/api/compagnie", async (route) => {
      if (route.request().method() === "GET") {
        if (hasJoined) {
          await route.fulfill({
            status: 200,
            contentType: "application/json",
            body: JSON.stringify({
              compagnie: MOCK_COMPAGNIE,
              members: [
                {
                  user_id: "another-user-id",
                  display_name: "Tomtom",
                  favorite_character: "Jacquart",
                  role: "leader",
                  joined_at: new Date().toISOString(),
                },
                {
                  user_id: MOCK_PROFILE.id,
                  display_name: MOCK_PROFILE.display_name,
                  favorite_character: null,
                  role: "member",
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
      } else {
        await route.continue();
      }
    });

    // Empty feed/leaderboard so the home doesn't error.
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

test.describe("/compagnie/join (authed)", () => {
  test("type a code, see the preview, sit at the fire", async ({
    authed,
  }) => {
    const { page } = authed;

    await page.goto("/compagnie/join");
    await expect(page).toHaveURL(/\/compagnie\/join(\?.*)?$/);

    // Heading
    await expect(page.getByText(/Le mot de passe/i)).toBeVisible();

    // Type the code one char at a time. This catches a regression:
    // typing fewer than 5 chars should NOT trigger a preview fetch.
    const input = page.getByLabel("Code d'invitation");
    await input.fill("TWIS");
    // Confirm there's no preview yet (input below 5 chars).
    await expect(
      page.locator("text=4 chevaliers")
    ).not.toBeVisible({ timeout: 1500 });

    // Complete the code → preview lookup fires.
    await input.fill("TWIST");

    // Preview shows up: name, member count, ration time.
    await expect(page.getByText("LES VISITEURS")).toBeVisible({
      timeout: 5_000,
    });
    await expect(page.getByText(/3 chevaliers/)).toBeVisible();
    await expect(page.getByText(/ration à 20h/)).toBeVisible();

    // Click the gold CTA — "S'asseoir au feu".
    await page
      .getByRole("button", { name: /S'asseoir au feu/i })
      .click();

    // Land on / and see CompagnieHome.
    await expect(page).toHaveURL(/\/$/, { timeout: 10_000 });
    // The compagnie name appears multiple times on the home (kicker
    // strip + hero title). We just need at least one — `.first()` is
    // a stable strict-mode dodge here.
    await expect(
      page.getByText(/LES VISITEURS/i).first()
    ).toBeVisible({ timeout: 5_000 });
  });

  test("a wrong code shows the not-found message", async ({ authed }) => {
    const { page } = authed;
    await page.goto("/compagnie/join");

    // Type a 5-letter code that won't resolve.
    const input = page.getByLabel("Code d'invitation");
    await input.fill("HELLO");

    // Wait for the preview lookup to fail and the message to render.
    await expect(
      page.getByText(/Aucune compagnie sous ce sceau, ribaud/i)
    ).toBeVisible({ timeout: 5_000 });

    // Confirm CTA is disabled when there's no preview.
    await expect(
      page.getByRole("button", { name: /S'asseoir au feu/i })
    ).toBeDisabled();
  });
});
