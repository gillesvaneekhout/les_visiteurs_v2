import { Resend } from "resend";

/**
 * Resend wrapper — the SOLE abstraction every email path goes through.
 *
 * Wave 4b. Three jobs:
 *
 *   1. Lazy-instantiate the Resend client only when the env is set, so
 *      a missing RESEND_API_KEY never crashes server boot — the rest of
 *      the app keeps working, the API route degrades to a no-op.
 *
 *   2. Provide one send function (`sendEmail`) that swallows the
 *      "no key" case. Callers don't have to care; they just call and
 *      check the returned `skipped` flag if they want to surface it.
 *
 *   3. Centralise the From address. Resend free tier requires the
 *      `onboarding@resend.dev` sender until DNS for a real domain is
 *      verified. We read it from RESEND_FROM_EMAIL with a sane default
 *      so deploys never silently lose mail.
 *
 * Why we don't just always instantiate Resend:
 *   The Resend constructor doesn't accept an empty key gracefully —
 *   instantiating with `""` works but every later call rejects with a
 *   401. Returning null from `getResendClient()` lets us short-circuit
 *   in `sendEmail()` and emit a clear "would have sent X" log line so
 *   developers without a key can still see the flow happen.
 *
 * Logging convention:
 *   `[email] skipped — RESEND_API_KEY not set: would have sent <subject> to <to>`
 *   `[email] sent — id=<id> subject="<subject>" to=<to>`
 *   `[email] failed — subject="<subject>" to=<to> error=<message>`
 */

// Cached on first call so we don't re-construct the client on every send.
// Module scope is safe in Next.js' Node runtime — each lambda instance
// gets its own copy.
let cachedClient: Resend | null | undefined = undefined;

const DEFAULT_FROM = "onboarding@resend.dev";

/**
 * Returns a Resend client when RESEND_API_KEY is set, otherwise null.
 * Never throws. Callers must handle the null case.
 *
 * Reading env at runtime (not module-load) is intentional: tests can
 * mutate process.env between cases via `vi.stubEnv()` and call this
 * fresh by also resetting the cache (see `__resetEmailClientCache`).
 */
export function getResendClient(): Resend | null {
  if (cachedClient !== undefined) return cachedClient;

  const key = process.env.RESEND_API_KEY;
  if (!key || key.trim().length === 0) {
    cachedClient = null;
    return null;
  }

  cachedClient = new Resend(key);
  return cachedClient;
}

/**
 * Test-only: clear the cached client so a follow-up call to
 * `getResendClient()` re-reads env. Not exported from a public index;
 * tests that want to flip the env between cases import this directly.
 */
export function __resetEmailClientCache(): void {
  cachedClient = undefined;
}

/** Read the configured From address, falling back to the dev sender. */
export function getFromAddress(): string {
  const fromEnv = process.env.RESEND_FROM_EMAIL;
  return fromEnv && fromEnv.trim().length > 0 ? fromEnv : DEFAULT_FROM;
}

/**
 * Result of sendEmail. Three shapes by design — callers can branch on
 * `skipped` for "no key set" vs `id` for "Resend accepted".
 */
export type SendEmailResult =
  | { skipped: true }
  | { skipped: false; id: string };

export type SendEmailParams = {
  to: string;
  subject: string;
  html: string;
  /** Plain-text fallback for clients that strip HTML. Strongly recommended. */
  text?: string;
};

/**
 * Send one transactional email through Resend.
 *
 * Behaviour:
 *   - No API key set      → log + return `{ skipped: true }`. No throw.
 *   - Resend accepts      → log + return `{ skipped: false, id }`.
 *   - Resend rejects      → log the error and throw, so the caller can
 *                           surface a 502/500 (or whatever maps to
 *                           "external dep failed"). Throwing is right
 *                           here; the API route's try/catch turns it
 *                           into a clean response envelope.
 *
 * We deliberately do NOT swallow non-key failures — if the key is set
 * and Resend says no, the user should see "L'email n'a pu partir."
 * rather than a fake success.
 */
export async function sendEmail(
  params: SendEmailParams
): Promise<SendEmailResult> {
  const { to, subject, html, text } = params;

  const client = getResendClient();
  if (!client) {
    console.warn(
      `[email] skipped — RESEND_API_KEY not set: would have sent ${JSON.stringify(subject)} to ${to}`
    );
    return { skipped: true };
  }

  const from = getFromAddress();

  // The Resend SDK accepts either `text` or `html` (or both); we always
  // pass html and pass text when provided. A plain-text fallback is good
  // hygiene — some corporate mail filters score html-only mail higher.
  const { data, error } = await client.emails.send({
    from,
    to,
    subject,
    html,
    ...(text ? { text } : {}),
  });

  if (error) {
    console.error(
      `[email] failed — subject=${JSON.stringify(subject)} to=${to} error=${error.message ?? String(error)}`
    );
    throw new Error(error.message ?? "Resend rejected the email.");
  }

  if (!data?.id) {
    // Defensive — the SDK always returns an id on success in practice,
    // but if it ever doesn't we'd rather error loudly than silently
    // claim success.
    console.error(
      `[email] failed — Resend returned no id. subject=${JSON.stringify(subject)} to=${to}`
    );
    throw new Error("Resend returned no email id.");
  }

  console.info(
    `[email] sent — id=${data.id} subject=${JSON.stringify(subject)} to=${to}`
  );
  return { skipped: false, id: data.id };
}
