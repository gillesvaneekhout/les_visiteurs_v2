/**
 * LoginForm — client component that handles the magic-link OTP send.
 *
 * Flow:
 *   1. User types email
 *   2. Submit calls supabase.auth.signInWithOtp({ email, options.emailRedirectTo })
 *   3. On success → switch to "parchemin envoyé" success view
 *   4. On error → toast and stay on the form
 *
 * The `emailRedirectTo` deep-links the magic-link button to our
 * /auth/callback handler, which exchanges the code for a session and
 * redirects to /.
 *
 * If the URL has ?error=auth_callback_failed, we toast on mount —
 * happens when the callback's exchangeCodeForSession() rejected the
 * code (expired, replayed, malformed).
 */

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { toast } from "sonner";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/Button";
import { WaxSeal } from "@/components/ui/WaxSeal";

// Email-only schema. We use Zod to mirror what the backend will validate
// in Wave 1c (PATCH /api/profile etc. will use Zod too — keeps both sides
// consistent.)
const loginSchema = z.object({
  email: z
    .string()
    .min(1, "Le sceau réclame un courriel.")
    .email("Ce courriel n'a point l'allure d'un sceau valide."),
});

type LoginFormValues = z.infer<typeof loginSchema>;

interface LoginFormProps {
  errorParam: string | null;
}

