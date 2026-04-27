/**
 * Le Carnet — categorised content for the Grimoire library.
 *
 * Why this exists (Wave 7c)
 * ─────────────────────────
 * Gilles surfaced a categorized content dump (insultes / jurons /
 * descriptions médiévales / tics) — much of it ISN'T tied to a
 * specific corpus quote, so it doesn't fit the existing data files:
 *
 *   - `charabia-data.ts` is keyed by iconic words from the corpus
 *     (drives the Charabia game) — adding "pendard" there makes it
 *     a Library glossary entry but it never triggers in a session
 *     because no corpus quote has "pendard" as its iconic answer.
 *   - `anachronism-data.ts` is the renamings list — different shape.
 *   - `quotes.ts` is the line-level corpus — too rigid for "all of
 *     Godefroy's tics" style content.
 *
 * The Carnet is a third layer: free-form thematic vocabulary lists
 * that the Library shows as a "you'll hear these phrases throughout
 * the films" reference. No game mechanics; pure browsing.
 *
 * Authoring rules
 * ───────────────
 *   1. Each category has a clear theme (insults vs jurons vs tics).
 *   2. Each entry has a `term` (the phrase as said), a `definition`
 *      (what it means), and an optional `example` (when/how the
 *      character uses it).
 *   3. Period-true: no anachronisms, no fan-invented mash-ups.
 *      These are the actual phrases in the films or genuine archaic
 *      vocabulary the films use.
 *   4. Stable ordering — alphabetical within each category.
 */

export interface CarnetEntry {
  /** The phrase or word as said in the films. */
  term: string;
  /** Short definition / when used. */
  definition: string;
  /** Optional in-film usage anchor. */
  example?: string;
}

export interface CarnetCategory {
  /** Stable id (kebab-case). */
  id: string;
  /** Display title — sentence case. */
  title: string;
  /** One-line subtitle below the title. */
  subtitle: string;
  /** Entries sorted alphabetically by `term`. */
  entries: CarnetEntry[];
}

/**
 * Six categories drawn from Gilles' content dump. Some entries
 * overlap with `charabia-data.ts` intentionally — the Carnet shows
 * them in thematic context, the Vocabulaire tab shows them
 * alphabetically. Different reading paths, same data goal.
 */
