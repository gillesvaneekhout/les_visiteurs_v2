/**
 * /grimoire — Le Grimoire library route.
 *
 * Browse-mode page exposing all the corpus content outside the daily
 * session loop:
 *   - Citations: every quote in the corpus, filterable by film + character
 *   - Vocabulaire: the Charabia entries as a glossary
 *   - Anachronismes: medieval renamings ↔ modern objects table
 *
 * Why this exists (issue #11 + Gilles' "all the new games can only be
 * found in the rations?")
 * ────────────────────────────────────────────────────────────────────
 * The daily ration shows 6 quotes / 18 puzzles / 51 vocab entries / 10
 * renamings — but only via interactive exercises and only one per day.
 * The library lets users browse the full corpus at their own pace,
 * which:
 *   1. Closes the "library is missing" feature gap (#11).
 *   2. Surfaces Charabia + Anachronisme content outside the session
 *      so players can discover and learn new vocab without burning
 *      hearts on a quiz.
 *   3. Gives the friend group a "look up X to win the argument" tool
 *      when they're rewatching the films.
 *
 * This is a pure server-side shell that renders a client browser
 * component — no data fetching, no auth gate. The static seed files
 * are bundled, so the page is fast.
 */

import type { Metadata } from "next";
import { GrimoireBrowser } from "./GrimoireBrowser";

export const metadata: Metadata = {
  title: "Le Grimoire — Bibliothèque",
  description:
    "Toutes les répliques, le vocabulaire et les anachronismes de la trilogie.",
};

export default function GrimoirePage() {
  return <GrimoireBrowser />;
}
