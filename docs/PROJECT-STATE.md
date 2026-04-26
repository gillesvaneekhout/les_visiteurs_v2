# Project state — Le Grimoire de Montmirail

> **Read this first** if you're an AI agent or future Claude session
> picking up the project. State is current as of PR #20 (bug-fix for
> issues #10 + #15). See `docs/CONTENT-PLAN.md` for the active
> sub-project.

---

## TL;DR

Phase 0–4 are shipped. Solo MVP + compagnies + push notifications
+ email invites + audio infrastructure are all live. The corpus is
**41 quotes** with cloze data; **content quality** is the next big
push (issues #10 done, #11/#12 open, #15 done).

```
main (live)
├── Phase 0: Next.js scaffold + design tokens + PWA shell
├── Phase 1: Auth + onboarding + session loop + settings + cron
├── Phase 2: Compagnies + leaderboard + feed + share cards
├── Phase 4a: Web Push (subscribe + ration-time + re-engagement cron)
├── Phase 4b: Email invites via Resend (graceful degrade)
├── Phase 4c: Audio clip wiring + upload script + ffmpeg pipeline
└── Bug fixes: compagnie create RLS, exercise content mapping
```

**Skipped (by Gilles's call):**
- Phase 3 bonus modes (Grimoire des trous, tournoi de midi, chasse
  au personnage). Skipped to focus on content quality first.
- Phase 5 curation tool (admin CMS for adding quotes). Dropped early
  on; corpus stays static-TS.

---

## Live infrastructure

| Service | Reference | Notes |
|---|---|---|
| **Supabase project** | `irkhxqyyysajwdzzfomo` | EU-west-1, Postgres 17, ACTIVE_HEALTHY |
| **GitHub repo** | `gillesvaneekhout/les_visiteurs_v2` | private, gh CLI authed as gillesvaneekhout |
| **Vercel** | NOT deployed yet | owner-blocked; Phase 4d |
| **Domain** | `grimoire.app` placeholder | not registered |

DB has these migrations applied (verify with `npm run db:verify`):
- `0001_extensions_and_helpers.sql`
- `0002_tables.sql`
- `0003_indexes.sql`
- `0004_rls_policies.sql`
- `0005_triggers.sql`
- `0006_daily_ration_cron.sql` (pg_cron `build-daily-rations` 04:00 UTC)
- `0007_realtime_feed.sql` (Supabase Realtime publication for `feed_events` + `promote_oldest_member_to_leader` RPC)
- `0008_push_subscriptions.sql` (push_subscriptions table + 2 cron jobs)
- `0009_storage_quote_audio.sql` (Storage bucket `quote-audio`)
- `0010_compagnie_create_rpc.sql` (SECURITY DEFINER bypass for compagnie INSERT — see commit message for the RLS rabbit-hole)

11 helper SQL functions + 3 cron jobs registered.

---

## Owner-blocked items (Gilles must do these)

| Task | Where | Cost |
|---|---|---|
| Provision Resend API key | resend.com → API Keys → paste into `.env.local` `RESEND_API_KEY` | 30 sec |
| Source 41 audio mp3s | follow `scripts/audio-pipeline.md`, drop in `audio-source/`, run `npm run audio:upload` | hours (the multi-day film-scrubbing task) |
| Vercel deploy + custom domain | GitHub-import to Vercel + DNS | 15 min |
| Generate VAPID keys (already done — keys in `.env.local`) | `npx web-push generate-vapid-keys` | done |
| Push test on real device | requires Vercel deploy first | 5 min once deployed |

---

## Open GitHub issues (status)

| # | Title | Status |
|---|---|---|
| 10 | quote owner missing on miss | **fixed in PR #20** (Verdict drawer shows speaker) |
| 11 | free quotes library | open — small new screen, deferred |
| 12 | content improvement | open — see `docs/CONTENT-PLAN.md` |
| 15 | content mapping bug | **fixed in PR #20** (3 exercises now derive from real quoteId) |

---

## Counts that should never go down

- vitest: **270/270** (`npm test`)
- Playwright E2E (chromium): **24/24** (`npm run e2e -- --project=chromium`)
- Cloze coverage: **41/41** (`npm run cloze:check`)
- Build: **clean** (`npm run build`)
- Schema verify: 8 tables, RLS on all, 3 triggers, 11 helpers, 3 cron jobs (`npm run db:verify`)

If a future change drops any of these, that's a regression.

---

## Branch hygiene

- All feature branches deleted post-merge (`gh pr merge --squash --delete-branch`)
- Local has only `main` (with maybe stale fix branches you can `git branch -D`)
- Worktrees: cleaned up after each agent run (`git worktree list` should show only the main path)

If you find a dangling worktree from an old agent, `git worktree remove -f -f <path>` is safe.

---

## Conversation continuity

- `.xavier/memory.md` (gitignored) — session-scoped notes
- `docs/PROJECT-STATE.md` (this file, committed) — durable handoff
- `docs/CONTENT-PLAN.md` (committed) — active content sub-project

When Claude compacts mid-task, the next session should:
1. Read this file first
2. Read `docs/CONTENT-PLAN.md`
3. Run `gh issue list --state open` to see latest issue state
4. Run `git log --oneline -10` to see latest commits
5. Run the green-counts above to confirm nothing regressed
6. Resume from the "Active sub-project" section in CONTENT-PLAN.md

---

## Architectural decisions worth knowing

1. **Static corpus, not DB-backed**. Quotes + cloze data live in
   `lib/seed/{quotes,cloze-data,voice,portraits}.ts`. New quotes ship
   via PR, not a CMS. (Gilles dropped Phase 5 admin tool early.)

   **AI review of corpus uses subagent dispatch**, not the
   `@anthropic-ai/sdk`. Prompt template at `prompts/cloze-review.md`.
   No SDK, no API key, no install.

2. **API contract locked at `lib/api/types.ts`**. Both frontend and
   backend agents consume the same types. Any new endpoint adds types
   FIRST in a separate commit, then the impl.

3. **Compagnie create goes through a SECURITY DEFINER RPC** (migration
   0010). Direct INSERT through cookie-bound client mysteriously fails
   WITH CHECK at runtime even though the predicate evaluates true.
   See migration's header comment for the full diagnosis.

4. **Tests stub `/api/ration/today` + `/api/session`** in `e2e/session.spec.ts`
   so deterministic quote_ids reach the exercises. Real backend logic
   is covered by vitest (`lib/server/*.test.ts`).

5. **French-only forever, dark-only forever, PWA forever.** Per the
   design handoff. Don't add language switcher / theme toggle / native
   wrapper.

6. **`@vercel/og` share cards use the built-in serif font** (not Telefon
   yet). Wave 4 polish task; deferred.

7. **PWA service worker exists** (`public/sw.js`, Wave 4a) and handles
   push events. The `<PushOptIn />` component is built but NOT yet
   wired into `SoloHome` / `CompagnieHome` — that's a 1-line drop
   pending the Phase 4a-tail follow-up.

---

## Known tooling quirk

`npx gitnexus analyze` errors with `Cannot destructure property 'package'
of 'node.target' as it is null` on Node 25. The MCP `mcp__gitnexus__*`
tools work for queries; the CLI is broken upstream. Ignore the
"GitNexus index is stale" hook reminders unless you have a fix for the
upstream package.