export const carnetCategories: CarnetCategory[] = [
  {
    id: "interjections-jacquouille",
    title: "Les interjections de Jacquouille",
    subtitle:
      "Le maître des cris et des étonnements face à la modernité.",
    entries: [
      {
        term: "« Okay ! »",
        definition:
          "Son expression la plus célèbre, lancée à tout bout de champ pour saluer la modernité.",
        example: "Dès qu'il découvre un objet du XXᵉ siècle qui lui plaît.",
      },
      {
        term: "« Messiiiiire ! Un sarrasin ! »",
        definition:
          "Crié dès qu'il voit quelqu'un qui ne ressemble pas à un Franc — notamment le facteur.",
      },
      {
        term: "« Ça pue-ire ! »",
        definition:
          "Sa façon de décrire les odeurs désagréables (ou simplement inconnues) du XXᵉ siècle.",
      },
      {
        term: "« Jour ! Nuit ! »",
        definition:
          "En jouant avec l'interrupteur électrique, fasciné par la fée électricité.",
      },
      {
        term: "« Merci la gueuse, tu es bien bonne ! »",
        definition:
          "Adressé à Ginette ou à toute femme moderne qu'il juge servile.",
      },
      {
        term: "« Pouah ! Ça schlingue ! »",
        definition: "Jacquouille découvrant l'hygiène (ou son manque) moderne.",
      },
    ],
  },
  {
    id: "repliques-godefroy",
    title: "Les répliques nobles de Godefroy",
    subtitle:
      "Langage soutenu, archaïque et souvent guerrier de Montmirail.",
    entries: [
      {
        term: "« Que trépasse si je faiblis ! »",
        definition:
          "Sa devise de chevalier, criée lors des charges héroïques (ou des moments absurdes).",
      },
      {
        term: "« Silence, la dondon ! »",
        definition: "Sa manière brutale de faire taire les femmes qui l'agacent.",
      },
      {
        term: "« On ne mange pas avec ses doigts ! C'est pour les manants ! »",
        definition: "Alors qu'il tente de s'adapter aux mœurs de ses descendants.",
      },
      {
        term: "« Mortecouille ! »",
        definition:
          "Interjection typique de son registre — colère ou surprise.",
      },
    ],
  },
  {
    id: "insultes-epoque",
    title: "Insultes et qualificatifs d'époque",
    subtitle:
      "Godefroy et Jacquouille traitent tout le monde au mépris du Moyen Âge.",
    entries: [
      {
        term: "« Coquin ! »",
        definition:
          "Pour qualifier les gens malhonnêtes — ou les descendants jugés mous.",
      },
      {
        term: "« Faquin ! »",
        definition: "Un individu méprisable, sans honneur.",
      },
      {
        term: "« Fripouille ! »",
        definition:
          "Le surnom (affectueux ou pas) que Jacquouille s'attribue lui-même.",
      },
      {
        term: "« Gourgandine ! »",
        definition: "Pour désigner les femmes aux mœurs jugées trop légères.",
      },
      {
        term: "« Maraud ! »",
        definition: "L'insulte de base de Godefroy pour quiconque lui manque de respect.",
      },
      {
        term: "« Pendard ! »",
        definition: "Quelqu'un qui mérite la pendaison.",
      },
    ],
  },
  {
    id: "jurons-exclamations",
    title: "Jurons et exclamations",
    subtitle: "Pour exprimer la surprise, la douleur ou la rage.",
    entries: [
      {
        term: "« Palsembleu ! »",
        definition: "Exclamation de surprise mêlée d'agacement.",
      },
      {
        term: "« Par les dents de Saint-Georges ! »",
        definition: "Invocation religieuse typique de la chevalerie.",
      },
      {
        term: "« Pestilence ! »",
        definition:
          "Crié par Jacquouille face à une situation (ou une odeur) catastrophique.",
      },
      {
        term: "« Sangdieu ! »",
        definition: "Juron puissant utilisé par Godefroy dans les moments de tension.",
      },
    ],
  },
  {
    id: "descriptions-medievales",
    title: "Descriptions médiévales de la modernité",
    subtitle: "Comment ils perçoivent notre monde avec leurs mots de chevaliers.",
    entries: [
      {
        term: "« Le carrosse de feu »",
        definition: "Pour désigner une voiture qui roule vite.",
      },
      {
        term: "« Des habits de bouffon »",
        definition: "Pour les vêtements colorés et moulants des années 90.",
      },
      {
        term: "« La grande muraille de verre »",
        definition: "Pour les gratte-ciels ou les grandes baies vitrées.",
      },
      {
        term: "« Le parchemin qui parle »",
        definition: "Pour un journal ou un écran avec du texte.",
      },
      {
        term: "« Une potion de sorcier »",
        definition: "Pour n'importe quel médicament moderne (comme l'aspirine).",
      },
    ],
  },
  {
    id: "tics-langage",
    title: "Les tics de langage",
    subtitle:
      "Petites manies qui reviennent dans la bouche des personnages.",
    entries: [
      {
        term: "« C'est diablerie ! »",
        definition:
          "La réaction standard face à n'importe quelle technologie — téléphone, aspirateur, micro-ondes.",
      },
      {
        term: "« Messire, Messire ! »",
        definition:
          "Le cri de ralliement de Jacquouille dès qu'il a peur ou veut montrer quelque chose de « diabolique ».",
      },
      {
        term: "« N'est-il pas ? »",
        definition:
          "Godefroy ponctue souvent ses phrases ainsi pour s'assurer que ses descendants suivent.",
      },
    ],
  },
];
