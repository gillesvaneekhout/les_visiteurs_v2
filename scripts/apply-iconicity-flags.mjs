#!/usr/bin/env node
/**
 * Reads docs/cloze-iconicity-flags.json (produced by the iconicity
 * audit subagent — see prompts/iconicity-audit.md if added later) and
 * patches lib/seed/cloze-data.ts in-place by adding an `iconic: true|false`
 * field to each ClozeFixture entry.
 *
 * Idempotent: re-running just refreshes the flags. The TS interface
 * extension lives in cloze-data.ts itself; this script doesn't touch it
 * — orchestrator must add `iconic?: boolean` to ClozeFixture before
 * the first apply.
 *
 * Usage:
 *   npm run cloze:apply-iconic
 *
 * Strategy:
 *   - Parse cloze-data.ts as plain text (regex-based; we don't ts-load
 *     because we want to preserve all comments + formatting).
 *   - For each entry, find the closing `}` of the ClozeFixture and
 *     insert `iconic: <bool>,` just before, keeping indentation.
 *   - If `iconic:` is already present, replace the value rather than
 *     duplicate.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

const flagsPath = join(root, "docs/cloze-iconicity-flags.json");
const targetPath = join(root, "lib/seed/cloze-data.ts");

const flags = JSON.parse(readFileSync(flagsPath, "utf8"));
let source = readFileSync(targetPath, "utf8");

// Match the start of each entry by its quoteId key (e.g. `"v1-q01": {`)
// then find the matching closing brace.
let updated = 0;
let skippedAlreadyHasFlag = 0;
let missing = 0;

for (const [quoteId, iconic] of Object.entries(flags)) {
  // Locate the entry's opening `{`. The pattern is either:
  //   "v1-q01": {
  //   "v1-q01":{
  //   'v1-q01': {  ← unlikely but handle
  const open = new RegExp(
    `(["'])${quoteId}\\1\\s*:\\s*\\{`,
    "m"
  );
  const m = source.match(open);
  if (!m) {
    console.warn(`  • ${quoteId}: not found in cloze-data.ts (skipped)`);
    missing++;
    continue;
  }
  const startIdx = m.index + m[0].length;

  // Walk forward, tracking brace depth, until we hit the matching `}`.
  let depth = 1;
  let i = startIdx;
  // Skip strings and template literals safely.
  while (i < source.length && depth > 0) {
    const c = source[i];
    if (c === "{") depth++;
    else if (c === "}") depth--;
    else if (c === '"' || c === "'" || c === "`") {
      const quote = c;
      i++;
      while (i < source.length && source[i] !== quote) {
        if (source[i] === "\\") i++; // skip escape
        i++;
      }
    }
    i++;
  }
  const endIdx = i - 1; // points at the closing `}`
  const entryBody = source.slice(startIdx, endIdx);

  if (/\biconic\s*:/.test(entryBody)) {
    // Replace existing iconic value.
    const newBody = entryBody.replace(
      /(\biconic\s*:\s*)(true|false)\b/,
      (_, prefix) => `${prefix}${iconic}`
    );
    source = source.slice(0, startIdx) + newBody + source.slice(endIdx);
    skippedAlreadyHasFlag++;
    continue;
  }

  // Find the indentation of the entry's last line (the line with `}`)
  // so the new field aligns with the others.
  let beforeClose = endIdx - 1;
  while (beforeClose > startIdx && source[beforeClose] !== "\n") {
    beforeClose--;
  }
  const lastLine = source.slice(beforeClose + 1, endIdx);
  const indent = lastLine.match(/^(\s*)/)?.[1] ?? "  ";
  const innerIndent = indent + "  "; // one level deeper than the closing }

  // Insert before the closing `}` with proper indentation.
  const insertion = `${innerIndent}iconic: ${iconic},\n${indent}`;
  source = source.slice(0, beforeClose + 1) + insertion + source.slice(endIdx);
  updated++;
}

writeFileSync(targetPath, source);

console.log(
  `\n✓ Applied iconicity flags:\n` +
    `  • ${updated} entries updated\n` +
    `  • ${skippedAlreadyHasFlag} entries already had iconic — refreshed\n` +
    `  • ${missing} flags in JSON had no matching entry (warned above)\n`
);
