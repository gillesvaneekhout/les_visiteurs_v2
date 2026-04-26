#!/usr/bin/env node
/**
 * Validates lib/seed/charabia-data.ts.
 *
 * Rules:
 *   - Each entry must have a non-empty `word`, a non-empty `real`, and
 *     exactly 3 non-empty `fakes`. (Hard error.)
 *   - Reports which iconic clozeData answers don't yet have a charabia
 *     entry — these would render as Cloze fallbacks. (Warning, not error.)
 *
 * Usage:
 *   npm run charabia:check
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

const clozeSrc = readFileSync(
  join(root, "lib/seed/cloze-data.ts"),
  "utf8"
);
const charabiaSrc = readFileSync(
  join(root, "lib/seed/charabia-data.ts"),
  "utf8"
);

/** Brace-walk extractor — same shape as validate-plausible-fakes. */
function extractBalancedBody(source, startIdx) {
  let depth = 1;
  let i = startIdx;
  while (i < source.length && depth > 0) {
    const c = source[i];
    if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) return source.slice(startIdx, i);
    } else if (c === '"' || c === "'" || c === "`") {
      const quote = c;
      i++;
      while (i < source.length && source[i] !== quote) {
        if (source[i] === "\\") i++;
        i++;
      }
    }
    i++;
  }
  return null;
}

function normalize(s) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[!?.,;:]+$/g, "")
    .trim()
    .toLowerCase();
}

// ── Parse iconic answers from cloze-data.ts ────────────────────────
const iconicAnswers = []; // { id, answer }
{
  const headerRe = /["'](v[123]-q\d+)["']\s*:\s*\{/g;
  let h;
  while ((h = headerRe.exec(clozeSrc)) !== null) {
    const id = h[1];
    const body = extractBalancedBody(clozeSrc, h.index + h[0].length);
    if (!body) continue;
    if (body.match(/\biconic\s*:\s*true\b/) === null) continue;
    const answerMatch = body.match(/answer\s*:\s*["']([^"']+)["']/);
    if (!answerMatch) continue;
    iconicAnswers.push({ id, answer: answerMatch[1] });
  }
}

// ── Parse charabia entries ──────────────────────────────────────────
const charabiaEntries = new Map(); // normalizedKey → { word, real, fakes[] }
{
  // Each entry header looks like:  someKey: {
  //                                "Some Key": {
  //                                'someKey': {
  //                                "monsieur ouille": {   (spaces / hyphens allowed in quoted keys)
  // Body has `word: "..."`, `real: "..."`, `fakes: [...]`.
  const headerRe =
    /(?:^|\n)\s*(?:(["'])([A-Za-zÀ-ÿ0-9_ \-]+)\1|([A-Za-zÀ-ÿ0-9_]+))\s*:\s*\{/g;
  let h;
  while ((h = headerRe.exec(charabiaSrc)) !== null) {
    // Either group 2 (quoted-key with possible spaces/hyphens) or
    // group 3 (bare identifier).
    const key = h[2] ?? h[3];
    // Skip TS interface property names + the export'd identifiers.
    if (
      key === "PlausibleFakes" ||
      key === "CharabiaEntry" ||
      key === "charabiaData" ||
      key === "fragmentDistractors" ||
      key === "halfPlusWhoDistractors" ||
      key === "word" ||
      key === "real" ||
      key === "fakes"
    )
      continue;

    const body = extractBalancedBody(charabiaSrc, h.index + h[0].length);
    if (!body) continue;

    // Heuristic — only treat as a CharabiaEntry if it has a `word: "..."`
    // top-level field. Avoids picking up `fakes: [...]` arrays etc.
    const wordMatch = body.match(/\bword\s*:\s*["']([^"']+)["']/);
    const realMatch = body.match(/\breal\s*:\s*["']((?:[^"'\\]|\\.)+)["']/);
    const fakesMatch = body.match(/\bfakes\s*:\s*\[([\s\S]*?)\]/);
    if (!wordMatch || !realMatch || !fakesMatch) continue;

    const stringRe = /"((?:[^"\\]|\\.)*)"/g;
    const fakes = [];
    let s;
    while ((s = stringRe.exec(fakesMatch[1])) !== null) fakes.push(s[1]);

    charabiaEntries.set(normalize(wordMatch[1]), {
      word: wordMatch[1],
      real: realMatch[1],
      fakes,
    });
  }
}

// ── Validate ───────────────────────────────────────────────────────
let errors = 0;
const missing = [];

for (const [key, entry] of charabiaEntries) {
  if (!entry.word.trim()) {
    console.error(`✗ ${key}: empty word`);
    errors++;
  }
  if (!entry.real.trim()) {
    console.error(`✗ ${key}: empty real`);
    errors++;
  }
  if (entry.fakes.length !== 3) {
    console.error(
      `✗ ${key}: fakes must have 3 entries, got ${entry.fakes.length}`
    );
    errors++;
  }
  for (const f of entry.fakes) {
    if (!f.trim()) {
      console.error(`✗ ${key}: empty fake definition`);
      errors++;
    }
  }
}

const seenKeys = new Set();
for (const { id, answer } of iconicAnswers) {
  const key = normalize(answer);
  if (seenKeys.has(key)) continue;
  seenKeys.add(key);
  if (!charabiaEntries.has(key)) {
    missing.push({ id, answer });
  }
}

if (missing.length > 0) {
  console.warn(
    `\n⚠ ${missing.length} iconic words without a Charabia entry (slot 3 will fall back to Cloze for these):`
  );
  for (const { id, answer } of missing) {
    console.warn(`  - ${id}: « ${answer} »`);
  }
}

if (errors > 0) {
  console.error(
    `\n✗ Charabia validation FAILED with ${errors} hard error(s).`
  );
  process.exit(1);
}

console.log(
  `\n✓ Charabia valid: ${charabiaEntries.size} entries, ${iconicAnswers.length - missing.length}/${iconicAnswers.length} iconic words covered, 0 hard errors.`
);
