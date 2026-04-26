/**
 * useInviteByEmail — POST /api/email/invite mutation hook.
 *
 * Wave 4b. Triggered from the CompagnieHero card (or the future
 * "Inviter par e-mail" modal — see the wave-4b PR follow-ups).
 *
 * Cache: this is fire-and-forget — the email is delivered out-of-band,
 * so there's nothing in our React-Query cache to invalidate. We don't
 * even refetch the compagnie because the invite_code didn't change.
 *
 * Auth + error semantics live in `lib/api/client.ts`:
 *   - 401 → bounces to /login (handled by apiFetch)
 *   - 403 → caller sees ApiCallError(status=403); UI shows "tu n'es
 *           pas autour de ce feu" toast
 *   - 5xx → apiFetch toasts the server message; caller's error is
 *           populated so the modal can stay open with retry
 *
 * Graceful-degrade path:
 *   When RESEND_API_KEY isn't set, the API returns 200 with
 *   `{ sent: false }`. Callers should check `data.sent` and show a
 *   different toast ("L'envoi d'e-mails n'est pas configuré.") rather
 *   than treating it as an error — the request itself succeeded.
 */

"use client";

import { useMutation } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import type {
  PostEmailInviteRequest,
  PostEmailInviteResponse,
} from "@/lib/api/types";

/**
 * Send a compagnie invite via email.
 *
 * Usage:
 *   const invite = useInviteByEmail();
 *   await invite.mutateAsync({ to, compagnie_id });
 *   if (!invite.data?.sent) toast("Envoi désactivé en local.");
 *   else                    toast.success("Missive envoyée.");
 */
export function useInviteByEmail() {
  return useMutation<
    PostEmailInviteResponse,
    Error,
    PostEmailInviteRequest
  >({
    mutationFn: (payload) =>
      apiFetch<PostEmailInviteResponse>("/api/email/invite", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
  });
}
