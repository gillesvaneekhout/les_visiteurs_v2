/**
 * Portrait — character medallion (the bigger, framed version of Sigil).
 *
 * Two paths:
 *   1. SVG portraits (Godefroy / Jacquart / Beatrice) — render the inline
 *      SVG markup from `lib/seed/portraits.ts` via dangerouslySetInnerHTML
 *      inside an <svg> wrapper.
 *   2. Photo portrait (Jacquouille only) — render via Next.js <Image>.
 *
 * Why dangerouslySetInnerHTML and not JSX inline?
 *   The SVG markup ships from the design handoff as a long string of
 *   <path>/<circle>/<defs>. Rewriting each into JSX would be ~200 lines
 *   per character. Setting innerHTML keeps the seed as the source of
 *   truth — any new portrait added to portraits.ts works automatically.
 *   The strings are static, owner-controlled, never user input — so
 *   the "dangerously" part is safe here.
 *
 * Use this component anywhere you need a sizable (60px+) character
 * medallion. For tiny inline use (<40px), use <Sigil /> instead — it's
 * lighter and uses the radial-gradient orb fallback.
 */

import Image from "next/image";
import {
  portraits,
  photoPortraits,
  type PortraitName,
} from "@/lib/seed/portraits";

interface PortraitProps {
  name: PortraitName;
  size?: number;
  /** Show the colored ring and soft glow. Defaults to true. */
  ring?: boolean;
}

export function Portrait({ name, size = 96, ring = true }: PortraitProps) {
  // ── Photo branch (Jacquouille uses a real photo) ──
  const photo = photoPortraits[name];
  if (photo) {
    return (
      <div
        style={{
          width: size,
          height: size,
          borderRadius: "50%",
          background: "#1A0F03",
          border: ring ? `2px solid ${photo.ring}` : "none",
          boxShadow: ring
            ? `inset 0 0 0 1px rgba(0,0,0,0.5), 0 0 ${size * 0.3}px ${photo.ring}33`
            : "none",
          overflow: "hidden",
          position: "relative",
        }}
      >
        <Image
          src={photo.src}
          alt={name}
          width={size}
          height={size}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            filter: "sepia(0.35) contrast(1.05) saturate(0.85) brightness(0.92)",
          }}
        />
      </div>
    );
  }

  // ── SVG branch — render the curated grimoire-frame SVG ──
  // Type guard: photo branch covered Jacquouille so what's left is in `portraits`.
  const spec =
    name in portraits
      ? portraits[name as Exclude<PortraitName, "Jacquouille">]
      : null;
  if (!spec) {
    // Should never happen given the typed PortraitName, but renders something
    // visible if a future name is added without spec.
    return null;
  }

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        overflow: "hidden",
        background: spec.bg,
        border: ring ? `2px solid ${spec.ring}` : "none",
        boxShadow: ring
          ? `inset 0 0 0 1px rgba(0,0,0,0.5), 0 0 ${size * 0.3}px ${spec.ring}33`
          : "none",
      }}
      aria-label={`Portrait ${name}`}
    >
      <svg
        viewBox="0 0 100 100"
        width="100%"
        height="100%"
        // Static markup from typed seed data. Safe.
        dangerouslySetInnerHTML={{ __html: spec.svg }}
      />
    </div>
  );
}
