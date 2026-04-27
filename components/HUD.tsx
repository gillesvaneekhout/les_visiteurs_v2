/**
 * HUD — top bar shown during a /session run.
 *
 * Three visible bits:
 *   1. Quit (✕) — left edge. Bails out of the session.
 *   2. Progress bar — fills as the user advances through exercises.
 *   3. Hearts — three of them. Filled = remaining; dim = lost.
 *
 * Lifted from screen-session.jsx → ExerciseHeader. Same visual, just
 * re-typed and componentized so it can sit at the top of the session
 * page no matter which exercise is rendered below.
 *
 * NOTE: this differs from the prototype's other "HUD" (the one shown
 * on the home screen with streak/xp/rank/mastered counters). That one
 * isn't needed for Wave 1b (we don't have streak/xp from the API yet)
 * — it'll come back in Wave 2 when we wire real profile data.
 */

import { Heart } from "@/components/ui/Heart";

interface HUDProps {
  /** Current step (1-based). When step===total the bar is full. */
  step: number;
  total: number;
  /** Hearts remaining (0-3). 0 = ration romping. */
  hearts: number;
  /** Called when user taps the X. Confirm dialog handled by the page. */
  onQuit: () => void;
}

export function HUD({ step, total, hearts, onQuit }: HUDProps) {
  // Pct fills the bar — clamp 0-100 to be safe if step > total briefly.
  const pct = Math.min(100, Math.max(0, (step / total) * 100));

  return (
    <div
      // Same layout vocabulary as prototype's ExerciseHeader. Wave 7h
      // — added position:relative + z-index so nothing in the
      // exercise body below can stack over the HUD's controls (Gilles
      // reported the quit X became unclickable mid-ration).
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        // Reduced horizontal padding from 14 → 8 to give the bigger
        // quit button room — net layout shift is zero because the
        // button itself absorbs the difference.
        padding: "10px 8px",
        borderBottom: "1px solid rgba(233,185,73,0.15)",
        position: "relative",
        zIndex: 10,
      }}
    >
      <button
        onClick={onQuit}
        // Plain ✕ icon — accessible label, no styling drama.
        aria-label="Abandonner la ration"
        // Wave 7h: enlarged tap target from 24×24 → 44×44 (Apple's
        // recommended minimum). The visible glyph stays 18px, but
        // the hit area now meets accessibility guidelines and works
        // reliably on mobile Safari which was sometimes missing the
        // smaller target. touchAction:manipulation stops iOS from
        // double-tap-to-zoom delaying the click.
        style={{
          background: "transparent",
          border: "none",
          color: "#8C7A4A",
          cursor: "pointer",
          padding: 0,
          display: "grid",
          placeItems: "center",
          width: 44,
          height: 44,
          // Compensate for the bigger button so the visible row keeps
          // its tight layout — pulls the icon back to where it lived
          // visually without adding horizontal whitespace.
          marginLeft: -8,
          touchAction: "manipulation",
          WebkitTapHighlightColor: "rgba(255,214,107,0.2)",
        }}
      >
        <svg
          width={18}
          height={18}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.6}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 5l14 14 M19 5l-14 14" />
        </svg>
      </button>

      {/* Progress bar — gradient red→gold mirrors the "blood-into-light" motif */}
      <div
        style={{
          flex: 1,
          height: 6,
          background: "rgba(0,0,0,0.4)",
          borderRadius: 3,
          border: "1px solid rgba(233,185,73,0.22)",
          overflow: "hidden",
        }}
        role="progressbar"
        aria-valuenow={step}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-label={`Étape ${step} sur ${total}`}
      >
        <div
          style={{
            height: "100%",
            width: `${pct}%`,
            background:
              "linear-gradient(90deg, #C8392A, #E9B949 60%, #FFD66B)",
            transition: "width 0.4s",
          }}
        />
      </div>

      {/* Hearts — visually 3 always, dimmed when spent */}
      <div
        style={{ display: "flex", gap: 2 }}
        aria-label={`Tu as ${hearts} cœurs sur 3`}
      >
        {[1, 2, 3].map((i) => (
          <Heart key={i} filled={i <= hearts} size={14} />
        ))}
      </div>
    </div>
  );
}
