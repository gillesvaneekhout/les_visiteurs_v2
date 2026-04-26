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

  // ─── NEW CANDIDATES — WIKIQUOTE + TRAINING (V1 cont.) ────────────

  {
    text: "Père, vous aviez juré pour mes épousailles de ne point roter au dîner.",
    speaker: "Frenegonde",
    film: "v1",
    source: "wikiquote",
    status: "pending",
    note: "Frenegonde reproche médiévale. Vocabulaire noble + 'roter' = comique de contraste. Tier A.",
  },
  {
    text: "T'as pas vu ton pif ?",
    speaker: "Dame Ginette",
    film: "v1",
    source: "wikiquote",
    status: "pending",
    note: "Ginette répond à Jacquouille. Court, percutant, droppable.",
  },
  {
    text: "Pas touche, eh mon couillon !",
    speaker: "Dame Ginette",
    film: "v1",
    source: "wikiquote",
    status: "pending",
    note: "Réplique cinglante de Ginette à Jacquouille. 'Couillon' = insulte signature.",
  },
  {
    text: "Lâche-moi, ordure ! Je suis accidentée du travail à 60 % !",
    speaker: "Dame Ginette",
    film: "v1",
    source: "wikiquote",
    status: "pending",
    note: "Ginette en colère. Anachronisme bureaucratique = jus comique.",
  },
  {
    text: "Quel bon sens, ce Robespierre !",
    speaker: "Godefroy",
    film: "v1",
    source: "wikiquote",
    status: "pending",
    note: "Godefroy approuve la Révolution. Court et drôle (Godefroy aristocrate qui valide la guillotine).",
  },
  {
    text: "Mais lâchez-moi, sale nazi !",
    speaker: "Jacquart",
    film: "v1",
    source: "wikiquote",
    status: "pending",
    note: "Jacquart pétage de plomb anthologique. Anachronisme + outrance = pure Jacquart.",
  },
  {
    text: "Fieffé menteur ! Si tu es fier de ta famille, pourquoi ne portes-tu pas ton vrai nom ?",
    speaker: "Godefroy",
    film: "v1",
    source: "wikiquote",
    status: "pending",
    note: "Godefroy démasque Jacquart. 'Fieffé menteur' = juron noble parfait.",
  },
  {
    text: "Vous vous planquiez dans la cheminée mais pourquoi ?",
    speaker: "Jacquart",
    film: "v1",
    source: "wikiquote",
    status: "pending",
    note: "Jacquart découvre Godefroy & Jacquouille dans la cheminée. Bonne intro de scène.",
  },
  {
    text: "Ne vous plaignez pas, si vous voyiez ce qu'ils ont fait pour la rocade...",
    speaker: "Descendant",
    film: "v1",
    source: "wikiquote",
    status: "pending",
    note: "Jean-Pierre face à Godefroy choqué par la modernité. Réplique de connivence parisienne.",
  },
  {
    text: "Okay ?",
    speaker: "Béatrice",
    film: "v1",
    source: "training",
    status: "pending",
    note: "LE tic de langage de Béatrice — répété dans tout le film. Court, instantanément reconnaissable.",
  },
  {
    text: "C'est dingue !",
    speaker: "Béatrice",
    film: "v1",
    source: "training",
    status: "pending",
    note: "Autre tic de Béatrice. Court, droppable, mais à valider face au plus iconique 'Diiiiingueu' de Jacquouille.",
  },
  {
    text: "Mon cousin ! Mon cousin Hub !",
    speaker: "Béatrice",
    film: "v1",
    source: "training",
    status: "pending",
    note: "Béatrice reconnaissant Godefroy comme cousin Hubert. Cri de reconnaissance.",
  },
  {
    text: "Hub ? Hub de Montmirail ? Mon cousin Hubert ?",
    speaker: "Béatrice",
    film: "v1",
    source: "training",
    status: "pending",
    note: "Variante longue de la reconnaissance. Tier A.",
  },
  {
    text: "Allez-y mon brave, dégagez la voie !",
    speaker: "Godefroy",
    film: "v1",
    source: "training",
    status: "pending",
    note: "Godefroy aux gendarmes. Hauteur féodale face à l'autorité moderne.",
  },
  {
    text: "Halte-là, manants !",
    speaker: "Godefroy",
    film: "v1",
    source: "training",
    status: "pending",
    note: "Cri de chevalier. Court, droppable.",
  },
  {
    text: "Je m'en vais te bouter aux enfers, démon !",
    speaker: "Godefroy",
    film: "v1",
    source: "training",
    status: "pending",
    note: "Godefroy menace. 'Bouter' verbe médiéval typique.",
  },
  {
    text: "Par mon aïeul, c'est diablerie !",
    speaker: "Godefroy",
    film: "v1",
    source: "training",
    status: "pending",
    note: "Réaction médiévale face au modernisme. 'Diablerie' lexique chevaleresque.",
  },
  {
    text: "Sire, j'ai grand-faim et grand-soif !",
    speaker: "Jacquouille",
    film: "v1",
    source: "training",
    status: "pending",
    note: "Plainte récurrente. Court, formule médiévale archétypale.",
  },
  {
    text: "Allez, le Beau, viens bouffer !",
    speaker: "Dame Ginette",
    film: "v1",
    source: "training",
    status: "pending",
    note: "Ginette à Jacquouille au taudis. Familiarité affectueuse-vulgaire.",
  },
  {
    text: "Tu vois bien que c'est pas lui ! Pourquoi tu nous fais ça, Jacquouille ?",
    speaker: "Béatrice",
    film: "v1",
    source: "training",
    status: "pending",
    note: "Béatrice pleure. Note familière, hors-jeu, à valider.",
  },
  {
    text: "Ouille, ouille, ouille !",
    speaker: "Jacquouille",
    film: "v1",
    source: "training",
    status: "pending",
    note: "Cri caractéristique. Joue avec le nom (Jacqu-ouille).",
  },
  {
    text: "Ohhhhh ! La pièce magique !",
    speaker: "Jacquouille",
    film: "v1",
    source: "training",
    status: "pending",
    note: "Jacquouille devant la télé/le téléphone. Émerveillement médiéval.",
  },
  {
    text: "Beau temps pour la pêche !",
    speaker: "Jacquart",
    film: "v1",
    source: "training",
    status: "pending",
    note: "Réplique-tic de Jacquart. Petite-bourgeoisie incarnée.",
  },
  {
    text: "Mais c'est ma chambre, ça !",
    speaker: "Jacquart",
    film: "v1",
    source: "training",
    status: "pending",
    note: "Jacquart découvre Godefroy dans son lit. Indignation propriétaire.",
  },
  {
    text: "Ah ouais, OK, t'as raison Béa, on les fout dehors !",
    speaker: "Descendant",
    film: "v1",
    source: "training",
    status: "pending",
    note: "Jean-Pierre s'aligne. 'Béa' = surnom maison. Mapped → Descendant.",
  },

  // ─── NEW CANDIDATES (V2 — Les Couloirs du temps 1998) ────────────

  {
    text: "Allons en chariotte de feu, par les couloirs du temps !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Godefroy lance le voyage. Tier A — leitmotiv du titre du film.",
  },
  {
    text: "Sire ! Le temps coule, le temps coule !",
    speaker: "Jacquouille",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Jacquouille panique dans le couloir temporel. Métaphore médiévale de l'urgence.",
  },
  {
    text: "Au galop, mon Jacquouille !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Ordre récurrent. Court, droppable pour démarrer une action.",
  },
  {
    text: "C'est la chariotte du diable !",
    speaker: "Jacquouille",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Re-découverte de la voiture en V2. Variante du V1 mais autonome.",
  },
  {
    text: "Mon descendant est devenu un beuf !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Godefroy constate la transformation de Jacquart. 'Beuf' = déformation de 'bœuf', insulte canonique.",
  },
  {
    text: "Le beuf est sur la pelouse !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Variante. Insulte récurrente pour Jacquart.",
  },
  {
    text: "Ouïche !",
    speaker: "Jacquouille",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Petit cri-juron caractéristique. Court, percutant.",
  },
  {
    text: "C'est mon château ! Le château de mes aïeux !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Godefroy revendique Montmirail. Possessif noble.",
  },
  {
    text: "Le grimoire ! Le grimoire de Montmirail !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Cri du livre magique — éponyme de l'app ! Sacré.",
  },
  {
    text: "Eustache de Montmirail, c'est mon ancêtre !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Filiation médiévale. Voix Godefroy.",
  },
  {
    text: "Sus aux Anglois !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Cri de guerre médiéval. Anti-anglais comique.",
  },
  {
    text: "Saperlipopette !",
    speaker: "Jacquart",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Juron Jacquart-bourgeois. Registre vieillot-coincé.",
  },
  {
    text: "C'est pas possible !",
    speaker: "Jacquart",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Tic de langage Jacquart face aux désastres répétés. Court mais utile.",
  },
  {
    text: "Mais c'est dingue !",
    speaker: "Jacquart",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Variante. À débattre face aux autres formes plus iconiques.",
  },
  {
    text: "Du calme, mon Jacquouille !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Apaisement de l'écuyer. Formule récurrente.",
  },
  {
    text: "Ils ont pillé le château !",
    speaker: "Jacquart",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Jacquart découvre les dégâts. Indignation propriétaire.",
  },
  {
    text: "Je suis Béatrice de Montmirail-Goulard, descendante directe !",
    speaker: "Béatrice",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Béatrice se présente. Variante d'identité noble.",
  },
  {
    text: "Cela m'absorbe l'esprit !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Tournure médiévale-élégante. Bonne pour 'je réfléchis' à l'apéro.",
  },
  {
    text: "Tu pues le bouc, Jacquouille !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Insulte olfactive médiévale. Le bouc = animal puant.",
  },
  {
    text: "Il faut que ça cesse, ce ramdam !",
    speaker: "Jacquart",
    film: "v2",
    source: "training",
    status: "pending",
    note: "'Ramdam' = bruit/désordre. Registre Jacquart-énervé.",
  },
  {
    text: "Tournicoton !",
    speaker: "Jacquouille",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Onomatopée fantaisiste. Court, mémorisable.",
  },
  {
    text: "Bouge-toi, le serf !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Ordre méprisant médiéval. Court.",
  },
  {
    text: "Quelle ribambelle de cuistres !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Insulte nobiliaire collective. 'Cuistre' = pédant grossier.",
  },
  {
    text: "Y'a personne au château ?!",
    speaker: "Jacquart",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Jacquart panique. Indignation propriétaire.",
  },
  {
    text: "Mortebleu, ils ont tout chamboulé !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Combine deux médiévalismes. Tier A.",
  },
  {
    text: "Le Maboul, c'est moi !",
    speaker: "Jacquart",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Jacquart s'auto-désigne par son hôtel. Petite-bourgeoisie incarnée.",
  },
  {
    text: "Hôtel-restaurant Le Manoir Montmirail !",
    speaker: "Jacquart",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Le slogan publicitaire. Tier B mais utile pour le contexte.",
  },
  {
    text: "Bourse plate ! Bourse plate !",
    speaker: "Jacquouille",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Variante de 'bourse molle'. Constat de pauvreté médiéval.",
  },
  {
    text: "Pâte à dent ! Pâte à dent ! Le miracle !",
    speaker: "Jacquouille",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Suite du dentifrice. Forme courte chantée.",
  },
  {
    text: "Vive le roi de France !",
    speaker: "Godefroy",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Cri de loyauté. Court et noble.",
  },
  {
    text: "C'est l'enfer ici !",
    speaker: "Jacquart",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Plainte récurrente. Hyperbole bourgeoise.",
  },
  {
    text: "Bah ouais !",
    speaker: "Jacquouille",
    film: "v2",
    source: "training",
    status: "pending",
    note: "Tic Jacquouille-modernisé. À valider — peut-être trop court/générique.",
  },

  // ─── NEW CANDIDATES (V3 — La Révolution 2016) ────────────────────

  {
    text: "Vive la République !",
    speaker: "Descendant",
    film: "v3",
    source: "training",
    status: "pending",
    note: "Cri révolutionnaire. Court et droppable.",
  },
  {
    text: "Citoyen Jacquouille, citoyen !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "pending",
    note: "Jacquouille adopte le langage révolutionnaire. Renommage de soi.",
  },
  {
    text: "À la lanterne, les aristos !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "pending",
    note: "Slogan révolutionnaire repris. Tier A pour les fans d'histoire.",
  },
  {
    text: "Plus de seigneur, plus de maître !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "pending",
    note: "Cri d'émancipation. Court.",
  },
  {
    text: "Que mort s'ensuive !",
    speaker: "Godefroy",
    film: "v3",
    source: "training",
    status: "pending",
    note: "Variante de la devise. Forme courte et solennelle.",
  },
  {
    text: "C'est diabolique, ce machin !",
    speaker: "Godefroy",
    film: "v3",
    source: "training",
    status: "pending",
    note: "Réaction face à la technologie. 'Machin' = anachronisme.",
  },
  {
    text: "Bordel de merdasse !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "pending",
    note: "Combo juron classique. Tier A si confirmé.",
  },
  {
    text: "C'est le diable, ce truc !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "pending",
    note: "Devant un objet moderne. Court, droppable.",
  },
  {
    text: "Liberté, égalité, fraternité, mortecouille !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "pending",
    note: "Devise républicaine + juron médiéval. Pure Jacquouille.",
  },
  {
    text: "Pousse-toi de là, manant !",
    speaker: "Godefroy",
    film: "v3",
    source: "training",
    status: "pending",
    note: "Ordre méprisant. 'Manant' classique.",
  },
  {
    text: "Aux armes, citoyens !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "pending",
    note: "La Marseillaise version Jacquouille. Si cité dans le film.",
  },
  {
    text: "Saperlipopette de mortecouille !",
    speaker: "Godefroy",
    film: "v3",
    source: "training",
    status: "pending",
    note: "Juron empilé. Possible variante — à valider.",
  },
  {
    text: "Je suis le citoyen Jacquouille la Fripouille !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "pending",
    note: "Présentation révolutionnaire. Variante de v1-q02.",
  },
  {
    text: "Vive 1789 !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "pending",
    note: "Date révolutionnaire criée. Court mais à valider — peut-être pas dans le film tel quel.",
  },
  {
    text: "Y'a plus de roi, y'a plus de seigneur !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "pending",
    note: "Constat révolutionnaire. Voix Jacquouille libéré.",
  },
  {
    text: "Crénom !",
    speaker: "Godefroy",
    film: "v3",
    source: "training",
    status: "pending",
    note: "Juron court. Médiéval-classique.",
  },
  {
    text: "Sus à la Bastille !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "pending",
    note: "Cri historique. À confirmer dans le film.",
  },
  {
    text: "Plus jamais on travaillera pour rien !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "pending",
    note: "Constat de classe Jacquouille-révolutionnaire.",
  },
  {
    text: "Du blé pour le peuple !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "pending",
    note: "Slogan révolutionnaire. Court.",
  },
  {
    text: "Vive la Liberté ! Vive la Liberté !",
    speaker: "Jacquouille",
    film: "v3",
    source: "training",
    status: "pending",
    note: "Cri répété d'émancipation.",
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
