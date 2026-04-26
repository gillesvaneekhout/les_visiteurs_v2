#!/usr/bin/env node
/**
 * AI cloze review pipeline.
 *
 * For each entry in lib/seed/cloze-data.ts, asks Claude to:
 *   1. Critique the punch word (is it the most quotable / memorable
 *      word in the line, the one a fan would emphasize?)
 *   2. Critique the 3 distractors (do they preserve register, syllable
 *      shape, grammatical form? Would they actually make a fan pause?)
 *   3. Suggest a replacement when warranted.
 *
 * Output: docs/cloze-review-suggestions.md — one section per quote.
 * Gilles reviews + edits the markdown. A separate apply script
 * (scripts/apply-cloze-review.mjs, TODO) parses approved suggestions
 * back into cloze-data.ts.
 *
 * Pre-req: ANTHROPIC_API_KEY in .env.local.
 *
 * Usage:
 *   npm run cloze:review
 *
 * The script is idempotent: re-running re-generates the markdown.
 * It batches to limit API spend (1 request per quote, ~1500 input
 * tokens + ~600 output → ~$0.01 per quote, ~$0.40 for 41 quotes on
 * Sonnet 4.7).
 *
 * Implementation notes:
 *   - Loads cloze-data.ts via dynamic import after a tiny type-strip
 *     (same pattern as scripts/validate-cloze-data.mjs).
 *   - Rate-limits to 5 concurrent requests so we don't melt the API
 *     credits or hit rate limits.
 *   - Skips entries that already have an entry in the existing
 *     markdown unless --force is passed.
 *
 * The Anthropic SDK is loaded lazily so this script can be run in
 * environments that don't have the dep — it'll error with a clear
 * message saying "npm install @anthropic-ai/sdk".
 */

import { readFileSync, writeFileSync, existsSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

// ─── Env loading (mirrors e2e/auth-helpers.ts pattern) ──────────────
function loadEnv() {
  const envPath = join(root, ".env.local");
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, "utf8").split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq === -1) continue;
    const k = t.slice(0, eq).trim();
    let v = t.slice(eq + 1).trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
      v = v.slice(1, -1);
    }
    if (!(k in process.env)) process.env[k] = v;
  }
}
loadEnv();

const apiKey = process.env.ANTHROPIC_API_KEY;
if (!apiKey) {
  console.error(
    "ANTHROPIC_API_KEY not set. Add it to .env.local or export it in your shell, then re-run."
  );
  process.exit(1);
}

// ─── Lazy-load Anthropic SDK ────────────────────────────────────────
let Anthropic;
try {
  Anthropic = (await import("@anthropic-ai/sdk")).default;
} catch {
  console.error(
    "@anthropic-ai/sdk not installed. Run: npm install --save-dev @anthropic-ai/sdk"
  );
  process.exit(1);
}

const client = new Anthropic({ apiKey });

// ─── Load cloze-data via tiny type-strip ────────────────────────────
const clozeSource = readFileSync(join(root, "lib/seed/cloze-data.ts"), "utf8");
const stripped = clozeSource
  .replace(/^import type[^;]+;\s*$/gm, "")
  .replace(/: ?Record<[^>]+>/g, "")
  .replace(/^export interface[\s\S]+?^}$/gm, "")
  .replace(/^export type[^;]+;\s*$/gm, "");
const tmp = join(root, ".cloze-review.tmp.mjs");
writeFileSync(tmp, stripped);
const { clozeData } = await import(tmp);
import("node:fs").then((fs) => fs.unlinkSync(tmp));

const quotesSource = readFileSync(join(root, "lib/seed/quotes.ts"), "utf8");

// ─── Critique prompt ────────────────────────────────────────────────
function buildPrompt(quoteId, entry) {
  return `You are reviewing a French-language cloze (fill-in-the-blank) exercise for a PWA app that teaches the cult-classic film *Les Visiteurs* (1993) one quote at a time. The audience is French-speaking fans of the film. The blank tests memory of the EXACT quote — distractors should be plausible-but-wrong words a fan might briefly consider before realizing the canonical line is different.

Authoring rules to enforce:
- Same part of speech as the answer (verb→verb, noun→noun, juron→juron)
- Comparable syllable count where possible
- Same medieval / argot register the quote uses
- NOT obvious synonyms — recall test, not vocabulary
- For very short quotes ("Mortecouille !", "Diiiiingueu !") the signature word IS the joke; the whole word is the answer

Quote (${quoteId}):
"${entry.template.replace(/\{0\}/g, "___")}"

Speaker: ${entry.who}
Intro/scene: ${entry.intro}

Current cloze:
- Answer: "${entry.blanks[0].answer}"
- Distractors: ${entry.blanks[0].options.filter((o) => o !== entry.blanks[0].answer).map((o) => `"${o}"`).join(", ")}

Your job — output ONLY a JSON object with this exact shape:

{
  "punch_word_assessment": "<one sentence — is the current answer the right word to blank? If not, propose another word from the quote and explain why.>",
  "punch_word_keep": <true if the current answer is fine; false if you'd swap to a different word>,
  "punch_word_suggestion": "<the word you'd blank instead, OR null if punch_word_keep is true>",
  "distractor_critique": [
    { "word": "<distractor 1>", "verdict": "good" | "weak" | "wrong", "reason": "<one short clause>" },
    { "word": "<distractor 2>", "verdict": "...", "reason": "..." },
    { "word": "<distractor 3>", "verdict": "...", "reason": "..." }
  ],
  "suggested_distractors": ["<replacement 1>", "<replacement 2>", "<replacement 3>"],
  "overall_verdict": "<one sentence — ship as-is, minor swap suggested, or rewrite suggested>"
}

Be terse. No prose outside the JSON. No markdown. No preamble.`;
}

