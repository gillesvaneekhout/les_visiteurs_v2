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
  source: "allocine" | "topito" | "kaakook" | "manual" | "wikiquote" | "training";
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
    status: "keep",
    note: "Promoted as v1-q26 (Wave 4d). Blank: phrase « à foison » (override Gilles : médiéval > plain).",
  },
  {
    text: "Y'a un tel bordel dans ce vieux sac. Y'a trop de poches on pourrait chier dedans !",
    speaker: "Dame Ginette",
    film: "v1",
    source: "topito",
    status: "drop",
    note: "Drop (Wave 4d) — long pour une seule punchline scato. Verdict draft : drop possible.",
  },
  {
    text: "Est-ce que vous auriez un pola ? Un Polaroïd Jacques !",
    speaker: "Béatrice",
    film: "v1",
    source: "topito",
    status: "keep",
    note: "Promoted as v1-q28 (Wave 4d). Blank: « Polaroïd ».",
  },
  {
    text: "Monsieur, lâchez ce thon rouge ! Okay ? OOOOKKKAAYYYYY !",
    speaker: "Unknown",
    film: "v1",
    source: "topito",
    status: "drop",
    note: "Drop (Wave 4d) — speaker is « Vendeur », hors roster. Pas d'extension de CharacterKey en Wave 4d.",
  },
  {
    text: "Ma fillotte ! Que fait ton mari cul nu devant cette femme, elle lui frotte le fessard !",
    speaker: "Godefroy",
    film: "v1",
    source: "topito",
    status: "keep",
    note: "Promoted as v1-q29 (Wave 4d). Blank: « fessard ».",
  },
  {
    text: "Ma mère avait pour nom Gwendoline, elle est morte dévorée par les loups…",
    speaker: "Jacquouille",
    film: "v1",
    source: "topito",
    status: "keep",
    note: "Promoted as v1-q30 (Wave 4d). Blank: « loups ».",
  },
  {
    text: "Mais monsieur Ouille, pas avec votre poncho !",
    speaker: "Béatrice",
    film: "v1",
    source: "topito",
    status: "keep",
    note: "Promoted as v1-q31 (Wave 4d). Blank: « poncho ».",
  },
  {
    text: "Ah, c'était beaucoup plus accueillant autrefois — on faisait brûler des arbres entiers !",
    speaker: "Godefroy",
    film: "v1",
    source: "topito",
    status: "keep",
    note: "Promoted as v1-q32 (Wave 4d). Blank: « arbres ».",
  },
  {
    text: "Quelle infamie ! Où sont passées la nature et les forêts ? Tout est laid !",
    speaker: "Godefroy",
    film: "v1",
    source: "topito",
    status: "keep",
    note: "Promoted as v1-q33 (Wave 4d). Blank: « infamie » (médiéval-noble).",
  },
  {
    text: "Quelle infamie, mon Jacquouille, les vilains ne payent plus les impôts, ni la taille et les corvées !",
    speaker: "Godefroy",
    film: "v1",
    source: "topito",
    status: "keep",
    note: "Promoted as v1-q34 (Wave 4d). Blank: « taille » (impôt féodal).",
  },
  {
    text: "J'emmène pas la clocharde ! Ma voiture c'est pas l'arche de Noé !",
    speaker: "Descendant",
    film: "v1",
    source: "topito",
    status: "keep",
    note: "Promoted as v1-q35 (Wave 4d). Blank: « arche ».",
  },
  {
    text: "Elle peut transformer une armée en vomi de crapaud. On dit que si elle vous touche, des pustules vous jaillissent du corps !",
    speaker: "Jacquouille",
    film: "v1",
    source: "topito",
    status: "keep",
    note: "Promoted as v1-q36 (Wave 4d). Blank: « crapaud ».",
  },
  {
    text: "Bourse molle !",
    speaker: "Jacquouille",
    film: "v1",
    source: "kaakook",
    status: "keep",
    note: "Promoted as v1-q37 (Wave 4d). Blank: « molle ».",
  },
  {
    text: "J'comprends pas, mais qui est amnésique ?",
    speaker: "Descendant",
    film: "v1",
    source: "kaakook",
    status: "drop",
    note: "Drop (Wave 4d) — filler, pas de jus comique autonome. Verdict draft : drop.",
  },
  {
    text: "Quand tu te mouches, t'as pas l'impression de serrer la main à un vieil ami ?",
    speaker: "Dame Ginette",
    film: "v1",
    source: "kaakook",
    status: "keep",
    note: "Promoted as v1-q38 (Wave 4d). Blank: « mouches ».",
  },
  {
    text: "Dame Frénégonde ! C'est ma maîtresse !",
    speaker: "Godefroy",
    film: "v1",
    source: "kaakook",
    status: "keep",
    note: "Promoted as v1-q39 (Wave 4d). Blank: « maîtresse ».",
  },
  {
    text: "Quelle jouissance de se retrouver avec corps de pucelle !",
    speaker: "Frenegonde",
    film: "v1",
    source: "kaakook",
    status: "keep",
    note: "Promoted as v1-q40 (Wave 4d). Blank: « pucelle ».",
  },
  {
    text: "Mais tu es mon fiot, je suis fière de ton réussissement !",
    speaker: "Béatrice",
    film: "v1",
    source: "kaakook",
    status: "keep",
    note: "Promoted as v1-q41 (Wave 4d). Blank: « réussissement » (néologisme — pure Gilles).",
  },
  {
    text: "Ah non messire, j'ai pris un bain y a deux mois !",
    speaker: "Jacquouille",
    film: "v1",
    source: "kaakook",
    status: "keep",
    note: "Promoted as v1-q42 (Wave 4d). Blank: « bain ».",
  },

  // ─── NEW CANDIDATES — WIKIQUOTE + TRAINING (V1 cont.) ────────────

  {
    text: "Père, vous aviez juré pour mes épousailles de ne point roter au dîner.",
    speaker: "Frenegonde",
    film: "v1",
    source: "wikiquote",
    status: "keep",
    note: "Promoted as v1-q27 (Wave 4d). Blank: « épousailles » (médiéval rare — override Gilles).",
  },
  {
    text: "T'as pas vu ton pif ?",
    speaker: "Dame Ginette",
    film: "v1",
    source: "wikiquote",
    status: "keep",
    note: "Promoted as v1-q43 (Wave 4d). Blank: « pif » (argot).",
  },
  {
    text: "Pas touche, eh mon couillon !",
    speaker: "Dame Ginette",
    film: "v1",
    source: "wikiquote",
    status: "keep",
    note: "Promoted as v1-q44 (Wave 4d). Blank: « couillon ».",
  },
  {
    text: "Lâche-moi, ordure ! Je suis accidentée du travail à 60 % !",
    speaker: "Dame Ginette",
    film: "v1",
    source: "wikiquote",
    status: "keep",
    note: "Promoted as v1-q45 (Wave 4d). Blank: « accidentée » (anachronisme administratif).",
  },
  {
    text: "Quel bon sens, ce Robespierre !",
    speaker: "Godefroy",
    film: "v1",
    source: "wikiquote",
    status: "keep",
    note: "Promoted as v1-q46 (Wave 4d). Blank: « Robespierre ».",
  },
  {
    text: "Mais lâchez-moi, sale nazi !",
    speaker: "Jacquart",
    film: "v1",
    source: "wikiquote",
    status: "keep",
    note: "Promoted as v1-q47 (Wave 4d). Blank: « nazi ».",
  },
  {
    text: "Fieffé menteur ! Si tu es fier de ta famille, pourquoi ne portes-tu pas ton vrai nom ?",
    speaker: "Godefroy",
    film: "v1",
    source: "wikiquote",
    status: "keep",
    note: "Promoted as v1-q48 (Wave 4d). Blank: « Fieffé » (médiéval-littéraire).",
  },
  {
    text: "Vous vous planquiez dans la cheminée mais pourquoi ?",
    speaker: "Jacquart",
    film: "v1",
    source: "wikiquote",
    status: "keep",
    note: "Promoted as v1-q49 (Wave 4d). Blank: « planquiez » (argot imparfait).",
  },
  {
    text: "Ne vous plaignez pas, si vous voyiez ce qu'ils ont fait pour la rocade...",
    speaker: "Descendant",
    film: "v1",
    source: "wikiquote",
    status: "keep",
    note: "Promoted as v1-q50 (Wave 4d). Blank: « rocade ».",
  },
  {
    text: "Okay ?",
    speaker: "Béatrice",
    film: "v1",
    source: "training",
    status: "keep",
    note: "Promoted as v1-q51 (Wave 4d). Blank: « Okay » (LE tic Béatrice).",
  },
  {
    text: "C'est dingue !",
    speaker: "Béatrice",
    film: "v1",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — trop générique, chevauchement avec « Diiiiingueu » iconique de Jacquouille (v3-q05).",
  },
  {
    text: "Mon cousin ! Mon cousin Hub !",
    speaker: "Béatrice",
    film: "v1",
    source: "training",
    status: "keep",
    note: "Promoted as v1-q52 (Wave 4d). Blank: « Hub ».",
  },
  {
    text: "Hub ? Hub de Montmirail ? Mon cousin Hubert ?",
    speaker: "Béatrice",
    film: "v1",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — variante longue redondante avec v1-q52 (« Mon cousin Hub »). Garde la version courte.",
  },
  {
    text: "Allez-y mon brave, dégagez la voie !",
    speaker: "Godefroy",
    film: "v1",
    source: "training",
    status: "keep",
    note: "Promoted as v1-q53 (Wave 4d). Blank: « brave ».",
  },
  {
    text: "Halte-là, manants !",
    speaker: "Godefroy",
    film: "v1",
    source: "training",
    status: "keep",
    note: "Promoted as v1-q54 (Wave 4d). Blank: « manants ».",
  },
  {
    text: "Je m'en vais te bouter aux enfers, démon !",
    speaker: "Godefroy",
    film: "v1",
    source: "training",
    status: "keep",
    note: "Promoted as v1-q55 (Wave 4d). Blank: « bouter » (médiéval).",
  },
  {
    text: "Par mon aïeul, c'est diablerie !",
    speaker: "Godefroy",
    film: "v1",
    source: "training",
    status: "keep",
    note: "Promoted as v1-q56 (Wave 4d). Blank: « diablerie ».",
  },
  {
    text: "Sire, j'ai grand-faim et grand-soif !",
    speaker: "Jacquouille",
    film: "v1",
    source: "training",
    status: "keep",
    note: "Promoted as v1-q57 (Wave 4d). Blank: « grand-faim » (composé médiéval).",
  },
  {
    text: "Allez, le Beau, viens bouffer !",
    speaker: "Dame Ginette",
    film: "v1",
    source: "training",
    status: "keep",
    note: "Promoted as v1-q58 (Wave 4d). Blank: « bouffer ».",
  },
  {
    text: "Tu vois bien que c'est pas lui ! Pourquoi tu nous fais ça, Jacquouille ?",
    speaker: "Béatrice",
    film: "v1",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — émotionnel, peu droppable hors contexte. Verdict draft : drop.",
  },
  {
    text: "Ouille, ouille, ouille !",
    speaker: "Jacquouille",
    film: "v1",
    source: "training",
    status: "keep",
    note: "Promoted as v1-q59 (Wave 4d). Blank: « Ouille ».",
  },
  {
    text: "Ohhhhh ! La pièce magique !",
    speaker: "Jacquouille",
    film: "v1",
    source: "training",
    status: "keep",
    note: "Promoted as v1-q60 (Wave 4d). Blank: « magique ».",
  },
  {
    text: "Beau temps pour la pêche !",
    speaker: "Jacquart",
    film: "v1",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — training-source, scéniquement incertain, trop générique.",
  },
  {
    text: "Mais c'est ma chambre, ça !",
    speaker: "Jacquart",
    film: "v1",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — training-source, trop générique sans contexte.",
  },
  {
    text: "Ah ouais, OK, t'as raison Béa, on les fout dehors !",
    speaker: "Descendant",
    film: "v1",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — training-source, dialogue fonctionnel sans punch autonome.",
  },

  // ─── NEW CANDIDATES (V2 — Les Couloirs du temps 1998) ────────────

  {
    text: "Allons en chariotte de feu, par les couloirs du temps !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "keep",
    note: "Promoted as v2-q50 (Wave 4d). Blank: « chariotte » (déformation médiévale — override Gilles).",
  },
  {
    text: "Sire ! Le temps coule, le temps coule !",
    speaker: "Jacquouille",
    film: "v2",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — training-source, scéniquement incertain. Lean conservative on V2 training.",
  },
  {
    text: "Au galop, mon Jacquouille !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "keep",
    note: "Promoted as v2-q51 (Wave 4d). Blank: « galop ».",
  },
  {
    text: "C'est la chariotte du diable !",
    speaker: "Jacquouille",
    film: "v2",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — training-source, variante de v1-q04 sans valeur ajoutée.",
  },
  {
    text: "Mon descendant est devenu un beuf !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "keep",
    note: "Promoted as v2-q52 (Wave 4d). Blank: « beuf » (déformation médiévale signature).",
  },
  {
    text: "Le beuf est sur la pelouse !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — training-source, redondant avec v2-q52 (« beuf »).",
  },
  {
    text: "Ouïche !",
    speaker: "Jacquouille",
    film: "v2",
    source: "training",
    status: "keep",
    note: "Promoted as v2-q53 (Wave 4d). Blank: « Ouïche ».",
  },
  {
    text: "C'est mon château ! Le château de mes aïeux !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — training-source, faible quotability autonome.",
  },
  {
    text: "Le grimoire ! Le grimoire de Montmirail !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "keep",
    note: "Promoted as v2-q54 (Wave 4d). Blank: « grimoire » (éponyme de l'app).",
  },
  {
    text: "Eustache de Montmirail, c'est mon ancêtre !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — training-source, scéniquement incertain.",
  },
  {
    text: "Sus aux Anglois !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "keep",
    note: "Promoted as v2-q55 (Wave 4d). Blank: « Anglois » (forme archaïque).",
  },
  {
    text: "Saperlipopette !",
    speaker: "Jacquart",
    film: "v2",
    source: "training",
    status: "keep",
    note: "Promoted as v2-q56 (Wave 4d). Blank: « Saperlipopette » (juron suranné).",
  },
  {
    text: "C'est pas possible !",
    speaker: "Jacquart",
    film: "v2",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — verdict draft : drop, trop générique.",
  },
  {
    text: "Mais c'est dingue !",
    speaker: "Jacquart",
    film: "v2",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — verdict draft : drop, chevauche avec « Diiiiingueu » iconique.",
  },
  {
    text: "Du calme, mon Jacquouille !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — training-source, formule trop générique.",
  },
  {
    text: "Ils ont pillé le château !",
    speaker: "Jacquart",
    film: "v2",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — training-source, faible quotability.",
  },
  {
    text: "Je suis Béatrice de Montmirail-Goulard, descendante directe !",
    speaker: "Béatrice",
    film: "v2",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — training-source, redondant avec v1-q01 (présentation noble).",
  },
  {
    text: "Cela m'absorbe l'esprit !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — training-source, scéniquement incertain. Possible re-keep si confirmé.",
  },
  {
    text: "Tu pues le bouc, Jacquouille !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "keep",
    note: "Promoted as v2-q57 (Wave 4d). Blank: « bouc ».",
  },
  {
    text: "Il faut que ça cesse, ce ramdam !",
    speaker: "Jacquart",
    film: "v2",
    source: "training",
    status: "keep",
    note: "Promoted as v2-q58 (Wave 4d). Blank: « ramdam ».",
  },
  {
    text: "Tournicoton !",
    speaker: "Jacquouille",
    film: "v2",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — training-source, validité scénique incertaine.",
  },
  {
    text: "Bouge-toi, le serf !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — training-source, redondant avec v3-q16 (« Je ne suis plus un serf »).",
  },
  {
    text: "Quelle ribambelle de cuistres !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "keep",
    note: "Promoted as v2-q59 (Wave 4d). Blank: « cuistres ».",
  },
  {
    text: "Y'a personne au château ?!",
    speaker: "Jacquart",
    film: "v2",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — verdict draft : drop, trop générique.",
  },
  {
    text: "Mortebleu, ils ont tout chamboulé !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "keep",
    note: "Promoted as v2-q60 (Wave 4d). Blank: « Mortebleu » (juron médiéval — override Gilles).",
  },
  {
    text: "Le Maboul, c'est moi !",
    speaker: "Jacquart",
    film: "v2",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — training-source, contexte business obscur.",
  },
  {
    text: "Hôtel-restaurant Le Manoir Montmirail !",
    speaker: "Jacquart",
    film: "v2",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — training-source, slogan publicitaire faible.",
  },
  {
    text: "Bourse plate ! Bourse plate !",
    speaker: "Jacquouille",
    film: "v2",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — variante de v1-q37 (« Bourse molle »). Garde la version V1.",
  },
  {
    text: "Pâte à dent ! Pâte à dent ! Le miracle !",
    speaker: "Jacquouille",
    film: "v2",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — variante chantée de v2-q39. Garde la version originale.",
  },
  {
    text: "Vive le roi de France !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — training-source, trop générique.",
  },
  {
    text: "C'est l'enfer ici !",
    speaker: "Jacquart",
    film: "v2",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — verdict draft : drop, trop générique.",
  },
  {
    text: "Bah ouais !",
    speaker: "Jacquouille",
    film: "v2",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — verdict draft : drop, peu différenciant.",
  },

  // ─── NEW CANDIDATES (V3 — La Révolution 2016) ────────────────────

  {
    text: "Vive la République !",
    speaker: "Descendant",
    film: "v3",
    source: "training",
    status: "keep",
    note: "Promoted as v3-q18 (Wave 4d). Blank: « République ».",
  },
  {
    text: "Citoyen Jacquouille, citoyen !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "keep",
    note: "Promoted as v3-q19 (Wave 4d). Blank: « Citoyen » (titre républicain).",
  },
  {
    text: "À la lanterne, les aristos !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "keep",
    note: "Promoted as v3-q20 (Wave 4d). Blank: « aristos » (déformation argotique — override Gilles).",
  },
  {
    text: "Plus de seigneur, plus de maître !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — training-source, redondant avec v3-q92 (« Y'a plus de roi »). Conserve une seule version révolutionnaire courte.",
  },
  {
    text: "Que mort s'ensuive !",
    speaker: "Godefroy",
    film: "v3",
    source: "training",
    status: "keep",
    note: "Promoted as v3-q21 (Wave 4d). Blank: « s'ensuive » (subjonctif rare).",
  },
  {
    text: "C'est diabolique, ce machin !",
    speaker: "Godefroy",
    film: "v3",
    source: "training",
    status: "keep",
    note: "Promoted as v3-q22 (Wave 4d). Blank: « machin » (anachronisme).",
  },
  {
    text: "Bordel de merdasse !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "keep",
    note: "Promoted as v3-q23 (Wave 4d). Blank: « merdasse » (augmentatif scato).",
  },
  {
    text: "C'est le diable, ce truc !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — training-source, redondant avec v3-q22 (« diabolique, ce machin »).",
  },
  {
    text: "Liberté, égalité, fraternité, mortecouille !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "keep",
    note: "Promoted as v3-q24 (Wave 4d). Blank: « mortecouille » (juron inventé).",
  },
  {
    text: "Pousse-toi de là, manant !",
    speaker: "Godefroy",
    film: "v3",
    source: "training",
    status: "keep",
    note: "Promoted as v3-q25 (Wave 4d). Blank: « manant ».",
  },
  {
    text: "Aux armes, citoyens !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — task explicitly flagged this candidate as scenically uncertain (training-source). Hymne trop générique.",
  },
  {
    text: "Saperlipopette de mortecouille !",
    speaker: "Godefroy",
    film: "v3",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — verdict draft : drop, peu certain dans le film.",
  },
  {
    text: "Je suis le citoyen Jacquouille la Fripouille !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — variante de v1-q02 + v3-q19. Redondant.",
  },
  {
    text: "Vive 1789 !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — task explicitly flagged this candidate. Possiblement absent du film, formulation scolaire.",
  },
  {
    text: "Y'a plus de roi, y'a plus de seigneur !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — training-source, redondant avec v3-q16 (« Je ne suis plus un serf »).",
  },
  {
    text: "Crénom !",
    speaker: "Godefroy",
    film: "v3",
    source: "training",
    status: "keep",
    note: "Promoted as v3-q26 (Wave 4d). Blank: « Crénom ».",
  },
  {
    text: "Sus à la Bastille !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — task explicitly flagged this candidate. Possible présence non confirmée dans le film.",
  },
  {
    text: "Plus jamais on travaillera pour rien !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — training-source, faible quotability autonome.",
  },
  {
    text: "Du blé pour le peuple !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — training-source, slogan trop générique.",
  },
  {
    text: "Vive la Liberté ! Vive la Liberté !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "drop",
    note: "Drop (Wave 4d) — verdict draft : drop, chevauche v3-q18 (« Vive la République »).",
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
