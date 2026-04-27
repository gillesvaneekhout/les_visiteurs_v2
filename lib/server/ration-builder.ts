import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/db.types";
import type { CharacterKey, Quote, Tier } from "@/lib/seed/quotes";
import { quotes as corpus } from "@/lib/seed/quotes";

// =====================================================================
// Daily ration builder.
//
// WHAT IT DOES
//   Picks 5-6 quote_ids that balance:
//     - 60% review (quotes the user/group has SEEN with miss_count > 0)
//     - 40% new   (quotes the user/group has NEVER encountered)
//     - >= 1 quote at tier 'S' or difficulty 1 (the easy/canonical kind)
//     - speakers spread (no more than ceil(N/numChars) from any one char)
//   Then derives a thematic label when the picks cluster (all jurons /
//   all-Godefroy / all-V3, etc.).
//
// SCOPE: per-user (solo) OR per-compagnie (group). Group rations are
// uniform across members — we union members' mastery to decide what's
// "seen" vs "new" for the group.
//
// IDEMPOTENCY: the (date, user_id) and (date, compagnie_id) partial
// unique indexes (migration 0003) guarantee at most one row per scope.
// We rely on `INSERT ... ON CONFLICT DO NOTHING` and re-read.
// =====================================================================

export type RationRow = Database["public"]["Tables"]["rations"]["Row"];

export type SoloScope = { kind: "solo"; userId: string };
export type CompagnieScope = { kind: "compagnie"; compagnieId: string };
export type RationScope = SoloScope | CompagnieScope;

export type BuildRationResult = {
  ration_id: number;
  date: string;
  quote_ids: string[];
  theme: string | null;
};

/** Tunable knobs. Kept centralised so future product tuning is one place. */
export const RATION_SIZE = 6;
export const REVIEW_RATIO = 0.6; // 60% review when both pools are available
export const MIN_RATION_SIZE = 5;

