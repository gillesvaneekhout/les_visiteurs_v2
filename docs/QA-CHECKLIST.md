# QA checklist — pre-prod ship to friends

> **When**: after the corpus-expansion subagent lands and Gilles has
> tested locally. Before opening the app to friends.
>
> **How to run**: walk through each section. ✅ when satisfied. If
> anything fails, file a bug locally, fix it, re-run that section.

---

## §1 · Static checks (automated, ~2 min)

```bash
npm run build           # must compile clean
npm test                # vitest, all green
npm run cloze:check     # 100% of canonical quotes have cloze entries
npm run db:verify       # 8 tables + RLS + triggers + cron jobs registered
npm run e2e -- --project=chromium
npm run e2e -- --project=mobile-chrome
```

- [ ] `npm run build` clean
- [ ] `npm test` — full count green (current baseline 270; expect higher after corpus expansion adds tests)
- [ ] `npm run cloze:check` — N/N entries valid
- [ ] `npm run db:verify` — schema + cron all present
- [ ] `npm run e2e` — 24/24 chromium AND 24/24 mobile

---

## §2 · Auth flow (manual, ~3 min)

Use a private/incognito window so cookies are fresh.

- [ ] `/` (no session) → redirects to `/login`
- [ ] `/login` shows wax seal + email input + "Sceller mon retour"
- [ ] Submit empty email → no submission (some validation indicator)
- [ ] Submit malformed email → Zod error in French
- [ ] Submit valid email → "Un parchemin t'attend dans tes courriels…"
- [ ] Click magic link in inbox → lands on `/onboarding` (new user) or `/` (returning)
- [ ] Tapping the back button on `/onboarding` doesn't escape the gate

---

## §3 · Onboarding flow (manual, ~2 min)

