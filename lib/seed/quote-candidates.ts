/**
 * Quote candidates — Phase B corpus expansion.
 *
 * Scraped from 3 fan sources (see SOURCES below) on 2026-04-26.
 * Auto-deduped against the existing 41 quotes in `quotes.ts` (case-
 * insensitive substring + speaker match). Items marked
 * `status: "duplicate"` already exist in our corpus — listed for
 * reviewer visibility but won't be promoted.
 *
 * What you do with this file
 * ───────────────────────────
 * Edit each entry's `status`:
 *   - "pending"   → keep value as-is, decide later
 *   - "keep"      → promote to lib/seed/quotes.ts on next pass
 *   - "drop"      → discard (note WHY in `note` if non-obvious)
 *   - "edit"      → keep but rewrite — put the new text in `text`
 *                   and leave a `note` saying what you changed
 *   - "duplicate" → already in corpus; auto-set, don't change
 *
 * For "keep" entries: also set `speaker` to a real CharacterKey
 * (the scraper guessed but may be wrong, especially for non-roster
 * characters like Jean-Pierre / Fabienne / Vendeur — we mapped those
 * to "Descendant" or "Unknown" with a note).
 *
 * Once you've marked statuses, the future
 * `scripts/promote-candidates.mjs` (TODO) will:
 *   1. Read this file
 *   2. For every `status: "keep"` row → assign a fresh quote ID
 *      (`v{film}-q{nn}`, next available)
 *   3. Append to lib/seed/quotes.ts
 *   4. Run a subagent to draft cloze-data entries for the new IDs
 *   5. Land as a PR
 *
 * Sources
 * ───────
 *   - https://www.allocine.fr/diaporamas/cinema/diaporama-18651740/
 *   - https://www.topito.com/top-meilleures-repliques-les-visiteurs-messire-messire
 *   - https://www.kaakook.fr/film-336
 *
 * Speaker normalisation notes
 * ───────────────────────────
 *   - "Jacquard" → "Jacquart"     (sources misspell)
 *   - "Ginette"  → "Dame Ginette" (formal name in our roster)
 *   - "Frénégonde" → "Frenegonde" (no accent in our roster)
 *   - "Jean-Pierre" → "Descendant" (the modern character — same role)
 *   - "Béa(trice)" → "Béatrice"
 *   - "Fabienne"/"Vendeur" → "Unknown" (not in our 8-character roster
 *     yet; if Gilles wants to add them as `CharacterKey`s, that's a
 *     prereq edit to `quotes.ts`)
 */

import type { CharacterKey, FilmId } from "@/lib/seed/quotes";

export type CandidateStatus =
  | "pending"   // not yet reviewed
  | "keep"      // promote to corpus
  | "drop"      // discard
  | "edit"      // keep with edits — see `text` + `note`
  | "duplicate"; // already in corpus (informational)

export interface QuoteCandidate {
  text: string;
  /** Use "Unknown" if speaker isn't in our CharacterKey roster yet. */
  speaker: CharacterKey | "Unknown";
  film: FilmId;
  /** Domain or short label of where it came from. */
  source: "allocine" | "topito" | "kaakook" | "manual";
  status: CandidateStatus;
  /** Optional reviewer note. For duplicates, points to the existing quote ID. */
  note?: string;
}

