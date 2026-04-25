# Handoff: Le Grimoire de Montmirail

> *Apprends Les Visiteurs par cœur, mortecouille.*

A French-only PWA that teaches you the cult-classic film *Les Visiteurs* (Jean-Marie Poiré, 1993) one quote at a time. Daily ration of 6 exercises, ~2 minutes, with a 5-friend "compagnie" leaderboard. Designed for a road trip with friends; built to outlive it.

---

## What's in this bundle

```
design_handoff_grimoire/
  README.md                ← you are here
  prototype/               ← the design source of truth (HTML/React in-browser)
    Le Grimoire de Montmirail.html
    screen-*.jsx           ← every screen, fully mocked
    grimoire.css           ← all design tokens + global styles
    fonts.css              ← @font-face declarations
    fonts/                 ← Cinzel, Telefon, NewEdge (woff2)
    assets/                ← seal, parchment textures
    voice.js               ← speech-bank: every line Jacquouille/Godefroy says
    data.js                ← seed corpus: ~40 quotes, friend roster, ranks
    portraits.js           ← character sigil glyphs
    store.js               ← localStorage persistence + claude.complete wrapper
    ui-shared.jsx          ← Sigil, HUD, Icons, shared components
    ios-frame.jsx          ← iPhone bezel (mockup-only — not for production)
```

## About these files

**These are design references, not production code.** The prototype is React rendered with in-browser Babel — fine for a clickable mockup, untenable for a real app. **Do not copy the JSX directly into a Next.js codebase.** Instead:

1. Use the prototype as the **visual + behavioral source of truth**.
2. Re-implement every screen in the production stack (below).
3. Lift the **design tokens, copy, voice lines, and seed corpus verbatim** — those are the real intellectual work and should not be regenerated.

## Fidelity

**High-fidelity.** Every screen is final-state mocked: real type scale, real colors, real copy in French, real interaction states. Pixel-perfect recreation expected.

The one place the prototype lies: it uses an in-browser `localStorage` for persistence and inline data fixtures. Production needs Supabase Postgres + auth + realtime — see *Backend* below.

---

## Stack (decided)

| Layer | Choice | Why |
|---|---|---|
| **Frontend** | Next.js 14 (App Router) + React 18 + TypeScript | Vercel deploy, SSR for share cards, file-based routing |
| **Hosting** | Vercel | Free, GitHub auto-deploy, edge functions, custom domain free |
| **Database + Auth + Storage + Realtime** | Supabase | Postgres, magic-link auth, realtime feed, image storage, edge functions for cron — all on free tier ≤50k MAU |
| **Email** | Resend | Group invites, password reset — 3k/mo free |
| **Push notifications** | Web Push API (PWA) | iOS 16.4+, Android, no app-store fee |
| **Image generation (share cards)** | `@vercel/og` (Satori) | Server-rendered OG images for WhatsApp paste |
| **AI distractor generation (admin only)** | Claude API via Anthropic SDK | Generate plausible cloze distractors for new quotes |
| **Analytics (optional)** | PostHog free tier | Funnel + retention |

**Total monthly cost while <1k users: €0.** First paid tier (Supabase Pro) is $25/mo at scale.

**The app is a PWA, not a native app.** Install via "Add to Home Screen" — no App Store, no developer account, no review process. Push notifications work on iOS 16.4+ once installed.

---

## Product overview

### The hook
Watching *Les Visiteurs* by heart is a cultural rite of passage in France. Most people quote ~5 lines. Real fans quote 50+. The app is **for the trip but built to outlive it**: a daily 2-minute "ration" of 6 exercises that teach you the *exact* words, not the gist.

