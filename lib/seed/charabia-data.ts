/**
 * Le Charabia — vocabulary game.
 *
 * The trilogy is full of two kinds of "charabia" (gibberish-sounding)
 * words that are gold for vocabulary learning:
 *
 *   1. **Invented words** — chariotte, merdasse, gourdasse, foldingue,
 *      Mortecouille, glairer, twister, ripaille, réussissement, menterie,
 *      pesteux, binz, juvamine, etc. Most don't exist in any French
 *      dictionary, or have a very different meaning when they do — the
 *      films coined them. Learning what they MEAN in context is what
 *      makes the trilogy quotable.
 *
 *   2. **Genuine medieval words** that have fallen out of modern usage
 *      — maraud, ribaud, manant, bailli, sarrasin, jonc, aïeul, serf,
 *      vilain, messire. These are real archaic French. Knowing them is
 *      half the comedy of the trilogy's clash-of-eras gag.
 *
 * The exercise: show one of these words from an iconic quote and ask
 * "what does this word mean here?". Player picks from 4 plausible
 * definitions, only one of which is right.
 *
 * This works *natively* with the corpus — unlike Fragment, which
 * needed authored fake quotes to compete, Charabia just needs authored
 * fake DEFINITIONS. The space of "what could this word mean?" is much
 * easier to populate plausibly than "what other quote contains this
 * word?".
 *
 * Data shape
 * ──────────
 * Keyed by the **word** itself (lowercased, accents normalised). The
 * engine matches the iconic word from a quote against this map. If the
 * quote's iconic word is not in the map, the slot falls back to ExCloze.
 *
 * Each entry has:
 *   - real: the actual definition / meaning in the films' context
 *   - fakes: 3 plausible-but-wrong definitions in the same shape/length
 *
 * Authoring rules
 * ───────────────
 *   1. Definitions are CONCISE — ~10-25 words. Long definitions tip the
 *      player to the answer because the right one tends to be the most
 *      detailed.
 *   2. All 4 options should be roughly the same length and same
 *      grammatical shape (noun phrase, verbal phrase, etc.).
 *   3. Fake definitions should be *plausible to a non-fan* — someone
 *      who doesn't know the films should genuinely be guessing.
 *   4. Period flavour for medieval words (cite era, social class, etc.),
 *      camp/comic flavour for invented words (lean into the films'
 *      tone — "façon de Jacquouille de…", "juron de chevalier que…").
 *   5. The real definition can be a touch *funnier* than the fakes if
 *      it ties to the film moment, but never use modern slang in fakes
 *      (same rule as plausible-fakes — no anachronistic mash-ups).
 */

export interface CharabiaEntry {
  /** The word being defined, in original casing as it appears in the corpus. */
  word: string;
  /**
   * The correct definition, ~10-25 words. Concise. Should describe what
   * the word means in the films' context, not just a dictionary gloss.
   */
  real: string;
  /**
   * 3 fake-but-plausible alternative definitions. Same length range and
   * grammatical shape as `real`. Player order is shuffled at render.
   */
  fakes: string[];
}

/**
 * Map from normalized word → entry. Use `normalizeCharabiaKey()` to
 * look up a word from corpus content (handles case + accents).
 *
 * Coverage strategy: every iconic quote whose `clozeData[id].blanks[0].answer`
 * is a charabia word should resolve to a Charabia exercise at slot 3
 * (see `app/session/SessionRunner.tsx`). Quotes without charabia words
 * fall back to a Cloze slot, so partial coverage is acceptable.
 *
 * The validator (scripts/validate-charabia-data.mjs) reports which iconic
 * words still need entries — used to grow coverage incrementally.
 */
