/**
 * Cloze fixtures — Wave 1b ONLY.
 *
 * Background:
 *   The static corpus in `lib/seed/quotes.ts` doesn't yet have cloze
 *   blanks attached. Wave 1c will run a build-time generator (Claude
 *   API + manual review) to produce a `cloze` field on each quote in
 *   that file. Until then, this file ships THREE hand-written cloze
 *   entries so the /session screen has real data to play against.
 *
 * What's hand-written here:
 *   - The blank position (which word becomes the gap)
 *   - The correct answer
 *   - 3 distractors of similar register, syllable-shape, and grammar
 *
 * Distractor design rules (match what Wave 1c's generator will follow):
 *   - Same part of speech (verb→verb, noun→noun)
 *   - Comparable syllable count (twister=2, glairer=2, godonner=3 ok)
 *   - Stay in the medieval/argot register — no modern words
 *   - Avoid the answer's actual film context (don't use synonyms from
 *     the same scene; the test should be about REMEMBERING the line)
 *
 * In Wave 1c this file is deleted; the session reads cloze straight
 * from quote.cloze[]. For now the session imports this map keyed by
 * quote_id.
 */

import type { CharacterKey } from "@/lib/seed/quotes";

export interface ClozeFixtureBlank {
  /** The correct word that fills the blank. */
  answer: string;
  /** All 4 options shown to the user (answer + 3 distractors). */
  options: string[];
}

export interface ClozeFixture {
  /** References quotes[].id so we can look the full quote back up. */
  quoteId: string;
  /** Small in-fiction setup ("Jacquouille hurle dans la nuit"). */
  intro: string;
  /** The speaker — drives sigil + voice color. */
  who: CharacterKey;
  /**
   * Sentence template with {0}, {1}, ... placeholders. Order of placeholders
   * MUST match `blanks[]` index. We split this with a regex at render time.
   */
  template: string;
  /** Blanks in order they appear in the template. */
  blanks: ClozeFixtureBlank[];
  /** All-caps version with answers spelled out — shown in verdict drawer. */
  full: string;
}

/**
 * The three Wave 1b cloze fixtures, keyed by quote_id.
 *
 * Picked because each is a Tier-S "punch" line where a single word
 * carries the joke — exactly the kind of cloze the real corpus will
 * lean on.
 */
export const clozeFixtures: Record<string, ClozeFixture> = {
  // "Que trépasse si je faiblis !" — Godefroy's devise.
  // The cloze removes "trépasse" — the verb that lands the oath.
  "v3-q01": {
    quoteId: "v3-q01",
    intro: "Godefroy jure son serment",
    who: "Godefroy",
    template: "Que {0} si je faiblis !",
    blanks: [
      {
        answer: "trépasse",
        // Distractors: all 3rd-person subjunctive, all archaic-French
        // verbs of a similar weight. None are actual synonyms — the
        // exercise tests recall, not vocabulary.
        options: ["trépasse", "périsse", "succombe", "défaille"],
      },
    ],
    full: "QUE TRÉPASSE SI JE FAIBLIS !",
  },

  // "...préfet Sylvain Wilbo, et y en a qui vont twister !"
  // The cloze removes "twister" — Jacquart's accidental anglicism, the
  // joke of the line.
  "v2-q22": {
    quoteId: "v2-q22",
    intro: "Jacquart menace, version longue",
    who: "Jacquart",
    template:
      "Je vous préviens, je vais appeler mon excellent ami le préfet Sylvain Wilbo, et y en a qui vont {0} !",
    blanks: [
      {
        answer: "twister",
        // Distractors: each is a verb plausibly used as "they're gonna
        // get it" (godonner / glairer are medieval, sangloter is just
        // a fake plausible verb in argot).
        options: ["twister", "glairer", "godonner", "sangloter"],
      },
    ],
    full:
      "JE VOUS PRÉVIENS, JE VAIS APPELER MON EXCELLENT AMI LE PRÉFET SYLVAIN WILBO, ET Y EN A QUI VONT TWISTER !",
  },

  // "Je suis ton aïeul." — Godefroy's reveal.
  // The cloze removes "aïeul" — the archaic word that sells the punchline.
  "v1-q03": {
    quoteId: "v1-q03",
    intro: "Godefroy révèle le lien de sang",
    who: "Godefroy",
    template: "Je suis ton {0}.",
    blanks: [
      {
        // Distractors: all are also old/relational nouns of similar
        // length and register. "manant" is wrong-meaning; "bailli" is
        // a job not a relation; "compère" is a friend, almost-right.
        // These force the user to remember the EXACT word.
        answer: "aïeul",
        options: ["aïeul", "manant", "bailli", "compère"],
      },
    ],
    full: "JE SUIS TON AÏEUL.",
  },
};

/**
 * Convenience: list of quote_ids that have a cloze fixture available.
 * The session uses this to decide whether to render an ExCloze step
 * or fall back to a Type / Fragment step for that slot.
 */
export const clozeFixtureIds = Object.keys(clozeFixtures);
