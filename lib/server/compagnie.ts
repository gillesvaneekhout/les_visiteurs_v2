import type { SupabaseClient } from "@supabase/supabase-js";

import type { Compagnie, CompagnieMember } from "@/lib/api/types";
import type { CharacterKey } from "@/lib/seed/quotes";
import type { Database } from "@/lib/db.types";

// =====================================================================
// Compagnie domain — pure helpers + DB orchestrators.
//
// What lives here
//   - getMyCompagnie(supabase, userId)
//       → Reads the user's compagnie + member list (joined with profiles).
//
//   - createCompagnie(supabase, userId, input)
//       → Creates a row, generating a unique invite_code via RPC and
//         retrying on UNIQUE collision. The handle_new_compagnie trigger
//         auto-adds the creator as leader.
//
//   - joinByCode(supabase, userId, code)
//       → Finds the compagnie by code via the admin client (because the
//         user isn't a member yet — RLS would otherwise hide the row),
//         enforces the one-compagnie-per-user invariant, then inserts
//         into compagnie_members. The member-cap trigger handles the 5+.
//
//   - leaveCompagnie(supabase, userId)
//       → Removes the user's row. If they were the last leader and other
//         members remain, promotes the oldest-joined member via
//         promote_oldest_member_to_leader RPC. If they were the last
//         member overall, deletes the compagnie outright (admin client).
//
//   - mapDbErrorToFailure(err)
//       → Pure helper that classifies a Postgres error code into one of
//         our domain-level FailureReason values. Unit-tested.
//
// Why two clients?
//   - The user-cookie-bound client (`supabase`) is for everything the
//     authed user is allowed to do under RLS.
//   - The admin client is for the narrow ops where RLS would block:
//       a) reading a compagnie by invite_code BEFORE joining (you're not
//          a member yet, so compagnies_select_member fails-closed),
//       b) deleting an empty compagnie when the last leader leaves
//          (compagnies_delete_leader still applies but inserting/
//          deleting from compagnie_members + compagnies in tandem is
//          cleaner from one principal).
// =====================================================================

// ─────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────

/** Output of getMyCompagnie. Mirrors GetCompagnieResponse. */
export type MyCompagnieResult = {
  compagnie: Compagnie | null;
  members: CompagnieMember[];
};

/**
 * Domain-level failure reasons for the create/join/leave flows. The route
 * handler maps these to HTTP status codes; tests use them as the contract.
 */
export type FailureReason =
  | "already_in_compagnie" // user is already a member of some compagnie
  | "compagnie_full" // 5-member cap hit
  | "code_not_found" // invite_code didn't match any compagnie
  | "code_collision_exhausted" // we couldn't get a unique invite code in N retries
  | "not_a_member" // user tried to leave a compagnie they're not in
  | "internal"; // anything else

export class CompagnieError extends Error {
  constructor(public readonly reason: FailureReason, message?: string) {
    super(message ?? reason);
    this.name = "CompagnieError";
  }
}

// ─────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────

/**
 * How many times to retry generating an invite code on UNIQUE collision
 * before giving up. With 22^5 ≈ 5.2M codes and tiny groups, the chance
 * of collision is microscopic — but we still cap retries to bound the
 * latency on a degenerate run.
 */
export const INVITE_CODE_MAX_RETRIES = 5;

/**
 * Soft application-level cap on compagnie size. Wave 1 had this at 5,
 * matched by a DB trigger (`enforce_compagnie_member_limit`) — too
 * small for real friend groups (Gilles flagged the friction). We
 * dropped the DB trigger in migration 0013 and raised this constant
 * to 50, which:
 *   - fits any realistic group (most are < 30)
 *   - prevents accidental abuse from scripts hammering the join API
 *   - keeps the `compagnie_full` failure reason useful for FE messaging
 *     (the pre-insert count check below still surfaces it cleanly)
 *
 * If someone needs >50 in their compagnie, raise this and ship —
 * there's no DB-side wall anymore.
 */
export const COMPAGNIE_MAX_MEMBERS = 50;

// ─────────────────────────────────────────────────────────────────
// Pure helpers
// ─────────────────────────────────────────────────────────────────

/**
 * Map a Postgres error to a domain-level failure reason.
 *
 * Codes we care about:
 *   23505 — unique_violation. On `compagnies` it means the invite code
 *           collided. On `compagnie_members` it means the user already
 *           has a row in that compagnie.
 *   23514 — check_violation. The 5-member-cap trigger raises this code
 *           explicitly (see migration 0005).
 *
 * Anything we don't recognise becomes "internal" — the caller handles
 * by logging and returning 500.
 */
