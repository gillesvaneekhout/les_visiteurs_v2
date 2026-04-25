import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Concatenate Tailwind class strings safely.
 *
 * - clsx handles conditional / array / object class inputs
 * - twMerge resolves Tailwind conflicts (e.g. cn("px-2", "px-4") → "px-4")
 *
 * Usage:
 *   <button className={cn("btn-gold", isLoading && "opacity-50", className)} />
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
