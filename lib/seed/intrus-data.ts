/**
 * L'Intrus — find-the-odd-one-out game.
 *
 * Show 4 quotes from the corpus. 3 share a theme; 1 is the intruder.
 * Player picks the intruder. After the answer, the verdict drawer
 * surfaces the theme + a short explanation of why the intruder doesn't
 * fit.
 *
 * Why this game (Wave 6c)
 * ───────────────────────
 * The trilogy's comedy is largely built on *categories of clash*:
 * medieval insults vs modern insults, archaic objects-renamed vs
 * modern names, chivalric jurons vs modern expletives, table manners
 * vs the lack thereof. L'Intrus turns those categories into puzzles
 * — the player has to actually *think about* the theme rather than
 * just recognize a word. That's a different cognitive workout from
 * Fragment (recognition), Charabia (comprehension), and HalfPlusWho
 * (continuation), which is why it earned its own slot.
 *
 * The themes were seeded from Gilles' content dump (the categorized
 * collection of insults / jurons / anachronismes / tics) plus the
 * actual corpus content.
 *
 * Architecture choice — why not quote-driven?
 * ───────────────────────────────────────────
 * Fragment / HalfPlusWho / Cloze / Charabia / Type are all
 * **quote-driven**: the SessionRunner picks 6 quoteIds from the
 * ration and one exercise renders per slot, fed the slot's quoteId.
 *
 * L'Intrus is **puzzle-driven**: the unit is a curated 4-quote
 * combination, not a single quote. So we pick a puzzle (by
 * `rationId % puzzles.length`) and IGNORE the slot-4 quoteId in the
 * ration. The ration still produces 6 quoteIds, of which 5 drive
 * exercises and the 6th is just unused — that's fine, the ration's
 * job is to pick a coherent set of quotes for daily exposure even if
 * one slot doesn't directly consume one.
 *
 * Authoring rules
 * ───────────────
 *   1. Theme labels are short and concrete (e.g. "Insultes médiévales",
 *      "Objets modernes renommés"), shown to the player AFTER they
 *      submit. Don't reveal the theme up-front — the player has to
 *      figure out the pattern from the cards.
 *   2. The 3 members must clearly share the theme. No edge cases.
 *   3. The intruder must be tempting — same era / same character /
 *      similar surface vocabulary — so the player has to actually
 *      think. A Godefroy noble curse doesn't belong with insults
 *      hurled at noblemen by their inferiors, even though both are
 *      "harsh things people say".
 *   4. The explanation is one short sentence that gives the player
 *      the "ah-ha" — "All three are medieval insults aimed *down* the
 *      hierarchy; `<intruder>` is a noble swearing for HIMSELF, not
 *      AT a manant."
 *   5. Use only quoteIds that exist in `lib/seed/quotes.ts`. The
 *      validator enforces this.
 */

export interface IntrusPuzzle {
  /** Stable ID — used for deterministic picking. */
  id: string;
  /**
   * Theme label, shown after submit. Short — fits one line on mobile.
   * Use sentence case ("Insultes médiévales", not "INSULTES MÉDIÉVALES").
   */
  theme: string;
  /** 3 quote IDs that share the theme. Each must exist in quotes.ts. */
  members: string[];
  /** 1 quote ID that's the odd one out. Must exist in quotes.ts. */
  intruder: string;
  /**
   * One-sentence explanation of why the intruder doesn't fit. Shown in
   * the verdict drawer. Tone: helpful, no condescension.
   */
  explanation: string;
}

/**
 * The puzzle catalogue. Order doesn't matter — the engine picks by
 * `rationId % puzzles.length` so a stable ordering keeps daily
 * variation predictable.
 *
 * Authoring is incremental: ship as puzzles are written + validated.
 * The validator (`scripts/validate-intrus-data.mjs`) enforces:
 *   - Each puzzle has 3 members + 1 intruder
 *   - All quote IDs exist in the corpus
 *   - No duplicates within a puzzle
 *   - Puzzle IDs are unique
 *
 * Coverage: 1 puzzle is enough to wire the slot end-to-end. The
 * subagent fleshes out 15-20 puzzles for daily variety. As more land,
 * the rotation gets richer.
 */