export function mapDbErrorToFailure(err: unknown): FailureReason {
  // Supabase errors carry { code: string; message: string; ... }.
  const code = (err as { code?: string } | null | undefined)?.code;
  const message = (err as { message?: string } | null | undefined)?.message ?? "";

  if (code === "23505") {
    // The two unique violations we expect look distinguishable by
    // message contents — invite_code vs compagnie_members PK. We give
    // the more specific reason when we can.
    if (message.includes("invite_code")) return "code_collision_exhausted";
    return "already_in_compagnie";
  }

  if (code === "23514") {
    // Either our explicit 5-member cap RAISE, or a CHECK constraint
    // (e.g. ration_hour out of range — but that's the caller's bug).
    if (message.includes("maximum of 5 members")) return "compagnie_full";
    return "internal";
  }

  return "internal";
}

/**
 * Normalise an invite code string from user input. Codes are stored
 * uppercase A-Z, but users may paste with whitespace, lowercase, or
 * surrounding quotes.
 */
export function normaliseInviteCode(input: string): string {
  return input.trim().toUpperCase();
}

/** UUID v4 shape — used to disambiguate the [handle] route segment. */
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** 5-letter invite code shape (matches the DB CHECK in migration 0002). */
const INVITE_CODE_RE = /^[A-Z]{5}$/;

/**
 * Classify a `[handle]` URL segment as either a UUID (compagnie.id) or
 * an invite code (5 uppercase letters). Returns null for inputs that
 * fit neither pattern — the route then 400s.
 *
 * Why one segment for both shapes?
 *   Next.js App Router collapses sibling dynamic segments at the same
 *   path level. We can't have `[id]` and `[code]` next to each other.
 *   The contract uses both placeholder names for clarity, but the
 *   actual URL pattern is one slot. Detect from the value at runtime.
 */
export function classifyHandle(
  raw: string
): { kind: "id"; id: string } | { kind: "code"; code: string } | null {
  const trimmed = raw.trim();
  if (UUID_RE.test(trimmed)) return { kind: "id", id: trimmed };
  const upper = trimmed.toUpperCase();
  if (INVITE_CODE_RE.test(upper)) return { kind: "code", code: upper };
  return null;
}

// ─────────────────────────────────────────────────────────────────
// DB: read
// ─────────────────────────────────────────────────────────────────

/**
 * Fetch the user's compagnie + members. Returns `compagnie: null,
 * members: []` if the user is not in any compagnie.
 *
 * Implementation note: we do TWO reads (compagnie_members → compagnies,
 * then a separate join to profiles). Doing it in one query via Supabase's
 * relational select would require explicit FK declarations on
 * compagnie_members → profiles, which we deliberately don't have (the
 * FK is to auth.users, not profiles). Two reads keep the schema simple.
 */