### The five product pillars
1. **Daily ration** — single mini-set per day, ~2 min. No "session length" choice.
2. **Cloze is the boss** — 3 of the 6 exercises are fill-in-the-blank with hand-curated distractors. The other 3 (fragment-recognition, who-said-it, type-the-juron) are warm-up.
3. **Voice is the medium** — every quote plays back in Jacquouille's or Godefroy's actual film voice. The text is just the score.
4. **Compagnie ≤ 5** — the leaderboard is your group of friends, not strangers. Daily share-to-WhatsApp is the retention engine.
5. **Solo doesn't suck** — if you skip the group, the empty seats are honest, not pushy.

### What makes it not Duolingo
- **No daily cap.** Streak = days played, not "completed today's 1 lesson."
- **No XP grind.** Rank is a percentage of the corpus mastered (Pèlerin <30% → Écuyer <60% → Chevalier <85% → Seigneur ≥85%). Rank moves when the corpus grows.
- **No cute mascot.** Jacquouille and Godefroy talk to you in their actual voices, in character, in French.
- **The boss is the cloze.** Multiple-choice with hand-written distractors — no auto-generated noise.

---

## Screens

The prototype's launcher row (top of `Le Grimoire de Montmirail.html`) lists every screen. In implementation order:

### Phase 1 — Solo MVP (ship first)
1. **Onboarding** (`screen-onboarding.jsx`) — 4 cards: voice intro, mini cloze demo, set ration time, sign the serment. End state: account created, profile defaults written, hasOnboarded = true.
2. **Home solo** (`screen-solo.jsx`) — empty-compagnie home: same hero ration, but "La Compagnie" block is 5 dotted empty seats. CTAs: *Sceller une compagnie* / *Rejoindre par code*.
3. **Session** (`screen-session.jsx`) — 6-exercise loop: ExFragment → ExHalfPlusWho → ExCloze ×3 → ExType. Hearts (3, lose 1 per miss). Verdict drawer between each.
4. **Outro** (`screen-session.jsx` → `Outro`) — wax-seal animation, "RATION TENUE" or "RATION ROMPUE", share-to-group CTA.
5. **Settings** (`screen-flows.jsx` → `Settings`) — notifs on/off, quiet hours, voice preference, data export, leave compagnie, version.

### Phase 2 — Compagnie (add after Phase 1 ships)
6. **Home with compagnie** (`screen-home.jsx`) — adds banter feed, group switcher chip, featured events strip.
7. **Compagnie create** (`screen-flows.jsx` → `CompagnieCreate`) — name + sigil + ration hour, generates invite code.
8. **Compagnie join** (`screen-flows.jsx` → `CompagnieJoin`) — paste 5-letter code, preview, S'asseoir au feu.
9. **Leaderboard** (`screen-extras.jsx` → `Leaderboard`) — XP / Streak / Maîtrisées tabs, lanterne rouge, balancer-au-groupe.
10. **Profile** (`screen-extras.jsx` → `Profile`) — blason, devise, rank gauge, collection by character, top 3 joyaux.
11. **Share card** (`screen-flows.jsx` → `ShareCard`) — 4 variants (sceau / streak / verdict / fail), generated server-side via `@vercel/og`.
12. **Banter feed events** — when anyone in compagnie completes/fails/levels-up, write to `feed` table; realtime channel pushes to home.

### Phase 3 — Live + Bonus modes
13. **Grimoire des trous** (`screen-session.jsx` → `GrimoireDesTrous`) — endless cloze, no hearts, leaderboard for best streak.
14. **Tournoi de midi** — synchronous 8-player race, 5 rounds, winner takes the day's banter screen.
15. **Chasse au personnage** — pick a character (Jacquart, Sylvain Wilbo, etc.), drill all their quotes in one set.

### Internal / admin
16. **Curation** (`screen-flows.jsx` → `Curation`) — your tool for adding new quotes. List view + edit form with AI-suggested distractors via Claude API. **Auth-gated to admin emails only.**
17. **Notification mocks** (`screen-flows.jsx` → `NotifMocks`) — reference for what push/in-app/email should look like. Not a runtime screen — implement these as system notifications.

---

## Design tokens

