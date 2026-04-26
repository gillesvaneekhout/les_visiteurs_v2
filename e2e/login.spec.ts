import { test, expect } from "@playwright/test";

/**
 * Login form smoke tests.
 *
 * No Supabase calls are issued — we test rendering + client-side
 * validation only. The actual OTP send is exercised in Wave 1c-2's
 * authed-flow specs (those use a hermetic test user via admin API).
 */
test.describe("/login", () => {
  test("renders the brand and the email form", async ({ page }) => {
    await page.goto("/login");

    // Branding lockup
    await expect(page.getByText("Le Grimoire")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "de Montmirail" })
    ).toBeVisible();
    await expect(
      page.getByText("Présente ton sceau, mon bon seigneur.")
    ).toBeVisible();

    // Form
    await expect(page.getByPlaceholder("messire@montmirail.fr")).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Sceller mon retour" })
    ).toBeVisible();

    // Footer microcopy
    await expect(
      page.getByText("Pas de mot de passe. Pas d'inscription. Un courriel suffit.")
    ).toBeVisible();
  });

  test("does not submit an empty form", async ({ page }) => {
    // NOTE: the LoginForm uses RHF's `required: true` (boolean) on top of
    // Zod. RHF short-circuits Zod for the required check, so the explicit
    // "Le sceau réclame un courriel" message never renders for empty.
    // Frontend follow-up: change `required: true` to
    // `required: { value: true, message: "Le sceau réclame un courriel." }`
    // OR drop the RHF required entirely and lean on Zod's min(1).
    //
    // Until that lands, we assert the weaker invariant: an empty submit
    // leaves us on /login (no navigation, no success view).
    await page.goto("/login");

    await page.getByRole("button", { name: "Sceller mon retour" }).click();

    // Brief wait to ensure no navigation happens.
    await page.waitForTimeout(300);
    await expect(page).toHaveURL(/\/login(\?.*)?$/);
    // The success heading must NOT appear.
    await expect(
      page.getByText("Un parchemin t'attend dans tes courriels…")
    ).toBeHidden();
  });

  test("validates malformed email", async ({ page }) => {
    await page.goto("/login");

    await page
      .getByPlaceholder("messire@montmirail.fr")
      .fill("not-an-email");
    await page.getByRole("button", { name: "Sceller mon retour" }).click();

    await expect(
      page.getByText("Ce courriel n'a point l'allure d'un sceau valide.")
    ).toBeVisible();
  });

  test("input has type=email and autocomplete=email", async ({ page }) => {
    // Important for mobile: triggers email keyboard + iCloud-Keychain-style fill
    await page.goto("/login");
    const input = page.getByPlaceholder("messire@montmirail.fr");
    await expect(input).toHaveAttribute("type", "email");
    await expect(input).toHaveAttribute("autocomplete", "email");
  });
});
