/**
 * Exercise data builders.
 *
 * Wave 1b shipped Fragment / HalfPlusWho / Type with hardcoded content
 * from the prototype's example (always "glairer" / "twister" / "Mortecouille")
 * regardless of which quote was active at that step. This caused issue
 * #15 — the verdict drawer's "La parole exacte" panel showed the actual
 * step quote, which didn't match what the exercise had asked about.
 *
 * These three pure functions take a `quoteId` and return everything the
 * exercise needs to render: fragment word, options with a correct flag,
 * speaker, hint, etc. They never reach into stores or hooks — they read
 * the static corpus + clozeData and that's it. That keeps them
 * unit-testable and means the exercise components can stay dumb.
 *
 * Authoring rules baked in:
 *   - Fragment word for Fragment + Type comes from clozeData.blanks[0].answer
 *     because those words are already curated punch picks per quote.
 *   - Distractor pool prefers same-character quotes (more semantic
 *     ambiguity = harder), falls back to other characters when the same
 *     character has fewer than 3 alternatives.
 *   - Shuffling is randomized per render (Math.random in useState init)
 *     — fine for v1; can become seeded by (quoteId, slotIndex) later for
 *     hermetic E2E if needed.
 */

import {
  characters,
  quotes,
  type CharacterKey,
  type Quote,
} from "@/lib/seed/quotes";
import { clozeData } from "@/lib/seed/cloze-data";
import { plausibleFakes } from "@/lib/seed/plausible-fakes";
import {
  charabiaData,
  normalizeCharabiaKey,
  type CharabiaEntry,
} from "@/lib/seed/charabia-data";
import { pickIntrusPuzzle } from "@/lib/seed/intrus-data";
import { pickAnachronism } from "@/lib/seed/anachronism-data";

// ─────────────────────────────────────────────────────────────────
// Shared helpers
// ─────────────────────────────────────────────────────────────────

/**
 * Random shuffle (Fisher-Yates). Mutates a copy, returns it.
 * Render-time only — Math.random is fine.
 */
