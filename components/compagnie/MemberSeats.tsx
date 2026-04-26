/**
 * MemberSeats — a 5-slot grid showing compagnie members + dotted empty seats.
 *
 * Wave 2b. Used in CompagnieHome and (smaller) in the Compagnie hero.
 *
 * Layout from the prototype's home + the SoloHome's empty-seats block:
 *   - 5 slots arranged horizontally, evenly spaced.
 *   - Filled = round Sigil with the member's character glyph + name.
 *   - Empty = dashed circle silhouette (hint that the seat exists).
 *
 * Why exactly 5?
 *   Per the README: "Compagnie ≤ 5". Five is the cap. We always render
 *   five slots so the visual conveys the rule even when only 1-2
 *   members exist.
 *
 * Click semantics:
 *   When `onMemberClick` is provided, filled slots are buttons; empty
 *   slots are static. The CompagnieHome passes a navigator-to-profile
 *   callback. The leaderboard page does too.
 */

"use client";

import Link from "next/link";

import { Sigil } from "@/components/Sigil";
import type { CompagnieMember } from "@/lib/api/types";
import type { CharacterKey } from "@/lib/seed/quotes";

interface MemberSeatsProps {
  members: CompagnieMember[];
  /**
   * Optional click handler for members. If absent, the seat is
   * non-interactive. We expose the user_id so the parent can route to
   * /profile/[id].
   */
  onMemberClick?: (member: CompagnieMember) => void;
  /** Pixel size of each sigil. Default 44 (CompagnieHome hero). */
  size?: number;
  /** Compact mode: smaller sigils, no name labels. */
  compact?: boolean;
}

const TOTAL_SEATS = 5;

export function MemberSeats({
  members,
  onMemberClick,
  size = 44,
  compact = false,
}: MemberSeatsProps) {
  // Pad to 5 — index 0..members.length-1 are filled, the rest are empty.
  const seats: Array<CompagnieMember | null> = Array.from(
    { length: TOTAL_SEATS },
    (_, i) => members[i] ?? null
  );

  return (
    <div
      className="flex justify-center gap-3"
      aria-label={`${members.length} sur ${TOTAL_SEATS} chevaliers au feu`}
    >
      {seats.map((m, i) => {
        if (m === null) {
          // Dotted empty seat — same silhouette as SoloHome's EmptySeat,
          // but rounded-circle (the home version was head+body capsule;
          // the compagnie version is simpler since these are visually
          // sigil-replacements).
          return <EmptySeat key={`empty-${i}`} size={size} />;
        }

        const character = (m.favorite_character ??
          "Godefroy") as CharacterKey;

        // ── Filled seat ──
        // We branch on whether onMemberClick is provided so static
        // contexts (e.g. read-only previews) don't render buttons.
        const inner = (
          <div
            className="flex flex-col items-center gap-1.5"
            style={{ width: size + 8 }}
          >
            <Sigil name={character} size={size} ring />
            {!compact && (
              <div className="max-w-full truncate font-display text-[10px] font-bold uppercase tracking-rune text-gr-vellum">
                {m.display_name}
              </div>
            )}
          </div>
        );

        if (onMemberClick) {
          return (
            <button
              key={m.user_id}
              type="button"
              onClick={() => onMemberClick(m)}
              aria-label={`Voir le blason de ${m.display_name}`}
              className="cursor-pointer rounded-sharp focus:outline-none focus-visible:ring-1 focus-visible:ring-gr-gold-bright"
            >
              {inner}
            </button>
          );
        }

        // Default: navigate to the member's profile page if no handler.
        return (
          <Link
            key={m.user_id}
            href={`/profile/${m.user_id}`}
            aria-label={`Voir le blason de ${m.display_name}`}
            className="rounded-sharp focus:outline-none focus-visible:ring-1 focus-visible:ring-gr-gold-bright"
          >
            {inner}
          </Link>
        );
      })}
    </div>
  );
}

/**
 * Single dotted-outline empty seat — circle silhouette only.
 * Sized to match the filled seats for consistent rhythm.
 */
function EmptySeat({ size }: { size: number }) {
  return (
    <div
      className="grid place-items-center"
      style={{ width: size + 8 }}
      aria-hidden
    >
      <div
        className="rounded-full border-dashed"
        style={{
          width: size,
          height: size,
          borderWidth: 1.5,
          borderColor: "rgba(233,185,73,0.4)",
        }}
      />
    </div>
  );
}
