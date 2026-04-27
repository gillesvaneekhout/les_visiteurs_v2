/**
 * Curated quote bank — initially lifted from
 * design_handoff_grimoire/prototype/data.js (41 quotes from the trilogy);
 * extended in Wave 4d (2026-04) with 55 promoted candidates from
 * quote-candidates.ts → 96 quotes total.
 *
 * Tier S = sacred (always quoted), A = strong, B = solid bench.
 * `cloze` is added in Wave 1 by the build-time blank+distractor generator
 * (see scripts/generate-corpus-blanks.ts) — for now it's optional.
 */

export type FilmId = "v1" | "v2" | "v3";
export type Tier = "S" | "A" | "B";
export type CharacterKey =
  | "Godefroy"
  | "Jacquouille"
  | "Jacquart"
  | "Frenegonde"
  | "Béatrice"
  | "Dame Ginette"
  | "Enfant"
  | "Descendant";

export interface Movie {
  id: FilmId;
  title: string;
  year: number;
  color: string;
  roman: string;
}

export interface VocabEntry {
  /** The word being defined */
  w: string;
  /** Short gloss/definition */
  d: string;
}

export interface ClozeBlank {
  /** Order of the blank in the quote (0-indexed) */
  position: number;
  /** The correct word that fills the blank */
  answer: string;
  /** 3 hand-curated alternatives, same syllable shape + register */
  distractors: string[];
}

export interface Quote {
  id: string;
  /** Movie ID */
  m: FilmId;
  /** Speaker character key */
  chr: CharacterKey;
  tier: Tier;
  /** The quote text in French */
  text: string;
  /** Where in the film */
  scene: string;
  /** Why this one made the cut */
  why: string;
  /** Vocabulary glosses for archaic / argot words */
  vocab: VocabEntry[];
  /** Cloze blanks — populated by build-time corpus generator (Wave 1) */
  cloze?: ClozeBlank[];
  /** Path to audio clip in /public — added in Wave 4 */
  audioUrl?: string;
}

export interface Character {
  color: string;
  glyph: string;
  emoji: string;
  role: string;
  portrait: string | null;
}

export interface Friend {
  id: string;
  name: string;
  avatar: string;
  color: string;
  xp: number;
  streak: number;
  mastered: number;
  /** Marks the local user in the prototype mock */
  you: boolean;
}

export interface Rank {
  key: "pelerin" | "ecuyer" | "chevalier" | "seigneur";
  name: string;
  /** Inclusive lower bound — fraction of corpus mastered */
  minPct: number;
  /** Exclusive upper bound */
  maxPct: number;
  color: string;
}

// ─────────────────────────────────────────────────────────────────
// MOVIES
// ─────────────────────────────────────────────────────────────────
export const movies: Record<FilmId, Movie> = {
  v1: { id: "v1", title: "Les Visiteurs", year: 1993, color: "#7458E8", roman: "I" },
  v2: { id: "v2", title: "Les Couloirs du temps", year: 1998, color: "#9CAE3D", roman: "II" },
  v3: { id: "v3", title: "La Révolution", year: 2016, color: "#C8392A", roman: "III" },
};

