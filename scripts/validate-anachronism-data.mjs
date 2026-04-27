#!/usr/bin/env node
/**
 * Validates lib/seed/anachronism-data.ts.
 *
 * Hard rules (errors):
 *   - Each entry has non-empty id / medievalName / modernObject + 3
 *     non-empty fakes.
 *   - No duplicate IDs across the catalogue.
 *   - The modern object MUST NOT appear in the fakes list (would
 *     duplicate the right answer).
 *
 * Soft rules (warnings):
 *   - Catalogue size < 5 → daily rotation feels repetitive.
 *
 * Usage:
 *   npm run anachronism:check
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");

const src = readFileSync(
  join(root, "lib/seed/anachronism-data.ts"),
  "utf8"
);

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

// Find the array opener — same pattern as validate-intrus.
const arrMatch = src.match(
  /export\s+const\s+anachronismEntries\s*:[^=]*=\s*\[/
);
if (!arrMatch) {
  console.error(
    "✗ anachronismEntries array not found in lib/seed/anachronism-data.ts"
  );
  process.exit(1);
}

const entries = [];
let i = arrMatch.index + arrMatch[0].length;
while (i < src.length) {
  while (i < src.length && /[\s,]/.test(src[i])) i++;
  if (i >= src.length || src[i] === "]") break;
  if (src[i] !== "{") {
    i++;
    continue;
  }
  const bodyStart = i + 1;
  const body = extractBalancedBody(src, bodyStart);
  if (body === null) break;

  const idMatch = body.match(/\bid\s*:\s*["']([^"']+)["']/);
  const medMatch = body.match(/\bmedievalName\s*:\s*["']([^"']+)["']/);
  const modMatch = body.match(/\bmodernObject\s*:\s*["']([^"']+)["']/);
  const fakesMatch = body.match(/\bfakes\s*:\s*\[([\s\S]*?)\]/);

  const stringRe = /"((?:[^"\\]|\\.)*)"/g;
  const fakes = [];
  if (fakesMatch) {
    let s;
    while ((s = stringRe.exec(fakesMatch[1])) !== null) fakes.push(s[1]);
  }

  if (idMatch) {
    entries.push({
      id: idMatch[1],
      medievalName: medMatch?.[1] ?? "",
      modernObject: modMatch?.[1] ?? "",
      fakes,
    });
  }
  i = bodyStart + body.length + 1;
}

let errors = 0;
const seen = new Set();
for (const e of entries) {
  if (seen.has(e.id)) {
    console.error(`✗ duplicate id: ${e.id}`);
    errors++;
  }
  seen.add(e.id);

  if (!e.id.trim()) {
    console.error(`✗ entry with empty id`);
    errors++;
  }
  if (!e.medievalName.trim()) {
    console.error(`✗ ${e.id}: empty medievalName`);
    errors++;
  }
  if (!e.modernObject.trim()) {
    console.error(`✗ ${e.id}: empty modernObject`);
    errors++;
  }
  if (e.fakes.length !== 3) {
    console.error(
      `✗ ${e.id}: must have exactly 3 fakes, got ${e.fakes.length}`
    );
    errors++;
  }
  for (const f of e.fakes) {
    if (!f.trim()) {
      console.error(`✗ ${e.id}: empty fake`);
      errors++;
    }
  }
  if (e.fakes.some((f) => f === e.modernObject)) {
    console.error(
      `✗ ${e.id}: a fake duplicates the modernObject ("${e.modernObject}")`
    );
    errors++;
  }
}

if (errors > 0) {
  console.error(
    `\n✗ Anachronism validation FAILED with ${errors} hard error(s).`
  );
  process.exit(1);
}

if (entries.length < 5) {
  console.warn(
    `\n⚠ Only ${entries.length} entries — daily rotation will feel repetitive (target ≥ 5).`
  );
}

console.log(
  `\n✓ Anachronism valid: ${entries.length} entries, 0 hard errors.`
);
