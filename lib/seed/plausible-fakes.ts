/**
 * Plausible-fake distractors for ExFragment and ExHalfPlusWho.
 *
 * Why this file exists
 * ────────────────────
 * Wave 1b's exercise builders pulled distractors from *other quotes in
 * the corpus*. That worked at the data layer (no new authoring required)
 * but it broke the exercise design:
 *
 *   - Fragment shows a word like « nazi » and asks "which quote does
 *     this come from?". When `nazi` only appears in ONE corpus quote,
 *     the other 3 options visibly don't contain the word — the player
 *     skims, picks the only match, and the exercise tests Ctrl-F skills
 *     instead of memory.
 *
 *   - HalfPlusWho shows the first half of a line ending with `…` and
 *     asks the player to pick the continuation. When the distractor
 *     endings are sliced from unrelated quotes, only the real ending
 *     grammatically continues the first half — so syntax does the
 *     work, not memory.
 *
 * The fix Gilles asked for ("use AI to generate fake plausible examples"):
 * every iconic quote gets *authored* fake-but-plausible alternative
 * lines and endings that compete fairly with the real one. The exercise
 * then becomes "which one did the character actually say?" — a real
 * recall test.
 *
 * Authoring rules
 * ───────────────
 * Each fake MUST:
 *
 *   1. **Sound like a real line from the films.** Not a parody, not an
 *      anachronistic mash-up ("Diantre, quel Wi-Fi de manant !" is
 *      funny but would never make it into the script — the player
 *      would spot it immediately). Stay in the era + register the
 *      character actually uses on screen.
 *
 *   2. **Stay in the source character's voice.** A fake Jacquouille
 *      line should use his vocabulary (okay, messire, ça pue, gueuse,
 *      sarrasin), not Godefroy's (mortecouille, fillotte, manant).
 *      Wrong voice = trivial elimination.
 *
 *   3. **For Fragment fakes**: contain the iconic word from the source
 *      quote's `clozeData.blanks[0].answer`. The fake must *use* that
 *      word in a credible context, otherwise the exercise degenerates
 *      back to "find the word".
 *
 *   4. **For HalfPlusWho fakes**: grammatically continue the source
 *      quote's first-half (the part before `findSplitIndex`). If the
 *      first half ends "Toi," the fake ending must be a vocative or
 *      direct address that continues from that comma — not a sentence
 *      that starts a new clause and breaks the syntax.
 *
 *   5. **Be different enough to be meaningful.** Three near-paraphrases
 *      of the real line are too easy AND too tricky (player learns
 *      "always pick the most familiar"). Aim for plausible but
 *      genuinely different lines the same character could have said.
 *
 * Coverage
 * ────────
 * Iconic quotes only — the ones flagged `iconic: true` in
 * `lib/seed/cloze-data.ts`. Non-iconic entries fall through to the
 * old corpus-based distractor logic, which is a known weak fallback
 * but acceptable for the long tail.
 *
 * Validator: `scripts/validate-plausible-fakes.mjs` enforces that every
 * iconic quote has a corresponding entry with exactly 3 fragmentDistractors
 * and exactly 3 halfPlusWhoDistractors. CI/dev fails on missing entries.
 */

export interface PlausibleFakes {
  /**
   * 3 fake-but-plausible alternative quotes that ALSO contain the iconic
   * word from `clozeData[quoteId].blanks[0].answer`. Order doesn't matter
   * — `getFragmentExercise` shuffles before render.
   */
  fragmentDistractors: string[];
  /**
   * 3 fake-but-plausible endings that grammatically continue the first
   * half of the source quote (computed by `findSplitIndex` in
   * `lib/session/exercise-data.ts`). Each ending should read as a
   * standalone phrase the character could plausibly have said.
   */
  halfPlusWhoDistractors: string[];
}

/**
 * Map keyed by quoteId. Only iconic quotes need entries — the engine
 * falls back to corpus-based distractors for any quote not listed here.
 *
 * Authoring is incremental: ship entries as they're written and validated.
 * The validator will warn about iconic quotes that don't have an entry
 * yet, but won't block builds (warnings only, not errors) until coverage
 * is complete.
 */
