# Content plan — corpus expansion + quality review

> **Active sub-project as of post-PR-#20.** When you pick up the
> conversation cold, start from "Where we are" below and follow the
> "Next concrete action" pointer.

---

## Where we are

The MVP ships with a hand-picked **41-quote corpus** lifted from the
prototype's `data.js`. Each quote has:

- text + speaker + film + tier (S/A/B) + scene + vocab annotations
  (`lib/seed/quotes.ts`)
- a curated cloze entry: 1 blank + 3 hand-written distractors
  (`lib/seed/cloze-data.ts`)

Per Gilles, the issue is **not the original quotes** (they're fan-
sacred) — it's that:

1. **The cloze multiple-choice options often fall flatter** than the
   source quote. Distractors were authored by Claude in Wave 1c-1
   without much taste-tuning. (Issue #12.)
2. **Some blanked words may not be the optimal "punch" word**. We
   blanked once and never revisited. (Issue #12.)
3. **The corpus may be too small** to sustain daily play across 5
   friends for weeks. The README originally targeted 60-80 per film
   (~200 total). We're at 41. (Implicit — Gilles wants more content.)
4. The voice-bank lines (`lib/seed/voice.ts`) are AI-composed in
   character; Gilles **likes the style** and wants it applied beyond
   just voice bank — possibly to system messages, in-app banter beyond
   what's there, share-card copy, etc. (Gilles's note.)

---

## Next concrete action

**Dispatch a subagent** to generate `docs/cloze-review-suggestions.md`.
The full prompt template is at `prompts/cloze-review.md` — paste it
into an `Agent({ subagent_type: "product-partner", run_in_background:
true, prompt: ... })` call.

Inputs the subagent reads:
- `lib/seed/quotes.ts` (41 quotes)
- `lib/seed/cloze-data.ts` (41 cloze entries)

For each quote, the subagent decides:
1. **Punch word** — is it the right word to blank?
2. **Distractors** — register, syllable shape, would-it-fool-a-fan?
3. **Suggested replacements** when warranted.

Output: `docs/cloze-review-suggestions.md` — one section per quote.
Gilles reviews the markdown, accepts/rejects/edits, then a follow-up
script (`scripts/apply-cloze-review.mjs`, TODO) parses approved
changes back into `lib/seed/cloze-data.ts`.

**Pre-req**: none. Subagent dispatch uses the same Claude that's
already running the conversation. No SDK, no API key, no install.

**Cost**: ~10-15 minutes wall time per full pass (41 quotes,
batched concurrency in the subagent).

---

## Phases of this sub-project

### Phase A — Cloze quality review (next, fully autonomous)
- Dispatch a subagent with the prompt at `prompts/cloze-review.md`.
  Outputs `docs/cloze-review-suggestions.md`.
- Gilles reviews + edits the markdown in-place.
- `scripts/apply-cloze-review.mjs` (TODO) — parses approved
  suggestions back into `cloze-data.ts`. Idempotent.
- `npm run cloze:check` to verify shape.

### Phase B — Corpus expansion (pair work)
- Source: Wikiquote FR for the 3 films:
  - https://fr.wikiquote.org/wiki/Les_Visiteurs
  - https://fr.wikiquote.org/wiki/Les_Visiteurs_2_:_Les_Couloirs_du_temps
  - https://fr.wikiquote.org/wiki/Les_Visiteurs:_La_R%C3%A9volution
- Optional secondary: IMDb quotes pages, fan sites.
- `scripts/scrape-wikiquote.mjs` — fetch + parse + dedupe. Output to
  `lib/seed/quote-candidates.ts` with shape:
  ```ts
  {
    text: string;
    speaker: CharacterKey | "Unknown";
    film: FilmId;
    source: "wikiquote-fr" | "imdb" | "manual";
    status: "pending" | "keep" | "drop" | "edit";
    note?: string;  // Gilles's reason if drop or edit
  }
  ```
- Gilles edits the file: marks `status: 'keep' | 'drop'`, edits the
  text, picks `speaker` for `Unknown` rows.
- `scripts/promote-candidates.mjs` — moves `keep` entries into
  `quotes.ts` with auto-assigned IDs (`v{film}-q{nn}`), runs Claude
  to draft cloze entries for them, drops in `cloze-data.ts`.
- Gilles runs Phase A on the new entries.

### Phase C — Voice-bank-style content (after corpus is solid)
- The existing `lib/seed/voice.ts` has 30+ AI-composed in-character
  reactions ("Mortecouille... t'as glairé à côté.") for game events.
  Gilles likes this style.
- Generate a **2nd pass** of voice-bank content for events not yet
  covered: rank-up celebration variants, lanterne-rouge ribbing,
  compagnie-disband farewell, first-session greeting, etc.
- Same pattern as Phase A: AI generates, Gilles reviews, lands as
  `lib/seed/voice.ts` additions.

### Phase D — Free quotes library (issue #11)
- Browse-mode screen at `/grimoire` (or similar) listing all quotes
  organized by themes Gilles wants:
  - Tablemanners
  - Etiquette
  - Insults
  - How to address someone
  - Jurons
  - etc.
- Tag system on quotes — adds `tags?: string[]` to the Quote type.
- Tags backfilled by AI (one-shot pass) → reviewed by Gilles.
- New screen reads from `quotes.ts`, groups by tag, allows search.

---

## Review mode (Gilles's preference: TS file)

Gilles confirmed: **plain TS file, no admin screen**. So:

- Generated outputs are `.md` (for reading) or `.ts` (for editing-and-
  committing).
- He edits in his IDE, runs the cloze:check / build to verify.
- No web UI.

---

## Important constraints (don't violate)

1. **Don't auto-commit AI suggestions.** Always pause for Gilles's
   review. Generate `.md` or a `*.suggested.ts` file; never overwrite
   the canonical `cloze-data.ts` without an "apply" step Gilles runs.
2. **Quote IDs are forever.** Once a quote has an ID like `v1-q08`,
   that ID never changes — masteries, sessions, rations all reference
   it. New quotes get fresh IDs (`v1-q26`, `v1-q27` etc.). Don't
   renumber existing entries.
3. **Both `quotes.ts` AND the SQL `pick_ration_for_scope()` function**
   in migration 0006 need to know about new quotes. The function has
   a corpus tuple inside it. There's a TODO in the migration header
   to migrate this to a `quotes_meta` table; until then, ANY corpus
   change must update both files. `npm run db:verify` won't catch
   drift — it's a documentation hazard.
4. **Don't break `cloze:check`** — the validator asserts 41/41 cloze
   entries match 41/41 quotes. Add quotes → add cloze entries.
5. **French only**. Don't generate English alternatives "for review".
   Keep the translation off the table; the joke is that this is a
   French-only app.
6. **Stay in register**. The voice is slightly archaic, slightly
   playful, always in character. "Sceller la compagnie" not "Create
   group". When in doubt, lift phrasing from the prototype's existing
   strings or from `lib/seed/voice.ts`.

---

## Files to remember

- `lib/seed/quotes.ts` — canonical 41 quotes
- `lib/seed/cloze-data.ts` — 41 cloze entries (Phase A reviews these)
- `lib/seed/voice.ts` — voice-bank reactions (Phase C extends these)
- `lib/seed/cloze-fixtures.ts` — DELETED in Wave 1c-2a (its job moved into cloze-data.ts)
- `prompts/cloze-review.md` — subagent dispatch template for Phase A
- `scripts/validate-cloze-data.mjs` — runs on `npm run cloze:check`
- `supabase/migrations/0006_daily_ration_cron.sql` — has a corpus
  tuple inline; update when corpus grows
- `lib/session/exercise-data.ts` — derives Fragment / HalfPlusWho /
  Type exercises from the corpus dynamically (post-#15 fix)
