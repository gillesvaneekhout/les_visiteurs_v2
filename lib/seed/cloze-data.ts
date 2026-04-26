/**
 * Cloze data — initially Wave 1c-1 (41 entries), extended Wave 4d
 * (2026-04) with 55 entries promoted from quote-candidates.ts → 96 total.
 *
 * This replaced the 3-quote `cloze-fixtures.ts` from Wave 1b. Wave 1c-2
 * swapped the SessionRunner's import from `cloze-fixtures` to this file
 * so every quote has cloze-ready data.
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
 * Wave 4d override (Gilles):
 *   - Prefer blanking INVENTED words (foldingue, chariotte, merdasse,
 *     gourdasse, Mortecouille, glairer, ripaille, réussissement,
 *     menterie, amichée, pesteux, binz, juvamine, quenouilles,
 *     pourrissement, etc.) and MEDIEVAL words (maraud, ribaud, manant,
 *     bailli, sarrasin, jonc, aïeul, serf, vilain, messire, etc.) over
 *     plain modern words.
 *   - When the existing blank is too plain and a juicier option exists
 *     in the same quote, swap the blank.
 *   - When no good single inventive word exists but a phrase captures
 *     the punch, blank the phrase (the {0} placeholder absorbs multi-
 *     word blanks).
 *
 * STATUS: shipping for Wave 4d. Owner review per quote welcome — each
 * entry's distractors are debatable; the bar is "the user must pause
 * for half a second before picking", not "no one ever guesses wrong".
 * Edit any line directly; this is committed source, not generated
 * runtime data.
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
  /**
   * Iconic = punch word is instantly recognisable to a fan; the
   * Fragment exercise only uses entries where iconic is true. Plain
   * words ("défenestré", "peur", "comte") would degenerate Fragment
   * to a Ctrl-F scan since only one option contains the literal word
   * — they're still good enough for Cloze (where the user picks from
   * 4 options of the SAME word) and Type. Defaults to true if omitted
   * so existing entries don't have to be touched all at once;
   * scripts/apply-iconicity-flags.mjs writes the explicit value.
   */
  iconic?: boolean;
}

