/**
 * Sigil — the round character glyph used everywhere a character speaks.
 *
 * Lifted from design_handoff_grimoire/prototype/ui-shared.jsx. The
 * prototype's Sigil branches: real photo if available, otherwise a
 * radial-gradient orb with the character's first letter.
 *
 * Wave 1b uses the SAME branching logic but reads from our typed seed
 * data (`lib/seed/quotes.ts` for color + portrait path) instead of the
 * prototype's window.LV_DATA global.
 *
 * The "ring" prop adds a colored 1.5px halo + faint glow — used in
 * onboarding voice pills, session exercises, verdict drawer.
 */

import Image from "next/image";
import { characters, type CharacterKey } from "@/lib/seed/quotes";

interface SigilProps {
  /** Character whose color/portrait to display. Defaults to Godefroy. */
  name?: CharacterKey;
  size?: number;
  ring?: boolean;
  /**
   * Optional user-uploaded avatar URL (Wave 7f). When present, takes
   * priority over the character portrait — that's how we let users
   * personalise their identity beyond the chosen character. Falls
   * through to character portrait → letter orb if not provided.
   */
  photoUrl?: string | null;
}

export function Sigil({
  name = "Godefroy",
  size = 36,
  ring = true,
  photoUrl,
}: SigilProps) {
  // characters dict has color + portrait path; falls back gracefully if
  // we ever introduce a new character without a portrait.
  const c = characters[name] ?? { color: "#E9B949", portrait: null };

  // Resolve the actual image src: user upload first, then character
  // default, then null (renders the letter orb below).
  const src = photoUrl ?? c.portrait;

  // ── Real-photo path (user upload OR character portrait) ──
  if (src) {
    return (
      <div
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          background: "#1A0F03",
          // Ring + soft glow on the character's color — matches prototype.
          border: ring ? `1.5px solid ${c.color}` : "none",
          boxShadow: ring
            ? `inset 0 0 0 1px rgba(0,0,0,0.5), 0 0 0 1px rgba(0,0,0,0.4), 0 0 ${size * 0.3}px ${c.color}33`
            : "none",
          overflow: "hidden",
          position: "relative",
          flexShrink: 0,
        }}
      >
        <Image
          src={src}
          alt={name}
          width={size}
          height={size}
          unoptimized={photoUrl !== null && photoUrl !== undefined}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            // Sepia + contrast tilt makes a modern photo feel grimoire-old.
            filter: "sepia(0.35) contrast(1.05) saturate(0.85) brightness(0.92)",
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 0,
            // Vignette around the portrait — mimics tarnished gold edges.
            background:
              "radial-gradient(circle at 50% 40%, transparent 40%, rgba(26,15,3,0.35) 100%)",
            pointerEvents: "none",
          }}
        />
      </div>
    );
  }

  // ── Letter-orb fallback for characters without a photo ──
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        // Radial gradient = wax-seal feel using the character's color.
        background: `radial-gradient(circle at 30% 30%, ${c.color}DD, ${c.color}77 70%, ${c.color}22 100%)`,
        border: "1px solid rgba(0,0,0,0.4)",
        boxShadow:
          "inset 0 0 0 1px rgba(255,255,255,0.15), inset 0 -3px 6px rgba(0,0,0,0.3), 0 1px 2px rgba(0,0,0,0.4)",
        display: "grid",
        placeItems: "center",
        fontFamily: "var(--font-display)",
        fontWeight: 900,
        fontSize: size * 0.5,
        color: "#1A0F03",
        textShadow: "0 1px 0 rgba(255,255,255,0.2)",
        flexShrink: 0,
      }}
      aria-label={`Sigil ${name}`}
    >
      {name[0]}
    </div>
  );
}
