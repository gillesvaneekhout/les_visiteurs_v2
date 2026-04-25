/**
 * Character portrait medallions — illustrated SVG silhouettes.
 *
 * Lifted from design_handoff_grimoire/prototype/portraits.js. Each portrait
 * is an arched grimoire frame with characteristic features. Real photos can
 * be dropped in by replacing the SVG with an <image href="..."/>.
 *
 * Wave 0: this is just the data. The <Portrait /> React component that
 * consumes it lives in components/Portrait.tsx (added in Wave 1).
 */

export type PortraitName =
  | "Godefroy"
  | "Jacquart"
  | "Beatrice"
  | "Jacquouille"; // photo, not SVG

export interface PortraitSpec {
  /** Outer ring color */
  ring: string;
  /** Background fallback for SVG portraits */
  bg: string;
  /** Inner SVG markup (no <svg> wrapper — caller adds viewBox) */
  svg: string;
}

/**
 * Jacquouille uses a real photo (in /public/avatars/jacquouille.png),
 * not an SVG. The Portrait component branches on this.
 */
export const portraits: Record<Exclude<PortraitName, "Jacquouille">, PortraitSpec> = {
  Godefroy: {
    bg: "#1F1838",
    ring: "#7458E8",
    svg: `
      <defs>
        <linearGradient id="god-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#2A1F50"/>
          <stop offset="1" stop-color="#0F0A20"/>
        </linearGradient>
        <radialGradient id="god-vig" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stop-color="rgba(0,0,0,0)"/>
          <stop offset="100%" stop-color="rgba(0,0,0,0.6)"/>
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="46" fill="url(#god-bg)"/>
      <path d="M50 6 Q42 14 38 28 Q44 22 50 22 Q56 22 62 28 Q58 14 50 6 Z" fill="#5440CC" opacity="0.85"/>
      <path d="M50 8 Q46 16 44 26 Q50 24 56 26 Q54 16 50 8" fill="#7458E8" opacity="0.6"/>
      <path d="M30 50 Q30 30 50 28 Q70 30 70 50 L70 75 Q60 78 50 78 Q40 78 30 75 Z" fill="#1A1428"/>
      <rect x="36" y="48" width="28" height="3" fill="#0E0A18"/>
      <rect x="36" y="55" width="28" height="2" fill="#0E0A18" opacity="0.7"/>
      <rect x="48" y="45" width="4" height="22" fill="#3A2F60"/>
      <ellipse cx="40" cy="40" rx="6" ry="10" fill="#7458E8" opacity="0.25"/>
      <path d="M22 80 Q22 70 32 68 L40 78 Z" fill="#3A2F60"/>
      <path d="M78 80 Q78 70 68 68 L60 78 Z" fill="#3A2F60"/>
      <circle cx="50" cy="50" r="46" fill="url(#god-vig)"/>
    `,
  },

  Jacquart: {
    bg: "#2A3010",
    ring: "#9CAE3D",
    svg: `
      <defs>
        <linearGradient id="jq-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#3A4218"/>
          <stop offset="1" stop-color="#181B08"/>
        </linearGradient>
        <radialGradient id="jq-vig" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stop-color="rgba(0,0,0,0)"/>
          <stop offset="100%" stop-color="rgba(0,0,0,0.6)"/>
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="46" fill="url(#jq-bg)"/>
      <ellipse cx="50" cy="44" rx="22" ry="26" fill="#C7A479"/>
      <ellipse cx="30" cy="50" rx="5" ry="9" fill="#3A2418"/>
      <ellipse cx="70" cy="50" rx="5" ry="9" fill="#3A2418"/>
      <ellipse cx="46" cy="32" rx="8" ry="4" fill="#E5C495" opacity="0.6"/>
      <circle cx="42" cy="45" r="5" fill="none" stroke="#1A1408" stroke-width="1.2"/>
      <circle cx="58" cy="45" r="5" fill="none" stroke="#1A1408" stroke-width="1.2"/>
      <line x1="47" y1="45" x2="53" y2="45" stroke="#1A1408" stroke-width="1.2"/>
      <ellipse cx="50" cy="58" rx="6" ry="3.5" fill="#1A1408"/>
      <rect x="46" y="55.5" width="8" height="2" fill="#F5E5C0"/>
      <path d="M28 78 Q40 70 50 70 Q60 70 72 78 L72 96 L28 96 Z" fill="#E5DCC8"/>
      <path d="M44 70 L50 78 L56 70 Z" fill="#E5DCC8"/>
      <path d="M48 72 L52 72 L54 96 L46 96 Z" fill="#7A1A12"/>
      <circle cx="50" cy="50" r="46" fill="url(#jq-vig)"/>
    `,
  },

  Beatrice: {
    bg: "#3A1838",
    ring: "#D6428A",
    svg: `
      <defs>
        <linearGradient id="bea-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#4A2050"/>
          <stop offset="1" stop-color="#1A0820"/>
        </linearGradient>
        <radialGradient id="bea-vig" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stop-color="rgba(0,0,0,0)"/>
          <stop offset="100%" stop-color="rgba(0,0,0,0.6)"/>
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="46" fill="url(#bea-bg)"/>
      <path d="M22 58 Q22 28 50 24 Q78 28 78 58 L78 72 Q70 70 65 75 L65 60 Q50 55 35 60 L35 75 Q30 70 22 72 Z" fill="#D9B964"/>
      <ellipse cx="50" cy="48" rx="18" ry="22" fill="#F2D6B8"/>
      <path d="M32 36 Q40 30 50 32 Q60 30 68 36 Q60 42 50 40 Q40 42 32 36 Z" fill="#D9B964"/>
      <ellipse cx="42" cy="48" rx="2" ry="2.5" fill="#2A2010"/>
      <ellipse cx="58" cy="48" rx="2" ry="2.5" fill="#2A2010"/>
      <path d="M37 42 L46 41" stroke="#A88A40" stroke-width="1.4" stroke-linecap="round" fill="none"/>
      <path d="M54 41 L63 42" stroke="#A88A40" stroke-width="1.4" stroke-linecap="round" fill="none"/>
      <ellipse cx="50" cy="60" rx="3" ry="1.5" fill="#A03A60"/>
      <path d="M30 80 Q50 88 70 80" stroke="#F5E5C0" stroke-width="2" fill="none" opacity="0.4"/>
      <circle cx="36" cy="83" r="1.8" fill="#FFF8E0"/>
      <circle cx="44" cy="86" r="1.8" fill="#FFF8E0"/>
      <circle cx="50" cy="87" r="1.8" fill="#FFF8E0"/>
      <circle cx="56" cy="86" r="1.8" fill="#FFF8E0"/>
      <circle cx="64" cy="83" r="1.8" fill="#FFF8E0"/>
      <circle cx="50" cy="50" r="46" fill="url(#bea-vig)"/>
    `,
  },
};

/** Photo-based portraits — paths under /public */
export const photoPortraits: Partial<Record<PortraitName, { src: string; ring: string }>> = {
  Jacquouille: { src: "/avatars/jacquouille.png", ring: "#FF7A11" },
};
