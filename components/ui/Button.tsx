/**
 * Button — gold and ghost variants.
 *
 * The Grimoire has TWO button voices and only two:
 *   - GOLD: primary CTA. The thing the user came here to do.
 *           Ration starts. Vows are sworn. Compagnies are sealed.
 *   - GHOST: outlined alternative. "Continue solo", "Cancel", "Back".
 *           Always exists in dialogue with a gold button.
 *
 * The actual look is in `app/globals.css` (`.btn-gold`, `.btn-ghost`)
 * — those classes were lifted verbatim from the prototype's
 * grimoire.css. We just wrap them with React semantics here.
 *
 * Why a component when the CSS class already does the work?
 *   1. A single place to add disabled/loading/icon affordances later.
 *   2. Forward refs cleanly so framer-motion / form libraries can target.
 *   3. Type the `variant` so callers can't mistype "gohst".
 */

import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type ButtonVariant = "gold" | "ghost";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  /** Renders the button at full container width — common in the prototype. */
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "gold", fullWidth = false, className, children, ...rest }, ref) => {
    return (
      <button
        ref={ref}
        // The CSS classes do the heavy lifting.
        // We only add Tailwind for layout-y concerns (width).
        className={cn(
          variant === "gold" ? "btn-gold" : "btn-ghost",
          fullWidth && "w-full",
          className
        )}
        {...rest}
      >
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";
