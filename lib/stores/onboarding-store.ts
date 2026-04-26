/**
 * Onboarding store — state for the 4-card onboarding flow.
 *
 * Tracks:
 *   - which card index the user is on (0 → 3)
 *   - the values they pick on each card (voice pref, demo cloze answer,
 *     ration hour)
 *
 * On the final "serment" card the page reads the whole store, calls
 * PATCH /api/profile with everything, and routes to /.
 *
 * Why Zustand and not just useState in the page?
 *   The page is split into one component per card so we can keep each
 *   manageable. They all need to read+write the same selections.
 *   Zustand keeps it simple — no Provider, no Context drilling.
 *   Module-level store, identical pattern to the session store.
 */

import { create } from "zustand";
import type { Profile } from "@/lib/api/types";

/**
 * Card index → card name mapping. The pages read this for progress dots.
 */
export const ONBOARDING_CARDS = [
  "voice", // I — pick voice preference
  "demo", // II — try the cloze on a single example
  "ration", // III — set ration hour (6-23)
  "serment", // IV — final swear-in
] as const;

export type OnboardingCard = (typeof ONBOARDING_CARDS)[number];

/**
 * The values the user produces on the 4 cards.
 *   - voicePref: from card 1 (defaults to jacquouille — most charming)
 *   - demoChoice: from card 2 (just educational; not persisted)
 *   - rationHour: from card 3 (default 20:00 = 8pm — the prototype default)
 */
interface OnboardingValues {
  voicePref: Profile["voice_pref"];
  /** Card 2 demo-answer (e.g. "manant"). Not persisted, just for feedback. */
  demoChoice: string | null;
  rationHour: number;
}

interface OnboardingState extends OnboardingValues {
  step: number; // 0..3, indexes into ONBOARDING_CARDS
  // Actions:
  setStep: (step: number) => void;
  next: () => void;
  back: () => void;
  setVoicePref: (v: Profile["voice_pref"]) => void;
  setDemoChoice: (v: string) => void;
  setRationHour: (h: number) => void;
  /** Reset (e.g. if the user signs out mid-onboarding). */
  reset: () => void;
}

const initialValues: OnboardingValues = {
  voicePref: "jacquouille",
  demoChoice: null,
  rationHour: 20,
};

export const useOnboardingStore = create<OnboardingState>((set) => ({
  step: 0,
  ...initialValues,
  setStep: (step) => set({ step }),
  next: () =>
    set((s) => ({
      step: Math.min(ONBOARDING_CARDS.length - 1, s.step + 1),
    })),
  back: () => set((s) => ({ step: Math.max(0, s.step - 1) })),
  setVoicePref: (voicePref) => set({ voicePref }),
  setDemoChoice: (demoChoice) => set({ demoChoice }),
  setRationHour: (rationHour) => set({ rationHour }),
  reset: () => set({ step: 0, ...initialValues }),
}));
