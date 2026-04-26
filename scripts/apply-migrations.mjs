#!/usr/bin/env node
/**
 * One-shot Supabase migration applier via the Management API.
 *
 * Reads SUPABASE_PROJECT_REF and SUPABASE_ACCESS_TOKEN from env,
 * then POSTs each .sql file in supabase/migrations/ to
 *   POST /v1/projects/{ref}/database/query
 * in lexical order. Skips files starting with `0099_` (TODO placeholders).
 *
 * Usage:
 *   SUPABASE_PROJECT_REF=irkhxqyyysajwdzzfomo \
 *   SUPABASE_ACCESS_TOKEN=sbp_... \
 *   node scripts/apply-migrations.mjs
 *
 * This is the legacy-mode path: we'd normally use `supabase db push`
 * but that requires the DB password; the Management API only needs a PAT.
 */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const ref = process.env.SUPABASE_PROJECT_REF;
const token = process.env.SUPABASE_ACCESS_TOKEN;

if (!ref || !token) {
  console.error("Missing SUPABASE_PROJECT_REF or SUPABASE_ACCESS_TOKEN");
  process.exit(1);
}

const migrationsDir = join(process.cwd(), "supabase/migrations");
const files = readdirSync(migrationsDir)
  .filter((f) => f.endsWith(".sql"))
  .filter((f) => !f.startsWith("0099_")) // TODO placeholders
  .sort();

console.log(`Applying ${files.length} migrations to project ${ref}…`);

const url = `https://api.supabase.com/v1/projects/${ref}/database/query`;

// Errors we treat as "already applied — keep going". RLS policies in
// migration 0004 don't support `CREATE POLICY IF NOT EXISTS`, so re-runs
// hit "already exists" once the schema is in place. Same for some trigger
// names. We let the migration through if the only error is one of these.
const IDEMPOTENT_ERROR_SUBSTRINGS = [
  "already exists",
  "duplicate object",
];

for (const file of files) {
  const path = join(migrationsDir, file);
  const sql = readFileSync(path, "utf8");
  process.stdout.write(`  • ${file} (${sql.length} chars) … `);

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: sql }),
  });

  const text = await res.text();
  if (!res.ok) {
    const looksIdempotent = IDEMPOTENT_ERROR_SUBSTRINGS.some((s) =>
      text.includes(s)
    );
    if (looksIdempotent) {
      console.log("skip (already applied)");
      continue;
    }
    console.log("FAIL");
    console.error(`\nHTTP ${res.status}: ${text}`);
    process.exit(1);
  }
  console.log("ok");
}

console.log("\n✓ All migrations applied.");
