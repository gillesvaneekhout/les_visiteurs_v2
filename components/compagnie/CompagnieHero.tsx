/**
 * CompagnieHero — the gold-edged card at the top of CompagnieHome.
 *
 * Wave 2b. Shows:
 *   - Wax seal with sigil + compagnie name + "Ration à 20h"
 *   - Invite code (the 5-letter `TWIST` style code) with a tap-to-copy
 *     affordance — this is THE retention loop. Copy → paste in WhatsApp
 *     to invite a friend.
 *   - The 5 seats (filled + empty) below the name.
 *
 * Lifted from screen-flows.jsx → CompagnieCreate's `step === 1`
 * preview block, plus the home-screen header. The preview was a
 * one-shot post-create card; we re-use the visual language here as
 * the persistent home hero so the user can always glance at "who's at
 * my feu, and how do I invite more".
 */

"use client";

import { useState } from "react";
import { toast } from "sonner";

import { MemberSeats } from "@/components/compagnie/MemberSeats";
import type { Compagnie, CompagnieMember } from "@/lib/api/types";

interface CompagnieHeroProps {
  compagnie: Compagnie;
  members: CompagnieMember[];
}

export function CompagnieHero({
  compagnie,
  members,
}: CompagnieHeroProps) {
  // ── Tap-to-copy invite code ──
  // We track copied state for ~1.5s so the button can flash a "✓"
  // confirmation. Sonner toasts the same in case the visual nudge is
  // missed.
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      // navigator.clipboard is available in all modern browsers; the
      // fallback (document.execCommand) is deprecated but still works
      // — we keep the surface minimal here and let the platform toast
      // the failure if it can't write.
      await navigator.clipboard.writeText(compagnie.invite_code);
      setCopied(true);
      toast.success("Sceau copié. Colle-le dans WhatsApp.", {
        duration: 1500,
      });
      window.setTimeout(() => setCopied(false), 1500);
    } catch (err) {
      // Most likely cause: not in a secure context (HTTP). Surface a
      // friendly message; the user can long-press to copy manually.
      toast.error(
        err instanceof Error
          ? `Copie refusée : ${err.message}`
          : "Copie refusée. Sélectionne le code à la main."
      );
    }
  };

  const memberCount = members.length;
  const ration = compagnie.ration_hour;
  const rationLabel = `${ration.toString().padStart(2, "0")}h${ration < 10 ? "0" : ""}`;

  return (
    <section
      // Same gold-edged hero card visual language as the ration card on
      // SoloHome — gradient leather background, gold inset shadow.
      className="relative mb-4 rounded-phone border border-gr-gold-deep px-4 py-5"
      style={{
        background: "linear-gradient(180deg, #4A3010 0%, #2B1D11 100%)",
        boxShadow:
          "inset 0 0 0 1px rgba(233,185,73,0.18), inset 0 0 30px rgba(0,0,0,0.5), 0 4px 12px rgba(0,0,0,0.4)",
      }}
      aria-label={`Compagnie ${compagnie.name}`}
    >
      <div className="flex flex-col items-center">
        {/* Wax-seal preview with sigil — lifted verbatim from prototype */}
        <div
          className="mb-3 grid place-items-center rounded-full border"
          style={{
            width: 72,
            height: 72,
            background:
              "radial-gradient(circle at 35% 30%, #E9B949 0%, #B8841C 55%, #6E5210 100%)",
            borderColor: "#4A3010",
            boxShadow:
              "0 8px 28px rgba(0,0,0,0.6), inset 0 2px 4px rgba(255,214,107,0.4)",
          }}
          aria-hidden
        >
          <div
            className="text-3xl"
            style={{
              color: "#1A130A",
              textShadow: "0 1px 0 rgba(255,255,255,0.15)",
            }}
          >
            {compagnie.sigil}
          </div>
        </div>

        <div className="t-quote text-center text-2xl uppercase leading-tight text-gr-gold-bright">
          {compagnie.name}
        </div>
        <div className="mt-1 text-[11px] italic text-gr-vellum-dim">
          {/* Member count + ration time. Singular/plural-aware French. */}
          {memberCount} {memberCount === 1 ? "chevalier" : "chevaliers"} ·
          ration à {rationLabel}
        </div>

        {/* Member seats — clickable to navigate to /profile/[id] via Link */}
        <div className="mt-4 w-full">
          <MemberSeats members={members} size={42} />
        </div>

        {/* ── Invite code with tap-to-copy ── */}
        <div className="mt-5 w-full rounded-sharp border border-gr-gold/30 bg-black/40 px-3 py-3">
          <div className="font-display text-[9.5px] uppercase tracking-rune-wide text-gr-vellum-dim">
            ◆ Mot de passe du feu
          </div>
          <div className="mt-1 flex items-center gap-2">
            <div
              className="flex-1 select-all font-mono text-2xl font-black tracking-[0.3em] text-gr-gold-bright"
              aria-label={`Code d'invitation ${compagnie.invite_code}`}
            >
              {compagnie.invite_code}
            </div>
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copier le code d'invitation"
              className="rounded-sharp border border-gr-gold/30 bg-gr-vellum/5 px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-rune text-gr-vellum-3 transition-colors hover:border-gr-gold-bright hover:text-gr-gold-bright"
            >
              {copied ? "✓ Copié" : "⎘ Copier"}
            </button>
          </div>
          <div className="mt-1 text-[10px] italic text-gr-gold-deep">
            Colle-le dans WhatsApp pour convoquer un compagnon.
          </div>
        </div>
      </div>
    </section>
  );
}
