/**
 * SigilPicker — pick a single emoji/glyph as the compagnie crest.
 *
 * Lifted from the prototype's `CompagnieCreate` component
 * (design_handoff_grimoire/prototype/screen-flows.jsx ~line 86): a 4×2
 * grid of medieval glyphs, the selected one wears a gold border and a
 * faint glow.
 *
 * Design intent:
 *   The user can't type a custom sigil — we want everyone in the same
 *   visual language. The set is small (8 glyphs) and curated to fit the
 *   medieval-ish register (no smileys, no flags). This is the same
 *   palette used in screen-flows.jsx.
 *
 * Accessibility:
 *   Each glyph button gets an aria-label so screen-readers announce it
 *   ("Sceau cle de voûte" etc.). Selected state is indicated by both
 *   visual treatment AND aria-pressed.
 */

"use client";

interface SigilPickerProps {
  /** The currently-selected sigil glyph. */
  value: string;
  /** Called with the chosen glyph when the user picks one. */
  onChange: (sigil: string) => void;
}

/**
 * The eight curated sigils. Lifted verbatim from screen-flows.jsx.
 *
 * Order matters — the prototype uses this order and a 4-column grid,
 * so the visual rhythm is: row 1 = ⚜ ☥ ⚔ 🛡, row 2 = ⛧ ✠ ☩ ⚓.
 *
 * Adding more sigils?
 *   Stay medieval/heraldic. No flags, no emoji-faces, no modern symbols.
 *   The labels list below must update in lockstep for accessibility.
 */
export const SIGILS: ReadonlyArray<{ glyph: string; label: string }> = [
  { glyph: "⚜", label: "Fleur de lys" },
  { glyph: "☥", label: "Croix ansée" },
  { glyph: "⚔", label: "Épées croisées" },
  { glyph: "🛡", label: "Bouclier" },
  { glyph: "⛧", label: "Étoile à cinq branches" },
  { glyph: "✠", label: "Croix de fer" },
  { glyph: "☩", label: "Croix latine" },
  { glyph: "⚓", label: "Ancre" },
];

export function SigilPicker({ value, onChange }: SigilPickerProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Sceau de la compagnie"
      // 4-column grid — matches the prototype.
      className="grid grid-cols-4 gap-1.5"
    >
      {SIGILS.map(({ glyph, label }) => {
        const selected = value === glyph;
        return (
          <button
            key={glyph}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={`Sceau ${label}`}
            onClick={() => onChange(glyph)}
            // Mirroring the prototype's inline styles. Selected = gold
            // border + faint gold-glow background, otherwise dim.
            className="rounded-sharp py-3 text-2xl transition-colors"
            style={{
              background: selected
                ? "rgba(255,214,107,0.18)"
                : "rgba(232,215,166,0.04)",
              border: `1px solid ${selected ? "#FFD66B" : "rgba(233,185,73,0.2)"}`,
              color: selected ? "#FFD66B" : "#C4A867",
              cursor: "pointer",
            }}
          >
            {glyph}
          </button>
        );
      })}
    </div>
  );
}
