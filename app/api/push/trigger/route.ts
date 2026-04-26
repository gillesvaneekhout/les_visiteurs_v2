import { NextResponse } from "next/server";

import {
  triggerRationPushes,
  triggerReengagementPushes,
} from "@/lib/server/push-scheduler";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

// =====================================================================
// /api/push/trigger
//
// POST — Internal endpoint hit by pg_cron via pg_net.http_post (see
//        migration 0008). Routes to the right scheduler based on
//        `?job=ration` or `?job=reengagement`.
//
//        Authentication: the call MUST carry x-cron-secret matching
//        PUSH_TRIGGER_SECRET in env. Anything else gets a 401 — this
//        route bypasses RLS via the admin client, so the secret is
//        the only gate.
//
//        Returns the SchedulerOutcome JSON for log inspection. Even
//        on partial errors (some 410-Gone subs), we return 200 — the
//        cron sees a clean response and the per-user details are in
//        the body for monitoring.
// =====================================================================

export const dynamic = "force-dynamic";

// Path note: a leading underscore (e.g. /api/push/_trigger/) makes
// Next.js App Router treat the segment as a private directory and
// skip routing — the route would compile but never serve. We use
// `trigger/` (no underscore) and rely on the shared-secret header
// check below to keep external callers out.

const VALID_JOBS = ["ration", "reengagement"] as const;
type Job = (typeof VALID_JOBS)[number];

function isValidJob(j: string | null): j is Job {
  return j !== null && (VALID_JOBS as readonly string[]).includes(j);
}

export async function POST(request: Request) {
  // ── 1. Auth gate: shared secret ──
  // We compare with a constant-time-ish helper to avoid leaking
  // information through string-equality timing. For a 32+ char random
  // secret on a non-public endpoint this is a low-risk concern, but
  // it's free.
  const expected = process.env.PUSH_TRIGGER_SECRET;
  if (!expected) {
    console.error(
      "[/api/push/trigger] PUSH_TRIGGER_SECRET not configured; refusing call"
    );
    return NextResponse.json(
      { error: "config", message: "Cron secret not configured." },
      { status: 503 }
    );
  }

  const provided = request.headers.get("x-cron-secret") ?? "";
  if (!constantTimeEqual(provided, expected)) {
    return NextResponse.json(
      { error: "unauthorized", message: "Bad cron secret." },
      { status: 401 }
    );
  }

  // ── 2. Job dispatch ──
  const url = new URL(request.url);
  const jobParam = url.searchParams.get("job");
  if (!isValidJob(jobParam)) {
    return NextResponse.json(
      {
        error: "bad_request",
        message: `Unknown job — expected one of: ${VALID_JOBS.join(", ")}.`,
      },
      { status: 400 }
    );
  }
  const job: Job = jobParam;

  // ── 3. Run the right scheduler ──
  const supabase = createSupabaseAdminClient();
  const startedAt = Date.now();

  try {
    let outcome;
    if (job === "ration") {
      outcome = await triggerRationPushes(supabase);
    } else {
      outcome = await triggerReengagementPushes(supabase);
    }

    const duration_ms = Date.now() - startedAt;
    console.info("[/api/push/trigger] done", {
      job,
      duration_ms,
      targeted_users: outcome.targeted_users,
      total_sent: outcome.total_sent,
      total_cleaned_up: outcome.total_cleaned_up,
      total_errors: outcome.total_errors,
    });

    return NextResponse.json({ job, ...outcome, duration_ms });
  } catch (err) {
    console.error("[/api/push/trigger] failed", { job, err });
    return NextResponse.json(
      { error: "internal", message: "Push fan-out failed.", job },
      { status: 500 }
    );
  }
}

/**
 * Constant-time string comparison. Falls back to !== of length first
 * (which leaks a tiny bit) but the actual comparison is byte-by-byte
 * with bitwise OR so a one-shot timing attack across the whole string
 * is prevented.
 *
 * Node's `crypto.timingSafeEqual` is the canonical primitive but it
 * needs equal-length Buffers; we'd be padding manually. This is fine
 * for a 32+ char secret on a private endpoint.
 */
function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) {
    mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return mismatch === 0;
}
