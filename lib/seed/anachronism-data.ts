/**
 * L'Anachronisme — pick the modern object renamed in medieval terms.
 *
 * Shows a Visiteurs-style renaming (e.g. "la boîte à troubadours") and
 * asks the player to pick the modern equivalent (e.g. "la télévision")
 * from 4 options. 3 are wrong but plausible.
 *
 * Why this game (Wave 7a)
 * ───────────────────────
 * Gilles flagged ExType ("type the juron") as not fun — the typing
 * mechanic doesn't fit the recognition-quiz tone of the rest of the
 * loop. L'Anachronisme replaces it: same slot 5, multi-choice
 * mechanic like Charabia/Intrus, but tests a different cognitive
 * skill — *translating* the trilogy's medieval-rebrand vocabulary
 * into the modern object behind it.
 *
 * The renamings are authored from canonical sources Gilles surfaced:
 * "boîte à troubadours" (TV), "chariot du diable" (voiture), "eau qui
 * pique" (champagne), "fée électricité" (lampe), "carrosse de feu"
 * (voiture rapide), "grande muraille de verre" (gratte-ciel),
 * "parchemin qui parle" (journal/écran), "potion de sorcier"
 * (médicament), "habits de bouffon" (vêtements modernes), etc.
 *
 * Authoring rules
 * ───────────────
 *   1. The medieval expression must be authentic to the films or
 *      idiomatic of how a 12th-century character would naturally name
 *      a modern thing. No fan-invented mash-ups.
 *   2. The modern object MUST be a single short label ("télévision",
 *      not "la grande boîte avec des images dedans"). Player should
 *      see the answer feel like a noun, not a paraphrase.
 *   3. The 3 fakes are other modern objects that COULD plausibly be
 *      what a medieval character is naming. Period-thematic confusion:
 *      "boîte à troubadours" could plausibly be a radio, a phonographe,
 *      or a juke-box — all are "boîtes that emit music/voices".
 *   4. Stay within the films' tonal range. No anachronistic mash-ups
 *      in fakes (no "smartphone", no "TikTok") — those wouldn't have
 *      existed for the 1990s setting of V1, kill the immersion.
 *   5. The optional `speaker` and `scene` fields anchor the answer in
 *      a specific film moment for the verdict reveal.
 */

import type { CharacterKey } from "@/lib/seed/quotes";

export interface AnachronismEntry {
  /** Stable ID — kebab-case slug. */
  id: string;
  /**
   * The medieval renaming as it sounds in the films. Includes leading
   * article when natural — "la boîte à troubadours", not "boîte à
   * troubadours". Renders verbatim in the exercise.
   */
  medievalName: string;
  /**
   * The correct modern object — short noun phrase, ~1-3 words.
   * Renders as one of the 4 options.
   */
  modernObject: string;
  /**
   * 3 fake-but-plausible alternative modern objects. Same shape as
   * `modernObject`. Order doesn't matter — the engine shuffles.
   */
  fakes: string[];
  /**
   * Speaker most associated with the renaming, for the verdict drawer.
   * Most renamings are Jacquouille (he renames more), some are Godefroy.
   */
  speaker: CharacterKey;
  /**
   * Optional one-sentence scene cue for the verdict drawer ("Quand
   * Jacquouille découvre la télé chez Béatrice"). Nice-to-have for the
   * player's "ah-ha" moment.
   */
  scene?: string;
}

/**
 * The renamings catalogue. The session loop's slot 5 picks
 * deterministically from `rationId` (same pattern as Intrus) so the
 * daily ration is stable across reloads.
 *
 * Coverage strategy: 8-10 entries is enough to wire the slot, more
 * lands incrementally. The validator (`scripts/validate-anachronism-data.mjs`)
 * enforces shape; warns if the catalogue is below 5 entries (under that,
 * daily rotation gets repetitive fast).
 */