export const charabiaData: Record<string, CharabiaEntry> = {
  // "Tu es amichée comme une belle pomme, la belle Ginette." — v2-q49
  amichee: {
    word: "amichée",
    real: "Bien parée, joliment habillée — terme médiéval pour louer la mise élégante d'une dame.",
    fakes: [
      "Couverte de bijoux clinquants, surtout par une roturière qui veut se faire passer pour noble.",
      "Saoule au point de tituber, surtout après un trop-plein de vin de messe.",
      "Touchée par la grâce divine, en parlant d'une jeune fille promise au couvent.",
    ],
  },

  // "Sus aux Anglois !" — v2-q55
  anglois: {
    word: "Anglois",
    real: "Forme médiévale d'« Anglais », prononciation d'avant la réforme orthographique de 1835.",
    fakes: [
      "Habitants des Marches anglo-normandes restés fidèles au roi de France après 1453.",
      "Mercenaires d'origine saxonne engagés par les seigneurs francs au XIIe siècle.",
      "Petit peuple celtique vivant aux confins de la Bretagne et du pays de Galles.",
    ],
  },

  // "Je suis ton aïeul." — v1-q03 / "Par mon aïeul, c'est diablerie !" — v1-q56
  aieul: {
    word: "aïeul",
    real: "Ancêtre direct en ligne masculine — généralement le grand-père ou un ascendant plus lointain.",
    fakes: [
      "Frère cadet du roi tenu d'assister aux conseils sans avoir voix au chapitre.",
      "Homme de très grand âge dans une communauté villageoise, respecté pour sa sagesse.",
      "Premier-né d'une fratrie noble, héritier présomptif des terres et titres familiaux.",
    ],
  },

  // "Je m'en vais te bouter aux enfers, démon !" — v1-q55
  bouter: {
    word: "bouter",
    real: "Chasser, repousser, jeter dehors avec force — verbe médiéval, célèbre dans « bouter l'Anglais hors de France ».",
    fakes: [
      "Mettre le feu à un bâtiment ennemi durant un siège ou une opération de razzia.",
      "Ferrer un cheval avant un long voyage ou une bataille rangée.",
      "Frapper du pied droit lors d'un duel à l'épée, technique propre aux écuyers.",
    ],
  },

  // "Mon descendant est devenu un beuf !" — v2-q52
  beuf: {
    word: "beuf",
    real: "Déformation médiévale de « bœuf » — utilisée comme insulte pour qualifier un homme lourdaud et stupide.",
    fakes: [
      "Marchand qui vend de la viande de mauvaise qualité aux paysans des marchés ruraux.",
      "Soldat de pied porté sur la boisson et incapable de tenir son rang en bataille.",
      "Cri de ralliement des bouchers parisiens lors des révoltes corporatives du XIVe siècle.",
    ],
  },

  // "Qu'est-ce que c'est qu'ce binz !" — v1-q09
  binz: {
    word: "binz",
    real: "Désordre indescriptible, bazar — argot moderne que Jacquart utilise face au chaos qu'il découvre.",
    fakes: [
      "Réunion mondaine où l'on sert beaucoup de champagne et peu de petits fours.",
      "Document administratif tamponné qui certifie la propriété d'un bien immobilier.",
      "Petit chien de race ratière, populaire dans la bourgeoisie provinciale du XIXe siècle.",
    ],
  },

  // "Tiens, voilà du boudin !" — v3-q17
  boudin: {
    word: "boudin",
    real: "Charcuterie cuite à base de sang de porc — ici référence au célèbre chant de marche de la Légion étrangère.",
    fakes: [
      "Long rouleau d'étoffe qu'on glissait sous les portes pour bloquer les courants d'air.",
      "Coussin allongé que les dames de la cour plaçaient sous leurs reins pour se tenir droites.",
      "Chant paillard que les soldats entonnaient avant de partir pour les croisades.",
    ],
  },

  // "Crénom !" — v3-q26
  crenom: {
    word: "Crénom",
    real: "Juron familier suranné, contraction euphémique de « sacré nom (de Dieu) » pour éviter le blasphème.",
    fakes: [
      "Salut respectueux que les écuyers adressaient à leur seigneur en arrivant à la table du soir.",
      "Insulte courte employée envers un serviteur jugé trop lent à exécuter les ordres.",
      "Petit cri d'admiration utilisé par les dames de la cour devant un beau chevalier.",
    ],
  },

  // "Elle peut transformer une armée en vomi de crapaud." — v1-q36
  crapaud: {
    word: "crapaud",
    real: "Batracien à peau verruqueuse, longtemps associé à la sorcellerie — ingrédient classique des potions maléfiques.",
    fakes: [
      "Petit cheval breton trapu et résistant, monture habituelle des hommes d'armes du nord.",
      "Soldat fantassin lourdement équipé et chargé de protéger les flancs d'une colonne.",
      "Vilain trapu et bossu, type de personnage récurrent dans les fabliaux du Moyen Âge.",
    ],
  },

  // "Quelle ribambelle de cuistres !" — v2-q59
  cuistres: {
    word: "cuistres",
    real: "Pédants grossiers — hommes qui étalent un savoir mal digéré avec une morgue déplaisante.",
    fakes: [
      "Marmitons d'un château chargés de remuer les sauces et de plumer les volailles.",
      "Moines mendiants qui parcouraient les campagnes en quémandant l'hospitalité aux paysans.",
      "Marchands ambulants vendant des objets de pacotille sur les foires de province.",
    ],
  },

  // "Par mon aïeul, c'est diablerie !" — v1-q56
  diablerie: {
    word: "diablerie",
    real: "Œuvre du diable, sortilège — utilisé par Godefroy pour désigner toute manifestation moderne incompréhensible.",
    fakes: [
      "Représentation théâtrale médiévale où des comédiens masqués mimaient les tourments des damnés.",
      "Petite fête villageoise dansée la veille de la Saint-Jean autour d'un grand feu.",
      "Confrérie secrète d'alchimistes qui prétendaient transformer le plomb en or au prix de leur âme.",
    ],
  },

  // "Diiiiingueu !" — v3-q05
  diiiiingueu: {
    word: "Diiiiingueu",
    real: "Étirement vocal du mot « dingue » — exclamation d'émerveillement de Jacquouille devant les nouveautés du monde.",
    fakes: [
      "Cri de bataille étiré que les chevaliers poussaient avant la charge à cheval.",
      "Onomatopée qui imite le son d'une cloche d'église résonnant au loin sur la campagne.",
      "Juron médiéval employé par les serfs pour maudire un seigneur trop dur à la tâche.",
    ],
  },

  // "Père, vous aviez juré pour mes épousailles de ne point roter au dîner." — v1-q27
  epousailles: {
    word: "épousailles",
    real: "Cérémonie de mariage et noces qui s'ensuivent — terme solennel employé pour le grand jour d'une fille noble.",
    fakes: [
      "Promesse formelle de fidélité prêtée par les vassaux à leur suzerain au début de chaque règne.",
      "Période de fiançailles durant laquelle les futurs époux devaient vivre séparés des fêtes.",
      "Don de terre que le père de la mariée octroyait à sa fille en plus de la dot officielle.",
    ],
  },

  // "Il est possédé ! Appelons un exorciseur !" — v2-q11
  exorciseur: {
    word: "exorciseur",
    real: "Déformation populaire d'« exorciste » — homme d'Église chargé de chasser les démons d'un possédé.",
    fakes: [
      "Apothicaire spécialisé dans les remèdes contre les fièvres tierces et les fluxions de poitrine.",
      "Officier royal chargé d'expulser les hérétiques hors des frontières du royaume.",
      "Forgeron capable de bénir les armes pour les rendre redoutables aux créatures maléfiques.",
    ],
  },

  // "Ma fillotte ! Que fait ton mari cul nu devant cette femme, elle lui frotte le fessard !" — v1-q29
  fessard: {
    word: "fessard",
    real: "Postérieur, derrière — terme argotique vieilli, plus expressif que pudique, courant chez les francs-parleurs.",
    fakes: [
      "Homme jugé peu courageux qui prend toujours la fuite à la première escarmouche.",
      "Coup de plat d'épée donné à un fanfaron pour l'humilier sans le blesser sérieusement.",
      "Petit tabouret bas sur lequel les dames s'asseyaient pour broder à la lumière du foyer.",
    ],
  },

  // "Fieffé menteur !" — v1-q48
  fieffe: {
    word: "Fieffé",
    real: "Achevé, complet, parfait dans son défaut — sens péjoratif intensif, comme dans « fieffé coquin ».",
    fakes: [
      "Vassal pourvu d'un fief par son seigneur en échange d'un service militaire à l'année.",
      "Homme dont la famille est titrée depuis si longtemps qu'on en a oublié l'origine.",
      "Soldat soldé par un capitaine plutôt que par le roi, donc considéré comme peu fiable.",
    ],
  },

  // "Je ne suis point malade ni foldingue !" — v1-q12
  foldingue: {
    word: "foldingue",
    real: "Fou, dérangé d'esprit — mot familier moderne, contraction expressive de « fou » et « dingue ».",
    fakes: [
      "Homme atteint d'une fièvre quarte qui le fait délirer plusieurs jours d'affilée.",
      "Bouffon de cour engagé pour faire rire le seigneur durant les longs hivers de château.",
      "Pèlerin qui marche depuis si longtemps qu'il perd la tête sur les chemins de Compostelle.",
    ],
  },

  // "Je suis Jacquouille la Fripouille." — v1-q02 / "Allez, cours devant, la Fripouille !" — v1-q14
  fripouille: {
    word: "Fripouille",
    real: "Coquin, canaille sans scrupule — qualificatif affectueusement insultant que Jacquouille s'attribue lui-même.",
    fakes: [
      "Petit pickpocket des foires médiévales, spécialisé dans le vol de bourses bien garnies.",
      "Vêtement élimé porté par les valets de ferme et reprisé jusqu'à ne plus tenir ensemble.",
      "Soupe de restes que les paysans préparaient avec ce qui restait après le passage du seigneur.",
    ],
  },

  // "Arrêtez votre chariotte ! Messire veut glairer !" — v2-q02
  glairer: {
    word: "glairer",
    real: "Uriner — argot médiéval-paysan particulièrement cru, employé par Jacquouille pour annoncer un besoin urgent.",
    fakes: [
      "Cracher au sol par mépris devant un homme qu'on juge indigne de sa propre salive.",
      "Préparer un blanc d'œuf battu pour dorer une pâtisserie ou clarifier un consommé.",
      "Glisser sur une plaque de verglas, action courante sur les pavés humides des cités médiévales.",
    ],
  },

  // "Jacquouille ! Passe-moi la gourdasse, j'ai grand soif !" — v1-q05
  gourdasse: {
    word: "gourdasse",
    real: "Grosse gourde de voyage — augmentatif populaire-affectueux pour désigner la gourde d'un chevalier en route.",
    fakes: [
      "Femme niaise et lente d'esprit, parente affectueuse de l'insulte « grande gourde ».",
      "Sacoche de cuir épais que les marchands portaient en bandoulière sur les routes.",
      "Variété de courge à long col qu'on évidait pour transporter de l'eau ou du vin.",
    ],
  },

  // "Sire, j'ai grand-faim et grand-soif !" — v1-q57
  "grand-faim": {
    word: "grand-faim",
    real: "Forme médiévale soudée signifiant « grande faim » — tournure archaïque marquant l'urgence du besoin.",
    fakes: [
      "Période de disette annuelle qui frappait les campagnes juste avant la moisson de juillet.",
      "Festin obligatoire offert par le seigneur à ses vassaux le jour de la Saint-Martin.",
      "Surnom donné à un glouton notoire dans une compagnie de soldats ou un équipage de moines.",
    ],
  },

  // "Quelle infamie ! Où sont passées la nature et les forêts ?" — v1-q33
  infamie: {
    word: "infamie",
    real: "Déshonneur public, ignominie — terme noble et solennel pour qualifier un acte ou un état indigne.",
    fakes: [
      "Sentence prononcée par un tribunal seigneurial qui privait un coupable de tous ses droits civils.",
      "Maladie de peau honteuse contractée dans les bordels et stigmatisée par l'Église médiévale.",
      "Tatouage marqué au fer rouge sur l'épaule des criminels condamnés mais non exécutés.",
    ],
  },

  // "Et on lui pèlera le jonc comme au bailli du Limousin !" — v1-q07
  jonc: {
    word: "jonc",
    real: "Plante des marais à tige longue et souple — ici dans une expression imagée évoquant un supplice ancien.",
    fakes: [
      "Anneau de fer porté au doigt par les bourreaux en exercice durant l'Ancien Régime.",
      "Bâton de berger surmonté d'un crochet, utilisé pour ramener les brebis égarées.",
      "Branche de noisetier coupée fraîche, employée pour fouetter les écoliers indisciplinés.",
    ],
  },

  // "T'es un laideron, mais t'es bien bonne !" — v1-q18
  laideron: {
    word: "laideron",
    real: "Femme jugée laide, dans une formulation péjorative et populaire — terme cru et sans ménagement.",
    fakes: [
      "Personnage de farce médiévale qui prend systématiquement des coups de bâton sur scène.",
      "Tissu grossier de laine brute dont on faisait les habits des servantes et des bergères.",
      "Petite poupée de chiffon qu'on offrait aux fillettes pauvres lors de la fête des Rois.",
    ],
  },

  // "Pousse-toi de là, manant !" — v3-q25
  manant: {
    word: "manant",
    real: "Paysan roturier, vilain attaché à une terre — terme employé avec mépris par un noble envers le petit peuple.",
    fakes: [
      "Mendiant errant qui dormait sous les porches des églises faute de toit fixe.",
      "Petit propriétaire terrien affranchi de la corvée mais soumis à l'impôt seigneurial.",
      "Compagnon de route engagé pour porter les bagages d'un voyageur jusqu'au prochain bourg.",
    ],
  },

  // "Halte-là, manants !" — v1-q54 (plural alias keyed under same definition)
  manants: {
    word: "manants",
    real: "Paysans roturiers, vilains attachés à une terre — terme employé avec mépris par un noble envers le petit peuple.",
    fakes: [
      "Mendiants errants qui dormaient sous les porches des églises faute de toit fixe.",
      "Petits propriétaires terriens affranchis de la corvée mais soumis à l'impôt seigneurial.",
      "Compagnons de route engagés pour porter les bagages d'un voyageur jusqu'au prochain bourg.",
    ],
  },

  // "Silence, maraud ! Je parlemente." — v1-q13
  maraud: {
    word: "maraud",
    real: "Vaurien, individu sans aveu et de basse extraction — insulte de chevalier méprisante mais sans grossièreté.",
    fakes: [
      "Apprenti que son maître renvoyait pour cause de paresse ou de menus larcins répétés.",
      "Soldat déserteur qui survit en pillant les fermes isolées loin des grands chemins.",
      "Bouffon de bas étage qui amuse la foule sur les places de marché contre quelques deniers.",
    ],
  },

  // "Je ne suis pas une mule, mille quenouilles !" — v1-q24
  quenouilles: {
    word: "quenouilles",
    real: "Bâtons sur lesquels on enroulait la laine à filer — ici dans un juron fantaisiste « mille quenouilles ! ».",
    fakes: [
      "Lances courtes utilisées par les archers gascons lors des escarmouches de cavalerie légère.",
      "Petites bougies de suif allumées dans les chapelles pour les prières aux saints protecteurs.",
      "Pieds de table en bois tourné, fabriqués en série dans les ateliers du Limousin.",
    ],
  },

  // "Oh, le fillot ! Il a été changé en boule de merdasse !" — v2-q04 / "Bordel de merdasse !" — v3-q23
  merdasse: {
    word: "merdasse",
    real: "Augmentatif vulgaire-comique de « merde » — invention savoureuse qui amplifie le juron en lui donnant du corps.",
    fakes: [
      "Boue épaisse mêlée de fumier qui s'accumulait dans les rues des villes médiévales.",
      "Insulte adressée à un soldat qui s'enfuit du champ de bataille avant la fin du combat.",
      "Plat infâme que les cuisiniers servaient aux serviteurs après avoir nourri les seigneurs.",
    ],
  },

  // "C'est grande menterie !" — v3-q03
  menterie: {
    word: "menterie",
    real: "Mensonge — forme ancienne et littéraire de « mensonge », encore en usage dans les campagnes au XIXe siècle.",
    fakes: [
      "Petit conte oral que les bonnes racontaient aux enfants pour les faire dormir le soir.",
      "Promesse de mariage non tenue par un jeune homme volage envers une fille du village.",
      "Discours fleuri prononcé par un avocat devant un tribunal pour défendre un client coupable.",
    ],
  },

  // "Mais monsieur Ouille, pas avec votre poncho !" — v1-q31
  "monsieur ouille": {
    word: "monsieur Ouille",
    real: "Surnom maladroit que Béatrice donne à Jacquouille — elle confond son prénom avec le cri de douleur « Ouille ! ».",
    fakes: [
      "Personnage de comédie italienne adapté en France et joué par les comédiens ambulants au XVIIIe siècle.",
      "Sobriquet d'un médecin de campagne réputé pour la brutalité de ses extractions dentaires.",
      "Titre honorifique attribué aux tabellions chargés de rédiger les contrats de mariage en Picardie.",
    ],
  },

  // Already canonical seed entry. "Mortecouille !" — v2-q31
  mortecouille: {
    word: "Mortecouille",
    real: "Juron archaïque euphémique formé sur « mort de Dieu » — exclamation de surprise ou de colère utilisée par Godefroy.",
    fakes: [
      "Saucisse fumée et épicée que les chevaliers consommaient avant les longues chevauchées.",
      "Insulte adressée à un homme jugé impuissant ou peu courageux au combat.",
      "Maladie des poules ramenée par les sarrasins lors des croisades en Terre sainte.",
    ],
  },

  // "Mortebleu, ils ont tout chamboulé !" — v2-q60
  mortebleu: {
    word: "Mortebleu",
    real: "Juron classique du XVIIe siècle, euphémisme pour « mort de Dieu » — registre noble et littéraire.",
    fakes: [
      "Teinture précieuse extraite d'un coquillage méditerranéen et réservée aux étoffes royales.",
      "Insulte que les mousquetaires lançaient avant de croiser le fer sur le pré aux duels.",
      "Maladie des chevaux qui se manifestait par des taches sombres sur les flancs et la croupe.",
    ],
  },

  // "Ouïche !" — v2-q53
  ouiche: {
    word: "Ouïche",
    real: "Petit cri-juron caractéristique de Jacquouille — exclamation brève marquant la surprise ou un coup reçu.",
    fakes: [
      "Salutation paysanne qu'on adressait à un compagnon rencontré sur les chemins de campagne.",
      "Onomatopée employée pour faire avancer un attelage de bœufs un peu rétif.",
      "Mot d'ordre des compagnons charpentiers pour signaler la fin d'une journée de travail.",
    ],
  },

  // "J'ai vu un enchanteur ce tantôt... tu allais mourir comme un pesteux." — v1-q23
  pesteux: {
    word: "pesteux",
    real: "Personne atteinte de la peste — adjectif et substantif médiéval employé pour désigner un pestiféré.",
    fakes: [
      "Marchand soupçonné de tricherie dans le poids de ses sacs de grain ou de farine.",
      "Vieillard acariâtre qui passe son temps à se plaindre du temps et du voisinage.",
      "Soldat affublé d'une cuirasse rouillée qui répand une odeur de vieille ferraille humide.",
    ],
  },

  // "Quelle jouissance de se retrouver avec corps de pucelle !" — v1-q40
  pucelle: {
    word: "pucelle",
    real: "Jeune fille vierge — terme médiéval noble, immortalisé par « la Pucelle d'Orléans » Jeanne d'Arc.",
    fakes: [
      "Petite servante affectée au service personnel d'une dame de haut rang dans un château.",
      "Jeune religieuse en période de noviciat qui n'a pas encore prononcé ses vœux définitifs.",
      "Fille aînée d'une famille noble destinée à hériter du domaine en l'absence de fils.",
    ],
  },

  // "C'est un félon qui puir la merdasse !" — v2-q13
  puir: {
    word: "puir",
    real: "Forme ancienne du verbe « puer » — sentir très mauvais, exhaler une odeur fétide.",
    fakes: [
      "Verbe médiéval signifiant trahir son seigneur en passant à l'ennemi durant un siège.",
      "Action de cracher au visage d'un adversaire, geste d'humiliation pratiqué entre soldats.",
      "Forme dialectale du verbe « pourrir », appliquée aux fruits abandonnés trop longtemps.",
    ],
  },

  // "Il faut que ça cesse, ce ramdam !" — v2-q58
  ramdam: {
    word: "ramdam",
    real: "Vacarme, tapage assourdissant — argot moderne d'origine arabe (« ramadan »), employé par Jacquart pour le bruit.",
    fakes: [
      "Marchandage bruyant pratiqué sur les marchés du Levant, ramené par les croisés en France.",
      "Petit tambour à main utilisé par les ménestrels pour rythmer les chansons de geste.",
      "Réunion clandestine de paysans révoltés qui se tenait à la nuit tombée dans les granges.",
    ],
  },

  // "Mais tu es mon fiot, je suis fière de ton réussissement !" — v1-q41
  reussissement: {
    word: "réussissement",
    real: "Néologisme malhabile pour « réussite » — invention attendrissante de Béatrice cherchant à formuler sa fierté.",
    fakes: [
      "Cérémonie médiévale célébrant la fin de l'apprentissage d'un compagnon dans son métier.",
      "Aboutissement d'une procédure juridique en faveur du plaignant après plusieurs années.",
      "Action de faire prospérer une terre en y apportant fumier, drainage et nouvelles cultures.",
    ],
  },

  // "Où sont les poulardes ? J'ai faim ! ... Qu'on ripaille à plein ventre !" — v1-q16
  ripaille: {
    word: "ripaille",
    real: "Festin copieux et joyeux où l'on mange et boit sans retenue — registre familier-jovial.",
    fakes: [
      "Cabane de bûcheron construite à la lisière de la forêt seigneuriale durant l'hiver.",
      "Tissu rugueux de laine grossière dont on faisait les capes des moines mendiants.",
      "Petite rivière poissonneuse coulant en lisière des terres d'une abbaye normande.",
    ],
  },

  // "Saperlipopette !" — v2-q56
  saperlipopette: {
    word: "Saperlipopette",
    real: "Juron familier vieilli et inoffensif — euphémisme pour « sacrebleu », typique d'un registre suranné-bourgeois.",
    fakes: [
      "Petite friandise sucrée à base de pâte d'amande, vendue dans les confiseries du XIXe siècle.",
      "Coiffe ronde et plate portée par les notaires de province au XVIIIe siècle.",
      "Onomatopée imitant le bruit d'une chute brutale, employée dans les contes pour enfants.",
    ],
  },

  // "Messire, messire, un sarrasin dans une charriote du diable !" — v1-q04
  sarrasin: {
    word: "sarrasin",
    real: "Étranger au teint mat, particulièrement de confession musulmane — terme médiéval désignant les peuples d'Orient et du Maghreb.",
    fakes: [
      "Marchand juif venu du sud de la France pour vendre des étoffes lors des grandes foires.",
      "Soldat originaire de Sardaigne enrôlé dans les armées francques au temps des croisades.",
      "Habitant des Pyrénées catalanes, descendant des peuples celtes de l'Antiquité tardive.",
    ],
  },

  // "Je ne suis plus un serf ! Je suis libre !" — v3-q16
  serf: {
    word: "serf",
    real: "Paysan attaché héréditairement à une terre seigneuriale — soumis à des obligations dont il ne peut s'affranchir.",
    fakes: [
      "Soldat capturé en bataille et tenu en captivité jusqu'au paiement d'une rançon par sa famille.",
      "Apprenti lié par contrat à un maître artisan pour une durée fixée par les statuts du métier.",
      "Membre du bas clergé attaché à une paroisse rurale et nourri par les dîmes des villageois.",
    ],
  },

  // "Quelle infamie, mon Jacquouille... ni la taille et les corvées !" — v1-q34
  taille: {
    word: "taille",
    real: "Impôt royal direct prélevé sur les paysans roturiers — pilier de la fiscalité féodale.",
    fakes: [
      "Mesure du grain effectuée par le seigneur pour déterminer la part qui lui revenait sur la récolte.",
      "Cérémonie d'adoubement durant laquelle le suzerain frappait l'épaule de son nouveau chevalier.",
      "Punition corporelle où l'on entaillait l'oreille d'un voleur pour le marquer à vie.",
    ],
  },

  // "Que trépasse si je faiblis !" — v3-q01
  trepasse: {
    word: "trépasse",
    real: "Forme du verbe « trépasser » — mourir, passer de vie à trépas, dans un registre noble et solennel.",
    fakes: [
      "Forme du verbe ancien signifiant traverser un cours d'eau à gué avec sa monture.",
      "Verbe médiéval désignant l'action de franchir une frontière sans autorisation seigneuriale.",
      "Vieux verbe employé pour décrire le moment où une âme passe du purgatoire au paradis.",
    ],
  },

  // "Toi, mon bougre, tu as une sale trogne !" — v1-q02
  trogne: {
    word: "trogne",
    real: "Visage, face — terme péjoratif et familier qui souligne un faciès rougeaud, repoussant ou comique.",
    fakes: [
      "Souche d'arbre creuse dans laquelle les paysans cachaient leur réserve d'eau-de-vie.",
      "Vieux bonnet de laine élimé porté par les bergers durant les nuits de garde au troupeau.",
      "Branche tordue et noueuse qu'on taillait pour en faire des manches d'outils agricoles.",
    ],
  },

  // "Je vous préviens... y en a qui vont twister !" — v2-q22 / "Y'en a qui vont twister !" — v2-q23
  twister: {
    word: "twister",
    real: "Prendre cher, en baver, subir des conséquences fâcheuses — argot que Jacquart emprunte au verbe danser anglais.",
    fakes: [
      "Pratiquer la danse à la mode dans les bals du début des années 1960 en France.",
      "Tordre un membre adverse durant une rixe de cabaret pour faire crier l'agresseur.",
      "Faire pivoter brusquement la tête d'un cheval pour le dissuader de partir au galop.",
    ],
  },

  // "Arrêtez votre chariotte !" — v2-q02 / "Allons en chariotte de feu" — v2-q50
  chariotte: {
    word: "chariotte",
    real: "Déformation médiévale-comique de « chariot » — c'est ainsi que Godefroy et Jacquouille nomment toute voiture.",
    fakes: [
      "Petit charreton à bras utilisé par les marchands ambulants pour transporter leurs colifichets.",
      "Carrosse léger à deux roues prisé par les jeunes nobles pour les promenades du dimanche.",
      "Brouette renforcée employée par les terrassiers durant la construction des cathédrales.",
    ],
  },

  // "Du vin, servante, que j'pisse à foison !" — v1-q26
  "a foison": {
    word: "à foison",
    real: "En abondance, à profusion — locution courante en français classique pour exprimer une grande quantité.",
    fakes: [
      "Au hasard, sans méthode — expression issue du parler des paysans champenois du XVIIe siècle.",
      "Pendant la fenaison, c'est-à-dire au moment où l'on coupe les foins pour l'hiver.",
      "Selon le bon vouloir, à la discrétion d'un supérieur qui décide d'accorder ou de refuser.",
    ],
  },

  // "Pas touche, eh mon couillon !" — v1-q44
  couillon: {
    word: "couillon",
    real: "Imbécile, idiot — argot méridional affectueux ou méprisant selon le ton, courant dans le sud de la France.",
    fakes: [
      "Petit poisson de rivière abondant dans les cours d'eau provençaux et facile à pêcher.",
      "Sac en cuir destiné à transporter les pièces d'or dans la ceinture des marchands.",
      "Porte-bonheur en os ou en buis sculpté que les bergers gascons portaient autour du cou.",
    ],
  },

  // "Citoyen Jacquouille, citoyen !" — v3-q19
  // (Modern enough to know — but the *political-titre* function dating from 1789 is non-trivial.)
  // Decision: skip; the word is well known.

  // "À la lanterne, les aristos !" — v3-q20
  aristos: {
    word: "aristos",
    real: "Aristocrates, en abrégé péjoratif — terme révolutionnaire de 1789 employé par les sans-culottes contre les nobles.",
    fakes: [
      "Membres des conseils consulaires d'Athènes antique, modèle invoqué par les révolutionnaires lettrés.",
      "Officiers d'élite de la garde royale qui défendirent le roi lors de la prise des Tuileries.",
      "Émigrés revenus en France après 1815 et ayant retrouvé leurs titres sous la Restauration.",
    ],
  },
};

