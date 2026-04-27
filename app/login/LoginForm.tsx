/**
 * LoginForm — username-only anonymous sign-in.
 *
 * Why this is the only path right now
 * -----------------------------------
 * Email magic-link via Supabase free-tier hits a hard ~2/hour project-
 * wide cap, so a handful of friends each requesting a link burns the
 * budget and locks everyone out. Custom SMTP via Gmail kept failing
 * the auth handshake, not worth fighting tonight while friends are
 * blocked.
 *
 * So: friends type a name they want shown, click the button, and we
 * call `supabase.auth.signInAnonymously()` with `data.display_name`
 * stuffed into user_metadata. The `handle_new_user` Postgres trigger
 * COALESCEs that field first when populating profiles.display_name,
 * so the profile is created with the right name — no duplicate ask
 * during onboarding.
 *
 * The email-magic-link code is kept under a commented `EMAIL_FLOW`
 * block at the bottom of this file. When SMTP works (or we add Google
 * OAuth), un-comment + add a "Lier un courriel" button on the home
 * screen that calls auth.linkIdentity() — that lets anonymous users
 * upgrade to a recoverable account without losing progress.
 *
 * Cookie / device caveat
 * ----------------------
 * Anonymous accounts are bound to the browser's cookies. Friends:
 *   - SAME browser + SAME device → recognized indefinitely (refresh
 *     token rotation is on).
 *   - Different browser, different device, incognito-then-closed,
 *     cleared cookies → new account, no recovery.
 * The success view + the sub-button copy reminds them of this.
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

// ── Schema for the username field ────────────────────────────────
// 1-30 chars after trim. We deliberately don't constrain to a
// regex — friends use accented French names, apostrophes, dots,
// emoji-as-suffix; the display_name is rendered as plain text
// everywhere (HUD, verdict, leaderboard) so injection risk is low.
// Browser-side maxLength=30 + Zod min/max are enough.
const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(1, "Ton nom est trop court, ribaud.")
    .max(30, "Ton nom est trop long, fieffé bavard."),
});

type LoginFormValues = z.infer<typeof loginSchema>;

interface LoginFormProps {
  errorParam: string | null;
}

export function LoginForm({ errorParam }: LoginFormProps) {
  const router = useRouter();
  // Locks the submit button while the request is in flight so a
  // double-tap doesn't create two accounts on the same device.
  const [submitting, setSubmitting] = useState(false);

  // Surface old auth-callback errors as a toast (kept for the day
  // we re-enable email flow — won't fire under the username-only
  // path because we never round-trip through /auth/callback).
  useEffect(() => {
    if (errorParam === "auth_callback_failed") {
      toast.error(
        "Le sceau s'est brisé en chemin. Recommence depuis le début, ribaud."
      );
    }
  }, [errorParam]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    defaultValues: { username: "" },
  });

  const onSubmit = async (values: LoginFormValues) => {
    if (submitting) return;
    const parsed = loginSchema.safeParse(values);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Nom illisible.");
      return;
    }
    setSubmitting(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.signInAnonymously({
        // user_metadata.display_name is read by the handle_new_user
        // trigger first when populating profiles.display_name (see
        // 0005_triggers.sql). So the profile is created with the
        // right name from the start — onboarding doesn't re-ask.
        options: {
          data: { display_name: parsed.data.username },
        },
      });

      if (error) {
        toast.error(`Impossible d'entrer : ${error.message}`);
        setSubmitting(false);
        return;
      }

      // Push to home — middleware/profile-loader bounces to
      // /onboarding because has_onboarded is false on the freshly-
      // created profile. router.refresh() forces the server-side
      // cookie state to reload so the redirect uses the new session.
      router.push("/");
      router.refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Erreur inconnue.";
      toast.error(msg);
      setSubmitting(false);
    }
  };

  return (
    <main className="tx-night relative mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
      <WaxSeal size={64}>⚜</WaxSeal>

      <div className="space-y-2">
        <p className="t-rune text-xs tracking-rune-wide text-gr-vellum-dim">
          Le Grimoire
        </p>
        <h1 className="t-quote text-3xl text-gr-gold-bright">de Montmirail</h1>
        <p className="text-sm italic text-gr-vellum-dim">
          Quel nom porteras-tu, gentil&nbsp;?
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
            ◆ Ton nom de gentil
          </span>
          <input
            type="text"
            autoComplete="nickname"
            inputMode="text"
            // autoFocus so a friend lands on /login and can start
            // typing immediately — saves a tap on mobile.
            autoFocus
            placeholder="Jacquouille la Fripouille"
            maxLength={30}
            className="w-full rounded-sharp border border-gr-gold-deep/60 bg-gr-ink-2 px-3 py-3 text-base text-gr-gold-bright placeholder:text-gr-vellum-dim/40 focus:border-gr-gold focus:outline-none focus:ring-1 focus:ring-gr-gold/40"
            {...register("username", { required: true })}
            aria-invalid={!!errors.username}
          />
          {errors.username && (
            <span className="mt-1 block text-xs italic text-gr-blood-bright">
              {errors.username.message}
            </span>
          )}
        </label>

        <Button type="submit" variant="gold" fullWidth disabled={submitting}>
          {submitting ? "Le voile se lève…" : "⚔ Entrer dans la compagnie"}
        </Button>
      </form>

      <p className="px-4 text-center text-[10px] italic leading-snug text-gr-vellum-dim/60">
        Pas de courriel, pas de mot de passe. Ton compte vit sur cet
        appareil — change de navigateur et tu repars de zéro.
      </p>
    </main>
  );
}

/**
 * EMAIL_FLOW — kept for reference. Re-enable once SMTP works (Gmail
 * App Password debugged or Resend domain verified). Add a "Lier un
 * courriel" button on the home screen that calls
 * `supabase.auth.linkIdentity({ provider: 'email' })` — that upgrades
 * the existing anonymous user to a recoverable account without losing
 * their display_name, streak, mastery, etc.
 *
 * Original signInWithOtp call:
 *
 *   const { error } = await supabase.auth.signInWithOtp({
 *     email,
 *     options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
 *   });
 */
