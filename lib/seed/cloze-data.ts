/**
 * Cloze data for all 40 quotes — Wave 1c-1 corpus generation.
 *
 * This replaces the 3-quote `cloze-fixtures.ts` from Wave 1b. Wave 1c-2
 * will swap the SessionRunner's import from `cloze-fixtures` to this
 * file, so every quote has cloze-ready data and the FallbackType branch
 * can be removed.
 *
 * Authoring rules (matching the rules in cloze-fixtures.ts so the two
 * formats are interchangeable):
 *   - Same part of speech as the answer (verb→verb, noun→noun)
 *   - Comparable syllable count where possible
 *   - Stay in the medieval / argot register that the quote uses
 *   - Distractors must NOT be obvious synonyms — recall test, not
 *     vocabulary
 *   - When the answer appears multiple times in the source quote,
 *     either pick a different word OR blank the LATEST occurrence so
 *     the earlier ones aren't spoilers
 *   - For very short quotes ("Mortecouille !", "Diiiiingueu !"), blank
 *     the entire signature word — that IS the joke
 *
 * STATUS: shipping for Wave 1c-1. Owner review per quote welcome —
 * each entry's distractors are debatable; the bar is "the user must
 * pause for half a second before picking", not "no one ever guesses
 * wrong". Edit any line directly; this is committed source, not
 * generated runtime data.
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
   * MUST match `blanks[]` index. Splittable with /\{(\d+)\}/.
   */
  template: string;
  /** Blanks in order they appear in the template. */
  blanks: ClozeFixtureBlank[];
  /** All-caps version with answers spelled out — shown in verdict drawer. */
  full: string;
}

/**
 * The 40 cloze fixtures, keyed by quote_id from lib/seed/quotes.ts.
 *
 * Order roughly mirrors the quotes file: V1 (15) → V2 (15) → V3 (10).
 */