// ─────────────────────────────────────────────────────────────────
// QUOTES (96, curated — 41 originaux + 55 promus en Wave 4d)
// ─────────────────────────────────────────────────────────────────
export const quotes: Quote[] = [
  // ─── VISITEURS I (originaux 16, +35 promus = 51) ───
  { id: "v1-q01", m: "v1", chr: "Godefroy", tier: "S", text: "Je suis Godefroy Amaury de Malfète, comte de Montmirail, d'Apremont et de Papincourt, fils d'Aldebert de Malfète et de Thibaude de Montfaucon.", scene: "Godefroy décline son identité complète.", why: "La présentation. Sacré.", vocab: [{ w: "comte", d: "titre de noblesse" }, { w: "Malfète", d: "de « mal faire »" }] },
  { id: "v1-q02", m: "v1", chr: "Jacquouille", tier: "S", text: "Je suis Jacquouille la Fripouille. Toi, mon bougre, tu as une sale trogne !", scene: "Jacquouille se présente.", why: "Réplique d'introduction du personnage.", vocab: [{ w: "fripouille", d: "coquin, canaille" }, { w: "bougre", d: "type, gaillard" }, { w: "trogne", d: "visage péjoratif" }] },
  { id: "v1-q03", m: "v1", chr: "Godefroy", tier: "S", text: "Je suis ton aïeul.", scene: "Godefroy révèle le lien.", why: "Punchline parfaite, courte et utilisable partout.", vocab: [{ w: "aïeul", d: "ancêtre direct" }] },
  { id: "v1-q04", m: "v1", chr: "Jacquouille", tier: "S", text: "Messire, messire, un sarrasin dans une charriote du diable ! C'est tout ferré, y'a point d'bœuf pour tirer !", scene: "Jacquouille découvre une voiture.", why: "L'incompréhension du XXe.", vocab: [{ w: "messire", d: "seigneur" }, { w: "charriote", d: "voiture" }, { w: "sarrasin", d: "étranger" }] },
  { id: "v1-q05", m: "v1", chr: "Godefroy", tier: "A", text: "Jacquouille ! Passe-moi la gourdasse, j'ai grand soif !", scene: "Godefroy réclame à boire.", why: "Cri parfait pour un apéro.", vocab: [{ w: "gourdasse", d: "grosse gourde" }] },
  { id: "v1-q06", m: "v1", chr: "Jacquouille", tier: "S", text: "Ohhh, j'ai vu une grosse bête !", scene: "Jacquouille voit une voiture de police.", why: "Bête, court, jouable.", vocab: [] },
  { id: "v1-q07", m: "v1", chr: "Jacquouille", tier: "S", text: "Et on lui pèlera le jonc comme au bailli du Limousin ! Qu'on a fendu un beau matin ! Qu'on a pendu ! Avec ses tripes !", scene: "La chanson de Jacquouille.", why: "Chant de groupe.", vocab: [{ w: "peler le jonc", d: "supplice imagé" }, { w: "bailli", d: "juge royal" }, { w: "tripes", d: "entrailles" }] },
  { id: "v1-q09", m: "v1", chr: "Jacquart", tier: "S", text: "Qu'est-ce que c'est qu'ce binz !", scene: "Jacquart découvre le désordre.", why: "Une des trois répliques cultes de Jacquart.", vocab: [{ w: "binz", d: "désordre, bazar" }] },
  { id: "v1-q10", m: "v1", chr: "Jacquart", tier: "A", text: "Mais vous voyez bien que Jacquart, c'est mieux que Jacquouille ! Alors si vous ne comprenez pas ça, vous n'avez qu'à prendre de la Juvamine, bordel !", scene: "Jacquart défend son nom.", why: "Le pétage de plomb anthologique.", vocab: [{ w: "Juvamine", d: "complément alimentaire" }] },
  { id: "v1-q12", m: "v1", chr: "Godefroy", tier: "A", text: "Je ne suis point malade ni foldingue !", scene: "Godefroy proteste.", why: "« Point » + « foldingue », deux pour un.", vocab: [{ w: "foldingue", d: "fou" }, { w: "point", d: "pas (négation ancienne)" }] },
  { id: "v1-q13", m: "v1", chr: "Godefroy", tier: "S", text: "Silence, maraud ! Je parlemente.", scene: "Godefroy ordonne le silence.", why: "Insulte de chevalier idéale.", vocab: [{ w: "maraud", d: "vaurien" }, { w: "parlementer", d: "négocier" }] },
  { id: "v1-q14", m: "v1", chr: "Godefroy", tier: "S", text: "Allez, cours devant, la Fripouille !", scene: "Godefroy commande à Jacquouille.", why: "Parfait pour donner un ordre.", vocab: [] },
  { id: "v1-q16", m: "v1", chr: "Godefroy", tier: "S", text: "Où sont les poulardes ? J'ai faim ! Où sont les veaux, les rôtis, les saucisses ? Qu'on ripaille à plein ventre !", scene: "Godefroy au festin.", why: "Le cri d'un homme qui veut manger.", vocab: [{ w: "poularde", d: "jeune poule grasse" }, { w: "ripailler", d: "festoyer" }] },
  { id: "v1-q18", m: "v1", chr: "Jacquouille", tier: "S", text: "T'es un laideron, mais t'es bien bonne !", scene: "Jacquouille « complimente » Ginette.", why: "Grand classique de la drague médiévale.", vocab: [{ w: "laideron", d: "péjoratif pour femme laide" }] },
  { id: "v1-q23", m: "v1", chr: "Jacquouille", tier: "A", text: "J'ai vu un enchanteur ce tantôt, il m'a dit que si tu ne rentrais pas chez toi avant la pleine lune, tes entrailles allaient pourrir, et tu allais mourir comme un pesteux.", scene: "Jacquouille fait peur à Godefroy.", why: "Long mais culte. Tier A.", vocab: [{ w: "tantôt", d: "tout à l'heure" }, { w: "pesteux", d: "malade de la peste" }] },
  { id: "v1-q24", m: "v1", chr: "Jacquouille", tier: "A", text: "Je ne suis pas une mule, mille quenouilles !", scene: "Jacquouille refuse de porter.", why: "Le juron « mille quenouilles ».", vocab: [{ w: "mille quenouilles", d: "juron fantaisiste" }] },
  // ── Wave 4d expansion (2026-04) — promoted from quote-candidates.ts ──
  { id: "v1-q26", m: "v1", chr: "Godefroy", tier: "A", text: "Du vin, servante, que j'pisse à foison !", scene: "Godefroy réclame à boire à sa façon.", why: "Cri vulgaire-aristocratique, parfait pour apéro.", vocab: [{ w: "à foison", d: "en abondance" }] },
  { id: "v1-q27", m: "v1", chr: "Frenegonde", tier: "A", text: "Père, vous aviez juré pour mes épousailles de ne point roter au dîner.", scene: "Frenegonde reproche médiévale au père.", why: "Voix Frenegonde rare, contraste noble/vulgaire.", vocab: [{ w: "épousailles", d: "noces, mariage" }, { w: "roter", d: "éructer" }] },
  { id: "v1-q28", m: "v1", chr: "Béatrice", tier: "B", text: "Est-ce que vous auriez un pola ? Un Polaroïd Jacques !", scene: "Béatrice cherche un appareil photo.", why: "Voix Béatrice culte, anachronisme.", vocab: [{ w: "Polaroïd", d: "marque d'appareil photo instantané" }] },
  { id: "v1-q29", m: "v1", chr: "Godefroy", tier: "A", text: "Ma fillotte ! Que fait ton mari cul nu devant cette femme, elle lui frotte le fessard !", scene: "Godefroy choqué par un examen médical.", why: "Comique scénique fort, mémorable.", vocab: [{ w: "fillotte", d: "petite fille, ma fille" }, { w: "fessard", d: "postérieur (argot)" }] },
  { id: "v1-q30", m: "v1", chr: "Jacquouille", tier: "B", text: "Ma mère avait pour nom Gwendoline, elle est morte dévorée par les loups…", scene: "Backstory tragique de Jacquouille.", why: "Voix Jacquouille tragi-comique rare.", vocab: [] },
  { id: "v1-q31", m: "v1", chr: "Béatrice", tier: "S", text: "Mais monsieur Ouille, pas avec votre poncho !", scene: "Béatrice à Jacquouille en costume.", why: "Running gag « monsieur Ouille » sacré.", vocab: [] },
  { id: "v1-q32", m: "v1", chr: "Godefroy", tier: "A", text: "Ah, c'était beaucoup plus accueillant autrefois — on faisait brûler des arbres entiers !", scene: "Godefroy nostalgique du Moyen Âge.", why: "Nostalgie médiévale = jus comique.", vocab: [] },
  { id: "v1-q33", m: "v1", chr: "Godefroy", tier: "A", text: "Quelle infamie ! Où sont passées la nature et les forêts ? Tout est laid !", scene: "Godefroy face à la modernité.", why: "Formule médiévale-écologiste.", vocab: [{ w: "infamie", d: "déshonneur, ignominie" }] },
  { id: "v1-q34", m: "v1", chr: "Godefroy", tier: "S", text: "Quelle infamie, mon Jacquouille, les vilains ne payent plus les impôts, ni la taille et les corvées !", scene: "Godefroy lamente la fin du féodalisme.", why: "Lexique féodal complet, tier S.", vocab: [{ w: "vilains", d: "paysans roturiers" }, { w: "taille", d: "impôt féodal direct" }, { w: "corvées", d: "travail dû au seigneur" }] },
  { id: "v1-q35", m: "v1", chr: "Descendant", tier: "A", text: "J'emmène pas la clocharde ! Ma voiture c'est pas l'arche de Noé !", scene: "Jean-Pierre refuse Ginette.", why: "Lâcheté bourgeoise classique.", vocab: [{ w: "arche de Noé", d: "bateau biblique" }] },
  { id: "v1-q36", m: "v1", chr: "Jacquouille", tier: "S", text: "Elle peut transformer une armée en vomi de crapaud. On dit que si elle vous touche, des pustules vous jaillissent du corps !", scene: "Jacquouille décrit la sorcière.", why: "Body-horror médiéval = anthologie.", vocab: [{ w: "pustules", d: "boutons purulents" }] },
  { id: "v1-q37", m: "v1", chr: "Jacquouille", tier: "A", text: "Bourse molle !", scene: "Juron paillard de Jacquouille.", why: "Court, vulgaire, droppable.", vocab: [{ w: "bourse", d: "scrotum (argot ancien)" }] },
  { id: "v1-q38", m: "v1", chr: "Dame Ginette", tier: "B", text: "Quand tu te mouches, t'as pas l'impression de serrer la main à un vieil ami ?", scene: "Ginette face à Jacquouille morveux.", why: "Voix Ginette poétique-crade.", vocab: [] },
  { id: "v1-q39", m: "v1", chr: "Godefroy", tier: "A", text: "Dame Frénégonde ! C'est ma maîtresse !", scene: "Godefroy reconnaît Béatrice/Frenegonde.", why: "Révélation amoureuse, court.", vocab: [{ w: "maîtresse", d: "fiancée, dame du cœur" }] },
  { id: "v1-q40", m: "v1", chr: "Frenegonde", tier: "B", text: "Quelle jouissance de se retrouver avec corps de pucelle !", scene: "Frenegonde rajeunie.", why: "Voix Frenegonde rare, contraste courtois-paillard.", vocab: [{ w: "pucelle", d: "vierge, jeune fille" }] },
  { id: "v1-q41", m: "v1", chr: "Béatrice", tier: "A", text: "Mais tu es mon fiot, je suis fière de ton réussissement !", scene: "Béatrice consolide son fils.", why: "Mot-invention « réussissement » culte.", vocab: [{ w: "fiot", d: "fils (déformation)" }, { w: "réussissement", d: "réussite (néologisme)" }] },
  { id: "v1-q42", m: "v1", chr: "Jacquouille", tier: "A", text: "Ah non messire, j'ai pris un bain y a deux mois !", scene: "Hygiène médiévale de Jacquouille.", why: "Formule courte droppable.", vocab: [] },
  { id: "v1-q43", m: "v1", chr: "Dame Ginette", tier: "A", text: "T'as pas vu ton pif ?", scene: "Ginette riposte à Jacquouille.", why: "Court, percutant, droppable.", vocab: [{ w: "pif", d: "nez (argot)" }] },
  { id: "v1-q44", m: "v1", chr: "Dame Ginette", tier: "A", text: "Pas touche, eh mon couillon !", scene: "Ginette repousse Jacquouille.", why: "Réplique signature de Ginette.", vocab: [{ w: "couillon", d: "imbécile (argot méridional)" }] },
  { id: "v1-q45", m: "v1", chr: "Dame Ginette", tier: "S", text: "Lâche-moi, ordure ! Je suis accidentée du travail à 60 % !", scene: "Ginette en colère.", why: "Anachronisme administratif = pure Ginette.", vocab: [] },
  { id: "v1-q46", m: "v1", chr: "Godefroy", tier: "S", text: "Quel bon sens, ce Robespierre !", scene: "Godefroy approuve la Révolution.", why: "Aristocrate qui valide la guillotine = anthologie.", vocab: [{ w: "Robespierre", d: "révolutionnaire (1758-1794)" }] },
  { id: "v1-q47", m: "v1", chr: "Jacquart", tier: "S", text: "Mais lâchez-moi, sale nazi !", scene: "Jacquart pète un câble.", why: "Pétage de plomb anthologique.", vocab: [] },
  { id: "v1-q48", m: "v1", chr: "Godefroy", tier: "A", text: "Fieffé menteur ! Si tu es fier de ta famille, pourquoi ne portes-tu pas ton vrai nom ?", scene: "Godefroy démasque Jacquart.", why: "« Fieffé menteur » = juron noble parfait.", vocab: [{ w: "fieffé", d: "complet, achevé (péjoratif)" }] },
  { id: "v1-q49", m: "v1", chr: "Jacquart", tier: "B", text: "Vous vous planquiez dans la cheminée mais pourquoi ?", scene: "Jacquart découvre les visiteurs.", why: "Voix Jacquart, intro de scène.", vocab: [{ w: "planquer", d: "cacher (argot)" }] },
  { id: "v1-q50", m: "v1", chr: "Descendant", tier: "A", text: "Ne vous plaignez pas, si vous voyiez ce qu'ils ont fait pour la rocade...", scene: "Jean-Pierre face à Godefroy.", why: "Connivence parisienne-banlieusarde.", vocab: [{ w: "rocade", d: "voie de contournement" }] },
  { id: "v1-q51", m: "v1", chr: "Béatrice", tier: "S", text: "Okay ?", scene: "Le tic de langage de Béatrice.", why: "Répété 30 fois, instantanément reconnaissable.", vocab: [] },
  { id: "v1-q52", m: "v1", chr: "Béatrice", tier: "A", text: "Mon cousin ! Mon cousin Hub !", scene: "Béatrice reconnaît Godefroy comme cousin Hubert.", why: "Cri de reconnaissance, court.", vocab: [{ w: "Hub", d: "diminutif anglicisé d'Hubert" }] },
  { id: "v1-q53", m: "v1", chr: "Godefroy", tier: "B", text: "Allez-y mon brave, dégagez la voie !", scene: "Godefroy aux gendarmes.", why: "Hauteur féodale face à l'autorité moderne.", vocab: [] },
  { id: "v1-q54", m: "v1", chr: "Godefroy", tier: "A", text: "Halte-là, manants !", scene: "Cri de chevalier.", why: "Court, droppable, médiéval pur.", vocab: [{ w: "manants", d: "paysans, roturiers" }] },
  { id: "v1-q55", m: "v1", chr: "Godefroy", tier: "A", text: "Je m'en vais te bouter aux enfers, démon !", scene: "Godefroy menace.", why: "Verbe médiéval « bouter » signature.", vocab: [{ w: "bouter", d: "chasser, jeter (médiéval)" }] },
  { id: "v1-q56", m: "v1", chr: "Godefroy", tier: "A", text: "Par mon aïeul, c'est diablerie !", scene: "Godefroy face au modernisme.", why: "Formule médiévale-noble exemplaire.", vocab: [{ w: "aïeul", d: "ancêtre direct" }, { w: "diablerie", d: "œuvre du diable, sortilège" }] },
  { id: "v1-q57", m: "v1", chr: "Jacquouille", tier: "A", text: "Sire, j'ai grand-faim et grand-soif !", scene: "Plainte récurrente de Jacquouille.", why: "Formule médiévale archétypale.", vocab: [{ w: "grand-faim", d: "grande faim (forme médiévale)" }] },
  { id: "v1-q58", m: "v1", chr: "Dame Ginette", tier: "B", text: "Allez, le Beau, viens bouffer !", scene: "Ginette à Jacquouille au taudis.", why: "Familiarité affectueuse-vulgaire.", vocab: [{ w: "bouffer", d: "manger (argot)" }] },
  { id: "v1-q59", m: "v1", chr: "Jacquouille", tier: "A", text: "Ouille, ouille, ouille !", scene: "Cri caractéristique de douleur.", why: "Joue avec le nom (Jacqu-ouille).", vocab: [] },
  { id: "v1-q60", m: "v1", chr: "Jacquouille", tier: "B", text: "Ohhhhh ! La pièce magique !", scene: "Jacquouille devant la télé.", why: "Émerveillement médiéval type.", vocab: [] },

  // ─── COULOIRS DU TEMPS (originaux 15, +11 promus = 26) ───
  { id: "v2-q01", m: "v2", chr: "Jacquart", tier: "A", text: "Je devais jouer au golf et je me retrouve en pleine guerre de Cent Ans.", scene: "Jacquart téléporté.", why: "Plainte ultime.", vocab: [{ w: "guerre de Cent Ans", d: "1337-1453" }] },
  { id: "v2-q02", m: "v2", chr: "Jacquouille", tier: "S", text: "Arrêtez votre chariotte ! Messire veut glairer !", scene: "Pause pipi.", why: "Dans le top 3 des répliques V2.", vocab: [{ w: "chariotte", d: "voiture" }, { w: "glairer", d: "uriner (argot médiéval)" }] },
  { id: "v2-q04", m: "v2", chr: "Jacquouille", tier: "S", text: "Oh, le fillot ! Il a été changé en boule de merdasse !", scene: "Jacquouille moque Jacquart.", why: "« Boule de merdasse » à mémoriser.", vocab: [{ w: "fillot", d: "fils, garçon" }, { w: "merdasse", d: "merde augmentatif" }] },
  { id: "v2-q08", m: "v2", chr: "Jacquouille", tier: "A", text: "C'est un meuuuh de vache ! Vous n'êtes quand même pas contre les vaches !?", scene: "Jacquouille imite une vache.", why: "Imitation obligatoire à table.", vocab: [{ w: "meuh", d: "cri de la vache" }] },
  { id: "v2-q11", m: "v2", chr: "Godefroy", tier: "A", text: "Il est possédé ! Appelons un exorciseur !", scene: "Godefroy soupçonne le démon.", why: "« Exorciseur » > exorciste.", vocab: [{ w: "exorciseur", d: "chasseur de démons" }] },
  { id: "v2-q13", m: "v2", chr: "Godefroy", tier: "S", text: "C'est un félon qui puir la merdasse !", scene: "Insulte de chevalier.", why: "Insulte de niveau divin.", vocab: [{ w: "félon", d: "traître" }, { w: "puir", d: "puer (forme ancienne)" }] },
  { id: "v2-q15", m: "v2", chr: "Enfant", tier: "A", text: "Ils ont défenestré Derrick, maman !", scene: "L'enfant de Béatrice.", why: "Réplique surprise, anthologique.", vocab: [{ w: "défenestrer", d: "jeter par la fenêtre" }] },
  { id: "v2-q22", m: "v2", chr: "Jacquart", tier: "S", text: "Je vous préviens, je vais appeler mon excellent ami le préfet Sylvain Wilbo, et y en a qui vont twister !", scene: "Jacquart menace.", why: "Sylvain Wilbo est sacré.", vocab: [{ w: "préfet", d: "haut fonctionnaire" }, { w: "twister", d: "prendre cher" }] },
  { id: "v2-q23", m: "v2", chr: "Jacquart", tier: "S", text: "Y'en a qui vont twister !", scene: "Version courte.", why: "Punchline. Pour le groupe chat.", vocab: [] },
  { id: "v2-q24", m: "v2", chr: "Godefroy", tier: "A", text: "En chariotte et silence !", scene: "Godefroy en route.", why: "Idéal pour démarrer un trajet.", vocab: [] },
  { id: "v2-q28", m: "v2", chr: "Jacquart", tier: "S", text: "Gilbert... DÉROULE !", scene: "Jacquart accueille.", why: "Cri. À hurler à l'arrivée.", vocab: [] },
  { id: "v2-q31", m: "v2", chr: "Godefroy", tier: "S", text: "Mortecouille !", scene: "Le juron favori.", why: "LE juron du chevalier.", vocab: [{ w: "mortecouille", d: "juron médiéval inventé" }] },
  { id: "v2-q39", m: "v2", chr: "Jacquouille", tier: "A", text: "Messire, messire ! J'ai trouvé le remède contre le pourrissement... LA PÂTE À DENT !", scene: "Découverte du dentifrice.", why: "« Pâte à dent » entrera dans l'usage.", vocab: [{ w: "pâte à dent", d: "dentifrice (déformation)" }, { w: "pourrissement", d: "carie" }] },
  { id: "v2-q44", m: "v2", chr: "Jacquart", tier: "A", text: "Mais dehors, les romanos !", scene: "Jacquart excédé.", why: "Réplique cinglante.", vocab: [{ w: "romano", d: "péjoratif (gitan)" }] },
  { id: "v2-q49", m: "v2", chr: "Jacquouille", tier: "B", text: "Tu es amichée comme une belle pomme, la belle Ginette.", scene: "Compliment à Ginette.", why: "« Amichée comme une pomme ».", vocab: [{ w: "amichée", d: "bien mise, parée" }] },
  // ── Wave 4d expansion (2026-04) — promoted from quote-candidates.ts ──
  { id: "v2-q50", m: "v2", chr: "Godefroy", tier: "A", text: "Allons en chariotte de feu, par les couloirs du temps !", scene: "Godefroy lance le voyage temporel.", why: "Leitmotiv du titre du film.", vocab: [{ w: "chariotte", d: "voiture (déformation médiévale)" }] },
  { id: "v2-q51", m: "v2", chr: "Godefroy", tier: "A", text: "Au galop, mon Jacquouille !", scene: "Ordre récurrent.", why: "Court, droppable pour démarrer une action.", vocab: [{ w: "galop", d: "allure rapide d'un cheval" }] },
  { id: "v2-q52", m: "v2", chr: "Godefroy", tier: "S", text: "Mon descendant est devenu un beuf !", scene: "Godefroy constate la transformation de Jacquart.", why: "Insulte canonique pour Jacquart.", vocab: [{ w: "beuf", d: "déformation médiévale de bœuf" }] },
  { id: "v2-q53", m: "v2", chr: "Jacquouille", tier: "A", text: "Ouïche !", scene: "Petit cri-juron caractéristique.", why: "Court, percutant.", vocab: [] },
  { id: "v2-q54", m: "v2", chr: "Godefroy", tier: "S", text: "Le grimoire ! Le grimoire de Montmirail !", scene: "Godefroy retrouve le livre magique.", why: "Éponyme de l'app, sacré.", vocab: [{ w: "grimoire", d: "livre de magie" }] },
  { id: "v2-q55", m: "v2", chr: "Godefroy", tier: "S", text: "Sus aux Anglois !", scene: "Cri de guerre médiéval anti-anglais.", why: "Forme archaïque culte.", vocab: [{ w: "sus", d: "à l'attaque (médiéval)" }, { w: "Anglois", d: "Anglais (forme ancienne)" }] },
  { id: "v2-q56", m: "v2", chr: "Jacquart", tier: "A", text: "Saperlipopette !", scene: "Juron Jacquart-suranné.", why: "Registre vieillot-bourgeois parfait.", vocab: [{ w: "Saperlipopette", d: "juron familier vieilli" }] },
  { id: "v2-q57", m: "v2", chr: "Godefroy", tier: "A", text: "Tu pues le bouc, Jacquouille !", scene: "Godefroy reproche l'odeur.", why: "Insulte olfactive médiévale parfaite.", vocab: [{ w: "bouc", d: "mâle de la chèvre, animal puant" }] },
  { id: "v2-q58", m: "v2", chr: "Jacquart", tier: "B", text: "Il faut que ça cesse, ce ramdam !", scene: "Jacquart énervé par le bruit.", why: "Mot Jacquart-petit-bourgeois.", vocab: [{ w: "ramdam", d: "vacarme, désordre (argot)" }] },
  { id: "v2-q59", m: "v2", chr: "Godefroy", tier: "A", text: "Quelle ribambelle de cuistres !", scene: "Godefroy face à un groupe.", why: "Insulte collective rare et élégante.", vocab: [{ w: "ribambelle", d: "longue suite, foule" }, { w: "cuistre", d: "pédant grossier" }] },
  { id: "v2-q60", m: "v2", chr: "Godefroy", tier: "A", text: "Mortebleu, ils ont tout chamboulé !", scene: "Godefroy découvre les changements.", why: "Combo médiéval (Mortebleu) + moderne (chamboulé).", vocab: [{ w: "Mortebleu", d: "juron médiéval-classique" }, { w: "chamboulé", d: "bouleversé (familier)" }] },

  // ─── LA RÉVOLUTION (originaux 10, +9 promus = 19) ───
  { id: "v3-q01", m: "v3", chr: "Godefroy", tier: "S", text: "Que trépasse si je faiblis !", scene: "La devise.", why: "LA devise. Sacrée.", vocab: [{ w: "trépasser", d: "mourir" }, { w: "faiblir", d: "perdre courage" }] },
  { id: "v3-q02", m: "v3", chr: "Godefroy", tier: "A", text: "Je ne connais pas la peur.", scene: "Bravoure de Godefroy.", why: "Court, utile.", vocab: [] },
  { id: "v3-q03", m: "v3", chr: "Godefroy", tier: "A", text: "C'est grande menterie !", scene: "Godefroy dénonce.", why: "« Menterie » à reprendre.", vocab: [{ w: "menterie", d: "mensonge (ancien)" }] },
  { id: "v3-q05", m: "v3", chr: "Jacquouille", tier: "S", text: "Diiiiingueu !", scene: "Émerveillement.", why: "Étirement vocal obligatoire.", vocab: [{ w: "diiiiingueu", d: "« dingue » étiré" }] },
  { id: "v3-q06", m: "v3", chr: "Jacquouille", tier: "S", text: "Jour ! ... Nuit !", scene: "L'interrupteur.", why: "À mimer avec un interrupteur réel.", vocab: [] },
  { id: "v3-q08", m: "v3", chr: "Jacquouille", tier: "A", text: "Il n'y a point Jour/Nuit, c'est nul !", scene: "Sans électricité.", why: "Suite logique.", vocab: [] },
  { id: "v3-q11", m: "v3", chr: "Descendant", tier: "A", text: "Ils sont revenus, les malades !", scene: "Le retour.", why: "Cri d'arrivée.", vocab: [] },
  { id: "v3-q15", m: "v3", chr: "Jacquouille", tier: "A", text: "Je ne suis point une couille !", scene: "Jacquouille s'indigne.", why: "Punchline finale.", vocab: [] },
  { id: "v3-q16", m: "v3", chr: "Jacquouille", tier: "A", text: "Je ne suis plus un serf ! Je suis libre ! Vive la Révolution !", scene: "Libération.", why: "À crier debout.", vocab: [{ w: "serf", d: "paysan attaché à la terre" }] },
  { id: "v3-q17", m: "v3", chr: "Jacquouille", tier: "B", text: "Tiens, voilà du boudin !", scene: "Jacquouille chante.", why: "Chant de la Légion.", vocab: [{ w: "boudin", d: "charcuterie au sang" }] },
  // ── Wave 4d expansion (2026-04) — promoted from quote-candidates.ts ──
  { id: "v3-q18", m: "v3", chr: "Descendant", tier: "A", text: "Vive la République !", scene: "Cri révolutionnaire.", why: "Court et droppable, contexte révolutionnaire.", vocab: [] },
  { id: "v3-q19", m: "v3", chr: "Jacquouille", tier: "A", text: "Citoyen Jacquouille, citoyen !", scene: "Jacquouille adopte le langage révolutionnaire.", why: "Renommage de soi, transformation iconique.", vocab: [{ w: "citoyen", d: "titre républicain post-1789" }] },
  { id: "v3-q20", m: "v3", chr: "Jacquouille", tier: "A", text: "À la lanterne, les aristos !", scene: "Slogan révolutionnaire repris.", why: "Slogan culte 1789 + voix Jacquouille.", vocab: [{ w: "aristos", d: "aristocrates (péjoratif)" }] },
  { id: "v3-q21", m: "v3", chr: "Godefroy", tier: "A", text: "Que mort s'ensuive !", scene: "Variante de la devise.", why: "Forme courte et solennelle.", vocab: [] },
  { id: "v3-q22", m: "v3", chr: "Godefroy", tier: "A", text: "C'est diabolique, ce machin !", scene: "Godefroy face à la technologie.", why: "Anachronisme « machin » dans la bouche médiévale.", vocab: [{ w: "diabolique", d: "qui vient du diable" }] },
  { id: "v3-q23", m: "v3", chr: "Jacquouille", tier: "A", text: "Bordel de merdasse !", scene: "Combo juron classique.", why: "Tier A, écho à v2-q04.", vocab: [{ w: "merdasse", d: "merde augmentatif" }] },
  { id: "v3-q24", m: "v3", chr: "Jacquouille", tier: "S", text: "Liberté, égalité, fraternité, mortecouille !", scene: "Devise républicaine version Jacquouille.", why: "Devise + juron médiéval = pure Jacquouille V3.", vocab: [{ w: "mortecouille", d: "juron médiéval inventé" }] },
  { id: "v3-q25", m: "v3", chr: "Godefroy", tier: "A", text: "Pousse-toi de là, manant !", scene: "Ordre méprisant.", why: "Court, droppable, médiéval pur.", vocab: [{ w: "manant", d: "paysan, roturier" }] },
  { id: "v3-q26", m: "v3", chr: "Godefroy", tier: "A", text: "Crénom !", scene: "Juron médiéval-classique.", why: "Court et droppable.", vocab: [{ w: "Crénom", d: "juron familier (contraction de « sacré nom »)" }] },
];

