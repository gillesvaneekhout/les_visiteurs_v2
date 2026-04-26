#!/usr/bin/env node
/**
 * Upload audio clips to Supabase Storage + regenerate audio-urls.ts.
 *
 * Walkthrough
 * ───────────
 *   1. Reads `audio-source/` (gitignored) for every `*.mp3` file.
 *   2. For each file, uploads to the `quote-audio` Storage bucket using
 *      the service-role key. Uses `upsert: true` so re-running with a
 *      newer mp3 replaces the previous version.
 *   3. After all uploads succeed, writes `lib/seed/audio-urls.ts` with
 *      a `Record<string, string>` map of quote_id → public URL. This
 *      file IS committed to git — only the mp3s themselves are excluded.
 *
 * Why this script (not a manual dashboard upload)
 * ──────────────────────────────────────────────
 *   - 41 quotes × hand-uploading = error-prone + boring.
 *   - We want the URL map regenerated from filesystem state every time
 *     so a fresh checkout's URLs are always in sync with reality.
 *   - Re-running the script after re-trimming a clip is the single-step
 *     update flow ("change file → run script → commit").
 *
 * Idempotency
 * ───────────
 *   `upsert: true` + a stable filename pattern (`{quote_id}.mp3`) means
 *   running this with the same files is a no-op upstream and a
 *   deterministic file-write downstream. Safe to re-run.
 *
 * Usage
 * ─────
 *   1. Drop trimmed mp3s in `audio-source/` (see scripts/audio-pipeline.md
 *      for the ffmpeg recipe).
 *   2. Run `npm run audio:upload` from the repo root.
 *   3. Commit `lib/seed/audio-urls.ts` if it changed.
 *
 * Env required
 * ────────────
 *   - NEXT_PUBLIC_SUPABASE_URL (already set for app)
 *   - SUPABASE_SERVICE_ROLE_KEY (already set for app)
 *
 *   Both are read from .env.local via the `node --env-file=.env.local`
 *   prefix in package.json's `audio:upload` script.
 */
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";

// ─────────────────────────────────────────────────────────────────
// Env / setup
// ─────────────────────────────────────────────────────────────────
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. " +
    "Run via `npm run audio:upload` so .env.local is loaded."
  );
  process.exit(1);
}

const BUCKET = "quote-audio";
const repoRoot = process.cwd();
const SOURCE_DIR = join(repoRoot, "audio-source");
const OUTPUT_FILE = join(repoRoot, "lib/seed/audio-urls.ts");

// Ensure the source directory exists so first-time runs report a clear
// "nothing to upload" state instead of a cryptic ENOENT.
if (!existsSync(SOURCE_DIR)) {
  mkdirSync(SOURCE_DIR, { recursive: true });
  console.log(
    `Created empty ${SOURCE_DIR}. Drop {quote_id}.mp3 files here, then re-run.`
  );
  // Still rewrite an empty audio-urls.ts so downstream imports don't
  // break (if we never wrote one yet, that file is in source control
  // already as a stub).
  writeAudioUrls({});
  process.exit(0);
}

const files = readdirSync(SOURCE_DIR)
  .filter((f) => f.toLowerCase().endsWith(".mp3"))
  .sort();

if (files.length === 0) {
  console.log(
    `No mp3s in ${SOURCE_DIR}. Nothing to upload. ` +
    "(See scripts/audio-pipeline.md for how to source clips.)"
  );
  // Still rewrite an empty audio-urls.ts so we don't keep stale entries
  // around if the user removed every file. Acts as a "reset" path.
  writeAudioUrls({});
  process.exit(0);
}

console.log(`Found ${files.length} mp3 file(s) in ${SOURCE_DIR}.`);