/**
 * The 96 cloze fixtures, keyed by quote_id from lib/seed/quotes.ts.
 *
 * Order roughly mirrors the quotes file:
 *   V1 (16 originaux + 35 promus = 51)
 *   V2 (15 originaux + 11 promus = 26)
 *   V3 (10 originaux + 9 promus = 19)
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
    iconic: false,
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
    iconic: true,
  },

  // "Je suis ton aïeul." — already in cloze-fixtures.ts; copied verbatim.
  // Review (2026-04): swapped distractors so they read more like
  // family/lineage hints, not random medieval roles.
  "v1-q03": {
    quoteId: "v1-q03",
    intro: "Godefroy révèle le lien de sang",
    who: "Godefroy",
    template: "Je suis ton {0}.",
    blanks: [
      {
        // Distractor audit (Wave 5): swapped `compère` (casse le ton
        // solennel — un compère est un complice, pas un ancêtre) for
        // `mentor` (figure tutélaire, plus proche du registre noble).
        answer: "aïeul",
        options: ["aïeul", "ancêtre", "parent", "mentor"],
      },
    ],
    full: "JE SUIS TON AÏEUL.",
    iconic: true,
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
    iconic: true,
  },

  // "Jacquouille ! Passe-moi la gourdasse, j'ai grand soif !"
  // Review (2026-04): tightened distractors to keep the augmentatif
  // -asse / -aille register that makes `gourdasse` punchy.
  "v1-q05": {
    quoteId: "v1-q05",
    intro: "Godefroy réclame à boire",
    who: "Godefroy",
    template: "Jacquouille ! Passe-moi la {0}, j'ai grand soif !",
    blanks: [
      {
        answer: "gourdasse",
        options: ["gourdasse", "gourdaille", "bouteillasse", "outre"],
      },
    ],
    full: "JACQUOUILLE ! PASSE-MOI LA GOURDASSE, J'AI GRAND SOIF !",
    iconic: true,
  },

  // "Ohhh, j'ai vu une grosse bête !"
  // Review (2026-04): dropped `bestiole` (diminutif clashes with "grosse"),
  // dropped `gueuse` (sense too far), kept register monosyllabe/bisyllabe
  // médiéval. `bête` itself is plain — Gilles's call to keep simple.
  "v1-q06": {
    quoteId: "v1-q06",
    intro: "Jacquouille voit une voiture de police",
    who: "Jacquouille",
    template: "Ohhh, j'ai vu une grosse {0} !",
    blanks: [
      {
        answer: "bête",
        options: ["bête", "chose", "diable", "mistoufle"],
      },
    ],
    full: "OHHH, J'AI VU UNE GROSSE BÊTE !",
    iconic: false,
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
    iconic: true,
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
    iconic: true,
  },

  // "Mais vous voyez bien que Jacquart, c'est mieux que Jacquouille ! ... Juvamine, bordel !"
  // Review (2026-04): swapped `Hépatum` (digestif) for `Guronsan` to stay
  // strictly in the "coup de fouet" complement family — same trap aim.
  "v1-q10": {
    quoteId: "v1-q10",
    intro: "Jacquart défend son nom",
    who: "Jacquart",
    template:
      "Mais vous voyez bien que Jacquart, c'est mieux que Jacquouille ! Alors si vous ne comprenez pas ça, vous n'avez qu'à prendre de la {0}, bordel !",
    blanks: [
      {
        answer: "Juvamine",
        options: ["Juvamine", "Doliprane", "Berocca", "Guronsan"],
      },
    ],
    full:
      "MAIS VOUS VOYEZ BIEN QUE JACQUART, C'EST MIEUX QUE JACQUOUILLE ! ALORS SI VOUS NE COMPREZ PAS ÇA, VOUS N'AVEZ QU'À PRENDRE DE LA JUVAMINE, BORDEL !",
    iconic: true,
  },

  // "Je ne suis point malade ni foldingue !"
  // Review (2026-04): rewrote distractors — `saoulard` (ivrogne, sens trop
  // décalé) and `carabosse` (féminin) éliminaient trop vite. Now: tous
  // adjectifs masculins de folie/idiotie pour serrer la fausse piste.
  "v1-q12": {
    quoteId: "v1-q12",
    intro: "Godefroy proteste contre le diagnostic",
    who: "Godefroy",
    template: "Je ne suis point malade ni {0} !",
    blanks: [
      {
        answer: "foldingue",
        options: ["foldingue", "godichon", "simplet", "dément"],
      },
    ],
    full: "JE NE SUIS POINT MALADE NI FOLDINGUE !",
    iconic: true,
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
    iconic: true,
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
    iconic: true,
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
    iconic: true,
  },

  // "T'es un laideron, mais t'es bien bonne !"
  // Review (2026-04): swapped `pouffiasse` (XXᵉ vulgaire) for `boudin`
  // (médiéval-paillard) pour rester dans le registre cohérent.
  "v1-q18": {
    quoteId: "v1-q18",
    intro: "Jacquouille « complimente » Ginette",
    who: "Jacquouille",
    template: "T'es un {0}, mais t'es bien bonne !",
    blanks: [
      {
        answer: "laideron",
        options: ["laideron", "souillon", "drôlesse", "boudin"],
      },
    ],
    full: "T'ES UN LAIDERON, MAIS T'ES BIEN BONNE !",
    iconic: true,
  },

  // "J'ai vu un enchanteur ce tantôt..."
  // Review (2026-04) + Gilles override: swapped blank from `enchanteur`
  // (modernisable) to `pesteux` — l'argot médiéval est l'or à apprendre.
  // La chute de la phrase porte la punchline.
  "v1-q23": {
    quoteId: "v1-q23",
    intro: "Jacquouille fait peur à Godefroy",
    who: "Jacquouille",
    template:
      "J'ai vu un enchanteur ce tantôt, il m'a dit que si tu ne rentrais pas chez toi avant la pleine lune, tes entrailles allaient pourrir, et tu allais mourir comme un {0}.",
    blanks: [
      {
        answer: "pesteux",
        options: ["pesteux", "lépreux", "galeux", "teigneux"],
      },
    ],
    full:
      "J'AI VU UN ENCHANTEUR CE TANTÔT, IL M'A DIT QUE SI TU NE RENTRAIS PAS CHEZ TOI AVANT LA PLEINE LUNE, TES ENTRAILLES ALLAIENT POURRIR, ET TU ALLAIS MOURIR COMME UN PESTEUX.",
    iconic: true,
  },

  // "Je ne suis pas une mule, mille quenouilles !"
  // Review (2026-04): rewrote — `gamelles` et `espadrilles` cassaient le
  // médiéval. Now: jurons "mille X" crédibles dans la veine fantaisiste.
  "v1-q24": {
    quoteId: "v1-q24",
    intro: "Jacquouille refuse de porter",
    who: "Jacquouille",
    template: "Je ne suis pas une mule, mille {0} !",
    blanks: [
      {
        // Distractor audit (Wave 5): swapped `marmottes` et `sabots`
        // (faibles, cassent le « mille X »-juron pattern) pour
        // `gargouilles` et `corbeilles` — objets médiévaux fantaisistes
        // qui prolongent le registre quenouille/tonnerre.
        answer: "quenouilles",
        options: ["quenouilles", "gargouilles", "tonnerres", "corbeilles"],
      },
    ],
    full: "JE NE SUIS PAS UNE MULE, MILLE QUENOUILLES !",
    iconic: true,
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
    iconic: false,
  },

  // "Arrêtez votre chariotte ! Messire veut glairer !"
  // Review (2026-04): swapped pour rester dans l'argot corporel
  // médiéval-paillard (drainer trop moderne, chevaucher trop éloigné).
  "v2-q02": {
    quoteId: "v2-q02",
    intro: "Pause pipi en chariotte",
    who: "Jacquouille",
    template: "Arrêtez votre chariotte ! Messire veut {0} !",
    blanks: [
      {
        answer: "glairer",
        options: ["glairer", "godonner", "pissoter", "vidanger"],
      },
    ],
    full: "ARRÊTEZ VOTRE CHARIOTTE ! MESSIRE VEUT GLAIRER !",
    iconic: true,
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
    iconic: true,
  },

  // "C'est un meuuuh de vache ! Vous n'êtes quand même pas contre les vaches !?"
  // Review (2026-04): drop `groinnnk` (porc) qui casse le « de vache ».
  // Garde des cris bovins/herbivores étirés.
  "v2-q08": {
    quoteId: "v2-q08",
    intro: "Jacquouille imite une vache",
    who: "Jacquouille",
    template:
      "C'est un {0} de vache ! Vous n'êtes quand même pas contre les vaches !?",
    blanks: [
      {
        answer: "meuuuh",
        options: ["meuuuh", "beuuuh", "mouuuh", "bêêêh"],
      },
    ],
    full:
      "C'EST UN MEUUUH DE VACHE ! VOUS N'ÊTES QUAND MÊME PAS CONTRE LES VACHES !?",
    iconic: true,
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
    iconic: true,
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
        // Distractor audit (Wave 5): old set was conjugations of `puer/
        // pouvoir` — un fan élimine grammaticalement en 200 ms. Replaced
        // with semantically-related crude verbs: `pète/chiale/bave`
        // (each a different image of bodily disgust, all fit the slot).
        answer: "puir",
        options: ["puir", "pète", "chiale", "bave"],
      },
    ],
    full: "C'EST UN FÉLON QUI PUIR LA MERDASSE !",
    iconic: true,
  },

  // "Ils ont défenestré Derrick, maman !"
  // Wave 5 audit: blank swapped from `défenestré` (plain formal verb)
  // to `Derrick` — the TV-reference proper noun is the actual punch
  // and the only Grimoire-flavored token in the line. Distractors are
  // other 90s French-TV staples a fan might consider.
  "v2-q15": {
    quoteId: "v2-q15",
    intro: "L'enfant de Béatrice raconte",
    who: "Enfant",
    template: "Ils ont défenestré {0}, maman !",
    blanks: [
      {
        answer: "Derrick",
        options: ["Derrick", "Columbo", "Maguy", "Navarro"],
      },
    ],
    full: "ILS ONT DÉFENESTRÉ DERRICK, MAMAN !",
    iconic: true,
  },

  // "Je vous préviens, ... Sylvain Wilbo, et y en a qui vont twister !"
  // Review (2026-04): rewrote — `glairer`/`godonner` étaient l'argot
  // Jacquouille, hors-registre Jacquart-bourgeois. Now: verbes de
  // souffrance/mouvement bourgeois.
  "v2-q22": {
    quoteId: "v2-q22",
    intro: "Jacquart menace, version longue",
    who: "Jacquart",
    template:
      "Je vous préviens, je vais appeler mon excellent ami le préfet Sylvain Wilbo, et y en a qui vont {0} !",
    blanks: [
      {
        answer: "twister",
        options: ["twister", "valser", "trembler", "sangloter"],
      },
    ],
    full:
      "JE VOUS PRÉVIENS, JE VAIS APPELER MON EXCELLENT AMI LE PRÉFET SYLVAIN WILBO, ET Y EN A QUI VONT TWISTER !",
    iconic: true,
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
    iconic: true,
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
    iconic: true,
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
    iconic: true,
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
    iconic: true,
  },

  // "Messire, messire ! J'ai trouvé le remède contre le pourrissement... LA PÂTE À DENT !"
  // Review (2026-04): swapped `POIX` (résine, sens éloigné) et `MOELLE`
  // pour des substances "remède" plus crédibles à mâcher.
  "v2-q39": {
    quoteId: "v2-q39",
    intro: "Découverte du dentifrice",
    who: "Jacquouille",
    template:
      "Messire, messire ! J'ai trouvé le remède contre le pourrissement... LA {0} À DENT !",
    blanks: [
      {
        answer: "PÂTE",
        options: ["PÂTE", "BAVE", "POUDRE", "GRAISSE"],
      },
    ],
    full:
      "MESSIRE, MESSIRE ! J'AI TROUVÉ LE REMÈDE CONTRE LE POURRISSEMENT... LA PÂTE À DENT !",
    iconic: true,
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
    iconic: true,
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
    iconic: true,
  },

  // ─── LA RÉVOLUTION (10) ──────────────────────────────────────────

  // "Que trépasse si je faiblis !" — already in cloze-fixtures.ts.
  // Review (2026-04): swapped `défaille` qui faisait écho à `faiblis`
  // (redondance détectable). `expire` reste dans le subjonctif/mort.
  "v3-q01": {
    quoteId: "v3-q01",
    intro: "Godefroy jure son serment",
    who: "Godefroy",
    template: "Que {0} si je faiblis !",
    blanks: [
      {
        answer: "trépasse",
        options: ["trépasse", "périsse", "succombe", "expire"],
      },
    ],
    full: "QUE TRÉPASSE SI JE FAIBLIS !",
    iconic: true,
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
    iconic: false,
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
    iconic: true,
  },

  // "Diiiiingueu !" — single word emerveillement.
  // Review (2026-04): swapped pour rester dans les étirements vocaux
  // proches du « dingue » étiré (Dindindon/Dingadong étaient des cloches).
  "v3-q05": {
    quoteId: "v3-q05",
    intro: "Émerveillement de Jacquouille",
    who: "Jacquouille",
    template: "{0} !",
    blanks: [
      {
        answer: "Diiiiingueu",
        options: ["Diiiiingueu", "Diaaable", "Dingoooo", "Diinnnggg"],
      },
    ],
    full: "DIIIIINGUEU !",
    iconic: true,
  },

  // "Jour ! ... Nuit !" — toggle joke. Blank "Jour" so user has to
  // remember the order (Nuit gives the right cue).
  // Review (2026-04): swapped `Soir` (chevauche sémantiquement avec Nuit)
  // pour `Midi` — moments distincts de la journée.
  "v3-q06": {
    quoteId: "v3-q06",
    intro: "Jacquouille découvre l'interrupteur",
    who: "Jacquouille",
    template: "{0} ! ... Nuit !",
    blanks: [
      {
        answer: "Jour",
        options: ["Jour", "Aube", "Matin", "Midi"],
      },
    ],
    full: "JOUR ! ... NUIT !",
    iconic: true,
  },

  // "Il n'y a point Jour/Nuit, c'est nul !"
  // Wave 5 audit: blank swapped from `nul` (plain emotion) to
  // `Jour/Nuit` — locks the cloze to the iconic interrupteur gag.
  // Distractor audit follow-up: `Magie`/`Lumière`/`Sortilège` ne
  // partagent pas la structure « X/Y » de la réponse — un fan élimine
  // visuellement les non-paires en 100 ms. Replaced with parallel
  // slash-pairs that all fit the « interrupteur magique » concept.
  "v3-q08": {
    quoteId: "v3-q08",
    intro: "Sans électricité, dépit total",
    who: "Jacquouille",
    template: "Il n'y a point {0}, c'est nul !",
    blanks: [
      {
        answer: "Jour/Nuit",
        options: ["Jour/Nuit", "Soleil/Lune", "Allume/Éteint", "On/Off"],
      },
    ],
    full: "IL N'Y A POINT JOUR/NUIT, C'EST NUL !",
    iconic: true,
  },

  // "Ils sont revenus, les malades !"
  // Review (2026-04): swapped `diables` (médiéval-religieux décalé pour
  // un Descendant moderne) pour `tarés` — argot moderne cohérent.
  "v3-q11": {
    quoteId: "v3-q11",
    intro: "Le retour des Visiteurs",
    who: "Descendant",
    template: "Ils sont revenus, les {0} !",
    blanks: [
      {
        answer: "malades",
        options: ["malades", "bougres", "fadas", "tarés"],
      },
    ],
    full: "ILS SONT REVENUS, LES MALADES !",
    iconic: false,
  },

  // "Je ne suis point une couille !" — wordplay on his own name.
  // Review (2026-04): swapped `ouille` (interjection, pas substantif)
  // pour `gargouille` — rime parfaite, substantif, registre paillard.
  "v3-q15": {
    quoteId: "v3-q15",
    intro: "Jacquouille s'indigne du diminutif",
    who: "Jacquouille",
    template: "Je ne suis point une {0} !",
    blanks: [
      {
        answer: "couille",
        options: ["couille", "andouille", "nouille", "gargouille"],
      },
    ],
    full: "JE NE SUIS POINT UNE COUILLE !",
    iconic: true,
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
    iconic: true,
  },

  // "Tiens, voilà du boudin !" — Légion Étrangère chant.
  // Review (2026-04): swapped `fromage` (sortait de la charcuterie) pour
  // `pâté` — strictement charcuterie.
  "v3-q17": {
    quoteId: "v3-q17",
    intro: "Jacquouille entonne le chant",
    who: "Jacquouille",
    template: "Tiens, voilà du {0} !",
    blanks: [
      {
        answer: "boudin",
        options: ["boudin", "saucisson", "cervelas", "pâté"],
      },
    ],
    full: "TIENS, VOILÀ DU BOUDIN !",
    iconic: true,
  },

  // ────────────────────────────────────────────────────────────────
  //                    WAVE 4d EXPANSION (2026-04)
  //  55 entries promus de quote-candidates.ts. Gilles override appliqué
  //  où le blanc plain d'origine masquait un mot médiéval/inventé plus
  //  juteux (v1-q26 → blanc « à foison », v1-q27 → « épousailles »,
  //  v2-q50 → « chariotte », v2-q60 → « Mortebleu », v3-q20 → « aristos »).
  // ────────────────────────────────────────────────────────────────

  // ─── VISITEURS I — promotions ────────────────────────────────────

  // "Du vin, servante, que j'pisse à foison !"
  // Override: blank `à foison` (médiéval) plutôt que `pisse` (plain).
  "v1-q26": {
    quoteId: "v1-q26",
    intro: "Godefroy réclame à boire à sa façon",
    who: "Godefroy",
    template: "Du vin, servante, que j'pisse {0} !",
    blanks: [
      {
        answer: "à foison",
        options: ["à foison", "à plaisir", "à plein", "à profusion"],
      },
    ],
    full: "DU VIN, SERVANTE, QUE J'PISSE À FOISON !",
    iconic: true,
  },

  // "Père, vous aviez juré pour mes épousailles de ne point roter au dîner."
  // Override: blank `épousailles` (médiéval rare) plutôt que `roter`.
  "v1-q27": {
    quoteId: "v1-q27",
    intro: "Frenegonde reproche médiévale au père",
    who: "Frenegonde",
    template: "Père, vous aviez juré pour mes {0} de ne point roter au dîner.",
    blanks: [
      {
        answer: "épousailles",
        options: ["épousailles", "noces", "fiançailles", "accordailles"],
      },
    ],
    full:
      "PÈRE, VOUS AVIEZ JURÉ POUR MES ÉPOUSAILLES DE NE POINT ROTER AU DÎNER.",
    iconic: true,
  },

  // "Est-ce que vous auriez un pola ? Un Polaroïd Jacques !"
  "v1-q28": {
    quoteId: "v1-q28",
    intro: "Béatrice cherche un appareil photo",
    who: "Béatrice",
    template: "Est-ce que vous auriez un pola ? Un {0} Jacques !",
    blanks: [
      {
        answer: "Polaroïd",
        // Audit: drop the fake-brand inventions (Pilroïd / Polabro / Polaback)
        // and use real period cameras instead — Béatrice's gag is that she
        // tosses a brand name, not a made-up word, so credible competitors
        // make the slot a real recall test.
        options: ["Polaroïd", "Kodak", "Instamatic", "Photomaton"],
      },
    ],
    full: "EST-CE QUE VOUS AURIEZ UN POLA ? UN POLAROÏD JACQUES !",
    iconic: true,
  },

  // "Ma fillotte ! Que fait ton mari cul nu devant cette femme, elle lui frotte le fessard !"
  "v1-q29": {
    quoteId: "v1-q29",
    intro: "Godefroy choqué par un examen médical",
    who: "Godefroy",
    template:
      "Ma fillotte ! Que fait ton mari cul nu devant cette femme, elle lui frotte le {0} !",
    blanks: [
      {
        answer: "fessard",
        options: ["fessard", "croupion", "popotin", "derrière"],
      },
    ],
    full:
      "MA FILLOTTE ! QUE FAIT TON MARI CUL NU DEVANT CETTE FEMME, ELLE LUI FROTTE LE FESSARD !",
    iconic: true,
  },

  // "Ma mère avait pour nom Gwendoline, elle est morte dévorée par les loups…"
  // Wave 5 audit: blank swapped from `loups` (generic) to `Gwendoline`
  // — the unexpected medieval first name carries the back-story.
  // Distractors are other medieval female names a fan might confuse.
  "v1-q30": {
    quoteId: "v1-q30",
    intro: "Backstory tragique de Jacquouille",
    who: "Jacquouille",
    template:
      "Ma mère avait pour nom {0}, elle est morte dévorée par les loups…",
    blanks: [
      {
        answer: "Gwendoline",
        options: ["Gwendoline", "Mathilde", "Aldegonde", "Cunégonde"],
      },
    ],
    full:
      "MA MÈRE AVAIT POUR NOM GWENDOLINE, ELLE EST MORTE DÉVORÉE PAR LES LOUPS…",
    iconic: true,
  },

  // "Mais monsieur Ouille, pas avec votre poncho !"
  // Wave 5 audit: blank swapped from `poncho` (generic garment) to
  // `monsieur Ouille` — the running-gag name distortion is the punch.
  // Distractors are other plausible mishearings of "Jacquouille".
  "v1-q31": {
    quoteId: "v1-q31",
    intro: "Béatrice à Jacquouille en costume",
    who: "Béatrice",
    template: "Mais {0}, pas avec votre poncho !",
    blanks: [
      {
        answer: "monsieur Ouille",
        options: ["monsieur Ouille", "monsieur Bouille", "Jacques-Ouille", "Jacquouillou"],
      },
    ],
    full: "MAIS MONSIEUR OUILLE, PAS AVEC VOTRE PONCHO !",
    iconic: true,
  },

  // "Ah, c'était beaucoup plus accueillant autrefois — on faisait brûler des arbres entiers !"
  "v1-q32": {
    quoteId: "v1-q32",
    intro: "Godefroy nostalgique du Moyen Âge",
    who: "Godefroy",
    template:
      "Ah, c'était beaucoup plus accueillant autrefois — on faisait brûler des {0} entiers !",
    blanks: [
      {
        answer: "arbres",
        options: ["arbres", "bûchers", "troncs", "chênes"],
      },
    ],
    full:
      "AH, C'ÉTAIT BEAUCOUP PLUS ACCUEILLANT AUTREFOIS — ON FAISAIT BRÛLER DES ARBRES ENTIERS !",
    iconic: false,
  },

  // "Quelle infamie ! Où sont passées la nature et les forêts ? Tout est laid !"
  "v1-q33": {
    quoteId: "v1-q33",
    intro: "Godefroy face à la modernité",
    who: "Godefroy",
    template:
      "Quelle {0} ! Où sont passées la nature et les forêts ? Tout est laid !",
    blanks: [
      {
        answer: "infamie",
        // Audit: `tristesse` is too modern / plain for the medieval-rant
        // register Godefroy uses here. Swap for `forfaiture` — same legalistic
        // archaic tone as `infamie` / `vilenie` / `traîtrise`, so all four
        // options sit in the same register and the player has to actually
        // remember the line.
        options: ["infamie", "vilenie", "forfaiture", "traîtrise"],
      },
    ],
    full:
      "QUELLE INFAMIE ! OÙ SONT PASSÉES LA NATURE ET LES FORÊTS ? TOUT EST LAID !",
    iconic: true,
  },

  // "Quelle infamie, mon Jacquouille, les vilains ne payent plus les impôts, ni la taille et les corvées !"
  "v1-q34": {
    quoteId: "v1-q34",
    intro: "Godefroy lamente la fin du féodalisme",
    who: "Godefroy",
    template:
      "Quelle infamie, mon Jacquouille, les vilains ne payent plus les impôts, ni la {0} et les corvées !",
    blanks: [
      {
        answer: "taille",
        options: ["taille", "dîme", "gabelle", "redevance"],
      },
    ],
    full:
      "QUELLE INFAMIE, MON JACQUOUILLE, LES VILAINS NE PAYENT PLUS LES IMPÔTS, NI LA TAILLE ET LES CORVÉES !",
    iconic: true,
  },

  // "J'emmène pas la clocharde ! Ma voiture c'est pas l'arche de Noé !"
  // Wave 5 audit: blank swapped from `arche` (biblical generic) to
  // `clocharde` — Jean-Pierre's bourgeois cruelty toward Ginette IS
  // the punch. Distractors are other modern dismissive labels.
  "v1-q35": {
    quoteId: "v1-q35",
    intro: "Jean-Pierre refuse Ginette",
    who: "Descendant",
    template:
      "J'emmène pas la {0} ! Ma voiture c'est pas l'arche de Noé !",
    blanks: [
      {
        answer: "clocharde",
        options: ["clocharde", "miséreuse", "souillonne", "vagabonde"],
      },
    ],
    full:
      "J'EMMÈNE PAS LA CLOCHARDE ! MA VOITURE C'EST PAS L'ARCHE DE NOÉ !",
    iconic: true,
  },

  // "Elle peut transformer une armée en vomi de crapaud..."
  "v1-q36": {
    quoteId: "v1-q36",
    intro: "Jacquouille décrit la sorcière",
    who: "Jacquouille",
    template:
      "Elle peut transformer une armée en vomi de {0}. On dit que si elle vous touche, des pustules vous jaillissent du corps !",
    blanks: [
      {
        answer: "crapaud",
        options: ["crapaud", "corbeau", "serpent", "goret"],
      },
    ],
    full:
      "ELLE PEUT TRANSFORMER UNE ARMÉE EN VOMI DE CRAPAUD. ON DIT QUE SI ELLE VOUS TOUCHE, DES PUSTULES VOUS JAILLISSENT DU CORPS !",
    iconic: true,
  },

  // "Bourse molle !"
  "v1-q37": {
    quoteId: "v1-q37",
    intro: "Juron paillard de Jacquouille",
    who: "Jacquouille",
    template: "Bourse {0} !",
    blanks: [
      {
        answer: "molle",
        options: ["molle", "vide", "plate", "tendre"],
      },
    ],
    full: "BOURSE MOLLE !",
    iconic: true,
  },

  // "Quand tu te mouches, t'as pas l'impression de serrer la main à un vieil ami ?"
  "v1-q38": {
    quoteId: "v1-q38",
    intro: "Ginette face à Jacquouille morveux",
    who: "Dame Ginette",
    template:
      "Quand tu te {0}, t'as pas l'impression de serrer la main à un vieil ami ?",
    blanks: [
      {
        answer: "mouches",
        options: ["mouches", "grattes", "cures", "lèves"],
      },
    ],
    full:
      "QUAND TU TE MOUCHES, T'AS PAS L'IMPRESSION DE SERRER LA MAIN À UN VIEIL AMI ?",
    iconic: false,
  },

  // "Dame Frénégonde ! C'est ma maîtresse !"
  "v1-q39": {
    quoteId: "v1-q39",
    intro: "Godefroy reconnaît Béatrice/Frenegonde",
    who: "Godefroy",
    template: "Dame Frénégonde ! C'est ma {0} !",
    blanks: [
      {
        answer: "maîtresse",
        options: ["maîtresse", "fiancée", "promise", "dulcinée"],
      },
    ],
    full: "DAME FRÉNÉGONDE ! C'EST MA MAÎTRESSE !",
    iconic: true,
  },

  // "Quelle jouissance de se retrouver avec corps de pucelle !"
  "v1-q40": {
    quoteId: "v1-q40",
    intro: "Frenegonde rajeunie",
    who: "Frenegonde",
    template: "Quelle jouissance de se retrouver avec corps de {0} !",
    blanks: [
      {
        answer: "pucelle",
        options: ["pucelle", "vierge", "donzelle", "gueuse"],
      },
    ],
    full: "QUELLE JOUISSANCE DE SE RETROUVER AVEC CORPS DE PUCELLE !",
    iconic: true,
  },

  // "Mais tu es mon fiot, je suis fière de ton réussissement !"
  // `réussissement` est un néologisme du film — exactement le type de mot
  // que Gilles veut blanker (override).
  "v1-q41": {
    quoteId: "v1-q41",
    intro: "Béatrice console son fils",
    who: "Béatrice",
    template: "Mais tu es mon fiot, je suis fière de ton {0} !",
    blanks: [
      {
        answer: "réussissement",
        options: [
          "réussissement",
          "aboutissement",
          "accomplissement",
          "parachèvement",
        ],
      },
    ],
    full:
      "MAIS TU ES MON FIOT, JE SUIS FIÈRE DE TON RÉUSSISSEMENT !",
    iconic: true,
  },

  // "Ah non messire, j'ai pris un bain y a deux mois !"
  "v1-q42": {
    quoteId: "v1-q42",
    intro: "Hygiène médiévale de Jacquouille",
    who: "Jacquouille",
    template: "Ah non messire, j'ai pris un {0} y a deux mois !",
    blanks: [
      {
        answer: "bain",
        options: ["bain", "lavement", "rinçage", "trempage"],
      },
    ],
    full: "AH NON MESSIRE, J'AI PRIS UN BAIN Y A DEUX MOIS !",
    iconic: false,
  },

  // "T'as pas vu ton pif ?"
  "v1-q43": {
    quoteId: "v1-q43",
    intro: "Ginette riposte à Jacquouille",
    who: "Dame Ginette",
    template: "T'as pas vu ton {0} ?",
    blanks: [
      {
        answer: "pif",
        options: ["pif", "nez", "groin", "tarin"],
      },
    ],
    full: "T'AS PAS VU TON PIF ?",
    iconic: true,
  },

  // "Pas touche, eh mon couillon !"
  "v1-q44": {
    quoteId: "v1-q44",
    intro: "Ginette repousse Jacquouille",
    who: "Dame Ginette",
    template: "Pas touche, eh mon {0} !",
    blanks: [
      {
        answer: "couillon",
        options: ["couillon", "bougre", "gredin", "nigaud"],
      },
    ],
    full: "PAS TOUCHE, EH MON COUILLON !",
    iconic: true,
  },

  // "Lâche-moi, ordure ! Je suis accidentée du travail à 60 % !"
  "v1-q45": {
    quoteId: "v1-q45",
    intro: "Ginette en colère",
    who: "Dame Ginette",
    template: "Lâche-moi, ordure ! Je suis {0} du travail à 60 % !",
    blanks: [
      {
        answer: "accidentée",
        options: ["accidentée", "invalide", "pensionnée", "traumatisée"],
      },
    ],
    full: "LÂCHE-MOI, ORDURE ! JE SUIS ACCIDENTÉE DU TRAVAIL À 60 % !",
    iconic: true,
  },

  // "Quel bon sens, ce Robespierre !"
  "v1-q46": {
    quoteId: "v1-q46",
    intro: "Godefroy approuve la Révolution",
    who: "Godefroy",
    template: "Quel bon sens, ce {0} !",
    blanks: [
      {
        answer: "Robespierre",
        options: ["Robespierre", "Danton", "Marat", "Saint-Just"],
      },
    ],
    full: "QUEL BON SENS, CE ROBESPIERRE !",
    iconic: true,
  },

  // "Mais lâchez-moi, sale nazi !"
  "v1-q47": {
    quoteId: "v1-q47",
    intro: "Jacquart pète un câble",
    who: "Jacquart",
    template: "Mais lâchez-moi, sale {0} !",
    blanks: [
      {
        answer: "nazi",
        // Audit: `bouseux` (yokel) and `voyou` (thug) are register-too-soft —
        // a player elimines on intensity in 200 ms. Swap for matching-intensity
        // epithets a 1992 ranter would actually scream at cops.
        options: ["nazi", "fasciste", "tortionnaire", "SS"],
      },
    ],
    full: "MAIS LÂCHEZ-MOI, SALE NAZI !",
    iconic: true,
  },

  // "Fieffé menteur ! Si tu es fier de ta famille, pourquoi ne portes-tu pas ton vrai nom ?"
  "v1-q48": {
    quoteId: "v1-q48",
    intro: "Godefroy démasque Jacquart",
    who: "Godefroy",
    template:
      "{0} menteur ! Si tu es fier de ta famille, pourquoi ne portes-tu pas ton vrai nom ?",
    blanks: [
      {
        answer: "Fieffé",
        // Audit: `Franc` / `Parfait` are too modern as intensifiers — they
        // read like "complete liar" rather than the archaic "scoundrel-of-
        // a-liar" register Godefroy is going for. Swap for `Sacré` / `Insigne`
        // so all four options are period-accurate hyperbolic adjectives.
        options: ["Fieffé", "Sacré", "Vil", "Insigne"],
      },
    ],
    full:
      "FIEFFÉ MENTEUR ! SI TU ES FIER DE TA FAMILLE, POURQUOI NE PORTES-TU PAS TON VRAI NOM ?",
    iconic: true,
  },

  // "Vous vous planquiez dans la cheminée mais pourquoi ?"
  "v1-q49": {
    quoteId: "v1-q49",
    intro: "Jacquart découvre les visiteurs",
    who: "Jacquart",
    template: "Vous vous {0} dans la cheminée mais pourquoi ?",
    blanks: [
      {
        answer: "planquiez",
        options: ["planquiez", "cachiez", "terriez", "tapissiez"],
      },
    ],
    full: "VOUS VOUS PLANQUIEZ DANS LA CHEMINÉE MAIS POURQUOI ?",
    iconic: false,
  },

  // "Ne vous plaignez pas, si vous voyiez ce qu'ils ont fait pour la rocade..."
  "v1-q50": {
    quoteId: "v1-q50",
    intro: "Jean-Pierre face à Godefroy",
    who: "Descendant",
    template:
      "Ne vous plaignez pas, si vous voyiez ce qu'ils ont fait pour la {0}...",
    blanks: [
      {
        answer: "rocade",
        options: ["rocade", "bretelle", "nationale", "déviation"],
      },
    ],
    full:
      "NE VOUS PLAIGNEZ PAS, SI VOUS VOYIEZ CE QU'ILS ONT FAIT POUR LA ROCADE...",
    iconic: true,
  },

  // "Okay ?" — LE tic de Béatrice. Single word fixture.
  "v1-q51": {
    quoteId: "v1-q51",
    intro: "Le tic de langage de Béatrice",
    who: "Béatrice",
    template: "{0} ?",
    blanks: [
      {
        answer: "Okay",
        options: ["Okay", "D'accord", "Compris", "Voilà"],
      },
    ],
    full: "OKAY ?",
    iconic: true,
  },

  // "Mon cousin ! Mon cousin Hub !"
  "v1-q52": {
    quoteId: "v1-q52",
    intro: "Béatrice reconnaît Godefroy comme cousin Hubert",
    who: "Béatrice",
    template: "Mon cousin ! Mon cousin {0} !",
    blanks: [
      {
        answer: "Hub",
        options: ["Hub", "Bert", "Henri", "Hugues"],
      },
    ],
    full: "MON COUSIN ! MON COUSIN HUB !",
    iconic: true,
  },

  // "Allez-y mon brave, dégagez la voie !"
  "v1-q53": {
    quoteId: "v1-q53",
    intro: "Godefroy aux gendarmes",
    who: "Godefroy",
    template: "Allez-y mon {0}, dégagez la voie !",
    blanks: [
      {
        answer: "brave",
        options: ["brave", "bougre", "compère", "vassal"],
      },
    ],
    full: "ALLEZ-Y MON BRAVE, DÉGAGEZ LA VOIE !",
    iconic: false,
  },

  // "Halte-là, manants !"
  "v1-q54": {
    quoteId: "v1-q54",
    intro: "Cri de chevalier",
    who: "Godefroy",
    template: "Halte-là, {0} !",
    blanks: [
      {
        answer: "manants",
        options: ["manants", "vilains", "gueux", "faquins"],
      },
    ],
    full: "HALTE-LÀ, MANANTS !",
    iconic: true,
  },

  // "Je m'en vais te bouter aux enfers, démon !"
  "v1-q55": {
    quoteId: "v1-q55",
    intro: "Godefroy menace",
    who: "Godefroy",
    template: "Je m'en vais te {0} aux enfers, démon !",
    blanks: [
      {
        answer: "bouter",
        options: ["bouter", "pousser", "chasser", "jeter"],
      },
    ],
    full: "JE M'EN VAIS TE BOUTER AUX ENFERS, DÉMON !",
    iconic: true,
  },

  // "Par mon aïeul, c'est diablerie !"
  "v1-q56": {
    quoteId: "v1-q56",
    intro: "Godefroy face au modernisme",
    who: "Godefroy",
    template: "Par mon aïeul, c'est {0} !",
    blanks: [
      {
        answer: "diablerie",
        options: ["diablerie", "sorcellerie", "magie", "forfaiture"],
      },
    ],
    full: "PAR MON AÏEUL, C'EST DIABLERIE !",
    iconic: true,
  },

  // "Sire, j'ai grand-faim et grand-soif !"
  "v1-q57": {
    quoteId: "v1-q57",
    intro: "Plainte récurrente de Jacquouille",
    who: "Jacquouille",
    template: "Sire, j'ai {0} et grand-soif !",
    blanks: [
      {
        answer: "grand-faim",
        options: ["grand-faim", "grand-peine", "grand-froid", "grand-rage"],
      },
    ],
    full: "SIRE, J'AI GRAND-FAIM ET GRAND-SOIF !",
    iconic: true,
  },

  // "Allez, le Beau, viens bouffer !"
  "v1-q58": {
    quoteId: "v1-q58",
    intro: "Ginette à Jacquouille au taudis",
    who: "Dame Ginette",
    template: "Allez, le Beau, viens {0} !",
    blanks: [
      {
        answer: "bouffer",
        options: ["bouffer", "becqueter", "tâter", "croûter"],
      },
    ],
    full: "ALLEZ, LE BEAU, VIENS BOUFFER !",
    iconic: false,
  },

  // "Ouille, ouille, ouille !"
  "v1-q59": {
    quoteId: "v1-q59",
    intro: "Cri caractéristique de douleur",
    who: "Jacquouille",
    template: "{0}, ouille, ouille !",
    blanks: [
      {
        answer: "Ouille",
        options: ["Ouille", "Aïe", "Oh", "Woua"],
      },
    ],
    full: "OUILLE, OUILLE, OUILLE !",
    iconic: true,
  },

  // "Ohhhhh ! La pièce magique !"
  "v1-q60": {
    quoteId: "v1-q60",
    intro: "Jacquouille devant la télé",
    who: "Jacquouille",
    template: "Ohhhhh ! La pièce {0} !",
    blanks: [
      {
        answer: "magique",
        options: ["magique", "enchantée", "démoniaque", "merveilleuse"],
      },
    ],
    full: "OHHHHH ! LA PIÈCE MAGIQUE !",
    iconic: false,
  },

  // ─── COULOIRS DU TEMPS — promotions ──────────────────────────────

  // "Allons en chariotte de feu, par les couloirs du temps !"
  // Override: blank `chariotte` (déformation médiévale signature) plutôt
  // que `feu` qui est plain.
  "v2-q50": {
    quoteId: "v2-q50",
    intro: "Godefroy lance le voyage temporel",
    who: "Godefroy",
    template: "Allons en {0} de feu, par les couloirs du temps !",
    blanks: [
      {
        answer: "chariotte",
        options: ["chariotte", "charrette", "calèche", "carriole"],
      },
    ],
    full: "ALLONS EN CHARIOTTE DE FEU, PAR LES COULOIRS DU TEMPS !",
    iconic: true,
  },

  // "Au galop, mon Jacquouille !"
  "v2-q51": {
    quoteId: "v2-q51",
    intro: "Ordre récurrent de Godefroy",
    who: "Godefroy",
    template: "Au {0}, mon Jacquouille !",
    blanks: [
      {
        answer: "galop",
        options: ["galop", "trot", "pas", "train"],
      },
    ],
    full: "AU GALOP, MON JACQUOUILLE !",
    iconic: false,
  },

  // "Mon descendant est devenu un beuf !"
  // `beuf` = déformation médiévale signature, pure Gilles-territory.
  "v2-q52": {
    quoteId: "v2-q52",
    intro: "Godefroy constate la transformation de Jacquart",
    who: "Godefroy",
    template: "Mon descendant est devenu un {0} !",
    blanks: [
      {
        answer: "beuf",
        options: ["beuf", "taureau", "âne", "cochon"],
      },
    ],
    full: "MON DESCENDANT EST DEVENU UN BEUF !",
    iconic: true,
  },

  // "Ouïche !" — interjection signature.
  "v2-q53": {
    quoteId: "v2-q53",
    intro: "Petit cri-juron caractéristique",
    who: "Jacquouille",
    template: "{0} !",
    blanks: [
      {
        answer: "Ouïche",
        options: ["Ouïche", "Ouille", "Ouhla", "Aïche"],
      },
    ],
    full: "OUÏCHE !",
    iconic: true,
  },

  // "Le grimoire ! Le grimoire de Montmirail !"
  // Le mot `grimoire` apparaît deux fois — on blanke `Montmirail` à la
  // place pour éviter le spoiler ; rappel de la maison de Godefroy.
  "v2-q54": {
    quoteId: "v2-q54",
    intro: "Godefroy retrouve le livre magique",
    who: "Godefroy",
    template: "Le grimoire ! Le grimoire de {0} !",
    blanks: [
      {
        answer: "Montmirail",
        options: ["Montmirail", "Montfaucon", "Apremont", "Papincourt"],
      },
    ],
    full: "LE GRIMOIRE ! LE GRIMOIRE DE MONTMIRAIL !",
    iconic: true,
  },

  // "Sus aux Anglois !"
  "v2-q55": {
    quoteId: "v2-q55",
    intro: "Cri de guerre médiéval anti-anglais",
    who: "Godefroy",
    template: "Sus aux {0} !",
    blanks: [
      {
        answer: "Anglois",
        options: ["Anglois", "Sarrasins", "gueux", "démons"],
      },
    ],
    full: "SUS AUX ANGLOIS !",
    iconic: true,
  },

  // "Saperlipopette !" — juron Jacquart-suranné.
  "v2-q56": {
    quoteId: "v2-q56",
    intro: "Juron Jacquart-suranné",
    who: "Jacquart",
    template: "{0} !",
    blanks: [
      {
        answer: "Saperlipopette",
        options: ["Saperlipopette", "Saperlotte", "Sacrebleu", "Sapristi"],
      },
    ],
    full: "SAPERLIPOPETTE !",
    iconic: true,
  },

  // "Tu pues le bouc, Jacquouille !"
  "v2-q57": {
    quoteId: "v2-q57",
    intro: "Godefroy reproche l'odeur",
    who: "Godefroy",
    template: "Tu pues le {0}, Jacquouille !",
    blanks: [
      {
        answer: "bouc",
        options: ["bouc", "goret", "chien", "fauve"],
      },
    ],
    full: "TU PUES LE BOUC, JACQUOUILLE !",
    iconic: false,
  },

  // "Il faut que ça cesse, ce ramdam !"
  "v2-q58": {
    quoteId: "v2-q58",
    intro: "Jacquart énervé par le bruit",
    who: "Jacquart",
    template: "Il faut que ça cesse, ce {0} !",
    blanks: [
      {
        answer: "ramdam",
        options: ["ramdam", "chambard", "boucan", "tintamarre"],
      },
    ],
    full: "IL FAUT QUE ÇA CESSE, CE RAMDAM !",
    iconic: true,
  },

  // "Quelle ribambelle de cuistres !"
  "v2-q59": {
    quoteId: "v2-q59",
    intro: "Godefroy face à un groupe",
    who: "Godefroy",
    template: "Quelle ribambelle de {0} !",
    blanks: [
      {
        answer: "cuistres",
        options: ["cuistres", "manants", "faquins", "bélîtres"],
      },
    ],
    full: "QUELLE RIBAMBELLE DE CUISTRES !",
    iconic: true,
  },

  // "Mortebleu, ils ont tout chamboulé !"
  // Override: blank `Mortebleu` (juron médiéval) plutôt que `chamboulé`.
  "v2-q60": {
    quoteId: "v2-q60",
    intro: "Godefroy découvre les changements",
    who: "Godefroy",
    template: "{0}, ils ont tout chamboulé !",
    blanks: [
      {
        answer: "Mortebleu",
        options: ["Mortebleu", "Sangbleu", "Palsambleu", "Morbleu"],
      },
    ],
    full: "MORTEBLEU, ILS ONT TOUT CHAMBOULÉ !",
    iconic: true,
  },

  // ─── LA RÉVOLUTION — promotions ──────────────────────────────────

  // "Vive la République !"
  "v3-q18": {
    quoteId: "v3-q18",
    intro: "Cri révolutionnaire",
    who: "Descendant",
    template: "Vive la {0} !",
    blanks: [
      {
        answer: "République",
        options: ["République", "Révolution", "Liberté", "Nation"],
      },
    ],
    full: "VIVE LA RÉPUBLIQUE !",
    iconic: false,
  },

  // "Citoyen Jacquouille, citoyen !"
  // `Citoyen/citoyen` apparaît deux fois — on blanke seulement la
  // deuxième occurrence ; la première sert d'indice de capitalisation
  // mais le user doit picker le mot exact.
  "v3-q19": {
    quoteId: "v3-q19",
    intro: "Jacquouille adopte le langage révolutionnaire",
    who: "Jacquouille",
    template: "Citoyen Jacquouille, {0} !",
    blanks: [
      {
        answer: "citoyen",
        // Audit: `compère` is medieval-buddy register, wrong era for
        // revolutionary slang (the joke is that Jacquouille is *finally*
        // updating his vocabulary to 1793). Swap for `sans-culotte` —
        // archetypal revolutionary self-designation, same era as the rest
        // of the option set.
        options: ["citoyen", "sans-culotte", "camarade", "frère"],
      },
    ],
    full: "CITOYEN JACQUOUILLE, CITOYEN !",
    iconic: true,
  },

  // "À la lanterne, les aristos !"
  // Override: blank `aristos` (déformation argotique) plutôt que `lanterne`.
  "v3-q20": {
    quoteId: "v3-q20",
    intro: "Slogan révolutionnaire repris",
    who: "Jacquouille",
    template: "À la lanterne, les {0} !",
    blanks: [
      {
        answer: "aristos",
        options: ["aristos", "nobles", "comtes", "chevaliers"],
      },
    ],
    full: "À LA LANTERNE, LES ARISTOS !",
    iconic: true,
  },

  // "Que mort s'ensuive !" — variante courte de la devise.
  "v3-q21": {
    quoteId: "v3-q21",
    intro: "Variante courte de la devise",
    who: "Godefroy",
    template: "Que mort {0} !",
    blanks: [
      {
        answer: "s'ensuive",
        // Audit: same verb in 4 tenses is a conjugation drill, not a recall
        // test — players just pick the subjunctive by elimination. Swap for
        // semantically different verbs in matching subjunctive register, so
        // the competing options each propose a credible curse-formula
        // completion ("Que mort m'attende / me prenne / me cueille").
        options: ["s'ensuive", "m'attende", "me prenne", "me cueille"],
      },
    ],
    full: "QUE MORT S'ENSUIVE !",
    iconic: true,
  },

  // "C'est diabolique, ce machin !"
  "v3-q22": {
    quoteId: "v3-q22",
    intro: "Godefroy face à la technologie",
    who: "Godefroy",
    template: "C'est diabolique, ce {0} !",
    blanks: [
      {
        answer: "machin",
        options: ["machin", "truc", "engin", "tarabust"],
      },
    ],
    full: "C'EST DIABOLIQUE, CE MACHIN !",
    iconic: false,
  },

  // "Bordel de merdasse !"
  "v3-q23": {
    quoteId: "v3-q23",
    intro: "Combo juron classique",
    who: "Jacquouille",
    template: "Bordel de {0} !",
    blanks: [
      {
        answer: "merdasse",
        options: ["merdasse", "pisse", "crotte", "chiasse"],
      },
    ],
    full: "BORDEL DE MERDASSE !",
    iconic: true,
  },

  // "Liberté, égalité, fraternité, mortecouille !"
  // `mortecouille` = juron médiéval inventé, pur Gilles.
  "v3-q24": {
    quoteId: "v3-q24",
    intro: "Devise républicaine version Jacquouille",
    who: "Jacquouille",
    template: "Liberté, égalité, fraternité, {0} !",
    blanks: [
      {
        answer: "mortecouille",
        options: ["mortecouille", "mortebleu", "morbleu", "palsambleu"],
      },
    ],
    full: "LIBERTÉ, ÉGALITÉ, FRATERNITÉ, MORTECOUILLE !",
    iconic: true,
  },

  // "Pousse-toi de là, manant !"
  "v3-q25": {
    quoteId: "v3-q25",
    intro: "Ordre méprisant",
    who: "Godefroy",
    template: "Pousse-toi de là, {0} !",
    blanks: [
      {
        answer: "manant",
        options: ["manant", "vilain", "gueux", "faquin"],
      },
    ],
    full: "POUSSE-TOI DE LÀ, MANANT !",
    iconic: true,
  },

  // "Crénom !"
  "v3-q26": {
    quoteId: "v3-q26",
    intro: "Juron médiéval-classique",
    who: "Godefroy",
    template: "{0} !",
    blanks: [
      {
        answer: "Crénom",
        options: ["Crénom", "Crédieu", "Sapristi", "Sacrebleu"],
      },
    ],
    full: "CRÉNOM !",
    iconic: true,
  },
};

/**
 * Convenience: list of all quote_ids that have cloze data.
 * Wave 1c-2: every entry in `quotes` should have a corresponding key
 * here. Asserted by `lib/seed/cloze-data.test.ts`.
 */
export const clozeQuoteIds = Object.keys(clozeData);
