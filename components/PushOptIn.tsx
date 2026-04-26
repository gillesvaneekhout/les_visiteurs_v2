/**
 * PushOptIn — once-per-device opt-in card for Web Push (Wave 4a).
 *
 * Shown on the home screen when:
 *   - Profile is loaded AND notifs_on === true (the user said yes in
 *     onboarding/settings — this is their saved preference).
 *   - The browser supports Push (serviceWorker + PushManager + Notification).
 *   - We don't already have an active subscription on this device.
 *   - The user hasn't dismissed the card before (localStorage flag).
 *
 * Hidden silently when any of those is false. We deliberately don't
 * surface "your browser doesn't support notifications" — there's nothing
 * the user can do about it and it adds noise.
 *
 * Two CTAs:
 *   - Gold:  "RECEVOIR LE HÉRAUT" — calls subscribeToPush().
 *   - Ghost: "Pas maintenant"      — sets the dismissed flag for 30 days.
 *
 * Why a banner and not a modal?
 *   The home screen is a mobile-first long scroll. A banner card sits
 *   above the ration tile (or below the salutation, at the integrator's
 *   discretion) without blocking the rest. The brand voice is
 *   permissive, not naggy.
 */

"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/Button";
import { useProfile } from "@/lib/hooks/useProfile";
import {
  isPushSupported,
  registerServiceWorker,
  subscribeToPush,
} from "@/lib/push/register";

/** localStorage key for the "I dismissed this for now" flag. */
const DISMISS_KEY = "grimoire.push-optin.dismissed-until";

/** How long a "Pas maintenant" tap silences the banner — 30 days. */
const DISMISS_MS = 30 * 24 * 60 * 60 * 1000;

type Visibility =
  | "loading"
  | "hidden_unsupported"
  | "hidden_already_subscribed"
  | "hidden_dismissed"
  | "hidden_notifs_off"
  | "visible";

export function PushOptIn() {
  const { data: profile, isLoading: profileLoading } = useProfile();
  const [visibility, setVisibility] = useState<Visibility>("loading");
  const [submitting, setSubmitting] = useState(false);

  // Decide whether to show the card. Runs once profile resolves and on
  // mount. We do NOT subscribe the user here — that's gated behind the
  // gold button so iOS Safari accepts the prompt as a user-gesture.
  useEffect(() => {
    if (profileLoading) return;
    if (!profile) {
      setVisibility("hidden_unsupported");
      return;
    }

    if (!profile.notifs_on) {
      setVisibility("hidden_notifs_off");
      return;
    }

    if (!isPushSupported()) {
      setVisibility("hidden_unsupported");
      return;
    }

    // Did the user dismiss recently?
    try {
      const raw = window.localStorage.getItem(DISMISS_KEY);
      if (raw) {
        const until = parseInt(raw, 10);
        if (!Number.isNaN(until) && Date.now() < until) {
          setVisibility("hidden_dismissed");
          return;
        }
      }
    } catch {
      // localStorage may throw in private mode; treat as "not dismissed".
    }

    // Async — check existing subscription. We register the SW first so
    // navigator.serviceWorker.ready resolves; otherwise getSubscription
    // can return null on first paint even when one exists.
    let cancelled = false;
    (async () => {
      const registration = await registerServiceWorker();
      if (cancelled) return;
      if (!registration) {
        setVisibility("hidden_unsupported");
        return;
      }
      const existing = await registration.pushManager.getSubscription();
      if (cancelled) return;
      setVisibility(existing ? "hidden_already_subscribed" : "visible");
    })();

    return () => {
      cancelled = true;
    };
  }, [profile, profileLoading]);

  const handleSubscribe = async () => {
    setSubmitting(true);
    try {
      const result = await subscribeToPush();
      switch (result.status) {
        case "subscribed":
          toast.success("Le héraut est en route, mon bon seigneur.");
          setVisibility("hidden_already_subscribed");
          break;
        case "already_subscribed":
          toast("Le héraut t'avait déjà juré allégeance.");
          setVisibility("hidden_already_subscribed");
          break;
        case "permission_denied":
          toast(
            "Le héraut n'a pas le droit de parler. Autorise les notifs dans les réglages."
          );
          setVisibility("hidden_unsupported");
          break;
        case "unsupported":
          toast.error(
            "Ton sabot ne sait pas porter la bonne nouvelle, ribaud."
          );
          setVisibility("hidden_unsupported");
          break;
        case "no_vapid_key":
          toast.error("Le sceau du héraut n'est pas configuré.");
          setVisibility("hidden_unsupported");
          break;
      }
    } catch (err) {
      // apiFetch already toasts on 5xx; we add nothing here.
      console.warn("[PushOptIn] subscribe failed", err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDismiss = () => {
    try {
      window.localStorage.setItem(
        DISMISS_KEY,
        String(Date.now() + DISMISS_MS)
      );
    } catch {
      // private mode — accept the loss; the banner returns next session.
    }
    setVisibility("hidden_dismissed");
  };

  if (visibility !== "visible") return null;

  return (
    <div
      className="mb-4 rounded-card border border-gr-gold/30 px-3.5 py-3"
      style={{
        background:
          "linear-gradient(180deg, rgba(74,48,16,0.5) 0%, rgba(43,29,17,0.5) 100%)",
        boxShadow: "inset 0 0 16px rgba(0,0,0,0.4)",
      }}
    >
      <div className="font-display text-[10px] uppercase tracking-rune-wide text-gr-gold-deep">
        ◇ Le héraut
      </div>
      <div className="mt-1 text-sm leading-snug text-gr-vellum">
        Laisse Jacquouille te tirer de ta torpeur à l&apos;heure de la
        ration.
      </div>
      <div className="mt-3 flex gap-2">
        <Button
          type="button"
          variant="gold"
          fullWidth
          disabled={submitting}
          onClick={handleSubscribe}
        >
          {submitting ? "…on parlemente" : "⚜ RECEVOIR LE HÉRAUT"}
        </Button>
        <Button
          type="button"
          variant="ghost"
          onClick={handleDismiss}
          disabled={submitting}
        >
          Pas maintenant
        </Button>
      </div>
    </div>
  );
}
