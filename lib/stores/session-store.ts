/**
 * Session store — state for an in-progress /session run.
 *
 * The session is a 6-step loop. State has to:
 *   - track current step (0..5)
 *   - track hearts remaining (3 → 0; 0 ends the session as ROMPUE)
 *   - record per-quote correct/incorrect for the API submit
 *   - hold the verdict-drawer payload so the page can show the right line
 *   - record start time for `duration_ms` in the submit payload
 *
 * Why Zustand and not useReducer:
 *   Same as onboarding — multiple sub-components (HUD, exercise body,
 *   verdict drawer, outro) all read+write this. Zustand's create() gives
 *   each a hook with selector support. No Provider needed.
 *
 * Why not just one boolean per step:
 *   The API contract requires `per_quote: { quote_id, correct }[]` (see
 *   PostSessionRequest in lib/api/types.ts). We therefore record each
 *   step's outcome along WITH its quote_id so we can build that array
 *   verbatim at the end.
 */

import { create } from "zustand";
import type { SessionPerQuote } from "@/lib/api/types";

/**
 * The shape of a single step's outcome — quote_id + did-they-get-it.
 * These accumulate as the user progresses; submit() turns them into
 * the API payload.
 */
type StepResult = SessionPerQuote;

interface SessionState {
  /** Quote IDs (length = total) — fixed once the ration loads. */
  quoteIds: string[];
  /** Total exercise count (always 6 for the daily ration). */
  total: number;
  /** Current step index (0-based). When step >= total → outro. */
  step: number;
  /** Hearts remaining (3 → 0). */
  hearts: number;
  /** Step results, in order. Length grows as user advances. */
  results: StepResult[];
  /** Verdict drawer payload — null when no drawer is showing. */
  verdict: VerdictPayload | null;
  /** Timestamp (ms) when the session started — for duration_ms. */
  startedAt: number | null;
  // Actions:
  /** Initialise a fresh run with the day's quote IDs. */
  begin: (quoteIds: string[]) => void;
  /**
   * Record an answer for the current step and show the verdict drawer.
   * - ok: did the user get it right?
   * - target: the exact target line to show in the verdict drawer's
   *   "◆ La parole exacte" panel on miss. Required for non-cloze
   *   exercises (Fragment / HalfPlusWho / Type) — without it, the
   *   user sees no correct answer when they miss. Cloze passes its
   *   `lecture.full` here too, so the verdict drawer always has copy.
   * - lecture: optional cloze-only payload (the "full" sentence with
   *   the answer already filled in, plus the speaker name).
   */
  answer: (
    quoteId: string,
    ok: boolean,
    target: string,
    lecture?: VerdictLecture
  ) => void;
  /** Dismiss the verdict drawer and advance to the next step. */
  next: () => void;
  /** Reset everything (e.g. on session abandon). */
  reset: () => void;
}

/** Optional "here's the full quote with answers" payload for cloze verdicts. */
export interface VerdictLecture {
  full: string;
  who: string;
  /**
   * Optional Intrus-specific reveal payload (Wave 6c). When present, the
   * Verdict drawer shows the theme + explanation in place of the standard
   * "lecture" panel — works for both success and miss because the
   * Intrus exercise has no single "exact line" to surface in the
   * standard target panel; the explanation IS the reveal.
   */
  intrus?: { theme: string; explanation: string };
  /**
   * Optional Anachronisme-specific reveal payload (Wave 7a). Mirrors the
   * intrus shape — when present, the verdict shows the medieval renaming
   * + the optional scene cue in place of the standard lecture panel.
   * Shows on both success and miss.
   */
  anachronism?: { medievalName: string; scene?: string };
  /**
   * Optional Charabia-specific reveal payload (Wave 7d). Without this,
   * a missed Charabia question showed the source quote text under
   * "La parole exacte" — confusing (player picked a definition, not a
   * quote). Now the verdict shows "Le mot signifie : <real>" on both
   * success and miss so the definition gets reinforced either way.
   */
  charabia?: { word: string; real: string };
}

export interface VerdictPayload {
  ok: boolean;
  /** The exact target line — shown in the "la parole exacte" panel on miss. */
  target: string;
  lecture: VerdictLecture | null;
}

const initialState: Pick<
  SessionState,
  | "quoteIds"
  | "total"
  | "step"
  | "hearts"
  | "results"
  | "verdict"
  | "startedAt"
> = {
  quoteIds: [],
  total: 6,
  step: 0,
  hearts: 3,
  results: [],
  verdict: null,
  startedAt: null,
};

export const useSessionStore = create<SessionState>((set, get) => ({
  ...initialState,
  begin: (quoteIds) =>
    set({
      ...initialState,
      quoteIds,
      total: quoteIds.length,
      startedAt: Date.now(),
    }),
  answer: (quoteId, ok, target, lecture) => {
    const state = get();
    // The verdict drawer's "◆ La parole exacte" panel renders the target
    // string when the user misses. Cloze-style exercises tend to pass
    // `lecture.full` (which has the answer interpolated in) — we prefer
    // that when present so the user sees the completed sentence rather
    // than the generic source text. Otherwise fall back to the explicit
    // target the exercise passed in.
    set({
      results: [...state.results, { quote_id: quoteId, correct: ok }],
      hearts: ok ? state.hearts : Math.max(0, state.hearts - 1),
      verdict: {
        ok,
        target: lecture?.full ?? target,
        lecture: lecture ?? null,
      },
    });
  },
  next: () =>
    set((s) => ({
      step: s.step + 1,
      verdict: null,
    })),
  reset: () => set({ ...initialState }),
}));

// ── Selectors / derived helpers ──
// These avoid leaking Zustand-isms into UI components. Use them via
// useSessionStore(selectFoo) for fine-grained subscriptions.
export const selectIsDone = (s: SessionState) => s.step >= s.total;
export const selectIsRupture = (s: SessionState) =>
  s.hearts <= 0 && s.step >= s.total;
export const selectCorrectCount = (s: SessionState) =>
  s.results.filter((r) => r.correct).length;
