# Supabase — Schema & Migrations

This folder is the **source of truth** for the Grimoire database. Everything
here is plain SQL you can paste into the Supabase Dashboard's SQL editor, no
tooling required. The Supabase CLI is offered as an alternative for folks who
already have it set up.

> **Legacy mode reminder:** this repo doesn't auto-deploy. Migrations get
> reviewed in a PR; you (Gilles) apply them by hand. That's by design — it
> keeps the production DB out of any agent's reach.

---

## What's in here

| File | What it does |
|---|---|
| `migrations/0001_extensions_and_helpers.sql` | Enables `pgcrypto`, defines `generate_invite_code()` |
| `migrations/0002_tables.sql` | Creates 8 user-state tables (profiles, mastery, sessions, streaks, compagnies, compagnie_members, feed_events, rations) |
| `migrations/0003_indexes.sql` | Partial-unique indexes for solo/group ration uniqueness + perf indexes |
| `migrations/0004_rls_policies.sql` | Enables RLS on every table, adds policies, defines `is_compagnie_member` / `is_compagnie_leader` / `shares_compagnie_with` helper functions |
| `migrations/0005_triggers.sql` | `handle_new_user`, `handle_new_compagnie`, `enforce_compagnie_member_limit` (≤5 members) |
| `migrations/0099_ration_cron_TODO.sql` | **Empty placeholder.** Wave 1b fills this in. Don't apply yet. |
| `seed.sql` | One test compagnie called "Les Compagnons de Test" (code `TESTS`) — run AFTER your first signup |

The **quote corpus is NOT in the database.** It lives at
`lib/seed/quotes.ts` as a TypeScript module. That was a deliberate product
decision so we don't have to write a CMS for 40 quotes.

---

## How to apply (Method A: Supabase Dashboard, recommended for legacy mode)

This is the path you'll take to apply the migrations on the actual project.

1. Open the Supabase Dashboard for the project
   (`https://irkhxqyyysajwdzzfomo.supabase.co`).
2. Click **SQL Editor** in the left rail.
3. For **each** file under `supabase/migrations/`, in numerical order
   (0001 → 0002 → 0003 → 0004 → 0005), do this:
   - Click **New query**.
   - Paste the entire file contents.
   - Click **Run**.
   - Verify "Success. No rows returned." (or similar) in the result panel.
4. **Skip** `0099_ration_cron_TODO.sql` — it's an empty placeholder for
   Wave 1b.
5. Sign up to the app via magic link at least once (creates an
   `auth.users` row).
6. Open `supabase/seed.sql`, paste into a New query, Run. You should see
   a `NOTICE: Seed complete.` message.

> If a migration fails halfway, the error message tells you which
> statement broke. Fix the schema, drop the partial objects, and rerun.
> See **Rollback** at the bottom of this file.

---

## How to apply (Method B: Supabase CLI)

If you have the CLI installed and want to use it:

```bash
# One-time: link the local project to the remote.
npx supabase login
npx supabase link --project-ref irkhxqyyysajwdzzfomo

# Apply migrations + seed in order. db push reads supabase/migrations/.
npx supabase db push

# To re-run seed.sql against the linked project:
npx supabase db reset    # WARNING: destructive — drops public schema first!
```

> ⚠️ `supabase db reset` rebuilds the entire `public` schema from
> migrations + seed. It's safe in development; **never** run it against
> production. The dashboard method is the safer default for legacy mode.

---

## How to verify the migration worked

Run these queries in the SQL editor (or via `psql`) after applying. All
should return what's annotated below.

### 1. Tables exist

```sql
SELECT table_name
FROM   information_schema.tables
WHERE  table_schema = 'public'
ORDER  BY table_name;
```
Expected output (8 rows):
```
compagnie_members
compagnies
feed_events
mastery
profiles
rations
sessions
streaks
```

### 2. RLS is enabled on every table

```sql
SELECT  c.relname AS table_name,
        c.relrowsecurity AS rls_enabled
FROM    pg_class c
JOIN    pg_namespace n ON n.oid = c.relnamespace
WHERE   n.nspname = 'public'
  AND   c.relkind = 'r'
ORDER   BY c.relname;
```
Every row should have `rls_enabled = true`.

### 3. Policies exist for every table

```sql
SELECT  schemaname, tablename, policyname, cmd
FROM    pg_policies
WHERE   schemaname = 'public'
ORDER   BY tablename, policyname;
```
You should see one or more policies for each of the 8 tables. The
`rations` table only has a SELECT policy — INSERT goes via service-role
(see migration 0004).

### 4. Triggers exist

```sql
SELECT  event_object_schema || '.' || event_object_table AS table,
        trigger_name,
        action_timing,
        event_manipulation
FROM    information_schema.triggers
WHERE   trigger_name IN (
          'on_auth_user_created',
          'on_compagnie_created',
          'enforce_compagnie_member_limit'
        )
ORDER   BY trigger_name;
```
Expected (3 rows):
```
auth.users           | on_auth_user_created            | AFTER  | INSERT
public.compagnies    | on_compagnie_created            | AFTER  | INSERT
public.compagnie_members | enforce_compagnie_member_limit | BEFORE | INSERT
```

