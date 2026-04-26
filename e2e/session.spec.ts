/**
 * /session — daily ration loop, end-to-end.
 *
 * Walks an authed user through every exercise type in the 6-step ration:
 *   step 0 → ExFragment       (v2-q02)
 *   step 1 → ExHalfPlusWho    (v2-q22)
 *   step 2 → ExCloze v3-q01   ("trépasse")
 *   step 3 → ExCloze v2-q22   ("twister")
 *   step 4 → ExCloze v1-q03   ("aïeul")
 *   step 5 → ExType           ("Mortecouille !")
 *
 * Two paths covered:
 *   (a) "passing" run: every answer correct → "RATION TENUE"
 *   (b) "failing" run: every answer wrong → 3 hearts lost → "RATION ROMPUE"
 *
 * The verdict drawer asserts after each step. Drawer text is the same
 * regardless of correctness so both paths share the same drawer-render
 * assertion.
 *
 * Note on stubbed hooks:
 *   useRationToday + useSessionSubmit are still Wave-1b stubs at the
 *   time this spec is written. The user-visible flow doesn't depend on
 *   the stubbed-vs-real distinction — when Wave 1c-2a swaps to real
 *   hooks, this spec keeps passing because it tests the screen
 *   transitions, not the network shape.
 */

import { test, expect } from "./auth-helpers";
import type { Page } from "@playwright/test";

// ─────────────────────────────────────────────────────────────────
// Helpers — small bits that drive each exercise type
// ─────────────────────────────────────────────────────────────────

/**
 * Click the "Continuer" / "Compris" button on the verdict drawer.
 * The button text differs by outcome: "✓ Continuer" on success,
 * "Compris, mortecouille" on miss. Match either.
 */
async function dismissVerdict(page: Page) {
  // The drawer slides up via framer-motion; the button is reachable
  // by role+name once the animation completes.
  await page
    .getByRole("button", { name: /Continuer|mortecouille/ })
    .click();
}

/** Step 0 — ExFragment. First option is the correct one. */
async function answerFragment(page: Page, correct: boolean) {
  // Wait for the fragment heading to confirm we're on the right exercise.
  await expect(page.getByText("◆ Le fragment")).toBeVisible();

  // The 4 options are buttons containing the candidate quote text.
  // Correct = "Arrêtez votre chariotte..."; we always pick that on
  // success runs and an unrelated one on failure runs.
  const opt = correct
    ? page.getByRole("button", { name: /Arrêtez votre chariotte/ })
    : page.getByRole("button", { name: /jonc comme au bailli/ });
  await opt.click();
  await page.getByRole("button", { name: "Vérifier" }).click();
}

/** Step 1 — ExHalfPlusWho. Correct = Jacquart + ending e1 ("twister"). */
async function answerHalfPlusWho(page: Page, correct: boolean) {
  // The kicker reads "◆ Qui parle ? Et la suite ?" — match by the
  // first sub-prompt "1. Qui parle" which is unique to this exercise.
  await expect(page.getByText(/1\.\s*Qui parle/)).toBeVisible();

  if (correct) {
    // 4 character buttons; click the one labelled "Jacquart"
    await page
      .getByRole("button", { name: "Jacquart" })
      .click();
    // Endings are buttons; click the one with "twister"
    await page
      .getByRole("button", { name: /qui vont twister/ })
      .click();
  } else {
    await page
      .getByRole("button", { name: "Godefroy" })
      .click();
    await page
      .getByRole("button", { name: /pèle le jonc/ })
      .click();
  }

  await page.getByRole("button", { name: "Vérifier" }).click();
}

/**
 * Cloze step. Each fixture has 4 word-options; correct = the answer.
 * On wrong-runs we pick a known distractor — picking ANY non-answer
 * costs a heart so the rupture path is deterministic.
 */
