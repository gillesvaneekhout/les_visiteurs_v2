/**
 * VoiceCaption — shows a single VoiceLine as a caption.
 *
 * Wave 1b: text-only stub.
 * Wave 4c: when the line carries an `audioUrl`, autoplay on mount and
 *   render a small replay button. When `audioUrl` is null, the original
 *   text-only caption renders unchanged — graceful degrade is the
 *   contract until Gilles records the voice bank.
 *
 * Why a component when it's currently mostly two divs
 * ───────────────────────────────────────────────────
 *   Every screen that says "Jacquouille reacts here" calls
 *   <VoiceCaption line={pickVoice(...)} />. Threading the audio policy
 *   through this single component (autoplay + mute respect + replay
 *   button) means the rest of the app keeps using the same one-liner.
 *   Verdict, Outro, Onboarding intro — no changes needed elsewhere.
 *
 * Autoplay caveat
 * ───────────────
 *   Browsers block autoplay until the user has interacted with the
 *   page. In practice the session UI requires multiple taps before the
 *   first VoiceCaption mounts (start ration → answer first exercise),
 *   so autoplay works. If it ever fails, `playVoiceLine` swallows the
 *   AbortError and the user can hit the replay button. The text caption
 *   is always visible regardless.
 */

"use client";

import { useEffect } from "react";
import { Sigil } from "@/components/Sigil";
import type { VoiceLine } from "@/lib/seed/voice";
import { playVoiceLine } from "@/lib/audio/player";

interface VoiceCaptionProps {
  line: VoiceLine;
  /** Tighter style for inline use under a CTA. Default: bordered card. */
  variant?: "card" | "inline";
  /**
   * Skip autoplay on mount. Useful for screens that show many captions
   * at once (e.g. a feed) where blasting them all in sequence would be
   * noisy. Default: false (autoplay if there's an audioUrl).
   */
  noAutoplay?: boolean;
}

export function VoiceCaption({
  line,
  variant = "card",
  noAutoplay = false,
}: VoiceCaptionProps) {
  // Autoplay on mount when the line has audio. We only fire once per
  // mount — keying on `line.line` so a parent that swaps the line in
  // place (rare, but possible) re-fires; otherwise React will re-mount
  // us via key and trigger this naturally.
  //
  // playVoiceLine internally respects voice_pref='mute' (see
  // lib/audio/player.ts), so we don't have to gate the call here.
  useEffect(() => {
    if (noAutoplay) return;
    if (!line.audioUrl) return;
    playVoiceLine(line);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [line.audioUrl]);

  // Replay handler — same call as autoplay but bound to the button.
  const handleReplay = () => {
    if (line.audioUrl) playVoiceLine(line);
  };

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
        {line.audioUrl && (
          <button
            type="button"
            onClick={handleReplay}
            aria-label="Rejouer la voix"
            // Tiny inline play button — kept understated to match the
            // muted text styling.
            style={{
              border: "none",
              background: "transparent",
              color: "#C4A867",
              cursor: "pointer",
              fontSize: 12,
              padding: 0,
              lineHeight: 1,
            }}
          >
            ▶
          </button>
        )}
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
      {/*
        Play/replay button — only shown when audio actually exists. When
        it doesn't (the common case until clips are recorded), we keep
        the layout clean with no orphan icon.
      */}
      {line.audioUrl && (
        <button
          type="button"
          onClick={handleReplay}
          aria-label="Rejouer la voix"
          style={{
            display: "grid",
            placeItems: "center",
            width: 32,
            height: 32,
            borderRadius: 16,
            border: "1px solid rgba(233,185,73,0.35)",
            background: "rgba(0,0,0,0.4)",
            color: "#FFD66B",
            cursor: "pointer",
            fontSize: 14,
            lineHeight: 1,
            padding: 0,
          }}
        >
          ▶
        </button>
      )}
    </div>
  );
}