export function LoginForm({ errorParam }: LoginFormProps) {
  const router = useRouter();
  // sentEmail !== null = "magic link sent" success view
  const [sentEmail, setSentEmail] = useState<string | null>(null);
  // Lock the anonymous button while the request is in flight so a
  // double-tap doesn't create two accounts on the same device.
  const [anonLoading, setAnonLoading] = useState(false);

  // ── Anonymous sign-in handler ──
  // Why we offer this: while custom SMTP is being figured out, the
  // Supabase free-tier 2-emails/hour cap blocks fresh signins, so
  // friends getting onboarded for the first time hit "email rate
  // exceeded" and can't enter at all. Anonymous sign-in creates a
  // unique user (with a random JWT-bound id) without an email — they
  // go through normal onboarding, pick their display_name, and play.
  // No cross-device sync (no email = no recovery), but for the
  // demo-with-friends use case that's acceptable.
  const onAnonymousSignIn = async () => {
    if (anonLoading) return;
    setAnonLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInAnonymously();
      if (error) {
        toast.error(`Le sceau anonyme s'est brisé : ${error.message}`);
        setAnonLoading(false);
        return;
      }
      // Push to home — middleware/profile-loader will route to
      // /onboarding because has_onboarded is false on the freshly-
      // created profile.
      router.push("/");
      router.refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Erreur inconnue.";
      toast.error(msg);
      setAnonLoading(false);
    }
  };

  // ── Show toast if the callback failed (URL ?error=auth_callback_failed) ──
  useEffect(() => {
    if (errorParam === "auth_callback_failed") {
      toast.error(
        "Le sceau s'est brisé en chemin. Recommence depuis le début, ribaud."
      );
    }
  }, [errorParam]);

  // ── react-hook-form for ergonomics + zod for validation ──
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: LoginFormValues) => {
    // Validate first — Zod throws if invalid; rhf catches and surfaces it.
    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Sceau illisible.");
      return;
    }

    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInWithOtp({
        email: parsed.data.email,
        options: {
          // Where the magic link sends them after they click. Must match
          // an Allow-list URL in Supabase Dashboard → Auth settings.
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        toast.error(
          `Impossible d'envoyer le parchemin : ${error.message}`
        );
        return;
      }

      // Switch to success view — show the email so they can sanity-check.
      setSentEmail(parsed.data.email);
    } catch (e) {
      // Catches the friendly throw from createSupabaseBrowserClient when
      // env keys are missing locally.
      const msg = e instanceof Error ? e.message : "Erreur inconnue.";
      toast.error(msg);
    }
  };

  // ── SUCCESS VIEW: parchemin sent ──
  if (sentEmail) {
    return (
      <main className="tx-night relative mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
        <WaxSeal size={72} color="gold">
          ⚜
        </WaxSeal>
        <h1 className="t-quote text-2xl text-gr-gold-bright">
          Un parchemin t&apos;attend dans tes courriels…
        </h1>
        <p className="text-sm leading-relaxed text-gr-vellum-dim">
          Nous avons scellé un message pour{" "}
          <span className="text-gr-gold">{sentEmail}</span>.
          <br />
          Clique le lien dans le parchemin pour rentrer au feu.
        </p>
        <p className="text-xs italic text-gr-vellum-dim opacity-70">
          Le sceau expire dans une heure. S&apos;il a brûlé, recommence —
          on n&apos;en parlera point.
        </p>
        <button
          // Plain link-button — let them go back if they typed the wrong email.
          onClick={() => setSentEmail(null)}
          className="mt-2 text-xs uppercase tracking-rune text-gr-vellum-dim underline decoration-gr-vellum-dim/30 underline-offset-4"
        >
          — j&apos;ai fait erreur sur le sceau —
        </button>
      </main>
    );
  }

  // ── FORM VIEW ──
  return (
    <main className="tx-night relative mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
      <WaxSeal size={64}>⚜</WaxSeal>

      <div className="space-y-2">
        <p className="t-rune text-xs tracking-rune-wide text-gr-vellum-dim">
          Le Grimoire
        </p>
        <h1 className="t-quote text-3xl text-gr-gold-bright">
          de Montmirail
        </h1>
        <p className="text-sm italic text-gr-vellum-dim">
          Présente ton sceau, mon bon seigneur.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        // noValidate so the browser doesn't pre-empt Zod with its own messages.
        noValidate
        className="flex w-full flex-col gap-3"
      >
        <label className="text-left">
          <span className="t-rune mb-2 block text-[10px] tracking-rune-wide text-gr-vellum-dim">
            ◆ Ton courriel
          </span>
          <input
            type="email"
            autoComplete="email"
            placeholder="messire@montmirail.fr"
            // Native input styled flat to match the medieval-modern vibe.
            // Sharp corners, gold-on-ink, tight padding.
            className="w-full rounded-sharp border border-gr-gold-deep/60 bg-gr-ink-2 px-3 py-3 text-base text-gr-gold-bright placeholder:text-gr-vellum-dim/40 focus:border-gr-gold focus:outline-none focus:ring-1 focus:ring-gr-gold/40"
            {...register("email", {
              // RHF native required is on top of Zod — defence in depth.
              required: true,
            })}
            aria-invalid={!!errors.email}
          />
          {errors.email && (
            <span className="mt-1 block text-xs italic text-gr-blood-bright">
              {errors.email.message}
            </span>
          )}
        </label>

        <Button
          type="submit"
          variant="gold"
          fullWidth
          disabled={isSubmitting}
        >
          {isSubmitting
            ? "Préparation du sceau…"
            : "Sceller mon retour"}
        </Button>
      </form>

      <p className="px-4 text-[10px] uppercase tracking-rune text-gr-vellum-dim/60">
        Pas de mot de passe. Pas d&apos;inscription. Un courriel suffit.
      </p>

      {/* ─── Anonymous sign-in fallback ─────────────────────────────
          Friends hitting the email rate-limit (custom SMTP not yet
          configured) can use this to enter immediately. Visually
          subordinate (separator + smaller button) so it doesn't
          tempt people who CAN use email. */}
      <div className="mt-4 flex w-full items-center gap-3">
        <div className="h-px flex-1 bg-gr-gold/15" />
        <span className="t-rune text-[9px] uppercase tracking-rune-wide text-gr-vellum-dim/60">
          ou
        </span>
        <div className="h-px flex-1 bg-gr-gold/15" />
      </div>

      <button
        type="button"
        onClick={onAnonymousSignIn}
        disabled={anonLoading}
        className="w-full rounded-sharp border border-gr-gold/25 bg-gr-coal/40 px-4 py-3 font-display text-sm uppercase tracking-rune text-gr-vellum transition hover:border-gr-gold-bright hover:text-gr-gold-bright disabled:opacity-50"
      >
        {anonLoading ? (
          "Le voile se lève…"
        ) : (
          <>
            <span aria-hidden>⌖</span> Entrer en gentil anonyme
          </>
        )}
      </button>

      <p className="px-4 text-center text-[10px] italic leading-snug text-gr-vellum-dim/60">
        Sans courriel. Ton compte vit sur cet appareil — change de
        navigateur et tu repars de zéro.
      </p>
    </main>
  );
}