export const plausibleFakes: Record<string, PlausibleFakes> = {
  // ─── VISITEURS I ────────────────────────────────────────────────

  // "Je suis Jacquouille la Fripouille. Toi, mon bougre, tu as une sale trogne !"
  "v1-q02": {
    fragmentDistractors: [
      "Sale trogne de bougre, je vais te peler le jonc !",
      "Tu as une trogne à faire pleurer la Vierge, messire !",
      "Quelle trogne il a, ce sarrasin, mortecouille !",
    ],
    halfPlusWhoDistractors: [
      "le pendu, t'as une face de fessier !",
      "le ribaud, tu pues comme dix mules !",
      "vilain bougre, tes dents sont toutes pourries !",
    ],
  },

  // "Je suis ton aïeul." — Godefroy révèle le lien.
  "v1-q03": {
    fragmentDistractors: [
      "Sache, manant, que tu parles à ton aïeul !",
      "Par mon aïeul, je ne te reconnais point !",
      "Je suis ton noble aïeul, fieffé maraud !",
    ],
    halfPlusWhoDistractors: [
      "ton seigneur et maître.",
      "le comte de Montmirail.",
      "ton sang et ta lignée.",
    ],
  },

  // "Messire, messire, un sarrasin dans une charriote du diable !"
  "v1-q04": {
    fragmentDistractors: [
      "Messire ! Le sarrasin nous fonce dessus avec sa bête de fer !",
      "Y'a un sarrasin tout noir qui parle dans la boîte magique !",
      "Sauve qui peut, messire, le sarrasin a une arquebuse !",
    ],
    halfPlusWhoDistractors: [
      "ça souffle du feu et ça pue à mille toises !",
      "il bouge tout seul sans bœufs ni chevaux !",
      "j'ai grand peur, messire, il va nous bouter !",
    ],
  },

  // "Jacquouille ! Passe-moi la gourdasse, j'ai grand soif !"
  "v1-q05": {
    fragmentDistractors: [
      "La gourdasse, fripouille ! J'ai gosier sec comme parchemin !",
      "Où est passée ma gourdasse ? Maraud, retrouve-la !",
      "Une rasade de la gourdasse et au galop, Jacquouille !",
    ],
    halfPlusWhoDistractors: [
      "que je m'humecte le gosier !",
      "et bouge tes guêtres, manant !",
      "vite, j'ai le gosier en feu !",
    ],
  },

  // "Et on lui pèlera le jonc comme au bailli du Limousin !"
  "v1-q07": {
    fragmentDistractors: [
      "On va lui peler le jonc et le pendre haut et court !",
      "Hé hé ! Le jonc pelé du bailli, j'ai bien rigolé !",
      "Au bailli on lui a pelé le jonc, et tout son fessard avec !",
    ],
    halfPlusWhoDistractors: [
      "Qu'on a battu jusqu'à l'aube ! Et puis brûlé tout vif !",
      "Hé ho ! Et que ses entrailles fumeront !",
      "Et tout son sang giclera dans les douves !",
    ],
  },

  // "Qu'est-ce que c'est qu'ce binz !" — Jacquart découvre le désordre.
  "v1-q09": {
    fragmentDistractors: [
      "Mais quel binz dans mon château, c'est inadmissible !",
      "Encore un binz, encore un ! Mais qu'est-ce que vous foutez !",
      "Un binz pareil, ça va se savoir, vous voyez !",
    ],
    halfPlusWhoDistractors: [
      "que ce raffut dans le hall ?",
      "que ce cirque, encore !",
      "qu'tout ce remue-ménage ?",
    ],
  },

  // "Mais vous voyez bien que Jacquart, c'est mieux que Jacquouille ! Alors si vous ne comprenez pas ça, vous n'avez qu'à prendre de la Juvamine, bordel !"
  "v1-q10": {
    fragmentDistractors: [
      "Bon allez, prenez votre Juvamine et fichez-moi la paix !",
      "C'est pas avec de la Juvamine qu'on règle un problème pareil !",
      "Madame Ginette, prenez de la Juvamine au lieu de gueuler !",
    ],
    halfPlusWhoDistractors: [
      "vous me prenez pour un imbécile, ou quoi ?",
      "alors maintenant ça suffit, on arrête le cirque !",
      "j'en ai par-dessus la tête de vos histoires, bordel !",
    ],
  },

  // "Je ne suis point malade ni foldingue !" — Godefroy proteste.
  "v1-q12": {
    fragmentDistractors: [
      "Cesse de me traiter de foldingue, manant !",
      "Foldingue moi-même ? Sache que je suis chevalier !",
      "Si je suis foldingue, alors toi tu es démon !",
    ],
    halfPlusWhoDistractors: [
      "ni possédé du démon !",
      "ni ivrogne ni ribaud !",
      "ni bouffon de cour !",
    ],
  },

  // "Silence, maraud ! Je parlemente."
  "v1-q13": {
    fragmentDistractors: [
      "À genoux, maraud, devant ton seigneur !",
      "Je vais te bouter aux enfers, sale maraud !",
      "Pousse-toi de mon chemin, maraud de basse-cour !",
    ],
    halfPlusWhoDistractors: [
      "Je tiens conseil.",
      "Laisse parler ton aïeul.",
      "Je débats avec le bailli.",
    ],
  },

  // "Allez, cours devant, la Fripouille !"
  "v1-q14": {
    fragmentDistractors: [
      "Au galop, la Fripouille, et plus vite que ça !",
      "La Fripouille ! Va m'éclairer le chemin, vilain !",
      "Sus, la Fripouille, sonne l'olifant !",
    ],
    halfPlusWhoDistractors: [
      "le pas de course, vilain !",
      "et tâche de m'attendre !",
      "fillot, ne traîne point !",
    ],
  },

  // "Où sont les poulardes ? J'ai faim ! Où sont les veaux, les rôtis, les saucisses ? Qu'on ripaille à plein ventre !"
  "v1-q16": {
    fragmentDistractors: [
      "Qu'on ripaille comme au temps de mon aïeul !",
      "Allons ripailler, mon Jacquouille, j'ai grand creux !",
      "Que tout le château ripaille jusqu'à l'aube !",
    ],
    halfPlusWhoDistractors: [
      "le sanglier rôti, les jambons, les pâtés ? Qu'on festoie aux flambeaux !",
      "les pains chauds, les fromages ? Apportez tout sur la table !",
      "les confitures, les beignets ? Qu'on s'empiffre comme au royaume !",
    ],
  },

  // "T'es un laideron, mais t'es bien bonne !"
  "v1-q18": {
    fragmentDistractors: [
      "Hé, le laideron ! Viens donc te frotter à moi !",
      "Quel beau laideron, dis donc, ça donne envie !",
      "Approche, mon laideron, j'ai des choses à te montrer !",
    ],
    halfPlusWhoDistractors: [
      "mais t'as un beau fessard !",
      "mais ça empêche pas la fricasse !",
      "mais t'as les hanches qu'il faut !",
    ],
  },

  // "J'ai vu un enchanteur ce tantôt, il m'a dit que si tu ne rentrais pas chez toi avant la pleine lune, tes entrailles allaient pourrir, et tu allais mourir comme un pesteux."
  "v1-q23": {
    fragmentDistractors: [
      "L'enchanteur a dit que vous mourrez comme un pesteux si vous restez ici, messire !",
      "Sauve-toi, messire, ou tu finiras pesteux et abandonné des tiens !",
      "Le sort du pesteux te guette, messire, il faut rentrer au château !",
    ],
    halfPlusWhoDistractors: [
      "tes os deviendraient noirs, et tu serais englouti par la terre !",
      "le diable viendrait te chercher en personne pour te bouter aux enfers !",
      "ton sang tournerait en bile, et tu péririrais dans d'atroces souffrances !",
    ],
  },

  // "Je ne suis pas une mule, mille quenouilles !"
  "v1-q24": {
    fragmentDistractors: [
      "Mille quenouilles ! J'ai les pattes en compote, messire !",
      "Par mille quenouilles, c'est trop lourd pour un seul homme !",
      "Mille quenouilles, je ne suis point bête de somme !",
    ],
    halfPlusWhoDistractors: [
      "j'ai mes ampoules, messire !",
      "mon dos n'en peut plus !",
      "je vais bouter ce sac au fossé !",
    ],
  },

  // "Du vin, servante, que j'pisse à foison !"
  "v1-q26": {
    fragmentDistractors: [
      "Encore du vin, ribaud, à foison, à foison !",
      "Versez à foison, j'ai un gosier d'évêque !",
      "Du vin chaud à foison, mortecouille, qu'on se rince !",
    ],
    halfPlusWhoDistractors: [
      "et de la chair, qu'on ripaille !",
      "remplis-moi cette gourdasse à ras !",
      "ne lésine point sur la rasade !",
    ],
  },

  // "Père, vous aviez juré pour mes épousailles de ne point roter au dîner."
  "v1-q27": {
    fragmentDistractors: [
      "Père, mes épousailles ne sont point un festin de palefreniers !",
      "Mes épousailles, père, méritent davantage de tenue !",
      "Devant mon promis, père, le jour de mes épousailles, par pitié !",
    ],
    halfPlusWhoDistractors: [
      "de ne plus pisser sous la table en présence des dames.",
      "de tenir votre rang devant la cour de mon promis.",
      "de modérer votre langage devant les gens d'Église.",
    ],
  },

  // "Ma fillotte ! Que fait ton mari cul nu devant cette femme, elle lui frotte le fessard !"
  "v1-q29": {
    fragmentDistractors: [
      "Cette gueuse lui touche le fessard ! Quelle infamie, fillotte !",
      "Mortecouille, on lui inspecte le fessard comme à un cheval !",
      "Le fessard à l'air devant cette dondon ! C'est diablerie !",
    ],
    halfPlusWhoDistractors: [
      "elle lui empoigne les bourses comme à un palefroi !",
      "il se laisse tâter par cette gueuse !",
      "ce n'est point un examen, c'est une infamie !",
    ],
  },

  // "Ma mère avait pour nom Gwendoline, elle est morte dévorée par les loups…"
  "v1-q30": {
    fragmentDistractors: [
      "Ma pauvre mère Gwendoline, je l'ai jamais oubliée…",
      "Gwendoline, c'était son nom, elle sentait la lavande…",
      "Au village, Gwendoline était la plus belle des servantes…",
    ],
    halfPlusWhoDistractors: [
      "elle a péri de la peste un matin d'hiver…",
      "elle est tombée dans le puits du château…",
      "les sarrasins l'ont emportée un soir d'orage…",
    ],
  },

  // "Mais monsieur Ouille, pas avec votre poncho !"
  "v1-q31": {
    fragmentDistractors: [
      "Monsieur Ouille, vous ne pouvez pas dormir dans la baignoire !",
      "Non non non, monsieur Ouille, on ne mange pas avec les doigts !",
      "Monsieur Ouille, le pola n'est pas pour vous, okay ?",
    ],
    halfPlusWhoDistractors: [
      "pas dans le salon, voyons !",
      "pas devant les invités, okay ?",
      "pas sur la moquette, je vous en prie !",
    ],
  },

  // "Quelle infamie ! Où sont passées la nature et les forêts ? Tout est laid !"
  "v1-q33": {
    fragmentDistractors: [
      "Quelle infamie de voir nos forêts changées en pierraille !",
      "Mortecouille, quelle infamie ce monde de fer et de bruit !",
      "Cette infamie de béton a remplacé nos prés et nos bois !",
    ],
    halfPlusWhoDistractors: [
      "et les rivières où je chassais le héron ?",
      "tout n'est plus que pierre et fumée !",
      "où sont les chênes de mon aïeul ?",
    ],
  },

  // "Quelle infamie, mon Jacquouille, les vilains ne payent plus les impôts, ni la taille et les corvées !"
  "v1-q34": {
    fragmentDistractors: [
      "Quelle taille toucherai-je, si les vilains ne s'inclinent plus ?",
      "Plus de taille, plus de corvée — c'est la fin du monde, fripouille !",
      "Sans la taille, comment nourrir mes hommes d'armes, mortecouille ?",
    ],
    halfPlusWhoDistractors: [
      "ils osent regarder les seigneurs droit dans les yeux !",
      "les serfs paradent comme des bourgeois sans honte !",
      "et plus personne ne s'agenouille devant son seigneur !",
    ],
  },

  // "J'emmène pas la clocharde ! Ma voiture c'est pas l'arche de Noé !"
  "v1-q35": {
    fragmentDistractors: [
      "Ah non, pas la clocharde dans ma 605, vous m'avez vu ?",
      "Cette clocharde sent le purin à dix mètres, je veux pas !",
      "Faut pas pousser, on prend pas la clocharde, c'est pas un taxi !",
    ],
    halfPlusWhoDistractors: [
      "Elle va salir tous mes sièges en cuir !",
      "Cette femme empeste, je peux pas, c'est physique !",
      "Et puis elle a même pas de billet, faut pas pousser !",
    ],
  },

  // "Elle peut transformer une armée en vomi de crapaud. On dit que si elle vous touche, des pustules vous jaillissent du corps !"
  "v1-q36": {
    fragmentDistractors: [
      "Elle change les chevaliers en crapaud d'un seul regard, messire !",
      "Si elle te crache dessus, tu finis crapaud baveux pour l'éternité !",
      "On dit qu'elle a fait pondre un crapaud à une nonne, messire !",
    ],
    halfPlusWhoDistractors: [
      "elle peut faire pleuvoir du sang sur tout un village. Si elle vous regarde, vos os se changent en cendre !",
      "elle peut faire pourrir une moisson en une nuit. On dit que ses cheveux sont des serpents !",
      "elle peut souffler la peste sur une ville entière. Si elle pose la main sur toi, ton sang devient noir !",
    ],
  },

  // TODO authoring: v1-q37 "Bourse molle !" is a single-word exclamation
  // (firstHalf "Bourse molle"). Authoring 3 plausible "endings" beyond
  // the punctuation reads as forcing extra clauses Jacquouille wouldn't
  // say. Falls back to corpus-distractor for halfPlusWho; fragment fakes
  // omitted as well to keep the entry consistent (validator skips entries
  // not present here).

  // "Dame Frénégonde ! C'est ma maîtresse !"
  "v1-q39": {
    fragmentDistractors: [
      "Frénégonde, ma maîtresse, je vous reconnais entre mille !",
      "C'est ma maîtresse, mon Jacquouille, ma promise d'autrefois !",
      "Sangdieu ! Ma maîtresse Frénégonde a traversé les âges !",
    ],
    halfPlusWhoDistractors: [
      "Sangdieu, c'est ma promise !",
      "Par mon aïeul, c'est ma fiancée !",
      "Mortecouille, je la reconnais !",
    ],
  },

  // "Quelle jouissance de se retrouver avec corps de pucelle !"
  "v1-q40": {
    fragmentDistractors: [
      "Mes joues de pucelle, quel délice de les retrouver !",
      "À nouveau pucelle, par la grâce du grimoire, quelle merveille !",
      "Avoir corps de pucelle après tant d'années, c'est nonpareil !",
    ],
    halfPlusWhoDistractors: [
      "en corps de jouvencelle parfumée !",
      "avec peau lisse comme rose !",
      "dans la fraîcheur d'autrefois !",
    ],
  },

  // "Mais tu es mon fiot, je suis fière de ton réussissement !"
  "v1-q41": {
    fragmentDistractors: [
      "Quel beau réussissement tu as fait, mon fiot, okay ?",
      "Ton réussissement m'émeut, c'est bouleversant !",
      "Bravo pour ce réussissement, c'est merveilleux, vraiment !",
    ],
    halfPlusWhoDistractors: [
      "et je le dirai à tout le quartier, okay ?",
      "ça mérite bien un Polaroïd, mon Jacques !",
      "ton père aurait été tellement ému, mon chéri !",
    ],
  },

  // "T'as pas vu ton pif ?"
  "v1-q43": {
    fragmentDistractors: [
      "Regarde-toi le pif, espèce de moule à gaufres !",
      "Avec ton pif de patate, t'as pas honte ?",
      "Ton pif fait peur aux mouches, mon couillon !",
    ],
    halfPlusWhoDistractors: [
      "ta tronche dans la glace ?",
      "comme t'es moche, dis donc ?",
      "à quoi tu ressembles, eh nigaud ?",
    ],
  },

  // "Pas touche, eh mon couillon !"
  "v1-q44": {
    fragmentDistractors: [
      "Toi, le couillon, dégage de mes pattes !",
      "Mais qu'est-ce qu'il fout, ce couillon, encore ?",
      "Va voir ailleurs, espèce de gros couillon !",
    ],
    halfPlusWhoDistractors: [
      "espèce d'enflure !",
      "petit malappris !",
      "sale paysan !",
    ],
  },

  // "Lâche-moi, ordure ! Je suis accidentée du travail à 60 % !"
  "v1-q45": {
    fragmentDistractors: [
      "Touche-moi pas, je suis accidentée, j'ai des papiers !",
      "Espèce d'enflure, je suis accidentée, ça va chauffer !",
      "Doucement, eh, je suis accidentée à soixante, moi !",
    ],
    halfPlusWhoDistractors: [
      "je vais porter plainte, moi !",
      "j'appelle les flics, salopard !",
      "tu vas le payer, vermine !",
    ],
  },

  // "Quel bon sens, ce Robespierre !"
  "v1-q46": {
    fragmentDistractors: [
      "Robespierre a la tête bien faite, par mon aïeul !",
      "Robespierre, voilà un homme qui sait tenir son royaume !",
      "Sangdieu, ce Robespierre raisonne comme un seigneur !",
    ],
    halfPlusWhoDistractors: [
      "voilà un homme de poigne !",
      "il fait le ménage, c'est bien !",
      "j'aurais aimé le servir !",
    ],
  },

  // "Mais lâchez-moi, sale nazi !" — Jacquart panicked at the cops.
  "v1-q47": {
    fragmentDistractors: [
      "Vous êtes pas des flics, vous êtes des nazis !",
      "Ah le nazi, il va voir ce que c'est qu'un Jacquart !",
      "Tu te crois où ? À Berlin ? Espèce de petit nazi !",
    ],
    halfPlusWhoDistractors: [
      "espèce de brute épaisse !",
      "j'ai des relations, moi, dans la mairie !",
      "ça va se savoir, ce que vous me faites !",
    ],
  },

  // "Fieffé menteur ! Si tu es fier de ta famille, pourquoi ne portes-tu pas ton vrai nom ?"
  "v1-q48": {
    fragmentDistractors: [
      "Fieffé fripon ! Tu déshonores le nom de mon écuyer !",
      "Tu es un fieffé imposteur, sang de mon sang !",
      "Fieffé bouffon ! Tu te crois plus malin que ton aïeul !",
    ],
    halfPlusWhoDistractors: [
      "comment oses-tu te dire de notre lignée ?",
      "pourquoi craches-tu sur ton sang ?",
      "tu mérites le pilori, manant !",
    ],
  },

  // "Ne vous plaignez pas, si vous voyiez ce qu'ils ont fait pour la rocade..."
  "v1-q50": {
    fragmentDistractors: [
      "La rocade, c'était pire, croyez-moi, monsieur le comte !",
      "Avec la rocade, on a tout démoli, alors un château, hein…",
      "C'est rien à côté de la rocade, j'vous dis !",
    ],
    halfPlusWhoDistractors: [
      "c'est partout pareil aujourd'hui, hein…",
      "le château a quand même été retapé, moi je dis…",
      "y'a eu pire, croyez-moi, monsieur Hubert…",
    ],
  },

  // TODO authoring: v1-q51 "Okay ?" is two characters total. firstHalf
  // "Okay" + ending "?". There's no plausible 3-way ending fan-out for
  // such a tic-de-langage. Skip; corpus-distractor fallback OK.

  // "Mon cousin ! Mon cousin Hub !"
  "v1-q52": {
    fragmentDistractors: [
      "C'est Hub ! C'est mon cousin Hub, okay !",
      "Mais c'est Hub, mon cher Hub, il est revenu !",
      "Hub ! Hub ! Mon petit cousin Hub adoré !",
    ],
    halfPlusWhoDistractors: [
      "C'est toi, Hubert ?",
      "Quelle joie de te revoir !",
      "Tu m'avais tellement manqué !",
    ],
  },

  // "Halte-là, manants !"
  "v1-q54": {
    fragmentDistractors: [
      "Pas un pas de plus, manants, ou je vous bouterai !",
      "Manants ! À genoux devant le comte de Montmirail !",
      "Reculez, manants, ou je tire l'épée !",
    ],
    halfPlusWhoDistractors: [
      "à genoux, vilains !",
      "fripouilles !",
      "vauriens !",
    ],
  },

  // "Je m'en vais te bouter aux enfers, démon !"
  "v1-q55": {
    fragmentDistractors: [
      "Sangdieu, je vais te bouter dans la fosse, démon !",
      "Approche, démon, que je te bouterai hors de ce monde !",
      "Par mon aïeul, je vais te bouter de mon épée !",
    ],
    halfPlusWhoDistractors: [
      "créature du diable !",
      "abomination !",
      "engeance maudite !",
    ],
  },

  // "Par mon aïeul, c'est diablerie !"
  "v1-q56": {
    fragmentDistractors: [
      "Quelle diablerie est-ce là, mon Jacquouille ?",
      "Cette boîte qui parle, c'est pure diablerie !",
      "Sangdieu, encore une diablerie de ce siècle maudit !",
    ],
    halfPlusWhoDistractors: [
      "c'est de la magie noire !",
      "c'est œuvre du Malin !",
      "c'est sortilège !",
    ],
  },

  // "Sire, j'ai grand-faim et grand-soif !"
  "v1-q57": {
    fragmentDistractors: [
      "Sire, par pitié, j'ai grand-faim, mon ventre crie !",
      "Une miche de pain, sire, j'ai grand-faim depuis l'aube !",
      "Pitié, messire, j'ai grand-faim et les jambes flageolent !",
    ],
    halfPlusWhoDistractors: [
      "et les pieds en compote !",
      "et grande envie de pisser !",
      "et le gosier qui brûle !",
    ],
  },

  // "Ouille, ouille, ouille !"
  "v1-q59": {
    fragmentDistractors: [
      "Ouille ! Ouille messire ! Ça pique !",
      "Aïe ouille, mon dos, mon dos !",
      "Ouille la fée électricité, ça mord !",
    ],
    halfPlusWhoDistractors: [
      "mes os, mes os !",
      "ça brûle, messire !",
      "j'ai mal partout !",
    ],
  },

  // ─── COULOIRS DU TEMPS ──────────────────────────────────────────

  // "Arrêtez votre chariotte ! Messire veut glairer !"
  "v2-q02": {
    fragmentDistractors: [
      "Halte à la chariotte ! Messire doit glairer urgent !",
      "Ouvrez la porte, messire va glairer dans le fossé !",
      "Plus vite, plus vite ! Messire glairer ne peut plus se retenir !",
    ],
    halfPlusWhoDistractors: [
      "Messire veut chier !",
      "Faut pisser, là, vite !",
      "Mon seigneur a la courante !",
    ],
  },

  // "Oh, le fillot ! Il a été changé en boule de merdasse !"
  "v2-q04": {
    fragmentDistractors: [
      "Quelle merdasse, ce fillot, on dirait un crapaud !",
      "Le fillot pue la merdasse, messire, il est ensorcelé !",
      "Mortecouille, le fillot s'est transformé en merdasse pourrie !",
    ],
    halfPlusWhoDistractors: [
      "Il a la trogne d'un boudin pourri !",
      "On dirait un veau qu'a trop mangé !",
      "Quelle horreur, ce ventre de baudruche !",
    ],
  },

  // "C'est un meuuuh de vache ! Vous n'êtes quand même pas contre les vaches !?"
  "v2-q08": {
    fragmentDistractors: [
      "Meuuuh ! C'est juste une bonne vache du seigneur !",
      "Mais c'est meuuuh, c'est nature, c'est la campagne !",
      "Hé hé, meuuuh ! La belle vache à mon père !",
    ],
    halfPlusWhoDistractors: [
      "Vous n'allez pas vous fâcher pour une bête, quand même !",
      "Faut bien que ça vive, ces bêtes, voyons !",
      "C'est pas un cri d'homme, c'est une vache, par mon aïeul !",
    ],
  },

  // "Il est possédé ! Appelons un exorciseur !"
  "v2-q11": {
    fragmentDistractors: [
      "Vite, un exorciseur, le démon est en lui !",
      "L'exorciseur du couvent saura chasser ce diable !",
      "Sangdieu, qu'on aille quérir l'exorciseur sur l'heure !",
    ],
    halfPlusWhoDistractors: [
      "Qu'on lui jette de l'eau bénite !",
      "Faisons quérir le curé sans tarder !",
      "Apportez le grimoire de Montmirail !",
    ],
  },

  // "C'est un félon qui puir la merdasse !"
  "v2-q13": {
    fragmentDistractors: [
      "Ce maraud puir la merdasse à dix toises !",
      "Le bouseux puir la merdasse comme un porc en mai !",
      "Sangdieu, il puir la merdasse plus que tout le château !",
    ],
    halfPlusWhoDistractors: [
      "trahit son seigneur !",
      "ment à son aïeul !",
      "piss dans les douves !",
    ],
  },

  // "Ils ont défenestré Derrick, maman !"
  "v2-q15": {
    fragmentDistractors: [
      "Maman, ils ont cassé Derrick avec leur épée !",
      "Le monsieur en cape a tapé sur Derrick, maman !",
      "Ils ont jeté Derrick par la fenêtre, maman, j'ai vu !",
    ],
    halfPlusWhoDistractors: [
      "viens vite !",
      "ils sont fous !",
      "j'ai peur !",
    ],
  },

  // "Je vous préviens, je vais appeler mon excellent ami le préfet Sylvain Wilbo, et y en a qui vont twister !"
  "v2-q22": {
    fragmentDistractors: [
      "Je connais le préfet Sylvain Wilbo, et y en a qui vont twister, je vous le dis !",
      "Vous allez twister, mon vieux, je connais des gens haut placés, hein !",
      "Avec un coup de fil au préfet, vous allez twister, ah ça oui !",
    ],
    halfPlusWhoDistractors: [
      "ministre Pasqua, et vous allez voir ce que vous allez voir !",
      "directeur de cabinet, et là, ça va saigner, monsieur !",
      "député Dupont-Moreau, et ça va vous coûter cher, hein !",
    ],
  },

  // "Y'en a qui vont twister !"
  "v2-q23": {
    fragmentDistractors: [
      "Vous allez tous twister, j'vous l'dis !",
      "Et y'en a un qui va twister, et pas qu'un peu !",
      "Au tribunal, ils vont twister, faites-moi confiance !",
    ],
    halfPlusWhoDistractors: [
      "drôlement déguster !",
      "passer un mauvais quart d'heure !",
      "morfler grave !",
    ],
  },

  // "En chariotte et silence !"
  "v2-q24": {
    fragmentDistractors: [
      "Tous en chariotte, mortecouille, et plus vite !",
      "Sus en chariotte, fripouille, l'heure presse !",
      "Allons, en chariotte, par les couloirs du temps !",
    ],
    halfPlusWhoDistractors: [
      "et au galop, fripouille !",
      "messire veut partir !",
      "à l'instant, manants !",
    ],
  },

  // "Gilbert... DÉROULE !"
  "v2-q28": {
    fragmentDistractors: [
      "Allez Gilbert, DÉROULE bordel !",
      "Mais qu'est-ce que tu fous ? DÉROULE, Gilbert !",
      "DÉROULE, je te dis, on n'a pas toute la journée !",
    ],
    halfPlusWhoDistractors: [
      "le tapis !",
      "tu attends quoi ?",
      "qu'est-ce que tu fous ?",
    ],
  },

  // TODO authoring: v2-q31 "Mortecouille !" — single-word juron. Fake
  // fragment lines work (Mortecouille appears in multiple plausible
  // Godefroy lines), but halfPlusWho would force unnatural extensions
  // ("Mortecouille mes os !" reads as scripted padding). Skip the entry
  // entirely; corpus-distractor fallback acceptable here since the word
  // also appears in v3-q24 and helps disambiguation drop slightly.

  // "Messire, messire ! J'ai trouvé le remède contre le pourrissement... LA PÂTE À DENT !"
  "v2-q39": {
    fragmentDistractors: [
      "Messire ! La PÂTE À DENT chasse le pourrissement, c'est miracle !",
      "Avec la PÂTE À DENT, plus de gencives qui saignent, messire !",
      "Regardez, messire, mes dents brillent grâce à la PÂTE À DENT !",
    ],
    halfPlusWhoDistractors: [
      "le mal de dent... LA POUDRE BLANCHE QUI MOUSSE !",
      "la mauvaise haleine... LE BÂTON À FROTTER !",
      "les dents pourries... LA POMMADE MAGIQUE !",
    ],
  },

  // "Mais dehors, les romanos !"
  "v2-q44": {
    fragmentDistractors: [
      "Allez ouste, les romanos, foutez le camp d'ici !",
      "Mais c'est plein de romanos chez moi, c'est pas possible !",
      "Pas de romanos dans mon hôtel, je suis désolé !",
    ],
    halfPlusWhoDistractors: [
      "j'en ai marre, moi !",
      "ça suffit comme ça !",
      "et plus vite que ça !",
    ],
  },

  // "Tu es amichée comme une belle pomme, la belle Ginette."
  "v2-q49": {
    fragmentDistractors: [
      "Hé hé, la Ginette, t'es amichée comme une jouvencelle !",
      "Quelle belle amichée tu fais, ma douce Ginette !",
      "Amichée comme une châtelaine, par mon aïeul, t'es bonne !",
    ],
    halfPlusWhoDistractors: [
      "viens danser, gueuse !",
      "approche, ma fillotte !",
      "je veux te peloter !",
    ],
  },

  // "Allons en chariotte de feu, par les couloirs du temps !"
  "v2-q50": {
    fragmentDistractors: [
      "Sus à la chariotte de feu, le temps nous attend !",
      "À la chariotte, fripouille, par les couloirs des âges !",
      "Mortecouille, en chariotte ! Le grimoire nous appelle !",
    ],
    halfPlusWhoDistractors: [
      "vite vers le château de mes ancêtres !",
      "filons rejoindre Frénégonde !",
      "que le grimoire nous guide !",
    ],
  },

  // "Mon descendant est devenu un beuf !"
  "v2-q52": {
    fragmentDistractors: [
      "Quel beuf que ce Jacquart, mortecouille !",
      "Ce gros beuf de Jacquart déshonore mon sang !",
      "Le beuf braille comme à l'étable, sangdieu !",
    ],
    halfPlusWhoDistractors: [
      "changé en gros porc !",
      "réduit à brailler !",
      "transformé en marchand !",
    ],
  },

  // TODO authoring: v2-q53 "Ouïche !" — single-word cri de Jacquouille.
  // firstHalf "Ouïche", ending "!". Same pattern as Mortecouille — no
  // plausible fan-out of 3 endings. Skip.

  // "Le grimoire ! Le grimoire de Montmirail !"
  "v2-q54": {
    fragmentDistractors: [
      "Le grimoire de Montmirail nous sauvera tous, mortecouille !",
      "Apportez-moi le grimoire de Montmirail, sur l'heure !",
      "Sangdieu, le grimoire de Montmirail est entre leurs mains !",
    ],
    halfPlusWhoDistractors: [
      "Le livre de mon aïeul !",
      "Le manuscrit de l'enchanteur !",
      "Mon trésor de famille !",
    ],
  },

  // "Sus aux Anglois !"
  "v2-q55": {
    fragmentDistractors: [
      "Aux armes ! Sus aux Anglois sur l'heure !",
      "Mortecouille, taillons en pièces ces Anglois !",
      "À cheval, mes hommes, sus aux Anglois jusqu'à la mer !",
    ],
    halfPlusWhoDistractors: [
      ", en avant !",
      ", sangdieu !",
      ", mes preux !",
    ],
  },

  // TODO authoring: v2-q56 "Saperlipopette !" — single-word juron. Same
  // pattern. Skip; corpus fallback OK for halfPlusWho.

  // "Il faut que ça cesse, ce ramdam !"
  "v2-q58": {
    fragmentDistractors: [
      "Mais quel ramdam dans mon château, c'est un scandale !",
      "Ce ramdam permanent, ça ne peut plus durer, vous m'entendez !",
      "Y'en a marre du ramdam, je vais appeler la maréchaussée !",
    ],
    halfPlusWhoDistractors: [
      "ce vacarme insupportable !",
      "ce raffut de tous les diables !",
      "ce désordre permanent !",
    ],
  },

  // "Quelle ribambelle de cuistres !"
  "v2-q59": {
    fragmentDistractors: [
      "Tous des cuistres, sangdieu, quelle infamie !",
      "Mortecouille, ces cuistres ne savent même pas saluer !",
      "Une bande de cuistres, voilà ce que sont devenus mes vassaux !",
    ],
    halfPlusWhoDistractors: [
      "de gueux malappris !",
      "de bouseux insolents !",
      "de manants éhontés !",
    ],
  },

  // "Mortebleu, ils ont tout chamboulé !"
  "v2-q60": {
    fragmentDistractors: [
      "Mortebleu ! Mon château méconnaissable !",
      "Mortebleu, qui a chamboulé ma cour intérieure ?",
      "Mortebleu, par mon aïeul, tout est sens dessus dessous !",
    ],
    halfPlusWhoDistractors: [
      "où sont mes tapisseries ?",
      "que devient mon donjon ?",
      "mon château est défiguré !",
    ],
  },

  // ─── LA RÉVOLUTION ──────────────────────────────────────────────

  // "Que trépasse si je faiblis !"
  "v3-q01": {
    fragmentDistractors: [
      "Plutôt trépasser que de céder un pouce de Montmirail !",
      "Que je trépasse, sangdieu, plutôt que m'agenouiller !",
      "Je préfère trépasser sur le champ d'honneur !",
    ],
    halfPlusWhoDistractors: [
      "je tienne mon serment !",
      "je trahisse mon sang !",
      "Frénégonde m'oublie !",
    ],
  },

  // "C'est grande menterie !"
  "v3-q03": {
    fragmentDistractors: [
      "Quelle menterie, ce manant ose défier son seigneur !",
      "Sangdieu, jamais menterie pareille n'a souillé mes oreilles !",
      "Voilà bien menterie de bouffon, par mon aïeul !",
    ],
    halfPlusWhoDistractors: [
      "menterie de manant !",
      "fourberie de gueux !",
      "vilenie sans nom !",
    ],
  },

  // TODO authoring: v3-q05 "Diiiiingueu !" — étirement vocal. Single
  // syllable stretched. firstHalf "Diiiiingueu" ending "!". Skip.

  // "Jour ! ... Nuit !"
  "v3-q06": {
    fragmentDistractors: [
      "Jour ! ... Pas Jour ! Diablerie !",
      "Hé ! Jour ! Et hop, plus jour, messire !",
      "Jour ! Magie ! La fée électricité, messire !",
    ],
    halfPlusWhoDistractors: [
      "Plus rien !",
      "Et hop !",
      "Magie !",
    ],
  },

  // "Il n'y a point Jour/Nuit, c'est nul !"
  "v3-q08": {
    fragmentDistractors: [
      "Sans Jour/Nuit, on est dans la merdasse !",
      "Pas de Jour/Nuit ! Comment vit-on dans ce siècle ?",
      "Quelle infamie, plus de Jour/Nuit chez le seigneur !",
    ],
    halfPlusWhoDistractors: [
      "tout est sombre, ça pue !",
      "messire, j'aime point ça !",
      "il faut la fée électricité !",
    ],
  },

  // "Je ne suis point une couille !"
  "v3-q15": {
    fragmentDistractors: [
      "Couille moi-même ! Je suis Jacquouille tout entier !",
      "Pas de couille, mortecouille, je suis citoyen !",
      "Sache, manant, que je ne suis point couille !",
    ],
    halfPlusWhoDistractors: [
      "un homme, mortecouille !",
      "une fripouille honnête !",
      "un citoyen libre !",
    ],
  },

  // "Je ne suis plus un serf ! Je suis libre ! Vive la Révolution !"
  "v3-q16": {
    fragmentDistractors: [
      "Plus de serf, plus de seigneur ! Vive la Révolution !",
      "Je n'suis plus serf, mortecouille, je suis citoyen !",
      "Adieu la condition de serf ! La liberté, mes amis !",
    ],
    halfPlusWhoDistractors: [
      "Plus de seigneur ! Plus de corvée !",
      "Fini les coups de bâton ! Vive la liberté !",
      "Plus jamais à genoux ! Mortecouille !",
    ],
  },

  // "Tiens, voilà du boudin !"
  "v3-q17": {
    fragmentDistractors: [
      "Du boudin ! Du boudin pour les braves !",
      "Voilà du boudin et du saucisson, citoyens !",
      "Hé hé ! Le boudin chaud du soldat, messire !",
    ],
    halfPlusWhoDistractors: [
      "à manger pour tous !",
      "des saucisses chaudes !",
      "du fromage au lard !",
    ],
  },

  // "Citoyen Jacquouille, citoyen !"
  "v3-q19": {
    fragmentDistractors: [
      "Citoyen ! Plus de messire ! Citoyen Jacquouille !",
      "Appelez-moi citoyen, mortecouille, je l'ai mérité !",
      "Citoyen Jacquouille la Fripouille, à votre service !",
    ],
    halfPlusWhoDistractors: [
      "plus messire, ah non !",
      "comme tout le monde !",
      "et fier de l'être !",
    ],
  },

  // "À la lanterne, les aristos !"
  "v3-q20": {
    fragmentDistractors: [
      "Pendons les aristos haut et court, citoyens !",
      "Plus d'aristos, plus de seigneurs, vive la République !",
      "Les aristos à la guillotine, fripouilles !",
    ],
    halfPlusWhoDistractors: [
      "plus de seigneurs !",
      "vive la République !",
      "qu'on les pende !",
    ],
  },

  // TODO authoring: v3-q21 "Que mort s'ensuive !" — firstHalf is
  // "Que mort s'ensuive" with the "!" being the ending. Same single-
  // exclamation pattern as Mortecouille; can't author 3 plausible
  // continuations beyond punctuation. Skip.

  // TODO authoring: v3-q23 "Bordel de merdasse !" — same single-exclamation
  // pattern. Skip; corpus fallback OK.

  // "Liberté, égalité, fraternité, mortecouille !"
  "v3-q24": {
    fragmentDistractors: [
      "Vive la République, mortecouille, et qu'on m'apporte du vin !",
      "Mortecouille, plus jamais de seigneur sur mon dos !",
      "À bas l'ancien régime, mortecouille, vive Robespierre !",
    ],
    halfPlusWhoDistractors: [
      "et bourse pleine, citoyens !",
      "vive la chose, par mon aïeul !",
      "et pâte à dent pour tous !",
    ],
  },

  // "Pousse-toi de là, manant !"
  "v3-q25": {
    fragmentDistractors: [
      "Hors de mon chemin, manant, ou je dégaine !",
      "Manant, à genoux devant le comte de Montmirail !",
      "Sangdieu, ce manant ose me barrer le passage !",
    ],
    halfPlusWhoDistractors: [
      "vermine !",
      "fripouille !",
      "vilain !",
    ],
  },

  // TODO authoring: v3-q26 "Crénom !" — single-word juron. firstHalf
  // "Crénom", ending "!". Same single-word pattern as Mortecouille,
  // Saperlipopette, Ouïche. Skip.
};