- [ ] Card 1 (Voice intro): can pick Jacquouille / Godefroy / Mute
- [ ] Card 2 (Cloze demo): single educational example, no scoring
- [ ] Card 3 (Ration time): hour picker 6-23 works
- [ ] Card 4 (Le serment): "Je le jure" submits → redirects to `/`
- [ ] After completing onboarding, refreshing `/onboarding` redirects you to `/` (don't re-enter the flow)

---

## §4 · Solo home (manual, ~1 min)

- [ ] Hero card shows today's date
- [ ] "La Compagnie" block shows 5 dotted empty seats
- [ ] CTAs visible: "Sceller une compagnie" / "Rejoindre par code"
- [ ] "Commencer la ration" button leads to `/session`

---

## §5 · Session loop — the boss screen (manual, ~5 min)

The most-likely-to-regress area. Run TWO playthroughs:

### Playthrough A — flawless run (all correct)

- [ ] Step 0 (Fragment): word matches one of the 4 quotes
- [ ] Pick the correct quote → verdict drawer slides up
- [ ] Verdict text accurately describes a successful answer
- [ ] **Issue #15 sanity**: the "La parole exacte" text matches what the exercise asked about (no mismatch)
- [ ] Continue → Step 1 (HalfPlusWho)
- [ ] First half + speaker grid + endings all render
- [ ] Pick correct speaker + correct ending → verdict
- [ ] Step 2-4 (Cloze): blank-fill works; can pick any of 4 options
- [ ] Step 5 (Type): text input accepts; matches with case/accent insensitivity
- [ ] Final outro: "RATION TENUE" wax seal animation
- [ ] Hearts shown: 3/3 if flawless, share-to-WhatsApp CTA

### Playthrough B — failure run (3 wrongs)

- [ ] Pick wrong on first 3 steps → 3 hearts lost
- [ ] Outro fires immediately at heart=0 (don't have to finish all 6)
- [ ] "RATION ROMPUE" outro
- [ ] **Issue #10 sanity**: on each miss, verdict drawer shows speaker name + sigil under the correct quote

---

## §6 · Compagnie flow (manual, ~5 min)

Need a second account. Use a second email + private window.

- [ ] Account A creates a compagnie at `/compagnie/new` (name, sigil, ration_hour)
- [ ] After submit → lands on `/` showing CompagnieHome (not SoloHome)
- [ ] Invite code visible on the hero card; copy-to-clipboard works
- [ ] Account B opens `/compagnie/join` → pastes code → preview renders → "S'asseoir au feu" → joins
- [ ] Account B's `/` now shows the same CompagnieHome
- [ ] Both accounts see each other in the seats
- [ ] Banter feed updates (after one of them completes a session) — realtime or 30s polling
- [ ] `/compagnie` leaderboard renders with both members; tabs (XP / Streak / Maîtrisées) switch
- [ ] `/profile/[other-user-id]` shows their blason
- [ ] `/settings` → "Lever le camp" actually leaves the compagnie
- [ ] After leaving, `/` shows SoloHome again

---

## §7 · API health (curl, ~30 sec)

```bash
curl -i http://localhost:3000/api/health
curl -i http://localhost:3000/manifest.webmanifest
curl -o /tmp/icon.png http://localhost:3000/icon
curl -o /tmp/share.png "http://localhost:3000/api/share/sceau?user=Test&rank_key=chevalier"
```

- [ ] `/api/health` → `{"status":"ok","supabase_configured":true,...}`
- [ ] `/manifest.webmanifest` → valid JSON with name, icons
- [ ] `/icon` → 192px PNG of the wax seal
- [ ] `/api/share/sceau` → 1080×1920 PNG, on-brand

---

## §8 · DB inspection (Supabase Dashboard, ~2 min)

Open https://supabase.com/dashboard/project/irkhxqyyysajwdzzfomo

- [ ] Authentication → Users — your test users from §2-§6 are there
- [ ] Table Editor → `profiles` — rows for each user, `has_onboarded` true after §3
- [ ] Table Editor → `compagnies` — your test compagnie from §6
- [ ] Table Editor → `compagnie_members` — both accounts in §6 listed
- [ ] Table Editor → `sessions` — at least one row from §5 playthrough
- [ ] Table Editor → `mastery` — rows added per quote played
- [ ] Table Editor → `streaks` — `current_streak` updated for the §5 user
- [ ] Database → Cron Jobs — `build-daily-rations`, `push-ration-time`, `push-reengagement` all listed and Last Run shows recent timestamp

---

## §9 · PWA install (mobile, ~3 min)

Requires the Vercel deploy. After ship:

- [ ] iOS Safari → "Add to Home Screen" → wax-seal icon appears
- [ ] Tap icon → opens in standalone mode (no Safari chrome)
- [ ] Same flow on Android Chrome

---

## §10 · Push notifications (after Vercel + at user's ration hour, ~5 min)

- [ ] Sign in on PWA → onboarding shows the push opt-in (if `<PushOptIn />` is wired)
- [ ] Grant permission → DB has a `push_subscriptions` row
- [ ] Wait for `ration_hour` to roll around → push notification arrives
- [ ] Tap notification → app opens to `/`
- [ ] Optional: `POST /api/push/test` from authed session → manual test push arrives

---

## §11 · Content quality (manual, ~10 min)

The new corpus expansion's content needs eyeball pass:

- [ ] Pick 10 random new quotes from `/grimoire` library (or scroll `lib/seed/quotes.ts`) and read them aloud — do they sound like Les Visiteurs lines?
- [ ] Walk through 5 cloze entries and check distractors — would a fan briefly hesitate, or is the right answer obvious?
- [ ] Check the V3-from-training entries Gilles flagged: `pending-088` / `091` / `094` — are they actually in the film?
- [ ] French: any line that sounds AI-translated rather than fan-canonical → flag

---

## §12 · Cosmetic + a11y spot-check (manual, ~3 min)

- [ ] Light-mode browser → app is still dark (we have dark-only by design)
- [ ] Phone-only viewport (390×844) → no horizontal scroll, all CTAs reachable
- [ ] Tab through `/login` → focus order is sensible
- [ ] `lang="fr"` on the html → screen readers pronounce French correctly
- [ ] Manifest icon shows correctly on Android Add-to-Home-Screen

---

## §13 · Pre-deploy

Before pressing the button on Vercel:

- [ ] Cloze + corpus PRs all merged to main
- [ ] §1-§8 all green on local
- [ ] `.env.local` keys are also on Vercel project env (URL, anon, service_role, VAPID public+private+subject, RESEND_API_KEY if set, app URL)
- [ ] Supabase Auth → URL Allow List has the Vercel deploy URL appended (`https://<vercel>.vercel.app/**`)
- [ ] Push trigger secret synced between Vercel env and Supabase DB settings (`ALTER DATABASE postgres SET app.trigger_*`)
- [ ] Last manual deploy checklist on the most recent merged PR has been read

---

## §14 · Friends ship

- [ ] Open the friend group chat
- [ ] Drop the URL + a one-line teaser ("Diiiiingueu, voici ton grimoire")
- [ ] First friend signs up → check their `auth.users` + `profiles` rows in Dashboard
- [ ] Stay watchful for first-hour bugs — push notifs arriving on time, share cards rendering, banter feed live-updating