export async function getMyCompagnie(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<MyCompagnieResult> {
  // Step 1: find the user's compagnie membership (if any). RLS limits
  // this to rows where the user shares the compagnie — i.e. their own.
  const { data: myMembership, error: membershipErr } = await supabase
    .from("compagnie_members")
    .select("compagnie_id")
    .eq("user_id", userId)
    .maybeSingle();

  if (membershipErr) throw membershipErr;
  if (!myMembership) return { compagnie: null, members: [] };

  const compagnieId = myMembership.compagnie_id;

  // Step 2: fetch the compagnie row.
  const { data: compagnieRow, error: compErr } = await supabase
    .from("compagnies")
    .select(
      "id, name, sigil, ration_hour, invite_code, created_at, created_by"
    )
    .eq("id", compagnieId)
    .single();

  if (compErr) throw compErr;

  // Step 3: fetch all members of the compagnie.
  const { data: memberRows, error: membersErr } = await supabase
    .from("compagnie_members")
    .select("user_id, role, joined_at")
    .eq("compagnie_id", compagnieId)
    .order("joined_at", { ascending: true });

  if (membersErr) throw membersErr;

  // Step 4: hydrate display_name + favorite_character per member from
  // profiles. RLS on profiles allows reading a profile if you share a
  // compagnie with them, so the read is safe.
  const memberIds = (memberRows ?? []).map((r) => r.user_id);
  const profilesById = new Map<
    string,
    {
      display_name: string;
      favorite_character: string | null;
      avatar_url: string | null;
      last_active_at: string | null;
    }
  >();

  if (memberIds.length > 0) {
    const { data: profileRows, error: profErr } = await supabase
      .from("profiles")
      .select(
        "id, display_name, favorite_character, avatar_url, last_active_at"
      )
      .in("id", memberIds);

    if (profErr) throw profErr;
    for (const p of profileRows ?? []) {
      profilesById.set(p.id, {
        display_name: p.display_name,
        favorite_character: p.favorite_character,
        avatar_url: p.avatar_url,
        last_active_at: p.last_active_at,
      });
    }
  }

  const members: CompagnieMember[] = (memberRows ?? []).map((row) => {
    const profile = profilesById.get(row.user_id);
    return {
      user_id: row.user_id,
      display_name: profile?.display_name ?? "Visiteur",
      favorite_character:
        (profile?.favorite_character as CharacterKey | null | undefined) ??
        null,
      avatar_url: profile?.avatar_url ?? null,
      last_active_at: profile?.last_active_at ?? null,
      role: (row.role === "leader" ? "leader" : "member") as
        | "leader"
        | "member",
      joined_at: row.joined_at,
    };
  });

  const compagnie: Compagnie = {
    id: compagnieRow.id,
    name: compagnieRow.name,
    sigil: compagnieRow.sigil,
    ration_hour: compagnieRow.ration_hour,
    invite_code: compagnieRow.invite_code,
    created_at: compagnieRow.created_at,
    created_by: compagnieRow.created_by ?? null,
  };

  return { compagnie, members };
}

// ─────────────────────────────────────────────────────────────────
// DB: write — create
// ─────────────────────────────────────────────────────────────────

/**
 * Create a compagnie. The creator is auto-added as leader by the
 * handle_new_compagnie trigger.
 *
 * Invite-code generation: we call the SQL function generate_invite_code()
 * via RPC and try to insert. If the UNIQUE constraint on invite_code
 * fires (very rare), we retry up to INVITE_CODE_MAX_RETRIES times. The
 * route layer turns code_collision_exhausted into a 500 — at that point
 * something is wrong with the RNG.
 *
 * We do NOT enforce one-compagnie-per-user here. The route does that
 * up-front (cheaper/clearer error). If the FE somehow bypasses the
 * route, the user can technically create a compagnie while already
 * being in one — that surfaces as the trigger inserting a leader row
 * via handle_new_compagnie which then violates the (compagnie_id,
 * user_id) PK on subsequent attempts. Defensive but not ideal —
 * route-level guard is the recommended path.
 */
export async function createCompagnie(
  supabase: SupabaseClient<Database>,
  userId: string,
  input: { name: string; sigil: string; ration_hour: number }
): Promise<Compagnie> {
  // ── Wave-2 bugfix (migration 0010) ────────────────────────────────
  // The old approach `supabase.from('compagnies').insert(...)` failed
  // at runtime with `42501: new row violates row-level security policy`
  // even when auth.uid() correctly matched created_by — see the
  // migration header for the full diagnosis. The fix is to call the
  // SECURITY DEFINER RPC `public.create_compagnie(name, sigil, ration_hour)`
  // which bypasses RLS for the INSERT but enforces every domain rule
  // explicitly (auth gate, one-compagnie-per-user, invite-code retry,
  // input ranges).
  //
  // The userId argument is intentionally ignored here — the RPC reads
  // auth.uid() server-side, so a caller can't impersonate. We keep
  // the argument in the signature to avoid a downstream call-site
  // change ripple while we settle.
  void userId;

  const { data, error } = await supabase.rpc("create_compagnie", {
    p_name: input.name,
    p_sigil: input.sigil,
    p_ration_hour: input.ration_hour,
  });

  if (!error && data) {
    // RPC returns the compagnies row shape directly (single row).
    const row = data as unknown as Database["public"]["Tables"]["compagnies"]["Row"];
    return {
      id: row.id,
      name: row.name,
      sigil: row.sigil,
      ration_hour: row.ration_hour,
      invite_code: row.invite_code,
      created_at: row.created_at,
      created_by: row.created_by ?? null,
    };
  }

  // The RPC raises with codes that mapDbErrorToFailure already handles:
  //   23505 → already_in_compagnie (one-compagnie-per-user collision)
  //          OR code_collision_exhausted (after 5 invite-code retries
  //          all hit the unique index — the RPC raises 40001 in that
  //          specific case, so we map by SQLSTATE here).
  const sqlstate = (error as { code?: string } | null)?.code;
  if (sqlstate === "40001") {
    throw new CompagnieError(
      "code_collision_exhausted",
      `Could not generate a unique invite code after 5 attempts. ` +
        `Last error: ${(error as { message?: string }).message ?? "unknown"}.`
    );
  }
  // SQLSTATE 28000 (not authenticated) shouldn't happen in practice —
  // requireUser() upstream returns 401 before we ever reach this RPC.
  // Falls through to the generic error if it does occur.

  // Reuse the existing 23505 / 23514 mapping so the route's try/catch
  // produces the same error envelope as before this fix.
  const reason = mapDbErrorToFailure(error);
  if (reason !== "internal") {
    throw new CompagnieError(reason, (error as { message?: string }).message);
  }
  throw error;
}

// ─────────────────────────────────────────────────────────────────
// DB: write — join
// ─────────────────────────────────────────────────────────────────

/**
 * Join a compagnie by its 5-letter invite code.
 *
 * Why we use the admin client to LOOK UP the compagnie by code:
 *   The compagnies SELECT policy only allows existing members to read
 *   the row. Pre-join the user isn't a member, so the read returns
 *   nothing under RLS. We need a service-role read to translate code
 *   → id. RLS on the subsequent INSERT into compagnie_members still
 *   applies (auth.uid() must be the user_id, etc.).
 *
 * Why pre-checks vs trigger-rejection:
 *   - already_in_compagnie: cheaper to short-circuit with a SELECT
 *     than to insert and parse the (compagnie_id, user_id) PK
 *     violation. Also gives a clean error code without scraping
 *     message strings.
 *   - compagnie_full: same — cheaper to count members up-front than to
 *     insert and parse the trigger's RAISE.
 *
 * The race window between count + insert is tiny; if two users join at
 * exactly the same moment and both pass the count, the trigger catches
 * the 6th insert and the second user gets compagnie_full from
 * mapDbErrorToFailure.
 */
export async function joinByCode(
  supabase: SupabaseClient<Database>,
  admin: SupabaseClient<Database>,
  userId: string,
  rawCode: string
): Promise<Compagnie> {
  const code = normaliseInviteCode(rawCode);

  // Step 1: ensure the user isn't already in a compagnie.
  const { data: existingMembership, error: existingErr } = await supabase
    .from("compagnie_members")
    .select("compagnie_id")
    .eq("user_id", userId)
    .maybeSingle();
  if (existingErr) throw existingErr;
  if (existingMembership) {
    throw new CompagnieError("already_in_compagnie");
  }

  // Step 2: lookup the compagnie by invite code via the admin client.
  // Returns the full row so we have the id (and we can return the rest
  // to the caller without an extra read after insert).
  const { data: target, error: lookupErr } = await admin
    .from("compagnies")
    .select(
      "id, name, sigil, ration_hour, invite_code, created_at, created_by"
    )
    .eq("invite_code", code)
    .maybeSingle();
  if (lookupErr) throw lookupErr;
  if (!target) {
    throw new CompagnieError("code_not_found");
  }

  // Step 3: enforce the 5-member cap up-front. The trigger is the
  // authoritative gate; this is just a clean error path. Use the admin
  // client because the user isn't a member yet — under RLS the SELECT
  // on compagnie_members for that compagnie returns nothing.
  const { count: existingCount, error: countErr } = await admin
    .from("compagnie_members")
    .select("*", { count: "exact", head: true })
    .eq("compagnie_id", target.id);
  if (countErr) throw countErr;
  if ((existingCount ?? 0) >= COMPAGNIE_MAX_MEMBERS) {
    throw new CompagnieError("compagnie_full");
  }

  // Step 4: insert the member row. The compagnie_members RLS INSERT
  // policy only allows leaders to add members — but we're inserting
  // the joining user themselves, so we route through the admin client
  // (which bypasses RLS). The member-cap trigger fires and we map any
  // error via mapDbErrorToFailure.
  const { error: insertErr } = await admin
    .from("compagnie_members")
    .insert({
      compagnie_id: target.id,
      user_id: userId,
      role: "member",
    });
  if (insertErr) {
    const reason = mapDbErrorToFailure(insertErr);
    throw new CompagnieError(reason, (insertErr as { message?: string }).message);
  }

  return {
    id: target.id,
    name: target.name,
    sigil: target.sigil,
    ration_hour: target.ration_hour,
    invite_code: target.invite_code,
    created_at: target.created_at,
    created_by: target.created_by ?? null,
  };
}

// ─────────────────────────────────────────────────────────────────
// DB: write — leave
// ─────────────────────────────────────────────────────────────────

/**
 * Result of leaveCompagnie. Tells the caller (and the future feed-event
 * writer) what actually happened so the UI/HTTP can tailor messaging.
 */
export type LeaveResult = {
  compagnie_id: string;
  /** True if the compagnie row itself was removed (last member left). */
  disbanded: boolean;
  /** user_id of a newly-promoted leader, if leadership was transferred. */
  promoted_user_id: string | null;
};

/**
 * Remove the user from their compagnie. Three branches:
 *
 *   A. User is a regular member (not leader): just delete their row.
 *
 *   B. User is the leader, but other members remain:
 *      - delete their row,
 *      - call promote_oldest_member_to_leader RPC to atomically promote
 *        the next-oldest member.
 *      The two operations are not in a single transaction, but the
 *      RPC is idempotent: if it ever fires twice, the second call sees
 *      the candidate already-leader and is a no-op.
 *
 *   C. User is the leader AND the last member:
 *      - delete the compagnie row (admin client, since the user is the
 *        only leader and the leader-only DELETE policy still applies
 *        before our row is gone — but we want to use the admin client
 *        for safety).
 *      - the cascade on compagnies → compagnie_members removes the
 *        user's membership row automatically.
 */
export async function leaveCompagnie(
  supabase: SupabaseClient<Database>,
  admin: SupabaseClient<Database>,
  userId: string
): Promise<LeaveResult> {
  // Step 1: find the user's row.
  const { data: myRow, error: myErr } = await supabase
    .from("compagnie_members")
    .select("compagnie_id, role")
    .eq("user_id", userId)
    .maybeSingle();
  if (myErr) throw myErr;
  if (!myRow) {
    throw new CompagnieError("not_a_member");
  }

  const compagnieId = myRow.compagnie_id;
  const isLeader = myRow.role === "leader";

  // Step 2: count remaining members so we can decide branch B vs C.
  // Use the admin client to avoid RLS surprises after our row is gone.
  const { count: totalBefore, error: countErr } = await admin
    .from("compagnie_members")
    .select("*", { count: "exact", head: true })
    .eq("compagnie_id", compagnieId);
  if (countErr) throw countErr;
  const totalAfter = (totalBefore ?? 1) - 1;

  // Branch C: we are the last member. Delete the compagnie outright;
  // CASCADE will pull our compagnie_members row with it.
  if (totalAfter <= 0) {
    const { error: delErr } = await admin
      .from("compagnies")
      .delete()
      .eq("id", compagnieId);
    if (delErr) throw delErr;

    return {
      compagnie_id: compagnieId,
      disbanded: true,
      promoted_user_id: null,
    };
  }

  // Branches A and B: remove our membership row first.
  const { error: leaveErr } = await supabase
    .from("compagnie_members")
    .delete()
    .eq("compagnie_id", compagnieId)
    .eq("user_id", userId);
  if (leaveErr) throw leaveErr;

  // Branch A: regular member left, leadership unchanged.
  if (!isLeader) {
    return {
      compagnie_id: compagnieId,
      disbanded: false,
      promoted_user_id: null,
    };
  }

  // Branch B: the leader left and others remain. Promote the oldest
  // non-leader member via the SECURITY DEFINER RPC (migration 0007).
  //
  // Edge case: if everyone else also happens to be 'leader' (multi-
  // leader future), the RPC returns NULL and we leave it alone — the
  // group still has at least one leader.
  const { data: promotedId, error: promoteErr } = await admin.rpc(
    "promote_oldest_member_to_leader",
    { p_compagnie_id: compagnieId }
  );
  if (promoteErr) {
    // Don't fail the whole leave — the user is already gone. Surface
    // a warning so the orchestrator notices a leaderless group.
    console.warn(
      "[lib/server/compagnie] leader-promotion RPC failed; compagnie may be leaderless",
      { compagnieId, error: promoteErr }
    );
  }

  return {
    compagnie_id: compagnieId,
    disbanded: false,
    promoted_user_id: (promotedId as unknown as string | null) ?? null,
  };
}
