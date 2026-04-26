/**
 * ShareToWhatsApp — wraps `navigator.share()` for the "balancer-au-groupe"
 * button. Falls back to a download link on desktop / unsupported browsers.
 *
 * Wave 2b. Per the README's share-card section:
 *   - On mobile: navigator.share({ files: [pngBlob], text: '...' })
 *     — pops the OS share sheet, user picks WhatsApp, image gets pasted.
 *   - On desktop / no Web Share API: download the PNG so the user can
 *     drop it into a WhatsApp Web window manually.
 *
 * The PNG itself is rendered server-side by /api/share/[kind] using
 * @vercel/og — see lib/api/types.ts ShareCardKind. This component is
 * just the client-side share button + fetch + handoff.
 *
 * Why not just open wa.me/?text=...?
 *   That works for text, but the design calls for a wax-seal image
 *   share card with the quote rendered in Cinzel. Pasting an image
 *   into WhatsApp via a deep-link doesn't work cross-platform. The
 *   navigator.share + files path is the only reliable mobile flow.
 */

"use client";

import { useState } from "react";
import { toast } from "sonner";

import type { ShareCardKind } from "@/lib/api/types";

interface ShareToWhatsAppProps {
  /** Which share-card variant to render. */
  kind: ShareCardKind;
  /** Display name on the card footer. */
  user: string;
  /** Optional rank key for the footer ("Chevalier", etc.). */
  rankKey?: "pelerin" | "ecuyer" | "chevalier" | "seigneur";
  /**
   * Kind-specific payload — JSON-stringified into the `data` query
   * param. Examples per kind:
   *   sceau:   { quote_id, text }
   *   streak:  { days }
   *   verdict: { correct, total }
   *   fail:    { quote_id, hearts_lost }
   */
  data?: Record<string, unknown>;
  /** Caption text to surface alongside the image in the share sheet. */
  caption?: string;
  /** Override the button label (rare). */
  label?: string;
  /** Render as full-width primary, or pill secondary. */
  variant?: "primary" | "secondary";
}

export function ShareToWhatsApp({
  kind,
  user,
  rankKey,
  data,
  caption = "Tenu au feu de Montmirail.",
  label = "⚜ WhatsApp",
  variant = "primary",
}: ShareToWhatsAppProps) {
  const [busy, setBusy] = useState(false);

  const handleShare = async () => {
    if (busy) return;
    setBusy(true);

    // Build the API URL. We URL-encode `data` because it can contain
    // spaces and accents (French quotes especially).
    const params = new URLSearchParams({
      user,
      ...(rankKey ? { rank_key: rankKey } : {}),
      ...(data ? { data: JSON.stringify(data) } : {}),
      // Cache-bust the OG image so consecutive shares for the same
      // quote produce different URLs (some clients aggressively cache
      // OG images by URL).
      t: Date.now().toString(),
    });
    const url = `/api/share/${kind}?${params.toString()}`;

    try {
      // ── Step 1: fetch the PNG bytes from the API ──
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const blob = await res.blob();
      const file = new File([blob], `grimoire-${kind}.png`, {
        type: "image/png",
      });

      // ── Step 2: try Web Share API with files ──
      // canShare is feature-detection — true means navigator.share
      // will accept this set of files. If false, we go to fallback.
      const nav = navigator as Navigator & {
        canShare?: (data: ShareData & { files?: File[] }) => boolean;
      };

      if (nav.canShare && nav.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          text: caption,
          // The "title" hint shows up in some share targets; matches
          // the brand voice.
          title: "Le Grimoire de Montmirail",
        });
        return;
      }

      // ── Step 3: desktop / unsupported fallback — download ──
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `grimoire-${kind}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      // Revoke after a tick so the browser had time to start the download.
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      toast(
        "Image téléchargée. Colle-la dans WhatsApp depuis ton ordi.",
        { duration: 3000 }
      );
    } catch (err) {
      // AbortError = user dismissed the OS share sheet. That's not
      // a problem — silent return.
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      toast.error(
        err instanceof Error
          ? `Le partage s'est rompu : ${err.message}`
          : "Le partage s'est rompu."
      );
    } finally {
      setBusy(false);
    }
  };

  // Primary = green WhatsApp accent. Secondary = standard ghost button.
  if (variant === "primary") {
    return (
      <button
        type="button"
        onClick={handleShare}
        disabled={busy}
        // WhatsApp green accent — lifted from prototype's screen-flows.jsx
        className="rounded-sharp px-3 py-2.5 font-display text-[11.5px] font-bold uppercase tracking-rune transition-colors disabled:opacity-50"
        style={{
          background: "rgba(37,211,102,0.1)",
          border: "1px solid rgba(37,211,102,0.5)",
          color: "#7DDB99",
        }}
      >
        {busy ? "…on grave" : label}
      </button>
    );
  }

  // Secondary = ghost button.
  return (
    <button
      type="button"
      onClick={handleShare}
      disabled={busy}
      className="btn-ghost"
    >
      {busy ? "…on grave" : label}
    </button>
  );
}