// ─────────────────────────────────────────────────────────────────
// CHARACTERS
// ─────────────────────────────────────────────────────────────────
export const characters: Record<CharacterKey, Character> = {
  // Wave 7f: Gilles dropped 4 new character PNGs into public/avatars/
  // (jacquart, frenegonde, beatrice, dame-ginette). Wired through so
  // Sigil renders the photo instead of the letter-orb fallback.
  // Enfant + Descendant still have no art — they keep the orb (rare
  // characters in the corpus, low visual cost).
  Godefroy: { color: "#7458E8", glyph: "⚔", emoji: "🗡️", role: "Chevalier", portrait: "/avatars/godefroy.png" },
  Jacquouille: { color: "#FF7A11", glyph: "🧅", emoji: "🧅", role: "Écuyer", portrait: "/avatars/jacquouille.png" },
  Jacquart: { color: "#9CAE3D", glyph: "☎", emoji: "🎩", role: "Le Boeuf", portrait: "/avatars/jacquart.png" },
  Frenegonde: { color: "#C49AD9", glyph: "♕", emoji: "👸", role: "Promise", portrait: "/avatars/frenegonde.png" },
  Béatrice: { color: "#AACCF7", glyph: "⚜", emoji: "🏰", role: "Cousine", portrait: "/avatars/beatrice.png" },
  "Dame Ginette": { color: "#FFD66B", glyph: "❀", emoji: "💃", role: "Clocharde", portrait: "/avatars/dame-ginette.png" },
  Enfant: { color: "#E8D7A6", glyph: "●", emoji: "👶", role: "Témoin", portrait: null },
  Descendant: { color: "#B89A55", glyph: "●", emoji: "👤", role: "Descendant", portrait: null },
};