All in `prototype/grimoire.css`. Lift verbatim into a Tailwind config or CSS custom properties.

### Colors

| Token | Hex | Use |
|---|---|---|
| `--ink-night` | `#0E0905` | Page background |
| `--ink-bark` | `#1A130A` | Card background base |
| `--ink-cocoa` | `#2B1D11` | Card background gradient end |
| `--ink-leather` | `#4A3010` | Card background gradient start, button-disabled |
| `--gold-bright` | `#FFD66B` | Headlines, CTAs, primary brand |
| `--gold` | `#E9B949` | Secondary gold, borders, sigil glow |
| `--gold-dim` | `#C4A867` | Body copy on dark |
| `--gold-mute` | `#8C7A4A` | Subtle text, dim labels |
| `--gold-deep` | `#6E5E3A` | Italic asides, very dim |
| `--gold-shadow` | `#8C6418` | Borders on dark |
| `--cream` | `#E8D7A6` | Body copy emphasis |
| `--blood` | `#C8392A` | Errors, lanterne rouge, juron Mortecouille |
| `--blood-soft` | `#E07060` | Failure highlights |
| `--herb` | `#9CAE3D` | Paulo / Sylvain Wilbo accent |
| `--steel` | `#AACCF7` | Léo / cool accent |
| `--joy` | `#7DDB99` | WhatsApp / success ticks |

### Typography
- **`Cinzel`** (`@font-face` from `/fonts/`) — display only. Quotes, headlines, sceau text. **Use `font-feature-settings: "smcp"` on quotes for proper small-caps.** Weights: 600, 700, 900.
- **`Telefon`** — UI workhorse. Buttons, labels, captions, eyebrows. Weights: 400, 500, 700, 900. Letter-spacing on labels: `0.16em` to `0.22em`, always uppercase.
- **`NewEdge`** — body sans-serif fallback. Rare in this design.
- **System serif** for long-form pitch annotations (the surrounding website chrome).

### Spacing scale
4 / 6 / 8 / 10 / 12 / 14 / 16 / 18 / 20 / 24 / 28 — tight by design. The phone is 390×844, every pixel matters.