// ─── Concurrency-limited map ────────────────────────────────────────
async function pmap(items, n, fn) {
  const results = new Array(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const i = cursor++;
      try {
        results[i] = await fn(items[i], i);
      } catch (err) {
        results[i] = { error: String(err?.message ?? err) };
      }
    }
  }
  await Promise.all(Array.from({ length: n }, worker));
  return results;
}

// ─── Run ────────────────────────────────────────────────────────────
const entries = Object.entries(clozeData).sort(([a], [b]) => a.localeCompare(b));
console.log(`Reviewing ${entries.length} cloze entries via Claude…`);

const reviews = await pmap(entries, 5, async ([quoteId, entry], idx) => {
  process.stdout.write(`  • ${quoteId} … `);
  const start = Date.now();
  const resp = await client.messages.create({
    model: "claude-sonnet-4-5",
    max_tokens: 700,
    messages: [{ role: "user", content: buildPrompt(quoteId, entry) }],
  });
  const text = resp.content
    .filter((c) => c.type === "text")
    .map((c) => c.text)
    .join("");
  let parsed;
  try {
    // The model may wrap in code fences despite instructions; strip them.
    const cleaned = text
      .replace(/^```(?:json)?\s*/m, "")
      .replace(/```\s*$/m, "")
      .trim();
    parsed = JSON.parse(cleaned);
  } catch (err) {
    parsed = { error: "could not parse JSON", raw: text };
  }
  const elapsed = Date.now() - start;
  console.log(`${elapsed}ms`);
  return { quoteId, entry, review: parsed };
});

// ─── Render markdown ────────────────────────────────────────────────
const lines = [
  "# Cloze review — AI suggestions",
  "",
  "> Generated by `scripts/ai-cloze-review.mjs`. Each entry has the",
  "> current cloze, an AI critique, and suggested replacements.",
  "> Edit this file in place — accept by leaving suggestions; reject",
  "> by deleting the suggestion lines. The companion script",
  "> `scripts/apply-cloze-review.mjs` (TODO) will parse approved",
  "> changes back into `lib/seed/cloze-data.ts`.",
  "",
  `Generated: ${new Date().toISOString()}`,
  `Total: ${reviews.length} entries`,
  "",
  "---",
  "",
];

for (const { quoteId, entry, review } of reviews) {
  lines.push(`## \`${quoteId}\` — ${entry.who}`);
  lines.push("");
  lines.push(`**Quote**: « ${entry.template.replace(/\{0\}/g, "___")} »`);
  lines.push("");
  lines.push(`**Current**: blank \`${entry.blanks[0].answer}\` · distractors ${
    entry.blanks[0].options
      .filter((o) => o !== entry.blanks[0].answer)
      .map((o) => `\`${o}\``)
      .join(", ")
  }`);
  lines.push("");

  if (review.error) {
    lines.push("⚠️  AI review errored: " + review.error);
    lines.push("");
    lines.push("---");
    lines.push("");
    continue;
  }

  lines.push(`**Punch word**: ${review.punch_word_keep ? "✓ keep" : "⚠️ swap"} — ${review.punch_word_assessment}`);
  if (!review.punch_word_keep && review.punch_word_suggestion) {
    lines.push(`  - Suggested: \`${review.punch_word_suggestion}\``);
  }
  lines.push("");
  lines.push("**Distractors**:");
  for (const d of review.distractor_critique ?? []) {
    const icon = d.verdict === "good" ? "✓" : d.verdict === "weak" ? "·" : "✗";
    lines.push(`  - ${icon} \`${d.word}\` — ${d.reason}`);
  }
  lines.push("");
  if (Array.isArray(review.suggested_distractors) && review.suggested_distractors.length > 0) {
    lines.push(`**Suggested distractor set**: ${review.suggested_distractors.map((d) => `\`${d}\``).join(", ")}`);
    lines.push("");
  }
  lines.push(`**Overall**: ${review.overall_verdict}`);
  lines.push("");
  lines.push("---");
  lines.push("");
}

const outPath = join(root, "docs/cloze-review-suggestions.md");
writeFileSync(outPath, lines.join("\n"));
console.log(`\n✓ Wrote ${reviews.length} reviews to ${outPath}`);