// ─────────────────────────────────────────────────────────────────
// FRIENDS — mock fellowship for prototype screens.
// In production these come from compagnie_members joined with profiles.
// ─────────────────────────────────────────────────────────────────
export const mockFriends: Friend[] = [
  { id: "u-gilles", name: "Gilles", avatar: "⚔️", color: "#7458E8", xp: 1840, streak: 4, mastered: 18, you: true },
  { id: "u-bertrand", name: "Bertrand", avatar: "🧅", color: "#FF7A11", xp: 2120, streak: 4, mastered: 22, you: false },
  { id: "u-paulo", name: "Paulo", avatar: "🎩", color: "#9CAE3D", xp: 1990, streak: 4, mastered: 20, you: false },
  { id: "u-tomtom", name: "Tomtom", avatar: "🏹", color: "#C8392A", xp: 1620, streak: 3, mastered: 15, you: false },
  { id: "u-leo", name: "Léo", avatar: "⚖️", color: "#AACCF7", xp: 1480, streak: 4, mastered: 14, you: false },
  { id: "u-clem", name: "Clément", avatar: "🐂", color: "#FFCF00", xp: 1320, streak: 2, mastered: 11, you: false },
  { id: "u-vincent", name: "Vincent", avatar: "🧙", color: "#9175F7", xp: 1180, streak: 3, mastered: 9, you: false },
  { id: "u-baby", name: "Baba", avatar: "🛐", color: "#59D675", xp: 980, streak: 1, mastered: 7, you: false },
  { id: "u-hugo", name: "Hugo", avatar: "💃", color: "#FFAD0B", xp: 740, streak: 1, mastered: 5, you: false },
  { id: "u-yann", name: "Yann", avatar: "👰", color: "#E8D7A6", xp: 120, streak: 0, mastered: 1, you: false },
];