### Border radius
- `2px` — buttons, pills, inputs (intentionally sharp — it's medieval, not modern)
- `3px` — cards
- `6px` — phone screen rounding
- `50%` — wax seals

### Shadows
- Card: `0 8px 24px rgba(0,0,0,0.5)`
- Wax seal: `0 8px 28px rgba(0,0,0,0.6), inset 0 2px 4px rgba(255,214,107,0.4)`
- Verdict drawer: `0 -10px 32px rgba(0,0,0,0.7)`
- Gold glow: `0 0 16px rgba(233,185,73,0.4)`

### Texture
- `.grain` — overlay div with SVG noise filter. Inline in `grimoire.css`.
- `.tx-night` — page background gradient.
- Wax seal — radial gradient, never an image: `radial-gradient(circle at 35% 30%, #E9B949 0%, #B8841C 55%, #6E5210 100%)`.

---

## Database schema (Supabase Postgres)

```sql
-- Users (Supabase auth.users provides id, email)
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  devise TEXT,                              -- "Diiiingueu !" — their motto
  favorite_character TEXT,                  -- 'jacquouille' | 'godefroy' | etc
  voice_pref TEXT DEFAULT 'jacquouille',     -- 'jacquouille' | 'godefroy' | 'mute'
  notifs_on BOOLEAN DEFAULT TRUE,
  ration_hour INT DEFAULT 20,                -- inherited from compagnie when joining
  has_onboarded BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- The corpus
CREATE TABLE quotes (
  id TEXT PRIMARY KEY,                      -- e.g. 'v1-q08'
  text TEXT NOT NULL,                       -- "Y'en a qui vont twister !"
  speaker TEXT NOT NULL,                    -- 'jacquouille' | 'godefroy' | ...
  film TEXT NOT NULL,                       -- 'I' | 'II' | 'III'
  audio_url TEXT,                           -- Supabase storage URL
  state TEXT DEFAULT 'draft',               -- 'draft' | 'review' | 'live'
  difficulty INT DEFAULT 1,                 -- 1=easy, 3=hard
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Cloze blanks per quote (1+ per quote)
CREATE TABLE cloze_blanks (
  id BIGSERIAL PRIMARY KEY,
  quote_id TEXT REFERENCES quotes(id) ON DELETE CASCADE,
  position INT NOT NULL,                    -- 0, 1, 2 — order of blanks
  answer TEXT NOT NULL,                     -- the correct word
  distractors TEXT[] NOT NULL               -- 3 hand-curated alternatives
);

-- Per-user mastery: did they nail this quote? when?
CREATE TABLE mastery (
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  quote_id TEXT REFERENCES quotes(id) ON DELETE CASCADE,
  state TEXT DEFAULT 'seen',                -- 'seen' | 'mastered'
  correct_count INT DEFAULT 0,
  miss_count INT DEFAULT 0,
  last_seen_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, quote_id)
);

-- Daily ration assignment (so the same set is shared across the compagnie)
CREATE TABLE rations (
  id BIGSERIAL PRIMARY KEY,
  date DATE NOT NULL,
  compagnie_id UUID REFERENCES compagnies(id) ON DELETE CASCADE,
  quote_ids TEXT[] NOT NULL,                -- 5–6 quote IDs, order matters
  theme TEXT,                               -- "Les jurons du chevalier"
  UNIQUE (date, compagnie_id)
);

-- Sessions completed (one per user per day per ration)
CREATE TABLE sessions (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  ration_id BIGINT REFERENCES rations(id),
  correct_count INT,
  total_count INT,
  hearts_left INT,
  duration_ms INT,
  completed_at TIMESTAMPTZ DEFAULT NOW()
);

-- Compagnies (groups, ≤5 members)
CREATE TABLE compagnies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  sigil TEXT NOT NULL,                      -- '⚜' '☥' '⚔' etc
  ration_hour INT DEFAULT 20,
  invite_code TEXT UNIQUE NOT NULL,         -- 5-letter, e.g. 'TWIST'
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE compagnie_members (
  compagnie_id UUID REFERENCES compagnies(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member',               -- 'leader' | 'member'
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (compagnie_id, user_id)
);

-- Banter feed (group home stream)
CREATE TABLE feed_events (
  id BIGSERIAL PRIMARY KEY,
  compagnie_id UUID REFERENCES compagnies(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES auth.users(id),
  kind TEXT NOT NULL,                       -- 'mastery' | 'fail' | 'rank' | 'duel' | 'ration'
  payload JSONB NOT NULL,                   -- { quote_id, score, rank_from, rank_to, ... }
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Streaks computed on read; cached here for the HUD
CREATE TABLE streaks (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  current_streak INT DEFAULT 0,
  best_streak INT DEFAULT 0,
  last_played_date DATE,
  best_trous_streak INT DEFAULT 0
);
```

**Row-Level Security:** every table needs RLS policies. Profiles readable by self + compagnie members. Mastery/sessions readable only by self. Feed events readable by compagnie members. Compagnie admin (curation) readable by `admin_emails` allowlist.

---

## Key business logic

### The daily ration algorithm
- Run as a Supabase **edge function** scheduled daily at 04:00 UTC.
- For each compagnie, pick 5–6 quotes balancing:
  - 60% from `mastery WHERE state = 'seen' AND miss_count > 0` (review)
  - 40% from quotes the user has never seen
  - At least one *easy* (difficulty 1) to start
  - Spread speakers — don't pick 6 Jacquouille quotes in a row
- Theme the ration by clustering selected quotes (all jurons / all Godefroy / all Visiteurs III, etc.)
- Insert into `rations` with `(date, compagnie_id)` unique key.
- Solo users get a personal ration with `compagnie_id = NULL`.

### Mastery rules
- A quote is `mastered` when **correct_count ≥ 3 across at least 2 different days**, with **no misses in the last 2 sessions**.
- A quote demotes from `mastered` back to `seen` after **3 misses in a row** in any future session.
- Rank = `mastered_count / total_live_quotes`:
  - <30% → Pèlerin
  - <60% → Écuyer  
  - <85% → Chevalier
  - ≥85% → Seigneur de Montmirail

### Streak rules
- `current_streak` increments by 1 each unique calendar day with a completed session.
- A "completed session" = 4+ correct out of 6 (i.e. `hearts_left > 0`).
- Reset to 0 if a calendar day passes with no qualifying session.
- Multiple sessions per day are allowed but only count once toward the streak.

### Cloze distractor model
- Stored hand-curated in `cloze_blanks.distractors` (TEXT[3+]).
- **Never auto-generated at runtime.** Generation happens in the curation admin tool, written by Claude, **reviewed by you**, then saved.
- Same syllable shape, same medieval/argot register, same grammatical form.

---

## Voice + audio

The prototype simulates voice playback with bar animations. **Production needs real audio.**

- Source: extract clean clips from the films (DVD rip → ffmpeg → 128kbps MP3, ≤2s each).
- Store: Supabase Storage bucket `quote-audio/`, public-read.
- One audio file per quote: `quote-audio/v1-q08.mp3`.
- The `quotes.audio_url` column references this.
- Player: HTML5 `<audio>` with `preload="none"`, fetched on first play.
- **The voice bank** (in `voice.js`) — Jacquouille/Godefroy reactions to user actions ("Diiiiingueu !", "Mortecouille... t'as glairé à côté.") — needs the same treatment but is shorter (~30 lines). Recorded clips, not film extracts.

⚠️ **Copyright:** technically the film clips are protected. For a private friend group it's fine; if you ever launch publicly, get a license or replace with voice-actor recreations.

---

## Notification system

Three states (mocked in `screen-flows.jsx` → `NotifMocks`):

1. **Push, ration time** — daily at user's `ration_hour` (e.g. 20:00 local). Respects `quiet_start`/`quiet_end`. Copy: *"Ohé, mon bon seigneur ! Ta ration t'attend. Bertrand a déjà tenu la sienne."*
2. **In-app banter banner** — realtime via Supabase channel when a compagnie member completes/fails. Copy: *"Bertrand a tenu sa ration — '5 sur 6, mortecouille.'"*
3. **Re-engagement push, J+2** — if `last_played_date < today - 2`. Copy: *"Diiiiingueu, t'as déserté ! Ton streak de 12 jours est en péril."*

**Email** — only for compagnie invites and password reset. Copy mocked in `NotifMocks` → `NotifEmail`.

---

## Share-card generation (the WhatsApp paste)

Uses `@vercel/og` (Satori) to render a 1080×1920 PNG server-side.

- Endpoint: `GET /api/share/[kind]?user=...&data=...`
- Kinds: `sceau`, `streak`, `verdict`, `fail` (mocked in `ShareCard` component).
- Layout: square wax seal centered, big Cinzel quote, footer with display_name + rank, `visit.app` watermark.
- Cached for 1h via Vercel CDN headers.
- The "Share to WhatsApp" button does `navigator.share({ files: [pngBlob], text: '...' })` on mobile, falls back to download on desktop.

---

## API routes (Next.js App Router)

```
/api/auth/*                       ← Supabase auth helpers
/api/ration/today                 ← GET — fetch today's ration for user
/api/session                      ← POST — submit session results
/api/compagnie                    ← POST (create), GET (mine), DELETE (leave)
/api/compagnie/[code]             ← GET — preview, POST — join
/api/compagnie/[id]/feed          ← GET — paginated banter
/api/compagnie/[id]/leaderboard   ← GET — XP/streak/mastered ranks
/api/profile                      ← GET, PATCH
/api/profile/export               ← GET — JSON export of mastery + sessions
/api/share/[kind]                 ← GET — PNG via @vercel/og
/api/admin/quotes                 ← GET, POST, PATCH (admin only)
/api/admin/distractors            ← POST — generate 3 distractors via Claude
/api/cron/daily-ration            ← internal — runs at 04:00 UTC, builds rations
/api/cron/streak-decay            ← internal — runs at 03:00 UTC, decays missed streaks
```

---

## State management

- **Server state:** TanStack Query (React Query) for all API data. Cache aggressively, invalidate on mutation.
- **Client-only state:** Zustand for the active session (current step, hearts, picks). React `useState` for form-local stuff.
- **Auth:** Supabase Auth helpers (`@supabase/auth-helpers-nextjs`).
- **No Redux. No Context spaghetti.**

---

## Phase plan

| Phase | Scope | Time estimate (solo dev w/ AI) |
|---|---|---|
| **0 — Setup** | Next.js + Supabase + Vercel + auth + magic link login | 1 day |
| **1 — Solo MVP** | Onboarding, home solo, session loop, outro, settings, mastery + streak persistence, daily ration cron | 4–5 days |
| **2 — Compagnie** | Create/join groups, leaderboard, profile, banter feed (realtime), share cards | 4 days |
| **3 — Live modes** | Grimoire des trous, tournoi de midi, chasse au personnage | 3 days |
| **4 — Polish** | Push notifications, email invites, voice clip integration, PWA install prompt | 3 days |
| **5 — Curation tool** | Admin-only CMS for adding quotes + AI distractor generation | 2 days |

**Trip is in 18 days. Realistic ship target: end of phase 2.** Phase 3-5 ship after.

---

## What to skip on first pass

- Don't bother with character chat/Jacquart-as-villain mechanic. Future.
- Don't bother with "Pèlerin → Écuyer → ..." rank-up animations. Just text.
- Don't bother with audio clips on Phase 1. Use `<audio>` tags pointing to placeholders; integrate real clips in Phase 4.
- Don't add language switcher. **French-only forever.** It's the joke.
- Don't add dark/light theme toggle. **Dark only.** It's medieval.

---

## Files to read in order (when starting work)

1. This README (twice)
2. `prototype/Le Grimoire de Montmirail.html` — the launcher row at the bottom links to every screen. Click through them all.
3. `prototype/grimoire.css` — design tokens + global style
4. `prototype/data.js` — seed corpus + friend roster + voice/personality data
5. `prototype/voice.js` — every line Jacquouille/Godefroy says, indexed by event
6. `prototype/screen-session.jsx` — the most complex screen, study the 4 exercise types + verdict drawer + outro
7. `prototype/screen-home.jsx` — the daily-ration hero card
8. `prototype/screen-flows.jsx` — settings, share card, notifications, curation
9. The rest in any order

---

## What the dev session still has to do (the spec is incomplete on purpose)

This handoff is **the design**, not the full project. Several things are intentionally left for the build session to figure out **with the owner**, because they need real-world inputs that don't exist yet.

### 1. Build the actual corpus
The prototype ships with ~40 placeholder quotes in `data.js` to make screens look real. **The real corpus needs to be assembled by the owner during the build.** Plan:

- Watch each film once, scrub for quotable lines (target: 60–80 per film, ~200 total)
- For each line, capture: exact text · speaker · film + scene · raw audio clip
- Decide which words become cloze blanks (the "punch" word — the one a fan would emphasize)
- Hand-write 3 distractors per blank; use the curation tool's AI suggestion as a *first draft*, never as the final
- Tag difficulty 1–3 and theme (jurons, godefroy-en-colère, jacquouille-vs-modernité, etc.)

**This is multi-day work, ideally collaborative with the owner watching films and Claude transcribing/structuring on the fly.** Do not ship without ≥40 fully curated quotes per film.

### 2. Acquire and process audio
- Source: owner's DVDs / a streaming rip → ffmpeg
- Extract 1–3s clips per quote, normalize to -16 LUFS, encode 96kbps MP3
- Upload to Supabase Storage, write `audio_url` back to `quotes` table
- This is mechanical but tedious — script it, don't do it by hand

### 3. Reassess feasibility once the corpus is real
Some of the gameplay assumptions in this README depend on corpus shape. The build session should pause after Phase 1 and **stress-test** them:

- *Is the daily ration of 6 actually engaging when the corpus is real?* Maybe 4 is enough. Maybe 8.
- *Does cloze-as-boss work for every quote?* Some lines (the very short ones — "Diiingueu !") have no good blank.
- *Are the 4 difficulty levels distinguishable?* Probably collapse to 2 (easy / hard).
- *Does the rank ladder feel right at 30/60/85%?* Tune after a week of self-use.

**Ship Phase 1 to yourself, use it solo for a week, then revisit.** The README is a starting position, not a contract.

### 4. Decide invite mechanics for real
The prototype shows a 5-letter code (`TWIST`) and a magic link. In production:
- Magic link is the primary path — simpler, no typos, deep-links to join screen
- 5-letter code is the fallback for "paste in WhatsApp"
- Owner should test both with one real friend before locking the UX

### 5. Voice bank recording
`voice.js` lists every line Jacquouille / Godefroy says (~30 each). These **need to be recorded** — either:
- Owner records them himself in character (ship-it-now, charming-imperfect)
- Voice actor on Fiverr (~€100, polished, slower)

Either way, the build session can wire `<audio>` tags against placeholder URLs first; record after the loop feels right.

### 6. Pick the 5 friends and seed their accounts
Don't open registration. Hard-code the 5 trip-friends as allowlisted emails. Magic link auth. Anyone else gets "Pas une compagnie sous ce sceau, ribaud."

### 7. Things to defer entirely (out of scope for v1)
- Account email change, password change, account deletion (they're on magic-link only)
- Data export to JSON (nice-to-have, can be a one-off SQL query)
- Quiet hours, notification scheduling beyond ration time
- Multiple compagnies per user
- Mastery decay / spaced repetition tuning
- Sound effects beyond the voice clips

### How the build session should run
1. **Day 1**: Owner + Claude Code together — set up Next.js + Supabase + Vercel + auth. Push first commit.
2. **Days 2–4**: Owner + Claude — corpus capture (films + transcripts + audio). Claude structures the JSON, owner picks blanks and writes distractors. Output: ~40 fully-curated quotes loaded into Supabase.
3. **Days 5–8**: Claude solo on Phase 1 (solo MVP). Owner reviews builds nightly.
4. **Day 9**: Owner uses it solo for a day, reports what feels off.
5. **Days 10–14**: Phase 2 (compagnie) + tuning based on day-9 feedback.
6. **Days 15–18**: Polish, push notifications, deploy. Ship to friends 24h before the trip.

This is a **collaborative build, not a hand-off-and-forget**. Block real time for it.

---

## A note on tone

This is a **French-language app for French speakers about a French film.** Every UI string is in *register* — slightly archaic, slightly playful, always in character. Examples:

- *"Sceller la compagnie"* (not "Create group")
- *"Lever le camp"* (not "Leave group")
- *"S'asseoir au feu"* (not "Join")
- *"Tenir le feu seul"* (not "Continue solo")
- *"Le héraut"* (not "Notifications")
- *"Le grimoire"* (not "Library")
- *"La ration"* (not "Daily lesson")
- *"Ton blason"* (not "Your profile")

When generating new copy, **stay in this voice.** If unsure, look at how the prototype phrases the same idea.

---

## Contact

Owner: **Tom** (`@indiecampers.com`). Single-developer build with Claude Code as pair. Ship fast, iterate with friends.

> *Diiiiingueu !*