export const anachronismEntries: AnachronismEntry[] = [
  {
    id: "boite-troubadours",
    medievalName: "la boîte à troubadours",
    modernObject: "la télévision",
    fakes: ["la radio", "le juke-box", "le phonographe"],
    speaker: "Jacquouille",
    scene:
      "Jacquouille fasciné par les images mouvantes dans le salon de Béatrice.",
  },
  {
    id: "chariot-diable",
    medievalName: "le chariot du diable",
    modernObject: "la voiture",
    fakes: ["la diligence", "le cheval mécanique", "le carrosse à vapeur"],
    speaker: "Jacquouille",
    scene:
      "Jacquouille terrorisé par les véhicules qui foncent sur la nationale.",
  },
  {
    id: "eau-qui-pique",
    medievalName: "l'eau qui pique",
    modernObject: "le champagne",
    fakes: ["l'eau bénite", "la potion magique", "le vin nouveau"],
    speaker: "Jacquouille",
    scene: "Jacquouille découvre les bulles d'une coupe de champagne.",
  },
  {
    id: "fee-electricite",
    medievalName: "la fée électricité",
    modernObject: "l'éclairage moderne",
    fakes: ["la chandelle bénie", "la torche d'argent", "le feu grégeois"],
    speaker: "Jacquouille",
    scene:
      "Jacquouille joue avec un interrupteur et invoque sa nouvelle déité.",
  },
  {
    id: "carrosse-feu",
    medievalName: "le carrosse de feu",
    modernObject: "la voiture qui roule vite",
    fakes: [
      "le char à banc enchanté",
      "la calèche du roi",
      "le bûcher monté sur roues",
    ],
    speaker: "Godefroy",
    scene: "Godefroy nomme avec gravité une berline qui le double.",
  },
  {
    id: "grande-muraille-verre",
    medievalName: "la grande muraille de verre",
    modernObject: "le gratte-ciel",
    fakes: ["le donjon de cristal", "la cathédrale d'argent", "le mirador royal"],
    speaker: "Godefroy",
    scene: "Godefroy contemple les tours d'une banlieue moderne.",
  },
  {
    id: "parchemin-qui-parle",
    medievalName: "le parchemin qui parle",
    modernObject: "le journal",
    fakes: ["le grimoire enchanté", "le manuscrit du moine", "la lettre du roi"],
    speaker: "Godefroy",
    scene: "Godefroy parcourt un quotidien posé sur la table du petit-déjeuner.",
  },
  {
    id: "potion-sorcier",
    medievalName: "une potion de sorcier",
    modernObject: "un médicament",
    fakes: [
      "un philtre d'amour",
      "un onguent de barbier",
      "un élixir d'apothicaire",
    ],
    speaker: "Jacquouille",
    scene: "Jacquouille observe Béatrice avaler son aspirine du matin.",
  },
  {
    id: "habits-bouffon",
    medievalName: "des habits de bouffon",
    modernObject: "des vêtements modernes",
    fakes: [
      "une livrée de page",
      "une cotte de jongleur",
      "un costume de carême",
    ],
    speaker: "Godefroy",
    scene:
      "Godefroy juge sévèrement la garde-robe colorée de ses descendants.",
  },
  {
    id: "boite-magique",
    medievalName: "la boîte magique",
    modernObject: "le four à micro-ondes",
    fakes: ["le coffre du chevalier", "la marmite du diable", "le reliquaire"],
    speaker: "Jacquouille",
    scene:
      "Jacquouille recule devant le bip aigu et la lumière jaune du micro-ondes.",
  },
  {
    id: "pate-a-dent",
    medievalName: "la pâte à dent",
    modernObject: "le dentifrice",
    fakes: [
      "l'onguent du barbier",
      "la cire d'abeille",
      "la potion de menthe",
    ],
    speaker: "Jacquouille",
    scene:
      "Jacquouille brandit triomphalement un tube en annonçant le remède contre le pourrissement.",
  },
  {
    id: "jour-nuit",
    medievalName: "le bouton Jour/Nuit",
    modernObject: "l'interrupteur",
    fakes: [
      "la chandelle d'argent",
      "la pierre à feu",
      "la clochette du valet",
    ],
    speaker: "Jacquouille",
    scene:
      "Jacquouille appuie en boucle sur l'interrupteur en criant « Jour ! Nuit ! ».",
  },
  {
    id: "oiseau-de-fer",
    medievalName: "l'oiseau de fer",
    modernObject: "l'avion",
    fakes: [
      "le dragon de combat",
      "le faucon du roi",
      "le chariot volant",
    ],
    speaker: "Jacquouille",
    scene:
      "Jacquouille lève la tête et désigne un long-courrier qui passe au-dessus du château.",
  },
  {
    id: "fil-qui-parle",
    medievalName: "le fil qui parle",
    modernObject: "le téléphone",
    fakes: [
      "le messager du roi",
      "le pigeon voyageur",
      "le cor de chasse",
    ],
    speaker: "Jacquouille",
    scene:
      "Jacquouille s'effraie d'entendre la voix de Béatrice sortir du combiné.",
  },
  {
    id: "lanterne-sans-feu",
    medievalName: "la lanterne sans feu",
    modernObject: "l'ampoule électrique",
    fakes: [
      "la torche du gardien",
      "la chandelle bénie",
      "le brandon de paille",
    ],
    speaker: "Godefroy",
    scene:
      "Godefroy contemple l'ampoule du plafonnier en cherchant la flamme qu'il n'y trouve pas.",
  },
  {
    id: "mappe-enchantee",
    medievalName: "la mappe enchantée",
    modernObject: "le GPS",
    fakes: [
      "le parchemin du cartographe",
      "la boussole d'argent",
      "l'astrolabe du moine",
    ],
    speaker: "Godefroy",
    scene:
      "Godefroy fixe l'écran du tableau de bord qui annonce les routes une à une.",
  },
  {
    id: "coffre-qui-chante",
    medievalName: "le coffre qui chante",
    modernObject: "la chaîne stéréo",
    fakes: [
      "le luth du ménestrel",
      "l'orgue de la chapelle",
      "le tambour de guerre",
    ],
    speaker: "Jacquouille",
    scene:
      "Jacquouille tourne autour des enceintes du salon en cherchant les troubadours cachés.",
  },
  {
    id: "roue-qui-souffle",
    medievalName: "la roue qui souffle",
    modernObject: "le ventilateur",
    fakes: [
      "le moulin du meunier",
      "le soufflet du forgeron",
      "la voile du moulin",
    ],
    speaker: "Jacquouille",
    scene:
      "Jacquouille tend les mains vers les pales d'un ventilateur posé sur la commode.",
  },
];

/**
 * 32-bit string hash — same as Intrus. Deterministic + fast + just
 * enough to bucket different inputs into different indices.
 */
function stableHash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h << 5) - h + s.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h);
}

/**
 * Pick an anachronism deterministically. When called with a seed
 * object `{ rationId, quoteIds }`, the puzzle rotates whenever
 * quote_ids change — this is what makes the regenerate flow yield
 * a fresh puzzle instead of staying locked to the same ration_id.
 *
 * Backward-compat with the legacy `(rationId)` signature: if a number
 * is passed, falls back to the original mod-based pick.
 */
export function pickAnachronism(
  rationIdOrSeed: number | { rationId: number; quoteIds: string[] }
): AnachronismEntry | null {
  if (anachronismEntries.length === 0) return null;

  let idx: number;
  if (typeof rationIdOrSeed === "number") {
    idx = Math.abs(rationIdOrSeed) % anachronismEntries.length;
  } else {
    const { rationId, quoteIds } = rationIdOrSeed;
    const seedKey = `${rationId}:${quoteIds.join(",")}`;
    idx = stableHash(seedKey) % anachronismEntries.length;
  }
  return anachronismEntries[idx];
}