/**
 * Normalize a word for lookup against `charabiaData`. Lowercases,
 * strips accents, strips trailing punctuation. The keys in
 * `charabiaData` should already be normalized.
 */
export function normalizeCharabiaKey(word: string): string {
  return word
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[!?.,;:]+$/g, "")
    .trim()
    .toLowerCase();
}

// ──────────────────────────────────────────────────────────────────────
// SKIPPED — these iconic words are intentionally NOT authored as
// Charabia entries. They will fall back to ExCloze, which is fine.
// ──────────────────────────────────────────────────────────────────────
//
// ─── Modern proper nouns / brands (well-known to all French speakers) ───
// Robespierre (v1-q46): historical figure, taught in school
// Gwendoline (v1-q30): a name, no vocabulary content
// Polaroïd (v1-q28): brand name, transparent
// Juvamine (v1-q10): brand name, transparent
// Derrick (v2-q15): TV show reference, transparent
// Hub (v1-q52): English diminutive of "Hubert", transparent
// Montmirail (v2-q54): place name, no definitional content
//
// ─── Modern words any French speaker already knows ───
// nazi (v1-q47): too obvious, no vocabulary value
// rocade (v1-q50): standard modern word for ring road
// Okay (v1-q51): English borrowing, transparent
// citoyen (v3-q19): well-known revolutionary title since school
// maîtresse (v1-q39): modern meaning is too dominant; the medieval "dame du cœur" reading is fragile
// clocharde (v1-q35): standard modern French
// couille (v3-q15): vulgar but transparent to all speakers
// romanos (v2-q44): pejorative slur; transparent and content-light
// pif (v1-q43): well-known argot for nose
// accidentée (v1-q45): standard modern French; the joke is anachronism, not vocabulary
// molle (v1-q37): standard adjective — no charabia content beyond context
//
// ─── Cloze artifacts and onomatopées (not real lexical items) ───
// s (v3-q21): regex artifact from "s'ensuive" being mis-extracted
// Jour (v3-q06): single common word, no charabia interest
// Jour/Nuit (v3-q08): same — onomatopoeic gag, not vocabulary
// DÉROULE (v2-q28): bare imperative, transparent verb form
// meuuuh (v2-q08): onomatopée for cow, no definitional content
// PÂTE (v2-q39): too generic alone — the joke is "pâte à dent" combined
// Ouille (v1-q59): cri de douleur, covered by "monsieur Ouille" entry
