/**
 * WaxSeal — the round red emblem at the heart of the brand.
 *
 * Uses the `.wax-seal` class from globals.css which renders the radial
 * gradient and inset shadows that make it look like real wax.
 *
 * Sizing: defaults to the 56px hero size the prototype uses on the
 * outro screen. Override with the `size` prop for smaller seals
 * (e.g. inline within copy).
 *
 * Children render INSIDE the seal, centered. Pass a single character
 * or short rune (⚜, ✓, ✗). Don't pass a paragraph — it'll spill.
 */

import { type ReactNode } from "react";

interface WaxSealProps {
  children?: ReactNode;
  /** Pixel size — default 56px (hero), drop to 18-24 for inline. */
  size?: number;
  /** Override the standard red wax for verdict drawer accents. */
  color?: "blood" | "gold";
  className?: string;
}

export function WaxSeal({
  children,
  size = 56,
  color = "blood",
  className,
}: WaxSealProps) {
  // For the gold variant we override the gradient inline since CSS
  // class assumes blood. The .wax-seal class still gives us the
  // shape, shadow, and typography baseline.
  const goldStyle =
    color === "gold"
      ? {
          background:
            "radial-gradient(circle at 35% 30%, #FFD66B 0%, #B8841C 55%, #6E5210 100%)",
          color: "#1A130A",
        }
      : {};

  return (
    <div
      className={`wax-seal ${className ?? ""}`}
      style={{
        width: size,
        height: size,
        // Scale the inner glyph down with the seal — Cinzel/Telefon at the
        // hero size is ~18px, scale linearly from there.
        fontSize: Math.round(size * 0.32),
        ...goldStyle,
      }}
      aria-hidden
    >
      {children}
    </div>
  );
}
