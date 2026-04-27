#!/usr/bin/env node
/**
 * Validates lib/seed/plausible-fakes.ts against lib/seed/cloze-data.ts.
 *
 * Rules:
 *   - Every iconic clozeData entry SHOULD have a plausibleFakes entry
 *     (warning if missing, doesn't fail the build during the rollout).
 *   - Every plausibleFakes entry MUST have exactly 3 fragmentDistractors
 *     and exactly 3 halfPlusWhoDistractors (hard error).
 *   - Each fragment distractor MUST contain the iconic word (case-
 *     insensitive substring match against clozeData.blanks[0].answer).
 *   - Distractors must be non-empty strings.
 *
 * Usage:
 *   npm run fakes:check
 *
 * Exit codes:
 *   0 — all hard rules passed (warnings allowed)
 *   1 — one or more hard rules failed
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

const clozePath = join(root, "lib/seed/cloze-data.ts");
const fakesPath = join(root, "lib/seed/plausible-fakes.ts");

const clozeSrc = readFileSync(clozePath, "utf8");
const fakesSrc = readFileSync(fakesPath, "utf8");

/**
 * Brace-walk extractor: given a source and a starting position right
 * after a `{`, return the substring up to the matching `}` (depth 0).
 * Skips over nested braces, and over string/template literals so a `}`
 * inside a quoted string doesn't break depth tracking.
 */
function extractBalancedBody(source, startIdx) {
  let depth = 1;
  let i = startIdx;
  while (i < source.length && depth > 0) {
    const c = source[i];
    if (c === "{") {
      depth++;
    } else if (c === "}") {
      depth--;
      if (depth === 0) return source.slice(startIdx, i);
    } else if (c === '"' || c === "'" || c === "`") {
      const quote = c;
      i++;
      while (i < source.length && source[i] !== quote) {
        if (source[i] === "\\") i++; // skip escape
        i++;
      }
    }
    i++;
  }
  return null; // unbalanced
}

/**
 * Yields `{ id, body }` for each top-level keyed entry like `"v1-q47": {...}`.
 * Uses brace-walking instead of regex-on-`},` because nested objects
 * (e.g. blanks arrays) contain inner `},` that confuse a non-greedy
 * regex.
 */
function* iterEntries(source) {
  const headerRe = /["'](v[123]-q\d+)["']\s*:\s*\{/g;
  let h;
  while ((h = headerRe.exec(source)) !== null) {
    const id = h[1];
    const body = extractBalancedBody(source, h.index + h[0].length);
    if (body !== null) yield { id, body };
  }
}

// ── Parse iconic flags + answers from cloze-data.ts ────────────────
const iconicEntries = []; // [{ id, answer }]
for (const { id, body } of iterEntries(clozeSrc)) {
  const iconicMatch = body.match(/\biconic\s*:\s*(true|false)\b/);
  const isIconic = iconicMatch?.[1] === "true";
  if (!isIconic) continue;
  const answerMatch = body.match(/answer\s*:\s*["']([^"']+)["']/);
  if (!answerMatch) continue;
  iconicEntries.push({ id, answer: answerMatch[1] });
}

// ── Parse the plausibleFakes record ────────────────────────────────
const fakesEntries = new Map(); // id → { fragmentDistractors: string[], halfPlusWhoDistractors: string[] }
for (const { id, body } of iterEntries(fakesSrc)) {
  const fragMatch = body.match(/fragmentDistractors\s*:\s*\[([\s\S]*?)\]/);
  const halfMatch = body.match(/halfPlusWhoDistractors\s*:\s*\[([\s\S]*?)\]/);
  if (!fragMatch || !halfMatch) continue;

  const stringRe = /"((?:[^"\\]|\\.)*)"/g;
  const frags = [];
  let s;
  while ((s = stringRe.exec(fragMatch[1])) !== null) frags.push(s[1]);
  stringRe.lastIndex = 0;
  const halves = [];
  while ((s = stringRe.exec(halfMatch[1])) !== null) halves.push(s[1]);

  fakesEntries.set(id, {
    fragmentDistractors: frags,
    halfPlusWhoDistractors: halves,
  });
}

// ── Validate ───────────────────────────────────────────────────────
let errors = 0;
let warnings = 0;
const missing = [];

for (const { id, answer } of iconicEntries) {
  const entry = fakesEntries.get(id);
  if (!entry) {
    missing.push(id);
    continue;
  }

  if (entry.fragmentDistractors.length !== 3) {
    console.error(
      `✗ ${id}: fragmentDistractors must have 3 entries, got ${entry.fragmentDistractors.length}`
    );
    errors++;
  }
  if (entry.halfPlusWhoDistractors.length !== 3) {
    console.error(
      `✗ ${id}: halfPlusWhoDistractors must have 3 entries, got ${entry.halfPlusWhoDistractors.length}`
    );
    errors++;
  }

  // Each fragment fake must contain the iconic word (case-insensitive,
  // accent-tolerant — light normalization).
  const norm = (s) =>
    s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const needle = norm(answer);
  for (const fake of entry.fragmentDistractors) {
    if (!norm(fake).includes(needle)) {
      console.error(
        `✗ ${id}: fragment fake does NOT contain the iconic word "${answer}":\n    « ${fake} »`
      );
      errors++;
    }
    if (!fake.trim()) {
      console.error(`✗ ${id}: empty fragment fake`);
      errors++;
    }
  }
  for (const fake of entry.halfPlusWhoDistractors) {
    if (!fake.trim()) {
      console.error(`✗ ${id}: empty half-plus-who fake`);
      errors++;
    }
  }
}

if (missing.length > 0) {
  console.warn(
    `\n⚠ ${missing.length} iconic entries have no plausible-fakes entry yet:`
  );
  for (const id of missing) console.warn(`  - ${id}`);
  warnings += missing.length;
}

if (errors > 0) {
  console.error(`\n✗ Plausible-fakes validation FAILED with ${errors} error(s).`);
  process.exit(1);
}

console.log(
  `\n✓ Plausible-fakes valid: ${fakesEntries.size}/${iconicEntries.length} iconic entries covered, 0 hard errors, ${warnings} warning(s).`
);