async function answerCloze(
  page: Page,
  answer: string,
  wrongPick: string,
  correct: boolean
) {
  await expect(page.getByText("◆ Le mot exact")).toBeVisible();

  const choice = correct ? answer : wrongPick;
  // The cloze options are font-display centered buttons whose text is
  // the candidate word. Match exact (case-sensitive) since the buttons
  // render the word verbatim.
  await page.getByRole("button", { name: choice, exact: true }).click();

  // After auto-advance settles, the bottom CTA is "Sceller les mots".
  await page
    .getByRole("button", { name: "Sceller les mots" })
    .click();
}

/** Step 5 — ExType. Target is "Mortecouille !". */
async function answerType(page: Page, correct: boolean) {
  await expect(page.getByText("◆ Tape le juron")).toBeVisible();

  const input = page.getByRole("textbox", { name: "Tape le juron" });
  await input.fill(correct ? "Mortecouille" : "godasse");

  await page.getByRole("button", { name: "Vérifier" }).click();
}

// ─────────────────────────────────────────────────────────────────
// Specs
// ─────────────────────────────────────────────────────────────────

test.describe("/session (authed)", () => {
  test("a passing run shows RATION TENUE outro", async ({ authed }) => {
    const { page } = authed;

    await page.goto("/session");
    // Wait for the ration's stub to resolve and the first exercise
    // (ExFragment) to mount. The "◆ Le fragment" kicker is unique to
    // step 0 and only renders after quoteIds are loaded.
    await expect(page.getByText("◆ Le fragment")).toBeVisible({
      timeout: 10_000,
    });

    // Step 0 → 5: every answer correct.
    await answerFragment(page, true);
    await dismissVerdict(page);

    await answerHalfPlusWho(page, true);
    await dismissVerdict(page);

    // Cloze 1 — "trépasse" (correct), "périsse" (wrong distractor)
    await answerCloze(page, "trépasse", "périsse", true);
    await dismissVerdict(page);

    // Cloze 2 — "twister" / "godonner"
    await answerCloze(page, "twister", "godonner", true);
    await dismissVerdict(page);

    // Cloze 3 — "aïeul" / "compère"
    await answerCloze(page, "aïeul", "compère", true);
    await dismissVerdict(page);

    // Step 5 — Type "Mortecouille"
    await answerType(page, true);
    await dismissVerdict(page);

    // Outro — "RATION TENUE." (heading wraps "RATION" then "TENUE.")
    // Match by the all-caps "TENUE" word which only appears here.
    await expect(page.getByText(/TENUE/)).toBeVisible({ timeout: 10_000 });
    // The Stat row shows 6/6 correct on a flawless run.
    await expect(page.getByText("6/6")).toBeVisible();
  });

  test("a failing run (3 wrong answers) shows RATION ROMPUE outro", async ({
    authed,
  }) => {
    const { page } = authed;

    await page.goto("/session");
    // Wait for ExFragment to mount — that's our cue the ration loaded.
    await expect(page.getByText("◆ Le fragment")).toBeVisible({
      timeout: 10_000,
    });

    // 3 consecutive wrong answers will burn all hearts (3 → 2 → 1 → 0).
    // SessionRunner.tsx short-circuits to the Outro as soon as hearts
    // hit 0 — the verdict drawer for the THIRD miss never renders
    // because `ranOutOfHearts` triggers the early return first. So we
    // dismiss after the first two only; the third miss bounces us
    // straight into the outro screen.

    // Step 0 — fragment wrong → hearts: 3 → 2
    await answerFragment(page, false);
    await dismissVerdict(page);

    // Step 1 — halfPlusWho wrong → hearts: 2 → 1
    await answerHalfPlusWho(page, false);
    await dismissVerdict(page);

    // Step 2 — cloze wrong → hearts: 1 → 0 → outro fires immediately
    await answerCloze(page, "trépasse", "périsse", false);

    // Outro — "RATION ROMPUE." Match by the "ROMPUE" word.
    await expect(page.getByText(/ROMPUE/)).toBeVisible({ timeout: 10_000 });
  });
});
