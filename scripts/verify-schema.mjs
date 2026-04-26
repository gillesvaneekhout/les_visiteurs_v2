#!/usr/bin/env node
/**
 * Runs the verification queries from supabase/README.md against the live
 * Supabase project via the Management API. Prints each result so we can
 * confirm tables, RLS, policies, triggers, and helpers are all in place.
 */
const ref = process.env.SUPABASE_PROJECT_REF;
const token = process.env.SUPABASE_ACCESS_TOKEN;
if (!ref || !token) {
  console.error("Missing SUPABASE_PROJECT_REF or SUPABASE_ACCESS_TOKEN");
  process.exit(1);
}

const url = `https://api.supabase.com/v1/projects/${ref}/database/query`;

async function q(label, sql) {
  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: sql }),
  });
  const text = await res.text();
  console.log(`\n── ${label} ${"─".repeat(Math.max(0, 50 - label.length))}`);
  if (!res.ok) {
    console.log(`HTTP ${res.status}: ${text}`);
    return;
  }
  console.log(text);
}

await q("1. Tables exist", `
  SELECT table_name FROM information_schema.tables
  WHERE table_schema = 'public' ORDER BY table_name;
`);

await q("2. RLS enabled on every table", `
  SELECT c.relname AS table_name, c.relrowsecurity AS rls_enabled
  FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE n.nspname = 'public' AND c.relkind = 'r'
  ORDER BY c.relname;
`);

await q("3. Policies count per table", `
  SELECT tablename, COUNT(*) AS policy_count
  FROM pg_policies WHERE schemaname = 'public'
  GROUP BY tablename ORDER BY tablename;
`);

await q("4. Triggers exist", `
  SELECT event_object_schema || '.' || event_object_table AS tbl,
         trigger_name, action_timing, event_manipulation
  FROM information_schema.triggers
  WHERE trigger_name IN (
    'on_auth_user_created',
    'on_compagnie_created',
    'enforce_compagnie_member_limit'
  )
  ORDER BY trigger_name;
`);

await q("5. Helper functions exist", `
  SELECT routine_name FROM information_schema.routines
  WHERE routine_schema = 'public'
    AND routine_name IN (
      'generate_invite_code', 'is_compagnie_member', 'is_compagnie_leader',
      'shares_compagnie_with', 'handle_new_user', 'handle_new_compagnie',
      'enforce_compagnie_member_limit',
      'pick_ration_for_scope', 'infer_theme', 'build_daily_rations',
      'promote_oldest_member_to_leader'
    )
  ORDER BY routine_name;
`);

await q("6. pg_cron job registered (Wave 1b)", `
  SELECT jobname, schedule, command
  FROM cron.job
  WHERE jobname = 'build-daily-rations';
`);

await q("7. Realtime publication includes feed_events (Wave 2a)", `
  SELECT pubname, schemaname, tablename
  FROM pg_publication_tables
  WHERE pubname = 'supabase_realtime'
  ORDER BY tablename;
`);

await q("8. push_subscriptions table + RLS + policies (Wave 4a)", `
  SELECT
    (SELECT COUNT(*) FROM information_schema.tables
       WHERE table_schema = 'public' AND table_name = 'push_subscriptions')        AS table_exists,
    (SELECT relrowsecurity FROM pg_class c
       JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'public' AND c.relname = 'push_subscriptions')             AS rls_enabled,
    (SELECT COUNT(*) FROM pg_policies
       WHERE schemaname = 'public' AND tablename = 'push_subscriptions')            AS policy_count;
`);

await q("9. Push cron jobs registered (Wave 4a)", `
  SELECT jobname, schedule, command
  FROM cron.job
  WHERE jobname IN ('push-ration-time', 'push-reengagement')
  ORDER BY jobname;
`);

await q("10. trigger_push_jobs helper exists (Wave 4a)", `
  SELECT routine_name FROM information_schema.routines
  WHERE routine_schema = 'public'
    AND routine_name = 'trigger_push_jobs';
`);
