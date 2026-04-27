/**
 * SettingsForm — the réglages screen.
 *
 * Per the prototype's Settings component (screen-flows.jsx ~line 182).
 * Items (in order):
 *   - Voice preference (radio: Jacquouille / Godefroy / Mute)
 *   - Notifications on/off (toggle)
 *   - Ration hour (number picker, 6-23)
 *   - Leave compagnie (placeholder for Wave 2 — disabled if no compagnie)
 *   - Data export (placeholder — Wave 4)
 *   - Sign out (calls supabase.auth.signOut())
 *   - App version footer (hardcoded — package.json reads aren't trivial
 *     in client components; kept simple for Wave 1b)
 *
 * State: react-hook-form for the form bits, mutating PATCH /api/profile
 * via useUpdateProfile() on each change (auto-save, no submit button).
 *
 * Why auto-save?
 *   The prototype shows immediate feedback on every toggle. If we had
 *   a submit button users would forget to press it.
 */

"use client";

import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  useProfile,
  useUpdateProfile,
} from "@/lib/hooks/useProfile";
import {
  useCompagnie,
  useLeaveCompagnie,
} from "@/lib/hooks/useCompagnie";
import type { Profile } from "@/lib/api/types";
import { Sigil } from "@/components/Sigil";
import type { CharacterKey } from "@/lib/seed/quotes";

interface SettingsFormProps {
  userEmail: string | null;
}

type FormValues = Pick<
  Profile,
  "voice_pref" | "notifs_on" | "ration_hour" | "display_name"
>;

