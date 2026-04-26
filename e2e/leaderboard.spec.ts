/**
 * /compagnie — Tableau d'honneur (leaderboard tabs).
 *
 * Wave 2b. Renders the screen with a mocked compagnie + leaderboard,
 * verifies tab switching swaps the data shown.
 *
 * Stubs:
 *   - /api/profile          → has_onboarded:true so we don't redirect
 *   - /api/compagnie GET    → returns the compagnie + members
 *   - /api/compagnie/[id]/leaderboard?sort=xp|streak|mastered
 *                           → different orderings + values per sort
 *   - /api/compagnie/[id]/feed → empty (the leaderboard page doesn't
 *                                 render the feed but the home cache
 *                                 may prefetch it)
 */

import { test as base, expect } from "./auth-helpers";

const MOCK_PROFILE = {
  id: "00000000-0000-0000-0000-000000000099",
  display_name: "Pèlerin de test",
  devise: null,
  favorite_character: null,
  voice_pref: "jacquouille",
  notifs_on: true,
  ration_hour: 20,
  has_onboarded: true,
} as const;

const COMPAGNIE_ID = "00000000-0000-0000-0000-000000000003";
const MOCK_COMPAGNIE = {
  id: COMPAGNIE_ID,
  name: "LES VISITEURS",
  sigil: "⚜",
  ration_hour: 20,
  invite_code: "TWIST",
  created_at: new Date().toISOString(),
  created_by: MOCK_PROFILE.id,
};

const MOCK_MEMBERS = [
  {
    user_id: MOCK_PROFILE.id,
    display_name: MOCK_PROFILE.display_name,
    favorite_character: null,
    role: "leader" as const,
    joined_at: new Date().toISOString(),
  },
  {
    user_id: "u-bertrand",
    display_name: "Bertrand",
    favorite_character: "Jacquouille",
    role: "member" as const,
    joined_at: new Date().toISOString(),
  },
  {
    user_id: "u-yann",
    display_name: "Yann",
    favorite_character: null,
    role: "member" as const,
    joined_at: new Date().toISOString(),
  },
];

// Distinct numeric values per tab so we can assert that the screen is
// reading the right column.
function leaderboardFor(sort: "xp" | "streak" | "mastered") {
  // Bertrand wins on xp; Pèlerin wins on streak; Yann is always lanterne rouge.
  const base = [
    {
      user_id: "u-bertrand",
      display_name: "Bertrand",
      favorite_character: "Jacquouille",
      xp: 2120,
      streak: 4,
      mastered_count: 22,
      rank_key: "chevalier" as const,
    },
    {
      user_id: MOCK_PROFILE.id,
      display_name: MOCK_PROFILE.display_name,
      favorite_character: null,
      xp: 1840,
      streak: 7,
      mastered_count: 18,
      rank_key: "chevalier" as const,
    },
    {
      user_id: "u-yann",
      display_name: "Yann",
      favorite_character: null,
      xp: 120,
      streak: 0,
      mastered_count: 1,
      rank_key: "pelerin" as const,
    },
  ];

  // Sort by the requested field, descending; assign positions.
  const sorted = [...base].sort((a, b) => {
    if (sort === "xp") return b.xp - a.xp;
    if (sort === "streak") return b.streak - a.streak;
    return b.mastered_count - a.mastered_count;
  });
  const lastIdx = sorted.length - 1;
  return sorted.map((e, i) => ({
    ...e,
    position: i + 1,
    is_lanterne_rouge: i === lastIdx,
  }));
}

const test = base.extend({
  page: async ({ page }, use) => {
    await page.route("**/api/profile", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(MOCK_PROFILE),
      });
    });

    await page.route("**/api/compagnie", async (route) => {
      if (route.request().method() === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            compagnie: MOCK_COMPAGNIE,
            members: MOCK_MEMBERS,
          }),
        });
      } else {
        await route.continue();
      }
    });

    // Leaderboard route — read the `?sort=` param and respond accordingly.
    await page.route(
      "**/api/compagnie/*/leaderboard*",
      async (route) => {
        const url = new URL(route.request().url());
        const sortParam = url.searchParams.get("sort") ?? "xp";
        const sort = (
          ["xp", "streak", "mastered"].includes(sortParam)
            ? sortParam
            : "xp"
        ) as "xp" | "streak" | "mastered";
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            sort,
            entries: leaderboardFor(sort),
          }),
        });
      }
    );

    // Feed — just in case the home / leaderboard cache it.
    await page.route("**/api/compagnie/*/feed*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ events: [], next_cursor: null }),
      });
    });

    // Ration / share — no-op so the cache doesn't error if cross-fetched.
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

    await use(page);
  },
});

test.describe("/compagnie (authed leaderboard)", () => {
  test("XP tab shows Bertrand on top + lanterne rouge", async ({
    authed,
  }) => {
    const { page } = authed;
    await page.goto("/compagnie");
    await expect(page).toHaveURL(/\/compagnie(\?.*)?$/);

    // Header
    await expect(page.getByText(/Tableau d'honneur/i)).toBeVisible();

    // Default tab is XP — Bertrand should appear first by xp (2120).
    // We can find his name + the xp number nearby.
    await expect(page.getByText("Bertrand")).toBeVisible({
      timeout: 5_000,
    });
    await expect(page.getByText("2 120")).toBeVisible();

    // Lanterne rouge — Yann.
    await expect(page.getByText(/Lanterne rouge/i).first()).toBeVisible();
    // The "Lanterne rouge du jour" callout block at the bottom shows
    // Yann's name and his mastered count (1 phrase).
    await expect(page.getByText(/Yann a /)).toBeVisible();
  });

  test("switching to Streak tab swaps numbers + leader", async ({
    authed,
  }) => {
    const { page } = authed;
    await page.goto("/compagnie");

    // Wait for default (XP) tab to load — give it longer than the
    // standard 5s in case the dev server is cold-starting on first run
    // or some specs are running in parallel.
    await expect(page.getByText("Bertrand")).toBeVisible({
      timeout: 10_000,
    });

    // Click the Streak tab
    await page.getByRole("tab", { name: "Streak" }).click();

    // The kicker copy changes to the streak description — this is the
    // most stable signal that the tab actually swapped (the numbers
    // change but their text values can collide with other content).
    await expect(
      page.getByText(/Jours de séance d'affilée/i)
    ).toBeVisible({ timeout: 5_000 });

    // After swap, "Pèlerin de test" has streak 7 — their leaderboard
    // row label reads "7 jours d'affilée". Match that copy directly;
    // it's stable and unique to the streak tab.
    await expect(
      page.getByText(/7 jours d'affilée/i)
    ).toBeVisible({ timeout: 5_000 });
  });

  test("switching to Maîtrisées tab shows mastered counts", async ({
    authed,
  }) => {
    const { page } = authed;
    await page.goto("/compagnie");
    // Same generous timeout as the streak spec — the first tab paint
    // can race with the leaderboard fetch under parallel runners.
    await expect(page.getByText("Bertrand")).toBeVisible({
      timeout: 10_000,
    });

    await page.getByRole("tab", { name: "Maîtrisées" }).click();

    // Kicker is the most stable swap signal.
    await expect(
      page.getByText(/Phrases que tu sais par cœur/i)
    ).toBeVisible({ timeout: 5_000 });
    // Bertrand has 22 mastered — top of this tab.
    await expect(page.getByText("22")).toBeVisible();
  });
});