/** YYYY-MM-DD from a Date in the given IANA timezone. */
export function dateKeyInTz(date: Date, timeZone = "Europe/Paris"): string {
  // Intl gives us locale-formatted parts; "fr-CA" yields YYYY-MM-DD by default.
  const parts = new Intl.DateTimeFormat("fr-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

// ─────────────────────────────────────────────────────────────────
// Pure picker — no DB. Deterministic if `rng` is seeded.
// ─────────────────────────────────────────────────────────────────

/**
 * Build the ordered list of quote_ids using two input pools and the rules.
 *
 * Inputs:
 *   reviewPool — quotes the scope has seen with at least one miss (review-worthy).
 *   newPool    — quotes the scope has never seen.
 *   easyPool   — quotes that satisfy "tier === 'S' or difficulty === 1"
 *                across the whole live corpus (used only when the
 *                review/new picks didn't include one).
 *   rng        — () => [0,1) — defaults to Math.random; tests inject
 *                a deterministic version.
 */
export function pickQuoteIds(args: {
  reviewPool: Quote[];
  newPool: Quote[];
  easyPool: Quote[];
  size?: number;
  reviewRatio?: number;
  rng?: () => number;
}): string[] {
  const size = args.size ?? RATION_SIZE;
  const ratio = args.reviewRatio ?? REVIEW_RATIO;
  const rng = args.rng ?? Math.random;

  // Decide split BEFORE pool exhaustion. If review pool is empty we lean
  // entirely on new (and vice versa).
  let reviewTarget = Math.round(size * ratio);
  if (args.reviewPool.length === 0) reviewTarget = 0;
  if (args.newPool.length === 0) reviewTarget = size;
  reviewTarget = Math.min(reviewTarget, args.reviewPool.length);

  const newTarget = size - reviewTarget;

  // Shuffle each pool, pick the prefix.
  const review = shuffle(args.reviewPool, rng).slice(0, reviewTarget);
  const fresh = shuffle(args.newPool, rng).slice(
    0,
    Math.min(newTarget, args.newPool.length)
  );

  let picks = [...review, ...fresh];

  // If the pools couldn't fill `size`, top up from the union (review ∪ new),
  // skipping anything already picked. Falls back to the easy pool last.
  if (picks.length < size) {
    const have = new Set(picks.map((q) => q.id));
    const fallback = shuffle(
      [...args.reviewPool, ...args.newPool, ...args.easyPool].filter(
        (q) => !have.has(q.id)
      ),
      rng
    );
    for (const q of fallback) {
      if (picks.length >= size) break;
      picks.push(q);
    }
  }

  // ENSURE >= 1 easy quote ('S' tier or difficulty 1).
  const isEasy = (q: Quote) => q.tier === "S";
  if (!picks.some(isEasy)) {
    const easyCandidates = args.easyPool.filter(
      (q) => !picks.some((p) => p.id === q.id)
    );
    if (easyCandidates.length > 0) {
      const easyPick = shuffle(easyCandidates, rng)[0];
      // Replace a non-easy slot to preserve `size` exactly.
      const swapIndex = picks.findIndex((q) => !isEasy(q));
      if (swapIndex >= 0) picks[swapIndex] = easyPick;
      else picks.push(easyPick);
    }
  }

  // SPREAD speakers — cap any single character at ceil(size / 3).
  picks = enforceSpeakerSpread(picks, args.easyPool, rng, size);

  // Trim to size in case fallbacks ran long.
  picks = picks.slice(0, size);

  // Stable order: easies first (they're the "warm-up"), then alternating
  // new/review by speaker. We just keep the insertion order — the caller's
  // FE already controls ordering separately.
  return picks.map((q) => q.id);
}

// In-place-ish Fisher-Yates that returns a new array (avoid mutating inputs).
function shuffle<T>(items: T[], rng: () => number): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Enforce a soft cap on quotes-per-speaker. If any speaker is over-cap,
 * swap the over-pick out for the best available substitute from the
 * easy pool / corpus — preferring same difficulty / tier.
 *
 * Cap = ceil(size / 3) — for size=6 this is 2. Means "no character takes
 * more than a third of the bag". The README says "don't pick 6 from the
 * same speaker"; we are stricter for variety.
 */
function enforceSpeakerSpread(
  picks: Quote[],
  easyPool: Quote[],
  rng: () => number,
  size: number
): Quote[] {
  const cap = Math.ceil(size / 3);
  const counts: Map<CharacterKey, number> = new Map();
  for (const q of picks) counts.set(q.chr, (counts.get(q.chr) ?? 0) + 1);

  const overCap = (chr: CharacterKey) => (counts.get(chr) ?? 0) > cap;

  if (!Array.from(counts.keys()).some(overCap)) return picks;

  const chosen = new Set(picks.map((q) => q.id));
  const altPool = shuffle(
    corpus.filter((q) => !chosen.has(q.id)),
    rng
  );

  const result = [...picks];
  for (let i = 0; i < result.length; i++) {
    const chr = result[i].chr;
    if (!overCap(chr)) continue;

    // ── Tier-S preservation (issue: corpus expansion to 96 quotes
    // exposed that this loop could swap out the LAST S-tier pick when
    // forcing variety, breaking the easy-guarantee from the previous
    // step. Fix: if removing this slot would leave zero S-tier quotes,
    // require the substitute to also be S-tier so the guarantee survives.)
    const removingLastS =
      result[i].tier === "S" &&
      result.filter((q, j) => j !== i && q.tier === "S").length === 0;

    // Find a substitute whose speaker isn't yet at cap. When removing
    // the last S-tier, restrict to S-tier subs.
    const sub = altPool.find(
      (q) =>
        (counts.get(q.chr) ?? 0) < cap &&
        !chosen.has(q.id) &&
        (!removingLastS || q.tier === "S")
    );
    if (!sub) {
      // No safe substitute exists — leave this slot alone rather than
      // break the easy guarantee. The cap will be slightly violated,
      // which is the lesser evil.
      continue;
    }

    counts.set(chr, (counts.get(chr) ?? 0) - 1);
    counts.set(sub.chr, (counts.get(sub.chr) ?? 0) + 1);
    chosen.delete(result[i].id);
    chosen.add(sub.id);
    result[i] = sub;
  }
  return result;
}

// ─────────────────────────────────────────────────────────────────
// Theme inference
// ─────────────────────────────────────────────────────────────────

export type Theme = string | null;

/**
 * Cluster the picks into a thematic label, in the medieval-French voice
 * the README mandates. Returns null if no obvious cluster.
 */
export function inferTheme(picks: Quote[]): Theme {
  if (picks.length === 0) return null;

  // All same character?
  const chars = new Set(picks.map((q) => q.chr));
  if (chars.size === 1) {
    const chr = picks[0].chr;
    return `Tout ${chr}, rien que ${chr}`;
  }

  // All same film?
  const films = new Set(picks.map((q) => q.m));
  if (films.size === 1) {
    const labels: Record<string, string> = {
      v1: "Le Premier Voyage",
      v2: "Les Couloirs du temps",
      v3: "La Révolution",
    };
    const film = Array.from(films)[0];
    return labels[film] ?? null;
  }

  // Mostly tier S (≥ 75%) → "sacred"
  const sCount = picks.filter((q) => q.tier === "S").length;
  if (sCount / picks.length >= 0.75) {
    return "Les répliques sacrées";
  }

  // Mostly Godefroy + Jacquouille
  const godefroyCount = picks.filter((q) => q.chr === "Godefroy").length;
  const jacqCount = picks.filter((q) => q.chr === "Jacquouille").length;
  if (godefroyCount + jacqCount === picks.length) {
    return "Le sire et son écuyer";
  }

  return null;
}

// ─────────────────────────────────────────────────────────────────
// DB orchestration
// ─────────────────────────────────────────────────────────────────

/**
 * Build (or find) today's ration for `scope` and persist it.
 *
 * If a ration already exists for (date, scope), return it unchanged.
 * Otherwise compute and INSERT. We use the .upsert API with
 * ignoreDuplicates so concurrent calls land cleanly on the partial
 * unique index without raising.
 */
export async function buildRationFor(
  supabase: SupabaseClient<Database>,
  scope: RationScope,
  date: Date | string,
  options: { rng?: () => number } = {}
): Promise<BuildRationResult> {
  const dateStr = typeof date === "string" ? date : dateKeyInTz(date);

  // 1. Short-circuit if a row already exists.
  const existing = await readExistingRation(supabase, scope, dateStr);
  if (existing) return resultFromRow(existing);

  // 2. Compute "seen" set for the scope (union of members' mastery if group).
  const userIds = await resolveScopeUserIds(supabase, scope);
  const seen = await fetchSeenMap(supabase, userIds);

  // 3. Build pools from the static corpus.
  const liveCorpus = corpus;
  const reviewPool: Quote[] = [];
  const newPool: Quote[] = [];
  for (const q of liveCorpus) {
    const m = seen.get(q.id);
    if (!m) {
      // Truly never-seen: highest-priority "new" content.
      newPool.push(q);
    } else if (m.miss_count > 0) {
      // Has open misses — needs review.
      reviewPool.push(q);
    } else if (m.state !== "mastered") {
      // Wave 7d: previously the "limbo" bucket (seen + correct + not
      // mastered) was excluded from BOTH pools, which made daily
      // variety collapse fast — once a quote got a single correct
      // answer it disappeared from rotation entirely until something
      // demoted it. Now we throw these into newPool so they keep
      // coming back until they actually hit `mastered` state.
      newPool.push(q);
    }
    // else: state === "mastered" — leave alone. Player has earned
    // the reprieve; the demote rule (3 misses in a row) will pull
    // them back into reviewPool if they slip.
  }
  const easyPool = liveCorpus.filter((q) => q.tier === "S");

  // 4. Pick and theme.
  const picked = pickQuoteIds({
    reviewPool,
    newPool,
    easyPool,
    rng: options.rng,
  });
  const pickedQuotes = picked
    .map((id) => liveCorpus.find((q) => q.id === id))
    .filter((q): q is Quote => Boolean(q));
  const theme = inferTheme(pickedQuotes);

  // 5. Insert. Service-role client preferred for compagnie writes (no
  //    user RLS path); for solo, the cookie-aware client also works
  //    because the user IS the user_id and there's no INSERT policy ...
  //    actually rations has NO user-INSERT policy, so we MUST use a
  //    service-role-like client. Caller is responsible for passing the
  //    right client.
  const insert = scope.kind === "solo"
    ? {
        date: dateStr,
        compagnie_id: null,
        user_id: scope.userId,
        quote_ids: picked,
        theme,
      }
    : {
        date: dateStr,
        compagnie_id: scope.compagnieId,
        user_id: null,
        quote_ids: picked,
        theme,
      };

  const { error: insertErr } = await supabase
    .from("rations")
    .upsert(insert, {
      // Use a comma-separated key spec; Supabase only honours the unique
      // INDEX shape if the partial index name is given OR we rely on the
      // table's upstream uniques. Our partial indexes aren't directly
      // usable as ON CONFLICT targets, so we use ignoreDuplicates=true
      // and re-read to get the row id authoritatively.
      ignoreDuplicates: true,
      // onConflict left default; ignoreDuplicates routes errors silently.
    });

  if (insertErr) throw insertErr;

  // 6. Re-read for the canonical ID (the upsert may have ignored).
  const written = await readExistingRation(supabase, scope, dateStr);
  if (!written) {
    throw new Error("ration insert succeeded but row not visible on re-read");
  }
  return resultFromRow(written);
}

/**
 * Regenerate today's ration with fresh quote_ids in-place.
 *
 * Wave 7d — added so players can hit "🎲 Nouvelle ration" and get a
 * fresh 6-quote slate without breaking the daily-ration model.
 *
 * In-place UPDATE rather than DELETE+INSERT keeps the existing
 * ration_id stable, so prior sessions referencing it via FK don't get
 * orphaned — and we don't risk ON DELETE cascades on the sessions
 * table (the streak/XP history depends on those rows existing).
 *
 * If no ration exists yet for (scope, date), falls back to the
 * standard buildRationFor path so we still create a row.
 */
export async function regenerateRationFor(
  supabase: SupabaseClient<Database>,
  scope: RationScope,
  date: Date | string,
  options: { rng?: () => number } = {}
): Promise<BuildRationResult> {
  const dateStr = typeof date === "string" ? date : dateKeyInTz(date);
  const existing = await readExistingRation(supabase, scope, dateStr);

  if (!existing) {
    // No row to refresh — defer to the build path (it'll INSERT).
    return buildRationFor(supabase, scope, date, options);
  }

  // Recompute the seen map and pick fresh quotes. Same pool logic as
  // buildRationFor — we just bypass the early-return short-circuit.
  const userIds = await resolveScopeUserIds(supabase, scope);
  const seen = await fetchSeenMap(supabase, userIds);
  const liveCorpus = corpus;
  const reviewPool: Quote[] = [];
  const newPool: Quote[] = [];
  for (const q of liveCorpus) {
    const m = seen.get(q.id);
    if (!m) newPool.push(q);
    else if (m.miss_count > 0) reviewPool.push(q);
    else if (m.state !== "mastered") newPool.push(q);
  }
  const easyPool = liveCorpus.filter((q) => q.tier === "S");

  const picked = pickQuoteIds({
    reviewPool,
    newPool,
    easyPool,
    rng: options.rng,
  });
  const pickedQuotes = picked
    .map((id) => liveCorpus.find((q) => q.id === id))
    .filter((q): q is Quote => Boolean(q));
  const theme = inferTheme(pickedQuotes);

  const { data: updated, error: updateErr } = await supabase
    .from("rations")
    .update({ quote_ids: picked, theme })
    .eq("id", existing.id)
    .select("*")
    .single();

  if (updateErr) throw updateErr;
  return resultFromRow(updated);
}

function resultFromRow(row: RationRow): BuildRationResult {
  return {
    ration_id: row.id,
    date: row.date,
    quote_ids: row.quote_ids,
    theme: row.theme,
  };
}

async function readExistingRation(
  supabase: SupabaseClient<Database>,
  scope: RationScope,
  date: string
): Promise<RationRow | null> {
  let query = supabase.from("rations").select("*").eq("date", date);
  if (scope.kind === "solo") {
    query = query.eq("user_id", scope.userId).is("compagnie_id", null);
  } else {
    query = query
      .eq("compagnie_id", scope.compagnieId)
      .is("user_id", null);
  }
  const { data, error } = await query.maybeSingle();
  if (error) throw error;
  return data;
}

async function resolveScopeUserIds(
  supabase: SupabaseClient<Database>,
  scope: RationScope
): Promise<string[]> {
  if (scope.kind === "solo") return [scope.userId];
  const { data, error } = await supabase
    .from("compagnie_members")
    .select("user_id")
    .eq("compagnie_id", scope.compagnieId);
  if (error) throw error;
  return (data ?? []).map((r) => r.user_id);
}

type SeenMap = Map<string, { state: string; miss_count: number }>;

async function fetchSeenMap(
  supabase: SupabaseClient<Database>,
  userIds: string[]
): Promise<SeenMap> {
  const m: SeenMap = new Map();
  if (userIds.length === 0) return m;

  const { data, error } = await supabase
    .from("mastery")
    .select("quote_id, state, miss_count")
    .in("user_id", userIds);

  if (error) throw error;

  for (const row of data ?? []) {
    // Group ration: union — keep the WORST cases. A miss anywhere counts
    // as "review-worthy" for the group.
    const prev = m.get(row.quote_id);
    if (!prev) {
      m.set(row.quote_id, {
        state: row.state,
        miss_count: row.miss_count,
      });
    } else {
      m.set(row.quote_id, {
        state: prev.state === "mastered" && row.state === "mastered"
          ? "mastered"
          : "seen",
        miss_count: Math.max(prev.miss_count, row.miss_count),
      });
    }
  }
  return m;
}

// Re-export Tier for tests / callers that need the union literal.
export type { Tier };
