import type { Config } from "tailwindcss";

/**
 * Le Grimoire de Montmirail — design tokens lifted verbatim from
 * design_handoff_grimoire/prototype/grimoire.css.
 *
 * Naming: `gr-*` for grimoire-specific tokens, kept short so utility classes
 * read like `bg-gr-coal text-gr-vellum`. The `--gr-*` CSS custom props
 * remain in globals.css for cases where we hand-roll component CSS.
 */
const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Grimoire palette — candle-lit night, aged vellum, gold leaf
        gr: {
          ink: "#0E0A07",
          "ink-2": "#1A130C",
          "ink-3": "#261B12",
          coal: "#14100B",
          leather: "#2B1D11",
          "leather-2": "#3A2818",
          vellum: "#E8D7A6",
          "vellum-2": "#D8C285",
          "vellum-3": "#C4A867",
          "vellum-dim": "#B89A55",
          gold: "#E9B949",
          "gold-bright": "#FFD66B",
          "gold-deep": "#8C6418",
          blood: "#8C2A1B",
          "blood-bright": "#C8392A",
          moss: "#6B7A2A",
          "moss-bright": "#9CAE3D",
          violet: "#5440CC", // Godefroy
          "violet-2": "#7458E8",
          flame: "#FF7A11", // Jacquouille
        },
        // Indie-Sunset DS primitives still referenced by the prototype
        ic: {
          orange: "#FF5B00",
          purple: "#5440CC",
          cream: "#FFF6D9",
          gold: "#FFCF00",
          amber: "#FFAD0B",
        },
      },
      fontFamily: {
        // Wired in app/layout.tsx via next/font/local; the CSS variables
        // here let Tailwind classes (font-display, font-ui) pick them up.
        display: ["var(--font-display)", "Georgia", "serif"],
        ui: ["var(--font-ui)", "system-ui", "-apple-system", "sans-serif"],
      },
      borderRadius: {
        // Sharp by design — it's medieval, not modern
        sharp: "2px",
        card: "3px",
        phone: "6px",
      },
      boxShadow: {
        card: "0 8px 24px rgba(0,0,0,0.5)",
        seal: "0 8px 28px rgba(0,0,0,0.6), inset 0 2px 4px rgba(255,214,107,0.4)",
        verdict: "0 -10px 32px rgba(0,0,0,0.7)",
        "gold-glow": "0 0 16px rgba(233,185,73,0.4)",
      },
      letterSpacing: {
        rune: "0.16em",
        "rune-wide": "0.22em",
      },
      animation: {
        flicker: "candle-flicker 2.4s ease-in-out infinite",
      },
      keyframes: {
        "candle-flicker": {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "20%": { opacity: "0.9", transform: "scale(0.98) rotate(-1deg)" },
          "40%": { opacity: "1", transform: "scale(1.02) rotate(1deg)" },
          "60%": { opacity: "0.95", transform: "scale(0.99)" },
          "80%": { opacity: "1", transform: "scale(1.01)" },
        },
      },
    },
  },
  plugins: [],
};
export default config;