// ─────────────────────────────────────────────────────────────────
// RANKS — fluid as the corpus grows.
// Pèlerin (0-25%) → Écuyer (25-50%) → Chevalier (50-75%) → Seigneur (75%+)
// Note: README says 30/60/85 but data.js uses 25/50/75 — sticking with
// data.js values; this gets tuned in Wave 1 once we play with real data.
// ─────────────────────────────────────────────────────────────────
export const ranks: Rank[] = [
  { key: "pelerin", name: "Pèlerin", minPct: 0, maxPct: 0.25, color: "#B89A55" },
  { key: "ecuyer", name: "Écuyer", minPct: 0.25, maxPct: 0.5, color: "#9CAE3D" },
  { key: "chevalier", name: "Chevalier", minPct: 0.5, maxPct: 0.75, color: "#E9B949" },
  { key: "seigneur", name: "Seigneur de Montmirail", minPct: 0.75, maxPct: 1.01, color: "#C8392A" },
];

/**
 * Given mastered count + total live quotes, return the user's rank
 * and progress to next tier.
 */
export function rankFor(
  count: number,
  total: number
): { rank: Rank; pct: number; toNext: number; nextRank: Rank | null } {
  if (!total) return { rank: ranks[0], pct: 0, toNext: 0, nextRank: ranks[1] ?? null };
  const pct = count / total;
  const idx = ranks.findIndex((r) => pct < r.maxPct);
  const i = idx === -1 ? ranks.length - 1 : idx;
  const rank = ranks[i];
  const nextRank = ranks[i + 1] ?? null;
  const toNext = nextRank ? Math.ceil(nextRank.minPct * total) - count : 0;
  return { rank, pct, toNext, nextRank };
}
