#!/usr/bin/env node
/**
 * Validates lib/seed/intrus-data.ts against lib/seed/quotes.ts.
 *
 * Hard rules (errors):
 *   - Each puzzle has exactly 3 members + 1 intruder.
 *   - All quote IDs (members + intruder) exist in the corpus.
 *   - No duplicate quote IDs within a single puzzle.
 *   - Puzzle IDs are unique across the catalogue.
 *   - theme + explanation are non-empty strings.
 *
 * Soft rules (warnings):
 *   - Puzzle catalogue has at least 5 entries (under 5 → daily
 *     rotation feels repetitive).
 *
 * Usage:
 *   npm run intrus:check
 *
 * Exit codes:
 *   0 — all hard rules passed
 *   1 — one or more hard rules failed
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

const quotesSrc = readFileSync(
  join(root, "lib/seed/quotes.ts"),
  "utf8"
);
const intrusSrc = readFileSync(
  join(root, "lib/seed/intrus-data.ts"),
  "utf8"
);

// ── Build a set of valid quote IDs by scanning quotes.ts ───────────
// quotes.ts has entries shaped `{ id: "v1-q01", ... }` inside the
// exported `quotes` array. We just look for `id: "v[123]-qNN"`.
const validQuoteIds = new Set();
{
  const re = /\bid:\s*["'](v[123]-q\d+)["']/g;
  let m;
  while ((m = re.exec(quotesSrc)) !== null) validQuoteIds.add(m[1]);
}

// ── Brace-walking body extractor ────────────────────────────────────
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

// ── Parse the intrusPuzzles array ──────────────────────────────────
// Each puzzle is an object literal `{ id: "...", theme: "...", ... }`
// inside `export const intrusPuzzles: IntrusPuzzle[] = [ ... ];`.
// We find the array open paren and walk through siblings.
const puzzles = [];
{
  // Match through the `=` sign and the array's opening `[`. Without
  // this we'd accidentally find the `[` inside `IntrusPuzzle[]` which
  // is the type annotation, not the array literal.
  const arrMatch = intrusSrc.match(
    /export\s+const\s+intrusPuzzles\s*:[^=]*=\s*\[/
  );
  if (!arrMatch) {
    console.error(
      "✗ intrusPuzzles array not found in lib/seed/intrus-data.ts"
    );
    process.exit(1);
  }
  // Position right after the array's opening `[`.
  let i = arrMatch.index + arrMatch[0].length;
  // Iterate sibling object literals at depth 0 inside the array.
  while (i < intrusSrc.length) {
    // Skip whitespace + commas.
    while (i < intrusSrc.length && /[\s,]/.test(intrusSrc[i])) i++;
    if (i >= intrusSrc.length) break;
    if (intrusSrc[i] === "]") break; // end of array
    if (intrusSrc[i] !== "{") {
      // Probably a comment line — skip until next `{` or `]`.
      // Be conservative: skip one char and try again.
      i++;
      continue;
    }
    const bodyStart = i + 1;
    const body = extractBalancedBody(intrusSrc, bodyStart);
    if (body === null) break;

    const idMatch = body.match(/\bid\s*:\s*["']([^"']+)["']/);
    const themeMatch = body.match(/\btheme\s*:\s*["']([^"']+)["']/);
    const explMatch = body.match(/\bexplanation\s*:\s*\n?\s*["']((?:[^"'\\]|\\.)+)["']/);
    const membersMatch = body.match(/\bmembers\s*:\s*\[([^\]]*)\]/);
    const intruderMatch = body.match(/\bintruder\s*:\s*["']([^"']+)["']/);

    if (!idMatch) {
      i = bodyStart + body.length + 1;
      continue;
    }

    const stringRe = /"((?:[^"\\]|\\.)*)"/g;
    const members = [];
    if (membersMatch) {
      let s;
      while ((s = stringRe.exec(membersMatch[1])) !== null) members.push(s[1]);
    }

    puzzles.push({
      id: idMatch[1],
      theme: themeMatch?.[1] ?? "",
      explanation: explMatch?.[1] ?? "",
      members,
      intruder: intruderMatch?.[1] ?? "",
    });

    i = bodyStart + body.length + 1;
  }
}

// ── Validate ───────────────────────────────────────────────────────
let errors = 0;
const seenIds = new Set();

for (const p of puzzles) {
  if (!p.id || seenIds.has(p.id)) {
    console.error(`✗ duplicate or empty puzzle id: "${p.id}"`);
    errors++;
  }
  seenIds.add(p.id);

  if (!p.theme.trim()) {
    console.error(`✗ ${p.id}: empty theme`);
    errors++;
  }
  if (!p.explanation.trim()) {
    console.error(`✗ ${p.id}: empty explanation`);
    errors++;
  }
  if (p.members.length !== 3) {
    console.error(
      `✗ ${p.id}: must have 3 members, got ${p.members.length}`
    );
    errors++;
  }
  if (!p.intruder) {
    console.error(`✗ ${p.id}: missing intruder`);
    errors++;
  }

  const all = [...p.members, p.intruder];
  for (const qid of all) {
    if (!validQuoteIds.has(qid)) {
      console.error(`✗ ${p.id}: quote ID "${qid}" not found in corpus`);
      errors++;
    }
  }
  if (new Set(all).size !== all.length) {
    console.error(`✗ ${p.id}: duplicate quote IDs within puzzle`);
    errors++;
  }
}

if (errors > 0) {
  console.error(
    `\n✗ Intrus validation FAILED with ${errors} hard error(s).`
  );
  process.exit(1);
}

if (puzzles.length < 5) {
  console.warn(
    `\n⚠ Catalogue has only ${puzzles.length} puzzles — daily rotation will feel repetitive (target ≥ 5).`
  );
}

console.log(
  `\n✓ Intrus valid: ${puzzles.length} puzzles, ${validQuoteIds.size} corpus quote IDs referenceable, 0 hard errors.`
);
