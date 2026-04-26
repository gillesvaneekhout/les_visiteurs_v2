/**
 * VoiceCaption — shows a single VoiceLine as a caption.
 *
 * This is the Wave 1b stub for what will become an audio player in
 * Wave 4. Every voice line in `lib/seed/voice.ts` has:
 *   - who:  Jacquouille / Godefroy / Jacquart
 *   - line: the French text
 *   - audioUrl: optional (added in Wave 4)
 *
 * Wave 1b: render the line as a styled caption with the speaker's sigil.
 * Wave 4 will swap this for an <audio> player + autoplay-on-mount toggle.
 *
 * Why a component when it's currently just two divs?
 *   So Wave 4 is ONE file change. Every screen that says "Jacquouille
 *   reacts here" already calls <VoiceCaption line={pickVoice(...)} />,
 *   so adding audio playback means editing this file alone.
 */

import { Sigil } from "@/components/Sigil";
import type { VoiceLine } from "@/lib/seed/voice";

interface VoiceCaptionProps {
  line: VoiceLine;
  /** Tighter style for inline use under a CTA. Default: bordered card. */
  variant?: "card" | "inline";
}

export function VoiceCaption({ line, variant = "card" }: VoiceCaptionProps) {
  if (variant === "inline") {
    return (
      <div
        // Inline = a single muted row, no border. Used inside drawers.
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          color: "#8C7A4A",
          fontSize: 11,
          fontStyle: "italic",
        }}
      >
        <Sigil name={line.who} size={20} />
        <span>« {line.line} »</span>
      </div>
    );
  }

  // Card variant — what the prototype shows beneath an exercise prompt.
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "10px 12px",
        borderRadius: 30,
        background: "rgba(232,215,166,0.06)",
        border: "1px solid rgba(233,185,73,0.22)",
      }}
    >
      <Sigil name={line.who} size={28} ring />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontFamily: "var(--font-ui)",
            fontWeight: 700,
            fontSize: 9.5,
            color: "#C4A867",
            letterSpacing: "0.18em",
            textTransform: "uppercase",
          }}
        >
          {line.who} · voix originale
        </div>
        <div
          // The actual line — italic, gold, slight ellipsis if it overflows.
          className="t-quote"
          style={{
            fontSize: 13,
            color: "#FFD66B",
            marginTop: 2,
            lineHeight: 1.2,
            fontStyle: "italic",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          « {line.line} »
        </div>
      </div>
      {/* No play button yet — Wave 4 puts a real audio control here */}
    </div>
  );
}
