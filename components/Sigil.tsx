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
  /**
   * Wave 7g: when true, renders a small green dot in the bottom-right
   * to signal the user is currently online (heartbeat within ~5min).
   * Computed by callers via `isLive(last_active_at)` from useHeartbeat.
   */
  live?: boolean;
}

/**
 * Live-presence dot rendered in the bottom-right corner of a Sigil.
 * Sized as a fraction of the parent so it scales with sigil size.
 */
function LiveDot({ size }: { size: number }) {
  // Dot is ~30% of sigil; minimum 8px so it's still visible at tiny
  // sigil sizes (e.g. the 24px leaderboard rows).
  const dotSize = Math.max(8, size * 0.3);
  // Border thickness — gives the dot breathing room against the avatar
  // so it pops on busy backgrounds.
  const borderWidth = Math.max(1.5, dotSize * 0.18);
  return (
    <span
      aria-label="En ligne"
      style={{
        position: "absolute",
        bottom: 0,
        right: 0,
        width: dotSize,
        height: dotSize,
        borderRadius: "50%",
        background: "#37D67A",
        // Border in the page bg color (ink-2 / coal) so the dot reads
        // as floating "above" the sigil rather than glued to it.
        border: `${borderWidth}px solid #14100B`,
        boxShadow: "0 0 6px rgba(55,214,122,0.55)",
      }}
    />
  );
}

export function Sigil({
  name = "Godefroy",
  size = 36,
  ring = true,
  photoUrl,
  live = false,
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
      <span
        // Outer wrapper hosts the live dot. Inline-block so it doesn't
        // collapse vertical rhythm in flex parents. The avatar circle
        // itself stays exactly the requested `size`.
        style={{
          position: "relative",
          display: "inline-block",
          flexShrink: 0,
        }}
      >
        <span
          style={{
            display: "block",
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
          <span
            style={{
              position: "absolute",
              inset: 0,
              // Vignette around the portrait — mimics tarnished gold edges.
              background:
                "radial-gradient(circle at 50% 40%, transparent 40%, rgba(26,15,3,0.35) 100%)",
              pointerEvents: "none",
            }}
          />
        </span>
        {live && <LiveDot size={size} />}
      </span>
    );
  }

  // ── Letter-orb fallback for characters without a photo ──
  return (
    <span
      style={{
        position: "relative",
        display: "inline-block",
        flexShrink: 0,
      }}
    >
      <span
        style={{
          display: "grid",
          width: size,
          height: size,
          borderRadius: "50%",
          // Radial gradient = wax-seal feel using the character's color.
          background: `radial-gradient(circle at 30% 30%, ${c.color}DD, ${c.color}77 70%, ${c.color}22 100%)`,
          border: "1px solid rgba(0,0,0,0.4)",
          boxShadow:
            "inset 0 0 0 1px rgba(255,255,255,0.15), inset 0 -3px 6px rgba(0,0,0,0.3), 0 1px 2px rgba(0,0,0,0.4)",
          placeItems: "center",
          fontFamily: "var(--font-display)",
          fontWeight: 900,
          fontSize: size * 0.5,
          color: "#1A0F03",
          textShadow: "0 1px 0 rgba(255,255,255,0.2)",
        }}
        aria-label={`Sigil ${name}`}
      >
        {name[0]}
      </span>
      {live && <LiveDot size={size} />}
    </span>
  );
}
