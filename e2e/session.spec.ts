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
 * Why we stub /api/ration/today and /api/session here
 * ───────────────────────────────────────────────────
 * Wave 1c-2a swapped useRationToday/useSessionSubmit to real fetch.
 * That made the ration content depend on the live ration-builder, which
 * picks 5–6 quotes per session for a freshly-created hermetic user
 * based on their (empty) mastery history. The picks aren't stable —
 * any of the 41 corpus quotes can land at any slot. The exercise-level
 * helpers below assume specific quotes (Jacquart's "twister" line for
 * step 1, etc.), so a live ration would break them on the first run
 * where the picker chose differently.
 *
 * Fix: intercept /api/ration/today at the network layer and return a
 * deterministic ration. Also intercept /api/session POST so we don't
 * try to write a session referencing a fake ration_id. The screen
 * flow + verdict drawer + outro logic still get full coverage; the
 * mastery / streak / ration-builder logic is covered by vitest in
 * lib/server/*.test.ts.
 */

import { test as base, expect } from "./auth-helpers";
import type { Page } from "@playwright/test";

// ── deterministic ration fixture used by both passing + failing runs ──
const MOCK_RATION_QUOTE_IDS = [
  "v2-q02", // ExFragment expects "Arrêtez votre chariotte..."
  "v2-q22", // ExHalfPlusWho expects Jacquart + "twister" ending
  "v3-q01", // ExCloze: "trépasse"
  "v2-q22", // ExCloze: "twister"  (intentional duplicate — Wave 1b stub shape)
  "v1-q03", // ExCloze: "aïeul"
  "v2-q31", // ExType: "Mortecouille !"
];

// Wrap the auth-helpers `test` to install network stubs before each spec.
const test = base.extend({
  page: async ({ page }, use) => {
    await page.route("**/api/ration/today", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ration_id: 99_999,
          date: new Date().toISOString().slice(0, 10),
          theme: "Test deterministic ration",
          quote_ids: MOCK_RATION_QUOTE_IDS,
          already_completed: false,
        }),
      });
    });

    await page.route("**/api/session", async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            session_id: 1,
            streak_after: 1,
            rank_changed: false,
            newly_mastered: [],
          }),
        });
      } else {
        await route.continue();
      }
    });

    await use(page);
  },
});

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

/**
 * Step 0 — ExFragment.
 *
 * Wave 1c bugfix (issue #15): the exercise's distractors are now
 * sampled randomly from same-character quotes per render. So we can't
 * hardcode a specific wrong-answer text. Instead:
 *   - correct: click the option whose text contains a stable substring
 *     from the target quote (v2-q02 = "Arrêtez votre chariotte").
 *   - wrong: click the first option that does NOT contain that substring.
 */
async function answerFragment(page: Page, correct: boolean) {
  await expect(page.getByText("◆ Le fragment")).toBeVisible();

  const correctOpt = page.getByRole("button", {
    name: /Arrêtez votre chariotte/,
  });

  if (correct) {
    await correctOpt.click();
  } else {
    // Pick any option whose text doesn't match the correct one. We
    // identify option buttons by class — the gold-bordered cards. As
    // a robust selector, find buttons whose accessible name has a
    // sentence-ending punctuation (quote candidates always do, the
    // "Vérifier" CTA does not).
    const buttons = page.getByRole("button");
    const count = await buttons.count();
    for (let i = 0; i < count; i++) {
      const b = buttons.nth(i);
      const name = (await b.getAttribute("aria-label")) ?? (await b.textContent()) ?? "";
      const isQuoteCandidate =
        name.length > 25 &&
        !/Arrêtez votre chariotte/.test(name) &&
        !/^Vérifier$/i.test(name.trim());
      if (isQuoteCandidate) {
        await b.click();
        break;
      }
    }
  }
  await page.getByRole("button", { name: "Vérifier" }).click();
}

/**
 * Step 1 — ExHalfPlusWho.
 *
 * Wave 1c bugfix (issue #15): the speaker pool + ending pool are now
 * dynamic per quoteId. For the deterministic ration stub the slot 1
 * quote is v2-q22 (Jacquart, "...y en a qui vont twister !").
 *   - correct: pick Jacquart + the ending containing "twister"
 *   - wrong: pick any non-Jacquart speaker + any ending NOT containing
 *     "twister"
 */
async function answerHalfPlusWho(page: Page, correct: boolean) {
  await expect(page.getByText(/1\.\s*Qui parle/)).toBeVisible();

  if (correct) {
    await page.getByRole("button", { name: "Jacquart" }).click();
    await page
      .getByRole("button", { name: /qui vont twister/ })
      .click();
  } else {
    // Speaker grid contains 4 buttons whose name is one of the
    // CharacterKeys. Pick the first speaker button that's NOT Jacquart.
    const speakers = ["Godefroy", "Jacquouille", "Béatrice", "Frenegonde", "Dame", "Enfant", "Descendant"];
    for (const name of speakers) {
      const b = page.getByRole("button", { name, exact: false });
      if (await b.count()) {
        await b.first().click();
        break;
      }
    }
    // Ending buttons start with "…" — pick the first one whose text
    // doesn't contain "twister".
    const endings = page.getByRole("button").filter({ hasText: /^…/ });
    const count = await endings.count();
    for (let i = 0; i < count; i++) {
      const b = endings.nth(i);
      const txt = (await b.textContent()) ?? "";
      if (!/twister/.test(txt)) {
        await b.click();
        break;
      }
    }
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