function shuffle<T>(arr: readonly T[]): T[] {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Find a quote by ID. Throws on miss — caller guarantees it exists. */
function lookup(quoteId: string): Quote {
  const q = quotes.find((x) => x.id === quoteId);
  if (!q) {
    throw new Error(`exercise-data: quote ${quoteId} not found in corpus`);
  }
  return q;
}

/**
 * Pick N distractors from the corpus that are NOT the target.
 *
 * Three-tier preference (most → least thematic ambiguity):
 *   1. SAME CHARACTER + SAME FILM (e.g. another Jacquouille line from V1)
 *   2. SAME FILM, different character (still in the same era / energy)
 *   3. ANY other quote (last resort — cross-film)
 *
 * Why three tiers?
 *   Single-quote characters (e.g. Enfant has only v2-q15) used to fall
 *   straight from same-character to any-character, which produced the
 *   visually-incoherent option set Gilles flagged: a Jacquouille song,
 *   a kid's TV reference, a revolution speech, a Godefroy juron all in
 *   the same Fragment. Adding the same-film tier keeps the era/tone
 *   consistent even when speakers must vary.
 */
function pickDistractors(target: Quote, n: number): Quote[] {
  const sameCharSameFilm = quotes.filter(
    (q) => q.id !== target.id && q.chr === target.chr && q.m === target.m
  );
  const sameFilmDiffChar = quotes.filter(
    (q) => q.id !== target.id && q.chr !== target.chr && q.m === target.m
  );
  const diffFilm = quotes.filter(
    (q) => q.id !== target.id && q.m !== target.m
  );
  const pool = [
    ...shuffle(sameCharSameFilm),
    ...shuffle(sameFilmDiffChar),
    ...shuffle(diffFilm),
  ];
  return pool.slice(0, n);
}

/**
 * Pull the curated "punch word" for a quote. Falls back to extracting
 * the longest word if a quote somehow has no cloze data.
 */
function punchWord(quoteId: string): string {
  const cloze = clozeData[quoteId];
  if (cloze && cloze.blanks[0]?.answer) {
    return cloze.blanks[0].answer;
  }
  // Defensive — shouldn't happen because cloze:check enforces 41/41.
  const q = lookup(quoteId);
  const words = q.text.split(/\s+/);
  return words.reduce((longest, w) => (w.length > longest.length ? w : longest), "");
}

// ─────────────────────────────────────────────────────────────────
// Slot reordering — ensure Fragment (step 0) gets an iconic quote
// ─────────────────────────────────────────────────────────────────

/**
 * Whether a quote is iconic enough to use in the Fragment exercise.
 * Defaults to `true` if the cloze entry doesn't explicitly say
 * `iconic: false` — keeps existing entries auto-eligible until the
 * audit explicitly marks them.
 */
export function isIconic(quoteId: string): boolean {
  const cloze = clozeData[quoteId];
  if (!cloze) return false;
  return cloze.iconic !== false;
}

/**
 * Reorder a ration's quote_ids so position 0 (the Fragment slot) is
 * always iconic. Other positions are left in original order — the
 * other exercise types (HalfPlusWho / Cloze / Type) work fine with
 * non-iconic punch words.
 *
 * If the entire ration is non-iconic (vanishingly unlikely with
 * ~75 / 96 iconic entries), returns the original order.
 *
 * The reorder is a single swap — minimal disturbance to whatever
 * thematic clustering the ration-builder produced. Only the head
 * moves.
 */
export function reorderForFragmentSlot(quoteIds: string[]): string[] {
  if (quoteIds.length === 0) return quoteIds;
  if (isIconic(quoteIds[0])) return quoteIds; // already good

  const swapIdx = quoteIds.findIndex((id, i) => i > 0 && isIconic(id));
  if (swapIdx === -1) return quoteIds; // none iconic — bail

  const next = quoteIds.slice();
  [next[0], next[swapIdx]] = [next[swapIdx], next[0]];
  return next;
}

// ─────────────────────────────────────────────────────────────────
// ExFragment — "D'où vient ce mot ?"
// ─────────────────────────────────────────────────────────────────

export interface FragmentExercise {
  /** Fragment word with French quote marks, e.g. "« glairer »". */
  fragment: string;
  /** Speaker of the correct quote — surfaced in Verdict for issue #10. */
  speaker: CharacterKey;
  /** 4 quote options, randomized order. One has correct=true. */
  options: Array<{
    /** Stable ID we compare against on submit. */
    id: string;
    /** Text shown in the button. */
    text: string;
    /** True for the correct quote. */
    correct: boolean;
  }>;
}

export function getFragmentExercise(quoteId: string): FragmentExercise {
  const target = lookup(quoteId);
  const word = punchWord(quoteId);

  // Wave 6a: prefer authored plausible fakes — they sound like real lines
  // from the films AND contain the iconic word, so the player can't just
  // Ctrl-F to find the only option mentioning the word. Falls back to
  // pickDistractors (other corpus quotes) for any quote that doesn't
  // have authored fakes yet — known weak fallback, acceptable for the
  // long tail until full coverage lands.
  const fakeOptions = plausibleFakes[quoteId]?.fragmentDistractors;
  let distractorOptions: Array<{ id: string; text: string; correct: false }>;
  if (fakeOptions && fakeOptions.length === 3) {
    // Synthetic IDs for fakes — kept stable so the option's `id` stays
    // unique across renders. The session store only compares against
    // `correct`, never the ID, so the synthetic prefix is safe.
    distractorOptions = fakeOptions.map((text, i) => ({
      id: `${quoteId}#fake${i}`,
      text,
      correct: false as const,
    }));
  } else {
    distractorOptions = pickDistractors(target, 3).map((q) => ({
      id: q.id,
      text: q.text,
      correct: false as const,
    }));
  }

  const options = shuffle([
    { id: target.id, text: target.text, correct: true as const },
    ...distractorOptions,
  ]);

  return {
    fragment: `« ${word} »`,
    speaker: target.chr,
    options,
  };
}

// ─────────────────────────────────────────────────────────────────
// ExHalfPlusWho — "Qui parle ? Et la suite ?"
// ─────────────────────────────────────────────────────────────────

export interface HalfPlusWhoExercise {
  /** First half of the quote, ending with "…" elision. */
  firstHalf: string;
  /** The correct speaker. */
  correctSpeaker: CharacterKey;
  /** 4 speaker options including the correct one. */
  speakers: CharacterKey[];
  /** 4 ending options including the correct one (correct=true). */
  endings: Array<{
    /** Stable id (the quote's id, or "real" for the target). */
    id: string;
    text: string;
    correct: boolean;
  }>;
}

/**
 * Find a sensible split point for HalfPlusWho. We prefer to split at
 * a punctuation boundary that's roughly in the middle of the quote —
 * comma, exclamation point, question mark — so the second half reads
 * as a coherent ending rather than a sliced phrase.
 */
function findSplitIndex(text: string): number {
  const target = Math.floor(text.length * 0.5);
  // Look for a punct + space within ±15 chars of the midpoint.
  for (let r = 0; r < 20; r++) {
    for (const offset of [-r, r]) {
      const i = target + offset;
      if (i < 8 || i > text.length - 8) continue;
      // Match a delimiter that's close to mid-sentence.
      if (/[,!?;]\s/.test(text.slice(i, i + 2))) {
        return i + 1;
      }
    }
  }
  // Fallback: split at the nearest space to the midpoint.
  let i = target;
  while (i < text.length && text[i] !== " ") i++;
  while (i > 0 && text[i - 1] === " ") i--;
  return i;
}

export function getHalfPlusWhoExercise(quoteId: string): HalfPlusWhoExercise {
  const target = lookup(quoteId);
  const splitAt = findSplitIndex(target.text);
  const firstHalf = target.text.slice(0, splitAt).trim();
  const realEnding = target.text.slice(splitAt).trim();

  // Wave 6a: prefer authored plausible fake endings — they grammatically
  // continue the same first half, so the player can't elimine on syntax
  // alone (the old behaviour of slicing other corpus quotes left only
  // ONE ending that fit the first half, making the exercise trivial).
  // Falls back to corpus-slicing for quotes without authored fakes.
  const fakeEndings = plausibleFakes[quoteId]?.halfPlusWhoDistractors;
  let distractors: Array<{ id: string; text: string; correct: false }>;
  if (fakeEndings && fakeEndings.length === 3) {
    distractors = fakeEndings.map((text, i) => ({
      id: `${quoteId}#fakeEnd${i}`,
      text,
      correct: false as const,
    }));
  } else {
    const distractorQuotes = pickDistractors(target, 3);
    distractors = distractorQuotes.map((q) => {
      const split = findSplitIndex(q.text);
      return {
        id: q.id,
        text: q.text.slice(split).trim(),
        correct: false as const,
      };
    });
  }
  const endings = shuffle([
    { id: target.id, text: realEnding, correct: true as const },
    ...distractors,
  ]);

  // 4 speaker options including the real speaker. Pull from the
  // characters map so we don't show "Enfant" for adult-only quotes.
  const allChars = Object.keys(characters) as CharacterKey[];
  const otherChars = shuffle(allChars.filter((c) => c !== target.chr));
  const speakers = shuffle([target.chr, ...otherChars.slice(0, 3)]);

  return {
    firstHalf,
    correctSpeaker: target.chr,
    speakers,
    endings,
  };
}

// ─────────────────────────────────────────────────────────────────
// ExType — "Tape le juron"
// ─────────────────────────────────────────────────────────────────

export interface TypeExercise {
  /**
   * The target string the user must type. Uses the curated cloze punch
   * word — typing the whole quote would be brutal for long lines.
   */
  target: string;
  /** Speaker of the source quote. */
  speaker: CharacterKey;
  /**
   * Free-form hint copy. We compose it from the target's shape:
   * letter count, first/last letter or characteristic ending.
   */
  hint: string;
  /** Short scene cue from the source quote (one phrase). */
  cue: string;
}

function buildHint(target: string): string {
  // Strip terminal punctuation for shape-based hints, but keep the
  // hint counting the actual target characters so users have a clean
  // signal of "how big is this".
  const stripped = target.replace(/[!?.,;:]+$/g, "").trim();
  const words = stripped.split(/\s+/).filter(Boolean);
  const lastWord = words[words.length - 1];
  const lettersOnly = stripped.replace(/[^A-Za-zÀ-ÿ]/g, "");

  if (words.length === 1) {
    // Single-word juron — give endings + length.
    return `Indice : 1 mot, ${lettersOnly.length} lettres, finit par « ${lastWord.slice(-3)} ».`;
  }
  if (words.length <= 3) {
    return `Indice : ${words.length} mots, ${lettersOnly.length} lettres au total. Commence par « ${words[0]} ».`;
  }
  // Long: a first-word hint is plenty; users would never recall a
  // long line verbatim by typing.
  return `Indice : commence par « ${words[0]} », finit par « ${lastWord} ».`;
}

export function getTypeExercise(quoteId: string): TypeExercise {
  const q = lookup(quoteId);
  const target = punchWord(quoteId);
  return {
    target,
    speaker: q.chr,
    hint: buildHint(target),
    cue: q.scene,
  };
}

// ─────────────────────────────────────────────────────────────────
// ExAnachronisme — "Que renomme-t-il ainsi ?"
// ─────────────────────────────────────────────────────────────────

export interface AnachronismExercise {
  /** Medieval renaming as it appears in the films. */
  medievalName: string;
  /** Speaker most associated with the renaming. */
  speaker: CharacterKey;
  /** Optional scene cue, surfaced in the verdict reveal. */
  scene?: string;
  /** 4 modern-object options, randomized. One has correct=true. */
  options: Array<{
    /** Stable ID — `<entryId>#real` for the truth, `<entryId>#fake<i>` for fakes. */
    id: string;
    text: string;
    correct: boolean;
  }>;
}

/**
 * Build an Anachronisme exercise from a ration_id. Same deterministic
 * picking pattern as Intrus (rationId mod catalogue size) so the daily
 * ration is stable across reloads.
 *
 * Returns null only if the catalogue is empty (vanishingly unlikely
 * with 10+ seeded entries). The SessionRunner falls back to ExCloze on
 * the slot quoteId in that defensive case.
 */
export function getAnachronismExercise(
  rationId: number,
  quoteIds?: string[]
): AnachronismExercise | null {
  // Wave 7e: seed with both rationId AND quoteIds so the puzzle rotates
  // when the player hits "Nouvelle ration" (regenerate keeps ration_id
  // constant but refreshes quote_ids; without the quoteIds in the seed,
  // the same anachronism keeps coming back across regenerates).
  // Fallback to the rationId-only path when quoteIds isn't provided
  // so legacy unit tests + any remaining one-arg callers still work.
  const entry = quoteIds
    ? pickAnachronism({ rationId, quoteIds })
    : pickAnachronism(rationId);
  if (!entry) return null;

  const options = shuffle([
    {
      id: `${entry.id}#real`,
      text: entry.modernObject,
      correct: true as const,
    },
    ...entry.fakes.map((text, i) => ({
      id: `${entry.id}#fake${i}`,
      text,
      correct: false as const,
    })),
  ]);

  return {
    medievalName: entry.medievalName,
    speaker: entry.speaker,
    scene: entry.scene,
    options,
  };
}

// ─────────────────────────────────────────────────────────────────
// ExCharabia — "Que veut dire ce mot ?"
// ─────────────────────────────────────────────────────────────────

export interface CharabiaExercise {
  /** The word being defined, in its original casing (e.g. "Mortecouille"). */
  word: string;
  /** Speaker of the source quote — for the verdict-drawer reaction line. */
  speaker: CharacterKey;
  /** Source quote text — shown after the answer for context. */
  sourceQuote: string;
  /** 4 definition options, randomized. One has correct=true. */
  options: Array<{
    /** Stable ID — `<quoteId>#real` for the truth, `<quoteId>#fake<i>` for fakes. */
    id: string;
    text: string;
    correct: boolean;
  }>;
}

/**
 * Build a Charabia exercise from a quote — but only if the quote's
 * iconic word has an entry in `charabiaData`. Returns `null` otherwise,
 * which signals the SessionRunner to fall back to a Cloze exercise.
 *
 * Why null instead of a default exercise: Charabia is *opt-in* per
 * quote. A quote where the iconic word is "nazi" or "Polaroïd" doesn't
 * have an interesting "what does this word mean?" question — Cloze is
 * a better fit. The ration-builder may also be reordered to put a
 * charabia-friendly quote in slot 3 (see `reorderForCharabiaSlot`).
 */
export function getCharabiaExercise(
  quoteId: string
): CharabiaExercise | null {
  const target = lookup(quoteId);
  const word = punchWord(quoteId);
  const key = normalizeCharabiaKey(word);
  const entry: CharabiaEntry | undefined = charabiaData[key];
  if (!entry) return null;

  const options = shuffle([
    {
      id: `${quoteId}#real`,
      text: entry.real,
      correct: true as const,
    },
    ...entry.fakes.map((text, i) => ({
      id: `${quoteId}#fake${i}`,
      text,
      correct: false as const,
    })),
  ]);

  return {
    word: entry.word, // preserve original casing from the entry
    speaker: target.chr,
    sourceQuote: target.text,
    options,
  };
}

/**
 * Whether a quote can render as Charabia (its iconic word has a
 * definition entry).
 */
export function isCharabiaCandidate(quoteId: string): boolean {
  const cloze = clozeData[quoteId];
  if (!cloze?.blanks?.[0]?.answer) return false;
  return charabiaData[normalizeCharabiaKey(cloze.blanks[0].answer)] !== undefined;
}

// ─────────────────────────────────────────────────────────────────
// ExIntrus — "Trouve l'intrus"
// ─────────────────────────────────────────────────────────────────

export interface IntrusExercise {
  /** Theme label — shown to the player only after submit. */
  theme: string;
  /** Explanation surfaced in the verdict drawer after answer. */
  explanation: string;
  /** 4 cards, randomized order. Exactly one has correct=true (the intruder). */
  cards: Array<{
    /** Source quote ID — used as stable React key + correctness check. */
    id: string;
    /** Quote text shown on the card. */
    text: string;
    /** Speaker key — used to render the Sigil badge. */
    speaker: CharacterKey;
    /** True for the intruder card (the one the player should pick). */
    correct: boolean;
  }>;
}

/**
 * Build an Intrus exercise from a ration_id. Uses
 * `pickIntrusPuzzle(rationId)` to pick deterministically — same
 * rationId always yields the same puzzle.
 *
 * Returns null when the catalogue is empty (caller falls back to
 * ExCloze on the slot's quoteId). After Wave 6c content lands, this
 * should never return null in practice.
 *
 * Player-facing semantics:
 *   - The 4 cards are presented in shuffled order (different on each
 *     mount, like other quote-recognition slots).
 *   - The "correct" card is the *intruder*. The player must find the
 *     odd one out, not the matching three.
 */
export function getIntrusExercise(
  rationId: number,
  quoteIds?: string[]
): IntrusExercise | null {
  // Wave 7e: same fix as Anachronism — seed with both rationId AND
  // quoteIds so the puzzle rotates when the player regenerates the
  // ration. Optional quoteIds keeps backward-compat with the ration-id-
  // only signature used by unit tests.
  const puzzle = quoteIds
    ? pickIntrusPuzzle({ rationId, quoteIds })
    : pickIntrusPuzzle(rationId);
  if (!puzzle) return null;

  const memberCards = puzzle.members.map((id) => {
    const q = lookup(id);
    return {
      id: q.id,
      text: q.text,
      speaker: q.chr,
      correct: false as const,
    };
  });
  const intruderQuote = lookup(puzzle.intruder);
  const intruderCard = {
    id: intruderQuote.id,
    text: intruderQuote.text,
    speaker: intruderQuote.chr,
    correct: true as const, // "correct" = "is the intruder we want the player to pick"
  };

  return {
    theme: puzzle.theme,
    explanation: puzzle.explanation,
    cards: shuffle([...memberCards, intruderCard]),
  };
}

/**
 * Reorder a ration's quote_ids so position 3 (the Charabia slot) is a
 * charabia-friendly quote when possible. Position 0 is left to
 * `reorderForFragmentSlot` which has a stricter "must be iconic"
 * constraint, so we ALWAYS run Fragment-reorder first and Charabia-
 * reorder second on its output.
 *
 * If no quote in the ration is charabia-friendly, leaves the order
 * unchanged — the slot will fall back to Cloze, which is the existing
 * default for that step.
 *
 * Single-swap, minimal disturbance — same pattern as the Fragment
 * reorder. We never touch position 0 (already pinned by Fragment), so
 * the swap source can only be from positions 1, 2, 4, 5.
 */
export function reorderForCharabiaSlot(quoteIds: string[]): string[] {
  const SLOT = 3;
  if (quoteIds.length <= SLOT) return quoteIds;
  if (isCharabiaCandidate(quoteIds[SLOT])) return quoteIds;

  // Find a charabia-friendly quote elsewhere (excluding slot 0 — pinned
  // by Fragment reorder).
  const swapIdx = quoteIds.findIndex(
    (id, i) => i !== 0 && i !== SLOT && isCharabiaCandidate(id)
  );
  if (swapIdx === -1) return quoteIds; // none — Cloze fallback handles it

  const next = quoteIds.slice();
  [next[SLOT], next[swapIdx]] = [next[swapIdx], next[SLOT]];
  return next;
}
