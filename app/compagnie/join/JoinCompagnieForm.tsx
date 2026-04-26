/**
 * JoinCompagnieForm — paste a 5-letter code, see a live preview, confirm.
 *
 * Wave 2b. Lifted from prototype/screen-flows.jsx → CompagnieJoin.
 *
 * Behavior:
 *   - The user types/pastes a code. We normalise to uppercase A-Z and
 *     clamp to 5 characters as they type.
 *   - As soon as the code is exactly 5 letters, useCompagniePreview
 *     fires GET /api/compagnie/[code].
 *     - 200 → render the wax-seal preview card (name + sigil + count).
 *     - 404 → render "Aucune compagnie sous ce sceau, ribaud." and
 *       disable the join button.
 *   - When the user confirms, useJoinCompagnie POSTs and on success
 *     we navigate to "/" (home flips to CompagnieHome).
 *
 * Edge case: is_member: true on the preview means the user is already
 * in this compagnie. We treat that as "no-op, just go home" — the
 * confirm button still works but shows a friendlier label.
 */

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/Button";
import {
  useCompagniePreview,
  useJoinCompagnie,
} from "@/lib/hooks/useCompagniePreview";
import type { ApiCallError } from "@/lib/api/client";

const CODE_LENGTH = 5;

export function JoinCompagnieForm() {
  const router = useRouter();
  const [code, setCode] = useState("");

  // Normalise: uppercase, A-Z only, max 5. Anything else is dropped.
  // Note: we don't constrain to A-Z in the regex above the input —
  // we constrain on each setCode so paste-with-numbers doesn't bork.
  const normalised = code.toUpperCase().replace(/[^A-Z]/g, "").slice(0, CODE_LENGTH);

  const preview = useCompagniePreview(normalised);
  const joinCompagnie = useJoinCompagnie();

  // Has the lookup completed without finding a compagnie?
  const isComplete = normalised.length === CODE_LENGTH;
  const notFound =
    isComplete &&
    preview.isError &&
    (preview.error as ApiCallError | undefined)?.status === 404;
  const found = isComplete && !preview.isError && preview.data;
  const lookingUp = isComplete && preview.isLoading;

  const handleJoin = async () => {
    if (!found || joinCompagnie.isPending) return;

    try {
      await joinCompagnie.mutateAsync(normalised);
      toast.success("Tu t'es assis au feu. La compagnie compte un de plus.");
      router.replace("/");
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : "Impossible de rejoindre. Réessaie.";
      toast.error(msg);
    }
  };

  return (
    <main className="tx-night grain relative mx-auto flex min-h-dvh max-w-md flex-col overflow-hidden">
      {/* Top bar */}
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
          ◆ Rejoindre une compagnie
        </div>
      </header>

      <div className="no-scrollbar flex-1 overflow-y-auto px-4 py-5">
        <div className="t-quote mb-1.5 text-2xl uppercase leading-none text-gr-gold-bright">
          Le mot de passe
        </div>
        <p className="mb-5 text-[11px] italic text-gr-vellum-dim">
          Reçu sur WhatsApp ou de vive voix. Cinq lettres en majuscules.
        </p>

        <input
          type="text"
          value={normalised}
          onChange={(e) => setCode(e.target.value)}
          placeholder="TWIST"
          autoCapitalize="characters"
          autoCorrect="off"
          spellCheck={false}
          maxLength={CODE_LENGTH}
          aria-label="Code d'invitation"
          className="w-full rounded-sharp border border-gr-gold/30 bg-black/40 px-3 py-4 text-center font-display text-3xl font-black tracking-[0.4em] text-gr-gold-bright outline-none focus:border-gr-gold-bright"
        />

        {/* Preview / lookup states */}
        {lookingUp && (
          <div className="mt-5 text-center text-[11px] italic text-gr-vellum-dim">
            On cherche le sceau…
          </div>
        )}

        {found && (
          <div
            className="mt-5 flex items-center gap-3 rounded-sharp px-3 py-3"
            style={{
              background: "rgba(255,214,107,0.06)",
              border: "1px solid rgba(233,185,73,0.4)",
            }}
          >
            {/* Wax-seal preview */}
            <div
              className="grid h-12 w-12 place-items-center rounded-full text-2xl"
              style={{
                background:
                  "radial-gradient(circle at 35% 30%, #E9B949 0%, #B8841C 55%, #6E5210 100%)",
                color: "#1A130A",
              }}
              aria-hidden
            >
              {preview.data?.compagnie.sigil}
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-display text-sm font-black uppercase tracking-rune text-gr-gold-bright">
                {preview.data?.compagnie.name}
              </div>
              <div className="mt-0.5 text-[11px] text-gr-vellum-3">
                {preview.data?.member_count}{" "}
                {preview.data?.member_count === 1
                  ? "chevalier"
                  : "chevaliers"}{" "}
                · ration à{" "}
                {preview.data?.compagnie.ration_hour
                  .toString()
                  .padStart(2, "0")}
                h
              </div>
              {preview.data?.is_member && (
                <div className="mt-1 text-[10px] italic text-gr-moss-bright">
                  Tu y es déjà.
                </div>
              )}
            </div>
          </div>
        )}

        {notFound && (
          <div className="mt-5 text-center text-[11px] italic text-gr-blood-bright">
            ✕ Aucune compagnie sous ce sceau, ribaud.
          </div>
        )}
      </div>

      {/* Submit bar */}
      <div className="border-t border-gr-gold/15 px-4 py-3">
        <Button
          type="button"
          variant="gold"
          fullWidth
          onClick={handleJoin}
          disabled={!found || joinCompagnie.isPending}
        >
          {joinCompagnie.isPending
            ? "…on s'assied"
            : preview.data?.is_member
              ? "⚔ Retourner au feu"
              : "⚔ S'asseoir au feu"}
        </Button>
      </div>
    </main>
  );
}
