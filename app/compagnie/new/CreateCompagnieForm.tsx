/**
 * CreateCompagnieForm — the form for sealing a new compagnie.
 *
 * Wave 2b. Lifted (re-styled) from prototype/screen-flows.jsx →
 * CompagnieCreate. Three fields:
 *   - Nom de la compagnie (TEXT, max 28 chars)
 *   - Sceau de la compagnie (single emoji from SigilPicker)
 *   - Heure de la ration (one of [12, 18, 20, 21, 22])
 *
 * Submit → POST /api/compagnie via useCreateCompagnie. On success we
 * redirect to "/" — the home page's HomeRouter will see the cache
 * invalidation and flip to CompagnieHome.
 *
 * Why preset hours instead of a free 0-23 select?
 *   The prototype uses a 5-pill picker (12/18/20/21/22) which matches
 *   "people get back from work" reality and looks great on a phone.
 *   The server schema accepts 0-23 for individual flexibility, but the
 *   compagnie ration default is one of these five.
 */

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/Button";
import { SigilPicker, SIGILS } from "@/components/compagnie/SigilPicker";
import { useCreateCompagnie } from "@/lib/hooks/useCompagnie";

const RATION_HOUR_PRESETS = [12, 18, 20, 21, 22] as const;
const NAME_MAX_LENGTH = 28;

export function CreateCompagnieForm() {
  const router = useRouter();
  const createCompagnie = useCreateCompagnie();

  // ── Form state — local useState because the form is small and
  // doesn't share state with anyone else. ──
  const [name, setName] = useState("Les Visiteurs");
  const [sigil, setSigil] = useState<string>(SIGILS[0]?.glyph ?? "⚜");
  const [hour, setHour] = useState<number>(20);

  // Submit guard: name must be non-empty.
  const canSubmit = name.trim().length > 0 && !createCompagnie.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    try {
      await createCompagnie.mutateAsync({
        name: name.trim(),
        sigil,
        ration_hour: hour,
      });
      // Success — invalidate fired in the hook; flip to home.
      toast.success("Compagnie scellée. Convoque tes compagnons.");
      router.replace("/");
    } catch (err) {
      // 4xx (validation) — show its French message.
      // 5xx — apiFetch already toasted; we still log here so the
      // dev console has the full error.
      const msg =
        err instanceof Error
          ? err.message
          : "Le sceau a faibli. Essaie encore.";
      toast.error(msg);
    }
  };

  return (
    <main className="tx-night grain relative mx-auto flex min-h-dvh max-w-md flex-col overflow-hidden">
      {/* Top bar — back arrow + title */}
      <header className="flex items-center gap-2.5 border-b border-gr-gold/15 px-4 py-3">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Retour"
          className="text-lg leading-none text-gr-vellum-dim hover:text-gr-gold-bright"
        >
          ←
        </button>
        <div className="flex-1 font-display text-[11px] font-black uppercase tracking-rune text-gr-gold-bright">
          ◆ Sceller une compagnie
        </div>
      </header>

      <form
        onSubmit={handleSubmit}
        className="flex flex-1 flex-col overflow-hidden"
      >
        <div className="no-scrollbar flex-1 overflow-y-auto px-4 py-5">
          {/* Hero text — same as prototype */}
          <div className="t-quote mb-1.5 text-2xl uppercase leading-none text-gr-gold-bright">
            Nomme le feu
          </div>
          <p className="mb-5 text-[11px] italic text-gr-vellum-dim">
            Cinq sièges max. La compagnie partage la même ration.
          </p>

          {/* ── Name ── */}
          <label className="mb-1.5 block font-display text-[10px] uppercase tracking-rune-wide text-gr-vellum-dim">
            Nom de la compagnie
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={NAME_MAX_LENGTH}
            aria-label="Nom de la compagnie"
            className="w-full rounded-sharp border border-gr-gold/30 bg-black/40 px-3 py-3 font-display text-base font-bold uppercase tracking-wide text-gr-gold-bright outline-none focus:border-gr-gold-bright"
          />

          {/* ── Sigil picker ── */}
          <label className="mb-1.5 mt-5 block font-display text-[10px] uppercase tracking-rune-wide text-gr-vellum-dim">
            Sceau de la compagnie
          </label>
          <SigilPicker value={sigil} onChange={setSigil} />

          {/* ── Ration hour preset ── */}
          <label className="mb-1.5 mt-5 block font-display text-[10px] uppercase tracking-rune-wide text-gr-vellum-dim">
            Heure de la ration
          </label>
          <div role="radiogroup" aria-label="Heure de la ration" className="flex gap-1.5">
            {RATION_HOUR_PRESETS.map((h) => {
              const selected = hour === h;
              return (
                <button
                  key={h}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setHour(h)}
                  className="flex-1 rounded-sharp py-2.5 font-display text-sm font-bold transition-colors"
                  style={{
                    background: selected
                      ? "rgba(255,214,107,0.18)"
                      : "rgba(232,215,166,0.04)",
                    border: `1px solid ${selected ? "#FFD66B" : "rgba(233,185,73,0.2)"}`,
                    color: selected ? "#FFD66B" : "#C4A867",
                  }}
                >
                  {h}h
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-[10px] italic text-gr-gold-deep">
            « Ohé, mon bon seigneur, l&apos;heure est venue. »
          </p>
        </div>

        {/* Submit bar — pinned to bottom */}
        <div className="border-t border-gr-gold/15 px-4 py-3">
          <Button
            type="submit"
            variant="gold"
            fullWidth
            disabled={!canSubmit}
          >
            {createCompagnie.isPending
              ? "…on grave dans la cire"
              : "⚔ Sceller la compagnie"}
          </Button>
        </div>
      </form>
    </main>
  );
}