export const intrusPuzzles: IntrusPuzzle[] = [
  // ── Insultes ─────────────────────────────────────────────────────
  // Seed puzzle — used while the content subagent fleshes out the rest.
  // Theme: medieval insults aimed at the lower classes (down the
  // hierarchy). Intruder: a Jacquart-modern insult that uses period-
  // sounding vocabulary but is in fact a 1990s panic-rant.
  {
    id: "insultes-medievales-1",
    theme: "Insultes médiévales aux petites gens",
    members: ["v1-q02", "v1-q13", "v1-q34"],
    intruder: "v1-q47",
    explanation:
      "Les trois premières sont des insultes médiévales jetées vers le bas — manants, marauds, vilains. La phrase de Jacquart est une diatribe moderne en pleine garde-à-vue, malgré le mot « nazi » qui sonne historique.",
  },
  // Theme: insults Godefroy aims squarely AT his descendant Jacquart —
  // his "noble equal" by lineage, deserving of the full chivalric
  // arsenal. Intruder: the same speaker, same medieval vocabulary, but
  // the target is a random peasant on the road, not a peer.
  {
    id: "insultes-nobles-1",
    theme: "Insultes que Godefroy adresse à Jacquart",
    members: ["v1-q48", "v2-q13", "v2-q52"],
    intruder: "v3-q25",
    explanation:
      "Les trois premières visent Jacquart, descendant que Godefroy traite en quasi-noble (fieffé menteur, félon, beuf). « Pousse-toi de là, manant ! » s'adresse à un quidam de passage — c'est l'insulte vers le bas, pas entre presque-pairs.",
  },

  // ── Jurons archaïques ────────────────────────────────────────────
  // Theme: archaic exclamations / oaths. Intruder: a modern Jacquart
  // outburst that uses the slang word "binz" — sounds rough but is
  // pure 20th-century argot.
  {
    id: "jurons-archaiques-1",
    theme: "Jurons médiévaux ou anciens",
    members: ["v1-q24", "v2-q31", "v3-q26"],
    intruder: "v1-q09",
    explanation:
      "« Mille quenouilles », « Mortecouille » et « Crénom » sont des jurons d'époque (médiéval ou XIXᵉ). « Qu'est-ce que c'est qu'ce binz ! » est du Jacquart pur 1993 — « binz » est de l'argot moderne, pas une exclamation ancienne.",
  },
  // Theme: archaic / old-fashioned exclamations from various speakers.
  // Intruder: Jacquart in full meltdown using a brand name and modern
  // expletive — "Juvamine, bordel" sits next to old jurons and the
  // structure looks similar at first glance.
  {
    id: "jurons-archaiques-2",
    theme: "Exclamations à l'ancienne",
    members: ["v2-q56", "v2-q60", "v1-q56"],
    intruder: "v1-q10",
    explanation:
      "« Saperlibopette », « Mortebleu » et « Par mon aïeul » sont trois exclamations qui sentent l'ancien (vieillot, médiéval, courtois). Jacquart, lui, invoque la Juvamine — une marque pharmaceutique des années 80, juron moderne déguisé.",
  },

  // ── Modernité et anachronismes ───────────────────────────────────
  // Theme: medieval characters marveling AT modern objects. Intruder:
  // a modern descendant remarking ON the medievals. Same era of
  // collision, opposite direction of gaze.
  {
    id: "react-modernite-1",
    theme: "Médiévaux face aux objets modernes",
    members: ["v1-q04", "v3-q06", "v1-q60"],
    intruder: "v3-q11",
    explanation:
      "Les trois premières montrent un médiéval stupéfait par la modernité — voiture, interrupteur, télé. « Ils sont revenus, les malades ! » est l'inverse : c'est un descendant moderne qui s'exaspère DES médiévaux, pas l'un d'eux qui découvre un objet.",
  },
  // Theme: Jacquouille renaming modern things in his medieval
  // vocabulary (chariotte = voiture, pâte à dent = dentifrice,
  // Jour/Nuit = interrupteur). Intruder: same speaker face to
  // modernity, but pure onomatopoeia — no actual renaming.
  {
    id: "anachronismes-1",
    theme: "Jacquouille rebaptise le moderne",
    members: ["v2-q02", "v2-q39", "v3-q08"],
    intruder: "v3-q05",
    explanation:
      "Dans les trois premières, Jacquouille donne un nom médiéval à un objet moderne (chariotte = voiture, pâte à dent = dentifrice, Jour/Nuit = interrupteur). « Diiiiingueu ! » est juste un cri d'émerveillement étiré — il ne renomme rien.",
  },

  // ── Manières de table ────────────────────────────────────────────
  // Theme: Godefroy demanding food and drink in pure feudal commander
  // tone. Intruder: Ginette inviting Jacquouille to eat in modern
  // street-French ("bouffer") — same topic, totally different
  // register.
  {
    id: "table-1",
    theme: "Godefroy réclame ripaille et boisson",
    members: ["v1-q05", "v1-q16", "v1-q26"],
    intruder: "v1-q58",
    explanation:
      "Les trois premières sont des ordres seigneuriaux de Godefroy à table (gourdasse, poulardes, vin à foison). « Allez, le Beau, viens bouffer ! » est Ginette en argot moderne — même thème mais ton clochard, pas chevalier.",
  },

  // ── Tics de langage ──────────────────────────────────────────────
  // Theme: Godefroy uttering one of his hallmark archaic words —
  // aïeul, point (négation), menterie. Intruder: same speaker, but
  // a pure exclamation with no signature tic-word.
  {
    id: "godefroy-tics-1",
    theme: "Mots-tics archaïques de Godefroy",
    members: ["v1-q03", "v1-q12", "v3-q03"],
    intruder: "v2-q54",
    explanation:
      "Les trois premières contiennent un mot archaïque signature de Godefroy (aïeul, point, menterie). « Le grimoire ! Le grimoire de Montmirail ! » est une exclamation pure — Godefroy nomme un objet, sans déployer un de ses tics de discours.",
  },

  // ── Méfaits et registres de Jacquouille ──────────────────────────
  // Theme: Jacquouille at his most fripouille — paillard, crasse,
  // vulgaire. Intruder: same speaker but in his rare tragic-sentimental
  // mode (his mother eaten by wolves) — opposite tonal register.
  {
    id: "mefaits-jacquouille-1",
    theme: "Jacquouille en mode crade et paillard",
    members: ["v1-q18", "v1-q42", "v1-q37"],
    intruder: "v1-q30",
    explanation:
      "Les trois premières montrent Jacquouille au plein de la fripouillerie (drague crue, deux mois sans bain, juron paillard). L'évocation de sa mère dévorée par les loups est l'un des rares moments où Jacquouille bascule dans le registre tragique-sentimental.",
  },

  // ── Révolution ───────────────────────────────────────────────────
  // Theme: revolutionary slogans repeated by characters in V3 (1789
  // setting). Intruder: Godefroy in V1 (1990s) invoking Robespierre
  // ironically — a révolutionnaire reference dropped out of context,
  // not a slogan jeté en pleine Révolution.
  {
    id: "revolution-1",
    theme: "Slogans révolutionnaires repris par les visiteurs",
    members: ["v3-q18", "v3-q19", "v3-q20"],
    intruder: "v1-q46",
    explanation:
      "Les trois premières sont des slogans criés en pleine Révolution (V3) — Vive la République, citoyen, à la lanterne. La phrase sur Robespierre est Godefroy en V1, qui approuve la guillotine après-coup depuis les années 90 — un commentaire, pas un cri de barricade.",
  },

  // ── Superstition et médecine médiévale ───────────────────────────
  // Theme: medieval-superstitious vocabulary (sorciers, peste, démons).
  // Intruder: same vocabulary register ("diabolique") but the target
  // is a modern machine, not a real spell or disease.
  {
    id: "superstition-1",
    theme: "Sortilèges, peste et démons",
    members: ["v1-q23", "v1-q36", "v2-q11"],
    intruder: "v3-q22",
    explanation:
      "Les trois premières mobilisent l'imaginaire médiéval de la magie noire et de la maladie (enchanteur, pesteux, vomi de crapaud, exorciseur). « C'est diabolique, ce machin ! » utilise le même vocabulaire mais devant un objet technologique — c'est de la superstition mal placée.",
  },

  // ── Cris de chevalier ────────────────────────────────────────────
  // Theme: Godefroy in chivalric mode — orders shouted in the heat of
  // pursuit or battle. Intruder: same speaker giving an order in the
  // same style, but to modern gendarmes during a traffic stop — civil
  // context, chivalric vocabulary stranded.
  {
    id: "cris-chevalier-1",
    theme: "Cris de chevauchée et de bataille",
    members: ["v1-q14", "v1-q54", "v2-q55"],
    intruder: "v1-q53",
    explanation:
      "Les trois premières sont des ordres en pleine action chevaleresque (cours devant, halte aux manants, sus aux Anglois). « Allez-y mon brave, dégagez la voie ! » est lancé à des gendarmes au XXᵉ siècle — vocabulaire chevaleresque, contexte administratif moderne.",
  },

  // ── Devises et solennité ─────────────────────────────────────────
  // Theme: Godefroy in solemn V3 mode — devises, declarations of
  // bravery. Intruder: same speaker (Godefroy V1) in burlesque-shocked
  // register, scandalisé par un examen médical où il voit un homme cul nu.
  {
    id: "devises-1",
    theme: "Devises et déclarations solennelles",
    members: ["v3-q01", "v3-q21", "v3-q02"],
    intruder: "v1-q29",
    explanation:
      "Les trois premières sont des formules solennelles de Godefroy en V3 (que trépasse, que mort s'ensuive, je ne connais pas la peur). La quatrième est Godefroy aussi, mais en mode bouffon-paillard, scandalisé par un examen médical — registre opposé.",
  },

  // ── Béatrice et ses anglicismes ──────────────────────────────────
  // Theme: Béatrice's hallmark anglicization / shortening tic — she
  // truncates and anglicizes everything. Intruder: same speaker but
  // inventing a pure French word ("réussissement") — same Béatrice
  // logorrhée, opposite linguistic source.
  {
    id: "beatrice-tics-1",
    theme: "Béatrice anglicise et abrège",
    members: ["v1-q51", "v1-q52", "v1-q28"],
    intruder: "v1-q41",
    explanation:
      "Les trois premières montrent Béatrice qui anglicise ou abrège (Okay, Hub pour Hubert, Polaroïd Jacques). « Tu es mon fiot, je suis fière de ton réussissement ! » est aussi Béatrice — mais ici elle invente un mot français pur, sans anglicisme.",
  },

  // ── Jacquart en colère ───────────────────────────────────────────
  // Theme: Jacquart's classic explosive meltdowns. Intruder: same
  // speaker but in his rarer plaintive-fataliste mode — same character,
  // résignation au lieu d'explosion.
  {
    id: "jacquart-petage-1",
    theme: "Pétages de plomb de Jacquart",
    members: ["v2-q22", "v2-q44", "v2-q58"],
    intruder: "v2-q01",
    explanation:
      "Les trois premières sont Jacquart en pleine explosion (menace du préfet, dehors les romanos, ce ramdam). La phrase sur le golf est Jacquart aussi — mais dans son registre plaintif-fataliste, il subit au lieu d'exploser.",
  },

  // ── Mise en route ────────────────────────────────────────────────
  // Theme: Godefroy issuing a "let's go" departure / travel command.
  // Intruder: Jacquart's iconic arrival cry — same V2 era, same shouted
  // imperative form, but signaling the END of a journey, not the start.
  {
    id: "galop-route-1",
    theme: "Ordres de départ et de chevauchée",
    members: ["v2-q50", "v2-q51", "v2-q24"],
    intruder: "v2-q28",
    explanation:
      "Les trois premières sont Godefroy qui lance la mise en route (chariotte de feu, au galop, en chariotte et silence). « Gilbert... DÉROULE ! » est le cri inverse — Jacquart qui annonce une arrivée, pas un départ.",
  },

  // ── Onomatopées Jacquouille ──────────────────────────────────────
  // Theme: Jacquouille reduced to pure sound — exclamations,
  // imitations, étirement vocaux. Intruder: same speaker but a fully
  // articulated declarative sentence.
  {
    id: "onomatopees-jacquouille-1",
    theme: "Onomatopées et cris de Jacquouille",
    members: ["v2-q53", "v1-q59", "v2-q08"],
    intruder: "v3-q15",
    explanation:
      "Les trois premières sont Jacquouille en pur son — Ouïche, Ouille ouille ouille, le meuh de vache. « Je ne suis point une couille ! » est aussi Jacquouille mais c'est une déclaration pleinement articulée, pas une onomatopée.",
  },

  // ── Amours et flatteries ─────────────────────────────────────────
  // Theme: characters expressing romantic recognition or flattery.
  // Intruder: a romantic-context line that is pure rejection — Ginette
  // pushing Jacquouille away. Same scène-genre, opposite direction.
  {
    id: "amours-1",
    theme: "Déclarations amoureuses et flatteries",
    members: ["v1-q39", "v1-q40", "v2-q49"],
    intruder: "v1-q44",
    explanation:
      "Les trois premières sont des élans amoureux ou flatteries (Godefroy reconnaît Frenegonde, elle savoure son corps de pucelle, Jacquouille flatte Ginette). « Pas touche, eh mon couillon ! » est l'inverse parfait : Ginette qui repousse Jacquouille.",
  },

  // ── Insultes corporelles ─────────────────────────────────────────
  // Theme: insults that target the body — odeur, merdasse, gros pif.
  // Intruder: same insult-genre but collective and literary register
  // ("ribambelle de cuistres") — no body-attack, pure noble disdain.
  {
    id: "insultes-corporelles-1",
    theme: "Insultes qui tapent sur le corps",
    members: ["v2-q04", "v2-q57", "v1-q43"],
    intruder: "v2-q59",
    explanation:
      "Les trois premières attaquent le corps de l'autre (Jacquart en boule de merde, Jacquouille qui pue le bouc, Jacquouille au gros pif). « Quelle ribambelle de cuistres ! » est aussi une insulte mais collective et littéraire — pas une attaque corporelle ciblée.",
  },

  // ── Reproches féminins ───────────────────────────────────────────
  // Theme: three different women putting men back in their place
  // (manières à table, dress code, droit du travail). Intruder: same
  // female trio register (Ginette) but in observation poétique-crade
  // mode, not a firm mise au point.
  {
    id: "reproches-feminins-1",
    theme: "Femmes qui rappellent les hommes à l'ordre",
    members: ["v1-q27", "v1-q31", "v1-q45"],
    intruder: "v1-q38",
    explanation:
      "Les trois premières sont des femmes qui posent une limite ferme à un homme (Frenegonde sur les rôtements à table, Béatrice sur le poncho, Ginette sur l'accident du travail). « Quand tu te mouches, t'as pas l'impression de serrer la main à un vieil ami ? » est Ginette aussi mais en mode observation poétique-crade — pas une mise au point.",
  },

  // ── Modernité bourgeoise ─────────────────────────────────────────
  // Theme: descendants speaking the bourgeois / commercial slang of
  // the late 20th century. Intruder: the small child mixing a medieval
  // verb (défenestrer) with a TV soap reference — same modern era but
  // candeur enfantine, not adult street-French.
  {
    id: "modernite-descendants-1",
    theme: "Le langage des descendants modernes",
    members: ["v1-q35", "v1-q50", "v1-q49"],
    intruder: "v2-q15",
    explanation:
      "Les trois premières sont des descendants en argot bourgeois ou administratif du XXᵉ siècle (clocharde et arche de Noé, rocade, planquer dans la cheminée). « Ils ont défenestré Derrick, maman ! » est l'enfant de Béatrice qui mélange un mot médiéval avec un feuilleton télé — registre candide, pas argot d'adulte.",
  },

  // ── Révolution Jacquouille ───────────────────────────────────────
  // Theme: Jacquouille embracing 1789 in V3 — citoyenneté libre,
  // chant de la Légion, devise républicaine. Intruder: same speaker,
  // same V3, same energy, but pur juron sans contenu révolutionnaire.
  {
    id: "revolution-jacquouille-1",
    theme: "Jacquouille au cœur de la Révolution",
    members: ["v3-q16", "v3-q17", "v3-q24"],
    intruder: "v3-q23",
    explanation:
      "Les trois premières sont Jacquouille en V3 qui embrasse la Révolution (libre du servage, chant de la Légion, devise républicaine version mortecouille). « Bordel de merdasse ! » est aussi Jacquouille V3, mais c'est un juron pur — aucune ferveur républicaine dedans.",
  },

  // ── Cris à plein gosier (V1) ─────────────────────────────────────
  // Theme: Jacquouille en V1 qui crie ou chante à pleins poumons —
  // surprise, faim, chant de massacre. Intruder: même registre eructif
  // mais sorti par Jacquart en V2, autre personnage et autre époque.
  {
    id: "jacquouille-gosier-1",
    theme: "Jacquouille à plein gosier",
    members: ["v1-q06", "v1-q57", "v1-q07"],
    intruder: "v2-q23",
    explanation:
      "Les trois premières sont Jacquouille en V1 qui crie ou chante de tout son ventre (la grosse bête, grand-faim grand-soif, on lui pèlera le jonc). « Y'en a qui vont twister ! » a la même énergie eructive mais sort de Jacquart en V2 — même volume, mauvaise bouche.",
  },

  // ── Godefroy en courroux ─────────────────────────────────────────
  // Theme: Godefroy en mode indignation ou menace — nostalgie revanchée
  // contre la modernité, lamento sur la nature gâchée, démon à bouter
  // aux enfers. Intruder: même seigneur, mais en pleine sérénité —
  // sa présentation nobiliaire posée et fière.
  {
    id: "godefroy-courroux-1",
    theme: "Godefroy en pleine ire",
    members: ["v1-q32", "v1-q33", "v1-q55"],
    intruder: "v1-q01",
    explanation:
      "Les trois premières sont Godefroy qui s'indigne ou menace (nostalgie des arbres brûlés, infamie de la nature gâchée, démon à bouter aux enfers). « Je suis Godefroy Amaury de Malfète, comte de Montmirail... » est le même seigneur mais en pleine sérénité — une présentation noble et posée, sans la moindre colère.",
  },
];

