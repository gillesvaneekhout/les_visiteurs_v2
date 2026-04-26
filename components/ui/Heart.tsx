/**
 * Heart — the session's "lives" indicator.
 *
 * In the prototype (screen-session.jsx) hearts are just ♥ emojis with
 * varying opacity. We render a small SVG so we can:
 *   - Use the actual blood-red gr-blood-bright token at full opacity
 *   - Drop opacity to 0.25 for spent hearts (matches prototype)
 *   - Add a tasteful hover/scale animation later if we want
 *
 * No animation here yet — the verdict drawer is where the heart-loss
 * "shake" lives. Keep this component dumb and presentational.
 */

interface HeartProps {
  /** True = full red heart. False = dimmed silhouette. */
  filled: boolean;
  size?: number;
}

export function Heart({ filled, size = 14 }: HeartProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      // aria-hidden: we always show 3 hearts as a group; the parent
      // screen-reader label ("Tu as 2 vies") is more useful than each heart.
      aria-hidden
      style={{ opacity: filled ? 1 : 0.25 }}
    >
      <path
        // Classic heart silhouette, filled. Red on gold panel = blood-on-leather.
        d="M12 21s-7-4.5-9.5-9C1 9 2 5 6 5c2 0 3 1 6 4 3-3 4-4 6-4 4 0 5 4 3.5 7-2.5 4.5-9.5 9-9.5 9z"
        fill="#C8392A"
      />
    </svg>
  );
}