export function SettingsForm({ userEmail }: SettingsFormProps) {
  const router = useRouter();
  const { data: profile, isLoading } = useProfile();
  const updateProfile = useUpdateProfile();
  // Wave 2b: real compagnie state. The "Lever le camp" button is now
  // live and uses useLeaveCompagnie when the user has one.
  const { data: compagnieData } = useCompagnie();
  const leaveCompagnie = useLeaveCompagnie();
  const compagnie = compagnieData?.compagnie ?? null;
  const memberCount = compagnieData?.members.length ?? 0;

  // ── Form setup ──
  // We use react-hook-form for `watch` + `setValue` only; each select/toggle
  // is fully controlled and PATCHes on change. No `register` spread on the
  // controls — would conflict with our explicit onChange handlers.
  const { watch, setValue } = useForm<FormValues>({
    defaultValues: {
      voice_pref: "jacquouille",
      notifs_on: true,
      ration_hour: 20,
      display_name: "",
    },
  });

  // Hydrate the form once the profile arrives.
  useEffect(() => {
    if (profile) {
      setValue("voice_pref", profile.voice_pref);
      setValue("notifs_on", profile.notifs_on);
      setValue("ration_hour", profile.ration_hour);
      setValue("display_name", profile.display_name);
    }
  }, [profile, setValue]);

  // Watch the values so we can auto-PATCH on change. We only PATCH on
  // *explicit* user actions (handler functions below) — watching is
  // here for the rendered values.
  const voicePref = watch("voice_pref");
  const notifsOn = watch("notifs_on");
  const rationHour = watch("ration_hour");
  const displayName = watch("display_name");

  // ── Auto-save helper — debounce-less PATCH. Each change is its own commit. ──
  const save = async (patch: Partial<FormValues>) => {
    try {
      await updateProfile.mutateAsync(patch);
      toast.success("Sauvé.", { duration: 1500 });
    } catch (e) {
      toast.error(
        e instanceof Error
          ? e.message
          : "Impossible de sauver pour le moment."
      );
    }
  };

  // ── Avatar upload (Wave 7f) ──
  // Two paths from the user's perspective:
  //   1. They click the avatar preview → file picker → upload.
  //   2. They click "Retirer" (only shown when avatar_url is set) →
  //      we PATCH avatar_url=null so Sigil falls back to the
  //      character portrait.
  //
  // Why client-side direct-to-Storage upload (not a route handler):
  //   The avatars bucket has RLS policies that pin `<user-id>/...`
  //   to auth.uid(), which only works when the request comes from the
  //   user's authenticated client. Going through a route handler
  //   would either need service-role (bypasses RLS, hides who's
  //   uploading) or relay the cookie (works but adds a hop). Direct
  //   upload from the browser is the documented Supabase pattern.
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleAvatarSelect = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;

    // Light client-side validation. Storage policy will reject anything
    // outside the user's folder, but we want to fail-fast on size and
    // type before burning bandwidth.
    if (!file.type.startsWith("image/")) {
      toast.error("Choisis une image, ribaud.");
      return;
    }
    const MAX_BYTES = 4 * 1024 * 1024;
    if (file.size > MAX_BYTES) {
      toast.error("L'image est trop lourde (max 4 Mo).");
      return;
    }

    setUploading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      // Path: <user-id>/<timestamp>.<ext>. The timestamp prefix means
      // each upload is a distinct object — the RLS policy doesn't
      // require unique names, but cache-busting matters: same path =
      // same CDN-cached response, which would show the OLD avatar on
      // re-upload. Unique paths sidestep cache invalidation entirely.
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "png";
      const path = `${profile.id}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("avatars")
        .upload(path, file, {
          cacheControl: "3600",
          upsert: false,
        });
      if (upErr) {
        toast.error(`Le pinceau a glissé : ${upErr.message}`);
        setUploading(false);
        return;
      }
      const { data: pub } = supabase.storage
        .from("avatars")
        .getPublicUrl(path);
      const url = pub.publicUrl;
      await updateProfile.mutateAsync({ avatar_url: url });
      toast.success("Beau blason.", { duration: 1500 });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erreur inconnue."
      );
    } finally {
      setUploading(false);
      // Reset the input so the same file can be re-uploaded if the
      // user wants (e.g. if their first attempt errored).
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleAvatarClear = async () => {
    try {
      await updateProfile.mutateAsync({ avatar_url: null });
      toast.success("Blason retiré.", { duration: 1500 });
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Erreur inconnue."
      );
    }
  };

  // ── Sign out ──
  const handleSignOut = async () => {
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signOut();
      if (error) {
        toast.error(`Le camp tient bon : ${error.message}`);
        return;
      }
      toast("À bientôt, mon bon seigneur.");
      router.replace("/login");
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "Erreur inconnue."
      );
    }
  };

  return (
    <main className="tx-night grain relative mx-auto flex min-h-dvh max-w-md flex-col overflow-hidden">
      {/* Top bar */}
      <header className="flex items-center gap-2.5 border-b border-gr-gold/20 px-4 py-3">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Retour"
          className="text-gr-vellum-dim hover:text-gr-gold-bright"
        >
          ←
        </button>
        <div className="flex-1 font-display text-[11px] font-black uppercase tracking-rune text-gr-gold-bright">
          ◆ Réglages
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 pb-8 pt-2 no-scrollbar">
        {isLoading ? (
          <div className="py-10 text-center text-sm italic text-gr-vellum-dim">
            On déroule le parchemin…
          </div>
        ) : (
          <>
            {/* ── Avatar (Wave 7f) ──
              Tap the sigil → file picker → uploads to the `avatars`
              storage bucket → PATCH avatar_url. "Retirer" reverts to
              the favorite_character portrait. Hidden file input is
              triggered by the visible Sigil button so the click target
              is the photo itself. */}
            <Row
              label="Le blason"
              sub="Ton portrait dans la compagnie"
            >
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  aria-label="Téléverser un blason"
                  className="rounded-full transition hover:opacity-80 disabled:opacity-50"
                >
                  <Sigil
                    name={
                      (profile?.favorite_character as CharacterKey) ??
                      "Godefroy"
                    }
                    size={56}
                    photoUrl={profile?.avatar_url}
                  />
                </button>
                {profile?.avatar_url && (
                  <button
                    type="button"
                    onClick={handleAvatarClear}
                    className="rounded-sharp border border-gr-gold/30 bg-gr-ink-2 px-2 py-1 text-[10px] uppercase tracking-rune text-gr-vellum-dim hover:border-gr-gold-bright hover:text-gr-gold-bright"
                  >
                    Retirer
                  </button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarSelect}
                />
              </div>
            </Row>

            {/* ── Display name ──
              PATCHes on blur (not on every keystroke) so we don't spam
              the API while typing. Empty value reverts to the previously
              saved value to avoid clearing the name accidentally. The
              API enforces min(1)/max(40); the input mirrors those.
            */}
            <Row label="Le nom" sub="Comme on t'appellera dans la compagnie">
              <input
                type="text"
                value={displayName ?? ""}
                onChange={(e) => setValue("display_name", e.target.value)}
                onBlur={(e) => {
                  const v = e.target.value.trim();
                  if (!v || v === profile?.display_name) return;
                  if (v.length > 40) {
                    toast.error("40 caractères, pas un de plus.");
                    return;
                  }
                  save({ display_name: v });
                }}
                maxLength={40}
                placeholder="Ton nom"
                aria-label="Nom d'affichage"
                className="w-32 rounded-sharp border border-gr-gold/30 bg-gr-ink-2 px-2 py-1.5 text-right text-xs text-gr-gold-bright outline-none focus:border-gr-gold"
              />
            </Row>

            {/* ── Voice preference ── */}
            <Row
              label="La voix"
              sub="Qui te juge à chaque salve"
            >
              <select
                value={voicePref}
                onChange={(e) => {
                  const v = e.target
                    .value as Profile["voice_pref"];
                  setValue("voice_pref", v);
                  save({ voice_pref: v });
                }}
                className="rounded-sharp border border-gr-gold/30 bg-gr-ink-2 px-2 py-1.5 text-xs text-gr-gold-bright"
              >
                <option value="jacquouille">Jacquouille</option>
                <option value="godefroy">Godefroy</option>
                <option value="mute">Silence</option>
              </select>
            </Row>

            {/* ── Notifications toggle ── */}
            <Row
              label="Le héraut"
              sub="« Ohé, mon bon seigneur ! » à l'heure de la ration"
            >
              <Toggle
                on={notifsOn}
                onClick={() => {
                  const v = !notifsOn;
                  setValue("notifs_on", v);
                  save({ notifs_on: v });
                }}
              />
            </Row>

            {/* ── Ration hour ── */}
            <Row
              label="L'heure"
              sub="Quand sonne le héraut chaque jour"
            >
              <select
                value={rationHour}
                onChange={(e) => {
                  const v = parseInt(e.target.value, 10);
                  setValue("ration_hour", v);
                  save({ ration_hour: v });
                }}
                className="rounded-sharp border border-gr-gold/30 bg-gr-ink-2 px-2 py-1.5 text-xs text-gr-gold-bright"
              >
                {Array.from({ length: 18 }, (_, i) => i + 6).map(
                  (h) => (
                    <option key={h} value={h}>
                      {h.toString().padStart(2, "0")}:00
                    </option>
                  )
                )}
              </select>
            </Row>

            {/* ── Leave compagnie ── */}
            <Row
              label="La compagnie"
              sub={
                compagnie
                  ? `${compagnie.name} · ${memberCount} ${memberCount === 1 ? "chevalier" : "chevaliers"}`
                  : "Tu n'es dans aucune compagnie"
              }
            >
              <button
                type="button"
                disabled={!compagnie || leaveCompagnie.isPending}
                onClick={async () => {
                  if (!compagnie) return;
                  // Confirm before doing it — leaving is destructive.
                  // Window.confirm is fine here; we don't have a modal
                  // primitive yet and the brand voice handles bluntness.
                  const ok = window.confirm(
                    `Lever le camp de ${compagnie.name} ? Tes phrases scellées restent, mais tu sors du tableau d'honneur.`
                  );
                  if (!ok) return;
                  try {
                    await leaveCompagnie.mutateAsync();
                    toast("Camp levé. À bientôt au feu.");
                  } catch (e) {
                    toast.error(
                      e instanceof Error
                        ? e.message
                        : "Impossible de lever le camp."
                    );
                  }
                }}
                className="rounded-sharp border border-gr-blood-bright/40 bg-transparent px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-rune text-gr-blood-bright disabled:text-gr-blood-bright/40"
              >
                {leaveCompagnie.isPending
                  ? "…on lève"
                  : "Lever le camp"}
              </button>
            </Row>

            {/* ── Data export (Wave 4 placeholder) ── */}
            <Row
              label="Mes données"
              sub="Exporter ton journal de quêtes"
            >
              <button
                type="button"
                onClick={() =>
                  toast(
                    "Export — disponible en Wave 4. Patiente, mon bon seigneur."
                  )
                }
                className="rounded-sharp border border-gr-gold/20 bg-transparent px-2.5 py-1 font-display text-[11px] font-bold uppercase tracking-rune text-gr-vellum-3"
              >
                Exporter
              </button>
            </Row>

            {/* ── Compte / sign out ── */}
            <Row
              label="Compte"
              sub={userEmail ?? "—"}
            >
              <button
                type="button"
                onClick={handleSignOut}
                className="text-[11px] uppercase tracking-rune text-gr-vellum-dim hover:text-gr-gold-bright"
              >
                Déconnexion
              </button>
            </Row>

            {/* Pull-quote in lieu of legal cruft */}
            <div className="mt-8 rounded-card border border-dashed border-gr-gold/20 px-3.5 py-4 text-center">
              <div className="text-[11.5px] italic leading-relaxed text-gr-vellum-dim">
                « Quand on aime, on ne compte pas, mais quand on
                n&apos;aime pas, on compte deux fois. »
              </div>
              <div className="mt-1.5 font-display text-[9.5px] uppercase tracking-rune text-gr-gold-deep">
                — Frénégonde de Pouille
              </div>
            </div>

            <div className="mt-3 text-center font-display text-[9.5px] uppercase tracking-rune text-gr-gold-deep">
              v0.1 — Beta du Duché · Wave 1b
            </div>
          </>
        )}
      </div>
    </main>
  );
}

/** Row — label + sublabel on the left, control on the right. */
function Row({
  label,
  sub,
  children,
}: {
  label: string;
  sub?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-2 border-b border-gr-gold/10 py-3">
      <div className="flex-1">
        <div className="text-[13.5px] text-gr-vellum">{label}</div>
        {sub && (
          <div className="mt-0.5 text-[10.5px] italic text-gr-vellum-dim">
            {sub}
          </div>
        )}
      </div>
      {children}
    </div>
  );
}

/** Toggle — gold-on-leather pill. */
function Toggle({
  on,
  onClick,
}: {
  on: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      role="switch"
      aria-checked={on}
      className="flex h-6 w-10 cursor-pointer items-center rounded-full border p-[2px] transition-colors"
      style={{
        background: on ? "rgba(233,185,73,0.4)" : "rgba(0,0,0,0.5)",
        borderColor: on ? "#E9B949" : "rgba(233,185,73,0.2)",
        justifyContent: on ? "flex-end" : "flex-start",
      }}
    >
      <div
        className="h-[18px] w-[18px] rounded-full"
        style={{ background: on ? "#FFD66B" : "#8C7A4A" }}
      />
    </button>
  );
}
