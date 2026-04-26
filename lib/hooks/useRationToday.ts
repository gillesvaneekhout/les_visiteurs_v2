/**
 * useRationToday — fetches today's daily ration for the current user.
 *
 * Wave 1b: STUB. Returns a hard-coded fixture so the /session screen
 * has data to play against while the parallel backend agent finishes
 * `GET /api/ration/today`.
 *
 * Wave 1c will swap to real fetch('/api/ration/today'). The TanStack
 * Query wrapper stays the same — only the queryFn body changes. No
 * other file in the app needs to know.
 *
 * The fixture is built from the 3 cloze-fixtures.ts entries plus 3
 * other quotes from lib/seed/quotes.ts. The session page uses these
 * 6 IDs to render: 3 cloze (with fixture data), 1 fragment, 1 half+who,
 * 1 type. See app/session/page.tsx for the slot mapping.
 */

"use client";

import { useQuery } from "@tanstack/react-query";
import type { GetRationTodayResponse } from "@/lib/api/types";

/**
 * The 6 quote IDs the stubbed session works with.
 *
 * Order matters: index 0 → ExFragment, 1 → ExHalfPlusWho,
 * 2/3/4 → ExCloze (must be in clozeFixtures), 5 → ExType.
 */
const STUB_QUOTE_IDS = [
  "v2-q02", // Fragment slot — "Arrêtez votre chariotte ! Messire veut glairer !"
  "v2-q22", // Half+Who slot — "...préfet Sylvain Wilbo..." (also a cloze fixture)
  "v3-q01", // Cloze 1 — "Que trépasse si je faiblis !"
  "v2-q22", // Cloze 2 — twister (we re-use because cloze fixtures are limited; distinct render)
  "v1-q03", // Cloze 3 — "Je suis ton aïeul."
  "v2-q31", // Type slot — "Mortecouille !"
];

const STUB_RATION: GetRationTodayResponse = {
  ration_id: 1,
  // Hardcode today's date so the stub feels alive when you load it.
  // Wave 1c will use the server's date.
  date: new Date().toISOString().slice(0, 10),
  theme: "Initiation",
  quote_ids: STUB_QUOTE_IDS,
  // Wave 1b never marks "already_completed" true — every reload starts fresh.
  already_completed: false,
};

/**
 * Hook: fetch today's ration. TanStack Query gives us cache + retry +
 * loading/error states for free.
 *
 * Wave 1b: stub. Wave 1c will swap to real fetch('/api/ration/today').
 */
export function useRationToday() {
  return useQuery<GetRationTodayResponse>({
    // The cache key — when the date or user changes, the query re-runs.
    // For Wave 1b we just key on the literal "today" string.
    queryKey: ["ration", "today"],
    queryFn: async () => {
      // Wave 1b: stub. Wave 1c will swap to real fetch('/api/ration/today').
      // Pretend it's an async call so loading states behave like real life.
      await new Promise((r) => setTimeout(r, 50));
      return STUB_RATION;
    },
    // Daily ration is stable — don't refetch unnecessarily.
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}