const supabase = createClient(supabaseUrl, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

// ─────────────────────────────────────────────────────────────────
// Upload loop
// ─────────────────────────────────────────────────────────────────
const urlMap = {};
let failures = 0;

for (const file of files) {
  // Filename convention: `{quote_id}.mp3`. We strip `.mp3` to get the
  // quote ID; if someone names a file `v3-q05-take2.mp3` it'll upload
  // under that exact ID — caller's problem, not ours.
  const quoteId = file.replace(/\.mp3$/i, "");
  const localPath = join(SOURCE_DIR, file);
  const remotePath = `${quoteId}.mp3`;

  process.stdout.write(`  • ${file} → ${BUCKET}/${remotePath} … `);

  const buffer = readFileSync(localPath);

  // upsert: true means re-uploading the same path replaces the file,
  // which is what we want when a clip was re-trimmed.
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(remotePath, buffer, {
      contentType: "audio/mpeg",
      upsert: true,
    });

  if (error) {
    console.log("FAIL");
    console.error(`    ${error.message}`);
    failures++;
    continue;
  }

  // Construct the public URL ourselves rather than calling getPublicUrl
  // — it's deterministic and avoids a needless round-trip.
  const publicUrl = `${supabaseUrl}/storage/v1/object/public/${BUCKET}/${remotePath}`;
  urlMap[quoteId] = publicUrl;
  console.log("ok");
}

if (failures > 0) {
  console.error(`\n${failures} upload(s) failed. Aborting before write.`);
  process.exit(1);
}

// ─────────────────────────────────────────────────────────────────
// Regenerate lib/seed/audio-urls.ts
// ─────────────────────────────────────────────────────────────────
writeAudioUrls(urlMap);

console.log(`\n✓ ${Object.keys(urlMap).length} clip(s) uploaded.`);
console.log(`✓ Regenerated ${OUTPUT_FILE.replace(repoRoot + "/", "")}.`);
console.log("  Commit this file (the mp3s themselves are gitignored).");

// ─────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────

/**
 * Write the audio-urls.ts module from the URL map. Stable key order so
 * git diffs are minimal — sort by quote_id (alphabetical, which mirrors
 * v1-q01 → v3-q17 chronological-by-film order).
 */
function writeAudioUrls(map) {
  const sortedKeys = Object.keys(map).sort();
  const entries = sortedKeys
    .map((k) => `  "${k}": "${map[k]}",`)
    .join("\n");

  const out = `/**
 * audio-urls — quote_id → public Supabase Storage URL.
 *
 * GENERATED FILE. Do not hand-edit. Regenerated by \`npm run audio:upload\`
 * which scans \`audio-source/{quote_id}.mp3\`, uploads new/changed clips
 * to the \`quote-audio\` bucket, and rewrites this map.
 *
 * Why this file exists at all
 * ───────────────────────────
 *   1. The \`quotes.audioUrl\` field is nominally optional (Wave 1a left it
 *      that way). Hard-coding URLs into \`lib/seed/quotes.ts\` would mean
 *      the corpus file churns every time we re-extract a clip. Keeping
 *      audio mapping in its own generated module isolates that churn.
 *   2. Importing a static map gives us deterministic build behavior —
 *      no runtime fetches, no try/catch, just \`audioUrls['v3-q05']\`.
 *      If the entry is missing, the player no-ops (text caption only).
 *   3. Tests can stub this map by mocking the import.
 *
 * Lifecycle
 * ─────────
 *   - Empty after first checkout (no audio files yet — this is the
 *     starting state). The UI degrades gracefully: every audio call
 *     becomes a no-op and the existing text captions render alone.
 *   - Once Gilles drops mp3s in \`audio-source/\` and runs the upload
 *     script, this file gets populated with \`quote_id → public URL\`
 *     pairs. UI starts auto-playing on the screens wired in Wave 4c.
 *
 * Naming
 * ──────
 *   Keys are corpus quote IDs (\`v1-q08\`, \`v3-q05\`, …). Values are the
 *   full https://<project>.supabase.co/storage/v1/object/public/
 *   quote-audio/<quote_id>.mp3 URL — already encoded so the consumer
 *   can drop it straight into <audio src=...>.
 */

export const audioUrls: Record<string, string> = {
${entries}${entries ? "\n" : ""}};

/**
 * Look up the audio URL for a quote ID. Returns undefined if there's no
 * clip for this quote yet — the caller should treat that as "no-op,
 * text caption only".
 */
export function getQuoteAudioUrl(quoteId: string): string | undefined {
  return audioUrls[quoteId];
}
`;

  writeFileSync(OUTPUT_FILE, out, "utf8");
}
