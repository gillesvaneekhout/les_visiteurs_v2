/**
 * Authed-flow specs — onboarding + settings.
 *
 * These exercise the screens that gate behind auth. Each spec gets a
 * fresh hermetic user via the `authed` fixture (auth-helpers.ts).
 *
 * What's covered here:
 *   - The /onboarding screen renders for an authed-but-not-yet-onboarded
 *     user; they walk through the 4 cards and the final "JE PRÊTE
 *     SERMENT" CTA redirects to /.
 *   - /settings renders the voice / héraut / heure controls.
 *
 * Note: we skip asserting the / → /onboarding client-side redirect
 * because the SoloHome useEffect can race with page.goto() on smaller
 * viewports (Playwright sees "navigation interrupted"). The
 * useProfile-driven gate is unit-tested separately; here we focus on
 * the screen flows.
 *
 * NOTE on hooks:
 *   At the time of writing, lib/hooks/useProfile.ts is still the Wave-1b
 *   stub (returns DEFAULT_PROFILE with has_onboarded:false; PATCH mutates
 *   module state). The parallel Wave 1c-2a agent is swapping these to
 *   real fetch calls. These specs assert the user-visible flow, which is
 *   identical either way: empty profile → onboard → /; onboarded → /.
 */

import { test, expect } from "./auth-helpers";

test.describe("auth-flow (authed user)", () => {
  test("fresh user lands on /onboarding and can complete the serment", async ({
    authed,
  }) => {
    const { page } = authed;

    // Navigate straight to /onboarding. Even though the SoloHome auto-
    // redirects fresh users to /onboarding from /, jumping there directly
    // avoids racing the client-side router.replace() — some browsers
    // (mobile-chrome viewport) hit a navigation-interrupt error when a
    // page.goto fires while a useEffect redirect is in flight.
    await page.goto("/onboarding");
    await expect(page).toHaveURL(/\/onboarding(\?.*)?$/);

    // ── Card 1 — Voice ──
    // Heading + step indicator render. Default voice (jacquouille) is
    // pre-selected so the gold CTA is enabled immediately.
    await expect(
      page.getByRole("heading", { name: /Qui te juge/i })
    ).toBeVisible();
    await expect(page.getByText("1/4")).toBeVisible();

    await page
      .getByRole("button", { name: "JE PRÊTE L'OREILLE →" })
      .click();

    // ── Card 2 — Demo cloze ──
    // CTA is disabled until the user picks an option. We pick the
    // correct one ("manant") so the friendly "Diiiiingueu" reaction
    // shows; either right or wrong unblocks the CTA.
    await expect(page.getByText("2/4")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Essaie pour voir/i })
    ).toBeVisible();
    await page.getByRole("button", { name: /« manant »/i }).click();

    // After picking, the CTA enables. Click it to advance.
    await page.getByRole("button", { name: "BIEN JOUÉ →" }).click();

    // ── Card 3 — Ration hour ──
    // Default hour is 20:00. We don't drag the slider here — the
    // default is enough to satisfy the form. Just verify the readout
    // and continue.
    await expect(page.getByText("3/4")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /sonne le héraut/i })
    ).toBeVisible();
    await expect(page.getByText("20:00")).toBeVisible();

    await page
      .getByRole("button", { name: "JE FIXE L'HEURE →" })
      .click();

    // ── Card 4 — Serment (final) ──
    await expect(page.getByText("4/4")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Le serment/i })
    ).toBeVisible();
    // Recap shows the picks we made — voice should default to
    // Jacquouille la Fripouille and hour to 20:00.
    await expect(
      page.getByText("Jacquouille la Fripouille")
    ).toBeVisible();
    await expect(page.getByText("20:00 chaque jour")).toBeVisible();

    await page
      .getByRole("button", { name: "JE PRÊTE SERMENT" })
      .click();

    // ── Post-serment ──
    // OnboardingFlow router.replaces to /. The SoloHome page renders
    // the "La ration du jour" card (since has_onboarded is now true
    // in the stub's module state).
    await expect(page).toHaveURL(/\/$/, { timeout: 10_000 });
    await expect(page.getByText("La ration du jour")).toBeVisible();
  });

  test("authed user can open /settings and see the form", async ({
    authed,
  }) => {
    const { page } = authed;

    // Skip the onboarding flow for this spec — we're testing settings
    // directly. Even an un-onboarded user can reach /settings (only
    // /onboarding redirect happens from /, not from /settings).
    await page.goto("/settings");
    await expect(page).toHaveURL(/\/settings(\?.*)?$/);

    // Header
    await expect(page.getByText("◆ Réglages")).toBeVisible();

    // The three core controls all render. Use exact-text matching
    // because some of these labels also appear in the row sublabels
    // (e.g. "Le héraut" → "Quand sonne le héraut chaque jour").
    // (a) Voice select — labelled "La voix"
    await expect(page.getByText("La voix", { exact: true })).toBeVisible();
    // (b) Notifications toggle — labelled "Le héraut"
    await expect(page.getByText("Le héraut", { exact: true })).toBeVisible();
    // (c) Ration hour select — labelled "L'heure"
    await expect(page.getByText("L'heure", { exact: true })).toBeVisible();

    // Account row shows our test user's email — confirms the auth
    // session is real and the page got the right user.
    await expect(page.getByText(authed.user.email)).toBeVisible();
  });
});