export const clozeData: Record<string, ClozeFixture> = {
  // ─── VISITEURS I (15) ────────────────────────────────────────────

  // "Je suis Godefroy Amaury de Malfète, comte de Montmirail..."
  // We blank "comte" instead of "Malfète" because the family name
  // appears twice in the line — the second occurrence would spoil it.
  "v1-q01": {
    quoteId: "v1-q01",
    intro: "Godefroy décline son identité complète",
    who: "Godefroy",
    template:
      "Je suis Godefroy Amaury de Malfète, {0} de Montmirail, d'Apremont et de Papincourt, fils d'Aldebert de Malfète et de Thibaude de Montfaucon.",
    blanks: [
      {
        answer: "comte",
        options: ["comte", "duc", "sieur", "baron"],
      },
    ],
    full:
      "JE SUIS GODEFROY AMAURY DE MALFÈTE, COMTE DE MONTMIRAIL, D'APREMONT ET DE PAPINCOURT, FILS D'ALDEBERT DE MALFÈTE ET DE THIBAUDE DE MONTFAUCON.",
  },

  // "Je suis Jacquouille la Fripouille. Toi, mon bougre, tu as une sale trogne !"
  "v1-q02": {
    quoteId: "v1-q02",
    intro: "Jacquouille se présente avec une insulte",
    who: "Jacquouille",
    template:
      "Je suis Jacquouille la Fripouille. Toi, mon bougre, tu as une sale {0} !",
    blanks: [
      {
        answer: "trogne",
        options: ["trogne", "binette", "tronche", "frime"],
      },
    ],
    full:
      "JE SUIS JACQUOUILLE LA FRIPOUILLE. TOI, MON BOUGRE, TU AS UNE SALE TROGNE !",
  },

  // "Je suis ton aïeul." — already in cloze-fixtures.ts; copied verbatim.
  "v1-q03": {
    quoteId: "v1-q03",
    intro: "Godefroy révèle le lien de sang",
    who: "Godefroy",
    template: "Je suis ton {0}.",
    blanks: [
      {
        answer: "aïeul",
        options: ["aïeul", "manant", "bailli", "compère"],
      },
    ],
    full: "JE SUIS TON AÏEUL.",
  },

  // "Messire, messire, un sarrasin dans une charriote du diable !..."
  "v1-q04": {
    quoteId: "v1-q04",
    intro: "Jacquouille découvre une voiture moderne",
    who: "Jacquouille",
    template:
      "Messire, messire, un {0} dans une charriote du diable ! C'est tout ferré, y'a point d'bœuf pour tirer !",
    blanks: [
      {
        answer: "sarrasin",
        options: ["sarrasin", "mécréant", "païen", "infidèle"],
      },
    ],
    full:
      "MESSIRE, MESSIRE, UN SARRASIN DANS UNE CHARRIOTE DU DIABLE ! C'EST TOUT FERRÉ, Y'A POINT D'BŒUF POUR TIRER !",
  },

  // "Jacquouille ! Passe-moi la gourdasse, j'ai grand soif !"
  "v1-q05": {
    quoteId: "v1-q05",
    intro: "Godefroy réclame à boire",
    who: "Godefroy",
    template: "Jacquouille ! Passe-moi la {0}, j'ai grand soif !",
    blanks: [
      {
        answer: "gourdasse",
        options: ["gourdasse", "dame-jeanne", "outre", "buire"],
      },
    ],
    full: "JACQUOUILLE ! PASSE-MOI LA GOURDASSE, J'AI GRAND SOIF !",
  },

  // "Ohhh, j'ai vu une grosse bête !"
  "v1-q06": {
    quoteId: "v1-q06",
    intro: "Jacquouille voit une voiture de police",
    who: "Jacquouille",
    template: "Ohhh, j'ai vu une grosse {0} !",
    blanks: [
      {
        answer: "bête",
        options: ["bête", "diable", "gueuse", "bestiole"],
      },
    ],
    full: "OHHH, J'AI VU UNE GROSSE BÊTE !",
  },

  // "Et on lui pèlera le jonc comme au bailli du Limousin !..."
  // We blank "jonc" — the iconic medieval euphemism that lands the threat.
  "v1-q07": {
    quoteId: "v1-q07",
    intro: "La chanson de Jacquouille",
    who: "Jacquouille",
    template:
      "Et on lui pèlera le {0} comme au bailli du Limousin ! Qu'on a fendu un beau matin ! Qu'on a pendu ! Avec ses tripes !",
    blanks: [
      {
        answer: "jonc",
        options: ["jonc", "joug", "groin", "boudin"],
      },
    ],
    full:
      "ET ON LUI PÈLERA LE JONC COMME AU BAILLI DU LIMOUSIN ! QU'ON A FENDU UN BEAU MATIN ! QU'ON A PENDU ! AVEC SES TRIPES !",
  },

  // "Qu'est-ce que c'est qu'ce binz !" — Jacquart's iconic.
  "v1-q09": {
    quoteId: "v1-q09",
    intro: "Jacquart découvre le désordre",
    who: "Jacquart",
    template: "Qu'est-ce que c'est qu'ce {0} !",
    blanks: [
      {
        answer: "binz",
        options: ["binz", "bordel", "souk", "cirque"],
      },
    ],
    full: "QU'EST-CE QUE C'EST QU'CE BINZ !",
  },

  // "Mais vous voyez bien que Jacquart, c'est mieux que Jacquouille ! ... Juvamine, bordel !"
  "v1-q10": {
    quoteId: "v1-q10",
    intro: "Jacquart défend son nom",
    who: "Jacquart",
    template:
      "Mais vous voyez bien que Jacquart, c'est mieux que Jacquouille ! Alors si vous ne comprenez pas ça, vous n'avez qu'à prendre de la {0}, bordel !",
    blanks: [
      {
        answer: "Juvamine",
        options: ["Juvamine", "Doliprane", "Berocca", "Hépatum"],
      },
    ],
    full:
      "MAIS VOUS VOYEZ BIEN QUE JACQUART, C'EST MIEUX QUE JACQUOUILLE ! ALORS SI VOUS NE COMPREZ PAS ÇA, VOUS N'AVEZ QU'À PRENDRE DE LA JUVAMINE, BORDEL !",
  },

  // "Je ne suis point malade ni foldingue !"
  "v1-q12": {
    quoteId: "v1-q12",
    intro: "Godefroy proteste contre le diagnostic",
    who: "Godefroy",
    template: "Je ne suis point malade ni {0} !",
    blanks: [
      {
        answer: "foldingue",
        options: ["foldingue", "godichon", "saoulard", "carabosse"],
      },
    ],
    full: "JE NE SUIS POINT MALADE NI FOLDINGUE !",
  },

  // "Silence, maraud ! Je parlemente."
  "v1-q13": {
    quoteId: "v1-q13",
    intro: "Godefroy ordonne le silence",
    who: "Godefroy",
    template: "Silence, {0} ! Je parlemente.",
    blanks: [
      {
        answer: "maraud",
        options: ["maraud", "faquin", "ribaud", "manant"],
      },
    ],
    full: "SILENCE, MARAUD ! JE PARLEMENTE.",
  },

  // "Allez, cours devant, la Fripouille !"
  "v1-q14": {
    quoteId: "v1-q14",
    intro: "Godefroy donne un ordre à son écuyer",
    who: "Godefroy",
    template: "Allez, cours devant, la {0} !",
    blanks: [
      {
        answer: "Fripouille",
        options: ["Fripouille", "Crapule", "Canaille", "Vermine"],
      },
    ],
    full: "ALLEZ, COURS DEVANT, LA FRIPOUILLE !",
  },

  // "Où sont les poulardes ? J'ai faim ! ... Qu'on ripaille à plein ventre !"
  "v1-q16": {
    quoteId: "v1-q16",
    intro: "Godefroy au festin",
    who: "Godefroy",
    template:
      "Où sont les poulardes ? J'ai faim ! Où sont les veaux, les rôtis, les saucisses ? Qu'on {0} à plein ventre !",
    blanks: [
      {
        answer: "ripaille",
        options: ["ripaille", "bombance", "festoie", "godaille"],
      },
    ],
    full:
      "OÙ SONT LES POULARDES ? J'AI FAIM ! OÙ SONT LES VEAUX, LES RÔTIS, LES SAUCISSES ? QU'ON RIPAILLE À PLEIN VENTRE !",
  },

  // "T'es un laideron, mais t'es bien bonne !"
  "v1-q18": {
    quoteId: "v1-q18",
    intro: "Jacquouille « complimente » Ginette",
    who: "Jacquouille",
    template: "T'es un {0}, mais t'es bien bonne !",
    blanks: [
      {
        answer: "laideron",
        options: ["laideron", "souillon", "drôlesse", "pouffiasse"],
      },
    ],
    full: "T'ES UN LAIDERON, MAIS T'ES BIEN BONNE !",
  },

  // "J'ai vu un enchanteur ce tantôt..."
  "v1-q23": {
    quoteId: "v1-q23",
    intro: "Jacquouille fait peur à Godefroy",
    who: "Jacquouille",
    template:
      "J'ai vu un {0} ce tantôt, il m'a dit que si tu ne rentrais pas chez toi avant la pleine lune, tes entrailles allaient pourrir, et tu allais mourir comme un pesteux.",
    blanks: [
      {
        answer: "enchanteur",
        options: ["enchanteur", "sorcier", "devin", "mage"],
      },
    ],
    full:
      "J'AI VU UN ENCHANTEUR CE TANTÔT, IL M'A DIT QUE SI TU NE RENTRAIS PAS CHEZ TOI AVANT LA PLEINE LUNE, TES ENTRAILLES ALLAIENT POURRIR, ET TU ALLAIS MOURIR COMME UN PESTEUX.",
  },

  // "Je ne suis pas une mule, mille quenouilles !"
  "v1-q24": {
    quoteId: "v1-q24",
    intro: "Jacquouille refuse de porter",
    who: "Jacquouille",
    template: "Je ne suis pas une mule, mille {0} !",
    blanks: [
      {
        answer: "quenouilles",
        options: ["quenouilles", "ribambelles", "gamelles", "espadrilles"],
      },
    ],
    full: "JE NE SUIS PAS UNE MULE, MILLE QUENOUILLES !",
  },

  // ─── COULOIRS DU TEMPS (15) ──────────────────────────────────────

  // "Je devais jouer au golf et je me retrouve en pleine guerre de Cent Ans."
  "v2-q01": {
    quoteId: "v2-q01",
    intro: "Jacquart téléporté en plein Moyen Âge",
    who: "Jacquart",
    template:
      "Je devais jouer au {0} et je me retrouve en pleine guerre de Cent Ans.",
    blanks: [
      {
        answer: "golf",
        options: ["golf", "bridge", "tennis", "polo"],
      },
    ],
    full:
      "JE DEVAIS JOUER AU GOLF ET JE ME RETROUVE EN PLEINE GUERRE DE CENT ANS.",
  },

  // "Arrêtez votre chariotte ! Messire veut glairer !"
  "v2-q02": {
    quoteId: "v2-q02",
    intro: "Pause pipi en chariotte",
    who: "Jacquouille",
    template: "Arrêtez votre chariotte ! Messire veut {0} !",
    blanks: [
      {
        answer: "glairer",
        options: ["glairer", "godonner", "drainer", "chevaucher"],
      },
    ],
    full: "ARRÊTEZ VOTRE CHARIOTTE ! MESSIRE VEUT GLAIRER !",
  },

  // "Oh, le fillot ! Il a été changé en boule de merdasse !"
  "v2-q04": {
    quoteId: "v2-q04",
    intro: "Jacquouille moque Jacquart",
    who: "Jacquouille",
    template: "Oh, le fillot ! Il a été changé en boule de {0} !",
    blanks: [
      {
        answer: "merdasse",
        options: ["merdasse", "fientasse", "boudasse", "chiasse"],
      },
    ],
    full: "OH, LE FILLOT ! IL A ÉTÉ CHANGÉ EN BOULE DE MERDASSE !",
  },

  // "C'est un meuuuh de vache ! Vous n'êtes quand même pas contre les vaches !?"
  "v2-q08": {
    quoteId: "v2-q08",
    intro: "Jacquouille imite une vache",
    who: "Jacquouille",
    template:
      "C'est un {0} de vache ! Vous n'êtes quand même pas contre les vaches !?",
    blanks: [
      {
        answer: "meuuuh",
        options: ["meuuuh", "beuuuh", "muuuhg", "groinnnk"],
      },
    ],
    full:
      "C'EST UN MEUUUH DE VACHE ! VOUS N'ÊTES QUAND MÊME PAS CONTRE LES VACHES !?",
  },

  // "Il est possédé ! Appelons un exorciseur !"
  "v2-q11": {
    quoteId: "v2-q11",
    intro: "Godefroy soupçonne le démon",
    who: "Godefroy",
    template: "Il est possédé ! Appelons un {0} !",
    blanks: [
      {
        answer: "exorciseur",
        options: ["exorciseur", "exorciste", "purificateur", "désenvoûteur"],
      },
    ],
    full: "IL EST POSSÉDÉ ! APPELONS UN EXORCISEUR !",
  },

  // "C'est un félon qui puir la merdasse !"
  // Blanking "puir" — the archaic verb form is the real flourish.
  "v2-q13": {
    quoteId: "v2-q13",
    intro: "Insulte de chevalier",
    who: "Godefroy",
    template: "C'est un félon qui {0} la merdasse !",
    blanks: [
      {
        answer: "puir",
        options: ["puir", "puit", "puisse", "puera"],
      },
    ],
    full: "C'EST UN FÉLON QUI PUIR LA MERDASSE !",
  },

  // "Ils ont défenestré Derrick, maman !"
  "v2-q15": {
    quoteId: "v2-q15",
    intro: "L'enfant de Béatrice raconte",
    who: "Enfant",
    template: "Ils ont {0} Derrick, maman !",
    blanks: [
      {
        answer: "défenestré",
        options: ["défenestré", "étranglé", "embroché", "écartelé"],
      },
    ],
    full: "ILS ONT DÉFENESTRÉ DERRICK, MAMAN !",
  },

  // "Je vous préviens, ... Sylvain Wilbo, et y en a qui vont twister !"
  // Already in cloze-fixtures.ts; copied verbatim.
  "v2-q22": {
    quoteId: "v2-q22",
    intro: "Jacquart menace, version longue",
    who: "Jacquart",
    template:
      "Je vous préviens, je vais appeler mon excellent ami le préfet Sylvain Wilbo, et y en a qui vont {0} !",
    blanks: [
      {
        answer: "twister",
        options: ["twister", "glairer", "godonner", "sangloter"],
      },
    ],
    full:
      "JE VOUS PRÉVIENS, JE VAIS APPELER MON EXCELLENT AMI LE PRÉFET SYLVAIN WILBO, ET Y EN A QUI VONT TWISTER !",
  },

  // "Y'en a qui vont twister !" — short. Different distractor set than
  // v2-q22 so the user has to actually re-read.
  "v2-q23": {
    quoteId: "v2-q23",
    intro: "Jacquart, version courte de la menace",
    who: "Jacquart",
    template: "Y'en a qui vont {0} !",
    blanks: [
      {
        answer: "twister",
        options: ["twister", "valser", "trembler", "rocker"],
      },
    ],
    full: "Y'EN A QUI VONT TWISTER !",
  },

  // "En chariotte et silence !"
  "v2-q24": {
    quoteId: "v2-q24",
    intro: "Godefroy met en route",
    who: "Godefroy",
    template: "En {0} et silence !",
    blanks: [
      {
        answer: "chariotte",
        options: ["chariotte", "calèche", "carriole", "tombereau"],
      },
    ],
    full: "EN CHARIOTTE ET SILENCE !",
  },

  // "Gilbert... DÉROULE !"
  "v2-q28": {
    quoteId: "v2-q28",
    intro: "Jacquart accueille à grand cri",
    who: "Jacquart",
    template: "Gilbert... {0} !",
    blanks: [
      {
        answer: "DÉROULE",
        options: ["DÉROULE", "DÉBALLE", "DÉPLOIE", "DÉCHARGE"],
      },
    ],
    full: "GILBERT... DÉROULE !",
  },

  // "Mortecouille !" — single word, the juron.
  "v2-q31": {
    quoteId: "v2-q31",
    intro: "Le juron favori de Godefroy",
    who: "Godefroy",
    template: "{0} !",
    blanks: [
      {
        answer: "Mortecouille",
        options: ["Mortecouille", "Mortebleu", "Sangdieu", "Cornegidouille"],
      },
    ],
    full: "MORTECOUILLE !",
  },

  // "Messire, messire ! J'ai trouvé le remède contre le pourrissement... LA PÂTE À DENT !"
  "v2-q39": {
    quoteId: "v2-q39",
    intro: "Découverte du dentifrice",
    who: "Jacquouille",
    template:
      "Messire, messire ! J'ai trouvé le remède contre le pourrissement... LA {0} À DENT !",
    blanks: [
      {
        answer: "PÂTE",
        options: ["PÂTE", "POIX", "BAVE", "MOELLE"],
      },
    ],
    full:
      "MESSIRE, MESSIRE ! J'AI TROUVÉ LE REMÈDE CONTRE LE POURRISSEMENT... LA PÂTE À DENT !",
  },

  // "Mais dehors, les romanos !"
  "v2-q44": {
    quoteId: "v2-q44",
    intro: "Jacquart excédé",
    who: "Jacquart",
    template: "Mais dehors, les {0} !",
    blanks: [
      {
        answer: "romanos",
        options: ["romanos", "forains", "vagabonds", "saltimbanques"],
      },
    ],
    full: "MAIS DEHORS, LES ROMANOS !",
  },

  // "Tu es amichée comme une belle pomme, la belle Ginette."
  "v2-q49": {
    quoteId: "v2-q49",
    intro: "Jacquouille drague Ginette",
    who: "Jacquouille",
    template: "Tu es {0} comme une belle pomme, la belle Ginette.",
    blanks: [
      {
        answer: "amichée",
        options: ["amichée", "fleurie", "parée", "mignardée"],
      },
    ],
    full: "TU ES AMICHÉE COMME UNE BELLE POMME, LA BELLE GINETTE.",
  },

  // ─── LA RÉVOLUTION (10) ──────────────────────────────────────────

  // "Que trépasse si je faiblis !" — already in cloze-fixtures.ts.
  "v3-q01": {
    quoteId: "v3-q01",
    intro: "Godefroy jure son serment",
    who: "Godefroy",
    template: "Que {0} si je faiblis !",
    blanks: [
      {
        answer: "trépasse",
        options: ["trépasse", "périsse", "succombe", "défaille"],
      },
    ],
    full: "QUE TRÉPASSE SI JE FAIBLIS !",
  },

  // "Je ne connais pas la peur."
  "v3-q02": {
    quoteId: "v3-q02",
    intro: "Bravoure de Godefroy",
    who: "Godefroy",
    template: "Je ne connais pas la {0}.",
    blanks: [
      {
        answer: "peur",
        options: ["peur", "crainte", "frayeur", "terreur"],
      },
    ],
    full: "JE NE CONNAIS PAS LA PEUR.",
  },

  // "C'est grande menterie !"
  "v3-q03": {
    quoteId: "v3-q03",
    intro: "Godefroy dénonce le mensonge",
    who: "Godefroy",
    template: "C'est grande {0} !",
    blanks: [
      {
        answer: "menterie",
        options: ["menterie", "fourberie", "vilenie", "tromperie"],
      },
    ],
    full: "C'EST GRANDE MENTERIE !",
  },

  // "Diiiiingueu !" — single word emerveillement.
  "v3-q05": {
    quoteId: "v3-q05",
    intro: "Émerveillement de Jacquouille",
    who: "Jacquouille",
    template: "{0} !",
    blanks: [
      {
        answer: "Diiiiingueu",
        options: ["Diiiiingueu", "Diaaable", "Dindindon", "Dingadong"],
      },
    ],
    full: "DIIIIINGUEU !",
  },

  // "Jour ! ... Nuit !" — toggle joke. Blank "Jour" so user has to
  // remember the order (Nuit gives the right cue).
  "v3-q06": {
    quoteId: "v3-q06",
    intro: "Jacquouille découvre l'interrupteur",
    who: "Jacquouille",
    template: "{0} ! ... Nuit !",
    blanks: [
      {
        answer: "Jour",
        options: ["Jour", "Soir", "Aube", "Matin"],
      },
    ],
    full: "JOUR ! ... NUIT !",
  },

  // "Il n'y a point Jour/Nuit, c'est nul !"
  "v3-q08": {
    quoteId: "v3-q08",
    intro: "Sans électricité, dépit total",
    who: "Jacquouille",
    template: "Il n'y a point Jour/Nuit, c'est {0} !",
    blanks: [
      {
        answer: "nul",
        options: ["nul", "fade", "morne", "fâcheux"],
      },
    ],
    full: "IL N'Y A POINT JOUR/NUIT, C'EST NUL !",
  },

  // "Ils sont revenus, les malades !"
  "v3-q11": {
    quoteId: "v3-q11",
    intro: "Le retour des Visiteurs",
    who: "Descendant",
    template: "Ils sont revenus, les {0} !",
    blanks: [
      {
        answer: "malades",
        options: ["malades", "diables", "bougres", "fadas"],
      },
    ],
    full: "ILS SONT REVENUS, LES MALADES !",
  },

  // "Je ne suis point une couille !" — wordplay on his own name.
  "v3-q15": {
    quoteId: "v3-q15",
    intro: "Jacquouille s'indigne du diminutif",
    who: "Jacquouille",
    template: "Je ne suis point une {0} !",
    blanks: [
      {
        answer: "couille",
        options: ["couille", "andouille", "nouille", "ouille"],
      },
    ],
    full: "JE NE SUIS POINT UNE COUILLE !",
  },

  // "Je ne suis plus un serf ! Je suis libre ! Vive la Révolution !"
  "v3-q16": {
    quoteId: "v3-q16",
    intro: "Libération de Jacquouille",
    who: "Jacquouille",
    template: "Je ne suis plus un {0} ! Je suis libre ! Vive la Révolution !",
    blanks: [
      {
        answer: "serf",
        options: ["serf", "vassal", "manant", "vilain"],
      },
    ],
    full: "JE NE SUIS PLUS UN SERF ! JE SUIS LIBRE ! VIVE LA RÉVOLUTION !",
  },

  // "Tiens, voilà du boudin !" — Légion Étrangère chant.
  "v3-q17": {
    quoteId: "v3-q17",
    intro: "Jacquouille entonne le chant",
    who: "Jacquouille",
    template: "Tiens, voilà du {0} !",
    blanks: [
      {
        answer: "boudin",
        options: ["boudin", "saucisson", "fromage", "cervelas"],
      },
    ],
    full: "TIENS, VOILÀ DU BOUDIN !",
  },
};

/**
 * Convenience: list of all quote_ids that have cloze data.
 * Wave 1c-2: every entry in `quotes` should have a corresponding key
 * here. Asserted by `lib/seed/cloze-data.test.ts`.
 */
export const clozeQuoteIds = Object.keys(clozeData);