### 5. Helper functions exist

```sql
SELECT  routine_name
FROM    information_schema.routines
WHERE   routine_schema = 'public'
  AND   routine_name IN (
          'generate_invite_code',
          'is_compagnie_member',
          'is_compagnie_leader',
          'shares_compagnie_with',
          'handle_new_user',
          'handle_new_compagnie',
          'enforce_compagnie_member_limit'
        )
ORDER   BY routine_name;
```
Should return 7 rows.

### 6. The signup-trigger smoke test (optional)

After signing up via the app once, check that the `profiles` row exists:

```sql
SELECT id, display_name, created_at
FROM   public.profiles
ORDER  BY created_at DESC
LIMIT  1;
```

You should see a row matching the user you just created. `display_name`
will be the part of your email before the `@`, unless `raw_user_meta_data`
included a `display_name`.

### 7. The seed (after running `seed.sql`)

```sql
SELECT  c.name, c.sigil, c.invite_code,
        COUNT(cm.user_id) AS member_count
FROM    public.compagnies c
LEFT    JOIN public.compagnie_members cm ON cm.compagnie_id = c.id
WHERE   c.invite_code = 'TESTS'
GROUP   BY c.id;
```
Expected: one row, `name = 'Les Compagnons de Test'`, `member_count = 1`.

### 8. The 5-member cap (optional, only if you want to stress-test it)

```sql
-- This will succeed for the first 4 inserts and fail on the 5th
-- (because the leader counts as the 1st member already).
-- Replace <UUID> with a real user UUID; you'd need 5 fake users to
-- actually trigger the rejection.
```

---

## Rollback (emergency only)

If you need to undo everything and start fresh, run this in order. **It
deletes all user data** — only use in dev or before launch.

```sql
-- 0099 is empty, skip.

-- 0005 — drop triggers + their functions
DROP TRIGGER IF EXISTS enforce_compagnie_member_limit ON public.compagnie_members;
DROP TRIGGER IF EXISTS on_compagnie_created           ON public.compagnies;
DROP TRIGGER IF EXISTS on_auth_user_created           ON auth.users;
DROP FUNCTION IF EXISTS public.enforce_compagnie_member_limit();
DROP FUNCTION IF EXISTS public.handle_new_compagnie();
DROP FUNCTION IF EXISTS public.handle_new_user();

-- 0004 — drop policies + helper functions
-- (Postgres drops policies automatically when their table goes away,
-- so we skip individual DROP POLICY here.)
DROP FUNCTION IF EXISTS public.shares_compagnie_with(UUID);
DROP FUNCTION IF EXISTS public.is_compagnie_leader(UUID, UUID);
DROP FUNCTION IF EXISTS public.is_compagnie_member(UUID, UUID);

-- 0002 — drop tables in reverse-dependency order
DROP TABLE IF EXISTS public.feed_events       CASCADE;
DROP TABLE IF EXISTS public.sessions          CASCADE;
DROP TABLE IF EXISTS public.rations           CASCADE;
DROP TABLE IF EXISTS public.compagnie_members CASCADE;
DROP TABLE IF EXISTS public.compagnies        CASCADE;
DROP TABLE IF EXISTS public.streaks           CASCADE;
DROP TABLE IF EXISTS public.mastery           CASCADE;
DROP TABLE IF EXISTS public.profiles          CASCADE;

-- 0001 — drop helper function (extensions stay; harmless)
DROP FUNCTION IF EXISTS public.generate_invite_code();
```

---

## Why no `quotes` / `cloze_blanks` tables?

The original design (`design_handoff_grimoire/README.md` lines 184-203)
included those tables. We deliberately scrapped them in favor of a static
TypeScript corpus at `lib/seed/quotes.ts` because:

1. The corpus is **40 quotes**, hand-curated, that won't change weekly.
2. Build-time generation of cloze blanks (Wave 1) is easier to review
   in code than via an admin UI on top of a DB.
3. Static imports give us tree-shaking and no DB round-trip on the home
   screen.

If the corpus ever balloons (~1000+ quotes) or we need a CMS, we'd
revisit this — but at MVP it's a clear win.

The `mastery` and `rations` tables therefore reference quote IDs as
plain `TEXT` (e.g. `'v1-q08'`) with **no foreign key**. The application
is responsible for ensuring those IDs exist in `lib/seed/quotes.ts`
before insert.

---

## Files NOT in this folder (and why)

- **TypeScript types for the schema.** We don't generate types from the
  live DB at this stage (the DB doesn't exist yet on the project). Once
  Gilles applies these migrations, you can run
  `npx supabase gen types typescript --linked > lib/db.types.ts` to
  generate them. Until then, hand-write what you need in
  `app/`/`lib/` files.
- **`.temp/` and `.branches/`.** If you ran `supabase init` locally, the
  CLI may create those folders. They're local CLI state and are
  `.gitignore`d via the existing rule (`.env*.local` etc.). Don't commit
  them.
- **The ration cron.** `0099_ration_cron_TODO.sql` is an empty
  placeholder. The cron logic lives in business rules and gets its own
  Wave 1b ticket.
