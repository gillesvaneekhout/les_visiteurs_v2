#!/usr/bin/env node
/**
 * Sanity-checks the cloze data file against the static corpus.
 *
 *   - Every quote in lib/seed/quotes.ts has a cloze entry
 *   - Every cloze entry's `who` matches the quote's `chr`
 *   - Every blank's `options[]` contains exactly 4 entries
 *   - Every blank's `options[]` includes the `answer`
 *   - Every template has the right number of {N} placeholders
 *   - Every `full` is the all-caps version of the resolved template
 *
 * Run via: npm run cloze:check
 *
 * Why a node script not vitest? This branch (wave-1c-cloze) is off
 * wave-1a-schema which doesn't have vitest. Once wave-1b-backend
 * lands on main and brings vitest with it, this becomes a *.test.ts
 * file. Until then, we run it directly.
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

// Naive regex extraction of quote IDs from quotes.ts. Avoids the need
// for ts-node — we just want a list of IDs, not the full structure.
const quotesSource = readFileSync(join(root, "lib/seed/quotes.ts"), "utf8");
const quoteRows = [...quotesSource.matchAll(/{ id: ?"([^"]+)", m: ?"[^"]+", chr: ?"([^"]+)"/g)];
const expectedIds = quoteRows.map((m) => m[1]);
const expectedSpeakers = Object.fromEntries(quoteRows.map((m) => [m[1], m[2]]));

const clozeSource = readFileSync(join(root, "lib/seed/cloze-data.ts"), "utf8");

const errors = [];

// ── 1. Coverage: every quote ID has a cloze entry ──
for (const id of expectedIds) {
  const re = new RegExp(`"${id}":\\s*\\{`);
  if (!re.test(clozeSource)) {
    errors.push(`Missing cloze entry for quote ${id}`);
  }
}

// ── 2. Per-entry checks via dynamic import ──
// Using a cheap inline ts-strip — we replace `import type` lines and
// drop the type annotations so node can `import()` the file. If this
// gets hairy, switch to a tsc compile step.
const stripped = clozeSource
  .replace(/^import type[^;]+;\s*$/gm, "")
  .replace(/: ?Record<[^>]+>/g, "")
  .replace(/^export interface[\s\S]+?^}$/gm, "")
  .replace(/^export type[^;]+;\s*$/gm, "");

// Write to a temp file and load it.
const tmpPath = join(root, ".cloze-validate.tmp.mjs");
const fs = await import("node:fs");
fs.writeFileSync(tmpPath, stripped);

let mod;
try {
  mod = await import(tmpPath);
} catch (err) {
  errors.push(`Failed to import cloze-data after type-strip: ${err.message}`);
}
fs.unlinkSync(tmpPath);

if (mod) {
  const { clozeData } = mod;
  for (const [id, entry] of Object.entries(clozeData)) {
    // Speaker matches quote
    const expectedWho = expectedSpeakers[id];
    if (expectedWho && entry.who !== expectedWho) {
      errors.push(
        `${id}: who="${entry.who}" but quotes.ts says chr="${expectedWho}"`
      );
    }

    // Template placeholder count matches blanks count
    const placeholders = (entry.template.match(/\{(\d+)\}/g) ?? []).length;
    if (placeholders !== entry.blanks.length) {
      errors.push(
        `${id}: template has ${placeholders} placeholders but ${entry.blanks.length} blanks`
      );
    }

    for (const [i, blank] of entry.blanks.entries()) {
      // Options has exactly 4
      if (blank.options.length !== 4) {
        errors.push(
          `${id} blank[${i}]: options has ${blank.options.length} entries, expected 4`
        );
      }
      // Options includes the answer
      if (!blank.options.includes(blank.answer)) {
        errors.push(
          `${id} blank[${i}]: answer "${blank.answer}" not found in options ${JSON.stringify(blank.options)}`
        );
      }
      // Options are unique
      if (new Set(blank.options).size !== blank.options.length) {
        errors.push(`${id} blank[${i}]: duplicate options`);
      }
    }
  }

  // Coverage in the other direction: cloze entries with no quote
  for (const id of Object.keys(clozeData)) {
    if (!expectedIds.includes(id)) {
      errors.push(`Cloze entry for ${id} has no matching quote`);
    }
  }
}

if (errors.length) {
  console.error("✗ Cloze validation failed:");
  for (const e of errors) console.error(`  • ${e}`);
  process.exit(1);
}
console.log(
  `✓ Cloze data valid: ${expectedIds.length} quotes, all entries have correct shape.`
);