export const candidates: QuoteCandidate[] = [
  // ─── ALREADY IN CORPUS — informational, status pre-set to "duplicate" ───
  {
    text: "Que trépasse si je faiblis",
    speaker: "Godefroy",
    film: "v3",
    source: "allocine",
    status: "duplicate",
    note: "v3-q01 (note: source labelled V1 but the line is from V3 — sources confuse film boundaries)",
  },
  {
    text: "Tu es un laideron mais tu es bien bonne",
    speaker: "Jacquouille",
    film: "v1",
    source: "allocine",
    status: "duplicate",
    note: "v1-q18 — speaker contested across sources (allocine: Godefroy; topito: Jacquouille; kaakook: Inconnu). Our roster says Jacquouille; sticking.",
  },
  {
    text: "Et on lui pèlera le jonc comme au bailli du Limousin, qu'on a fendu un beau matin, qu'on a pendu avec ses tripes !",
    speaker: "Jacquouille",
    film: "v1",
    source: "topito",
    status: "duplicate",
    note: "v1-q07 — verbatim match",
  },
  {
    text: "Qu'est ce que c'est qu'ce binz !",
    speaker: "Jacquart",
    film: "v1",
    source: "topito",
    status: "duplicate",
    note: "v1-q09",
  },
  {
    text: "Messire, messire, un sarrasin dans une charriote du diable !",
    speaker: "Jacquouille",
    film: "v1",
    source: "topito",
    status: "duplicate",
    note: "v1-q04",
  },
  {
    text: "Où sont les poulardes ? J'ai faim ! Où sont les veaux, les rôtis, les saucisses ?",
    speaker: "Godefroy",
    film: "v1",
    source: "topito",
    status: "duplicate",
    note: "v1-q16",
  },
  {
    text: "Silence maraud, je parlemente.",
    speaker: "Godefroy",
    film: "v1",
    source: "topito",
    status: "duplicate",
    note: "v1-q13",
  },
  {
    text: "Je ne suis point malade ni foldinguo ! Je viens simplement de très très loin !",
    speaker: "Godefroy",
    film: "v1",
    source: "topito",
    status: "duplicate",
    note: "v1-q12 (sources spell 'foldinguo'; our corpus says 'foldingue'. Possibly different reads; keep ours)",
  },
  {
    text: "Jacquouille ! Passe moi la gourdasse, j'ai grand soif !",
    speaker: "Godefroy",
    film: "v1",
    source: "kaakook",
    status: "duplicate",
    note: "v1-q05",
  },
  {
    text: "Jour, nuit, jour, nuit…",
    speaker: "Jacquouille",
    film: "v3",
    source: "kaakook",
    status: "duplicate",
    note: "v3-q06 — source labelled V1 but it's V3",
  },

  // ─── NEW CANDIDATES (V1 — Les Visiteurs 1993) ────────────────────

  {
    text: "Du vin, servante, que j'pisse à foison !",
    speaker: "Godefroy",
    film: "v1",
    source: "topito",
    status: "pending",
    note: "Vulgaire et drôle. Sacré GFR demanding wine in modern times.",
  },
  {
    text: "Y'a un tel bordel dans ce vieux sac. Y'a trop de poches on pourrait chier dedans !",
    speaker: "Dame Ginette",
    film: "v1",
    source: "topito",
    status: "pending",
    note: "Ginette complains about Godefroy's bag. Vulgaire; tone à confirmer.",
  },
  {
    text: "Est-ce que vous auriez un pola ? Un Polaroïd Jacques !",
    speaker: "Béatrice",
    film: "v1",
    source: "topito",
    status: "pending",
    note: "Béatrice asking for a camera. The 'Polaroïd Jacques' is the joke.",
  },
  {
    text: "Monsieur, lâchez ce thon rouge ! Okay ? OOOOKKKAAYYYYY !",
    speaker: "Unknown",
    film: "v1",
    source: "topito",
    status: "pending",
    note: "Vendor at fish market — 'Vendeur' isn't in our CharacterKey roster. Could map to 'Inconnu' or add a new char.",
  },
  {
    text: "Ma fillotte ! Que fait ton mari cul nu devant cette femme, elle lui frotte le fessard !",
    speaker: "Godefroy",
    film: "v1",
    source: "topito",
    status: "pending",
    note: "Godefroy mistakes a medical exam. 'Fessard' = bottom in argot.",
  },
  {
    text: "Ma mère avait pour nom Gwendoline, elle est morte dévorée par les loups…",
    speaker: "Jacquouille",
    film: "v1",
    source: "topito",
    status: "pending",
    note: "Jacquouille's tragic backstory monologue.",
  },
  {
    text: "Mais monsieur Ouille, pas avec votre poncho !",
    speaker: "Béatrice",
    film: "v1",
    source: "topito",
    status: "pending",
    note: "Confirmed by 2 sources. 'Monsieur Ouille' is the running gag.",
  },
  {
    text: "Ah, c'était beaucoup plus accueillant autrefois — on faisait brûler des arbres entiers !",
    speaker: "Godefroy",
    film: "v1",
    source: "topito",
    status: "pending",
    note: "Nostalgic for medieval entertainment.",
  },
  {
    text: "Quelle infamie ! Où sont passées la nature et les forêts ? Tout est laid !",
    speaker: "Godefroy",
    film: "v1",
    source: "topito",
    status: "pending",
    note: "Environmental criticism, very 'noble en colère'.",
  },
  {
    text: "Quelle infamie, mon Jacquouille, les vilains ne payent plus les impôts, ni la taille et les corvées !",
    speaker: "Godefroy",
    film: "v1",
    source: "topito",
    status: "pending",
    note: "Lamenting loss of feudal obligations. Long but tier-S material.",
  },
  {
    text: "J'emmène pas la clocharde ! Ma voiture c'est pas l'arche de Noé !",
    speaker: "Descendant",
    film: "v1",
    source: "topito",
    status: "pending",
    note: "Speaker is Jean-Pierre (Béatrice's husband) — mapped to Descendant. The 'arche de Noé' line was previously dropped from our corpus per data.js's notes (\"mid\"). Worth re-evaluating.",
  },
  {
    text: "Elle peut transformer une armée en vomi de crapaud. On dit que si elle vous touche, des pustules vous jaillissent du corps !",
    speaker: "Jacquouille",
    film: "v1",
    source: "topito",
    status: "pending",
    note: "Describing the witch's powers. Body-horror argot, very sacré.",
  },
  {
    text: "Bourse molle !",
    speaker: "Jacquouille",
    film: "v1",
    source: "kaakook",
    status: "pending",
    note: "Short juron. 'Bourse' = scrotum in old argot. Vulgaire mais culte.",
  },
  {
    text: "J'comprends pas, mais qui est amnésique ?",
    speaker: "Descendant",
    film: "v1",
    source: "kaakook",
    status: "pending",
    note: "Jean-Pierre confused. Mapped to Descendant. Quotability low — feels like filler.",
  },
  {
    text: "Quand tu te mouches, t'as pas l'impression de serrer la main à un vieil ami ?",
    speaker: "Dame Ginette",
    film: "v1",
    source: "kaakook",
    status: "pending",
    note: "Vulgaire-mais-poetique Ginette. Truncated in source; verify full line.",
  },
  {
    text: "Dame Frénégonde ! C'est ma maîtresse !",
    speaker: "Godefroy",
    film: "v1",
    source: "kaakook",
    status: "pending",
    note: "Godefroy realizing Béatrice resembles Frenegonde. Speaker not labelled — best guess is Godefroy.",
  },
  {
    text: "Quelle jouissance de se retrouver avec corps de pucelle !",
    speaker: "Frenegonde",
    film: "v1",
    source: "kaakook",
    status: "pending",
    note: "Speaker not labelled; guessing Frenegonde from context. Vulgaire-noble.",
  },
  {
    text: "Mais tu es mon fiot, je suis fière de ton réussissement !",
    speaker: "Béatrice",
    film: "v1",
    source: "kaakook",
    status: "pending",
    note: "Speaker not labelled; likely Béatrice talking to her son. 'Réussissement' (made-up word) was previously in dropped list (v1-q17, marked 'mignon mais peu utilisable'). Worth reconsidering.",
  },
  {
    text: "Ah non messire, j'ai pris un bain y a deux mois !",
    speaker: "Jacquouille",
    film: "v1",
    source: "kaakook",
    status: "pending",
    note: "Hygiène médiévale. Court et facile à placer en conversation.",
  },

  // ─── ALSO SEEN BUT MARKED DROP (low quotability) ─────────────────

  {
    text: "C'est okay !",
    speaker: "Unknown",
    film: "v1",
    source: "allocine",
    status: "drop",
    note: "Too generic on its own. The 'OOOOKKKAAYYYYY' fish-market version above is the keep-worthy variant.",
  },
  {
    text: "J'avais un copain à l'ENA qui s'appelait François Lecul, il a changé son nom en Lefu",
    speaker: "Unknown",
    film: "v1",
    source: "topito",
    status: "drop",
    note: "Speaker is Fabienne (not in our roster). The joke is verbal but doesn't land for memorization — it's a sequence of names with a punchline depending on French homophones.",
  },
  {
    text: "Messire un sarrasin !",
    speaker: "Jacquouille",
    film: "v1",
    source: "kaakook",
    status: "drop",
    note: "Truncated version of v1-q04 — already in corpus.",
  },
];

/** Convenience filters for the future promote-candidates script. */
export const candidatesByStatus = (s: CandidateStatus) =>
  candidates.filter((c) => c.status === s);

/** All sources we've scraped, for re-runs / audit. */
export const SOURCES = {
  allocine: "https://www.allocine.fr/diaporamas/cinema/diaporama-18651740/",
  topito:
    "https://www.topito.com/top-meilleures-repliques-les-visiteurs-messire-messire",
  kaakook: "https://www.kaakook.fr/film-336",
} as const;