/**
 * 32-bit xorshift-style string hash. Java's classic `String.hashCode`
 * — deterministic, fast, sufficient to "bucket different inputs into
 * different indices". Not cryptographic.
 */
function stableHash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h << 5) - h + s.charCodeAt(i);
    h |= 0; // force 32-bit
  }
  return Math.abs(h);
}

/**
 * Pick a puzzle deterministically. Same `seed.rationId + seed.quoteIds`
 * always returns the same puzzle, so a mid-session reload is stable.
 * When quote_ids change (i.e. the player hits "Nouvelle ration" and
 * regenerate refreshes the row in place), the puzzle rotates with
 * them — fixing the Wave 7d bug where regenerate kept the same
 * Intrus / Anachronism puzzle because rationId stayed constant.
 *
 * Backward-compat: if quoteIds is omitted, falls back to the original
 * `rationId % length` so any legacy callers (e.g. tests written
 * against the old signature) keep working.
 */
export function pickIntrusPuzzle(
  rationIdOrSeed: number | { rationId: number; quoteIds: string[] }
): IntrusPuzzle | null {
  if (intrusPuzzles.length === 0) return null;

  let idx: number;
  if (typeof rationIdOrSeed === "number") {
    idx = Math.abs(rationIdOrSeed) % intrusPuzzles.length;
  } else {
    const { rationId, quoteIds } = rationIdOrSeed;
    const seedKey = `${rationId}:${quoteIds.join(",")}`;
    idx = stableHash(seedKey) % intrusPuzzles.length;
  }
  return intrusPuzzles[idx];
}
