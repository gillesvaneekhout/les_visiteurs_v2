/**
 * apiFetch — shared client-side helper for calling our `/api/*` routes.
 *
 * Wave 1c-2a: introduced when the stub hooks (useRationToday,
 * useSessionSubmit, useProfile / useUpdateProfile) were swapped to real
 * network calls. Centralises three things every hook would otherwise
 * duplicate:
 *
 *   1. Cookie-bound auth — `credentials: 'same-origin'` so the
 *      Supabase auth cookie rides along on every call. Without this
 *      the server's `requireUser()` would 401 every time.
 *   2. 401 handling — auth has expired (or the user was never signed
 *      in). We redirect to /login and surface a quiet toast. We throw
 *      an UnauthenticatedError so the caller's mutation/query can
 *      flip to error state cleanly.
 *   3. 5xx handling — the server hiccuped. We surface a toast in
 *      French (matching the brand) and throw the Error returned by
 *      the API envelope so `mutateAsync` consumers can `try/catch`.
 *
 * Errors thrown:
 *   - UnauthenticatedError → 401 (caller should NOT re-toast; we did)
 *   - ApiCallError       → 4xx/5xx (caller may surface its message)
 *
 * 2xx responses with no body (rare here — none of our routes do this
 * in Wave 1c) are handled by `parseJson()` returning undefined; the
 * caller's type is whatever `T` is.
 */

import { toast } from "sonner";

import type { ApiError } from "@/lib/api/types";

/**
 * 401 from `/api/*` means the auth cookie is gone or expired. The route
 * handlers throw a 401 via `requireUser()`. We treat this as a
 * non-recoverable client error and bounce to /login. The thrown
 * UnauthenticatedError lets TanStack Query show an error UI rather
 * than a stale loading spinner.
 */
export class UnauthenticatedError extends Error {
  constructor(message = "Pas une compagnie sous ce sceau, ribaud.") {
    super(message);
    this.name = "UnauthenticatedError";
  }
}

/**
 * Generic 4xx/5xx error. `message` is the server's French copy when
 * it provided one, otherwise a default. `status` is the HTTP code so
 * callers can branch on validation errors if they want.
 */
export class ApiCallError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiCallError";
    this.status = status;
  }
}

/**
 * Try to parse JSON; on empty body / parse failure return undefined.
 * Lets a 204-like response (no body) pass through without crashing.
 */
async function parseJson<T>(res: Response): Promise<T | undefined> {
  const text = await res.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text) as T;
  } catch {
    return undefined;
  }
}

/**
 * Single source of truth for client → /api/* calls.
 *
 * @param path  Route path, must start with "/api/...".
 * @param init  Standard fetch init. Body should be already-stringified.
 *
 * Returns the parsed JSON body typed as `T`. Throws on any non-2xx.
 *
 * Side-effects:
 *   - 401 → window.location.href = '/login' + toast
 *   - 5xx → toast.error
 */
export async function apiFetch<T>(
  path: string,
  init?: RequestInit
): Promise<T> {
  const res = await fetch(path, {
    // The Supabase auth cookie lives on this origin — we need it on every
    // /api/* call. `same-origin` is the safer default than `include`.
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (res.status === 401) {
    // Soft-redirect on the client. We avoid `next/navigation`'s router
    // here because this helper runs from query/mutation functions that
    // aren't React-rendered — using window.location is the pragmatic
    // path. We also append `?next=` so the user lands back where they
    // came from after re-auth.
    if (typeof window !== "undefined") {
      const next = encodeURIComponent(
        window.location.pathname + window.location.search
      );
      // Don't shout at the user — auth-expired is a normal lifecycle event.
      // A quiet toast is enough; the redirect is the real signal.
      toast("Le sceau a faibli. Reconnecte-toi, gentil chevalier.");
      window.location.href = `/login?next=${next}`;
    }
    throw new UnauthenticatedError();
  }

  // Any non-2xx: try to read `{ error, message }` envelope from the API.
  if (!res.ok) {
    const body = await parseJson<ApiError>(res);
    const message =
      body?.message ??
      body?.error ??
      `Le héraut s'est tu (HTTP ${res.status}).`;

    if (res.status >= 500) {
      // Server-side problem the user can't fix — yell about it.
      toast.error(`Le camp tient bon : ${message}`);
    }
    // For 4xx (validation, bad_request) we let the caller decide what
    // to surface — onboarding/settings already toast their own copy
    // when mutateAsync rejects.

    throw new ApiCallError(message, res.status);
  }

  // 2xx — parse and return.
  const data = await parseJson<T>(res);
  // We assert here because all our 2xx routes return JSON. If a future
  // route returns 204 with no body, the caller will need to type T as
  // `undefined` or `void` and this cast is harmless.
  return data as T;
}
