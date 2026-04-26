#!/usr/bin/env bash
# audio-extract.sh — bulk-trim film clips with ffmpeg.
#
# Reads a CSV of (quote_id, source_file, start, end) and for each row
# runs the same ffmpeg recipe described in scripts/audio-pipeline.md:
#   - drop video, mono 44.1kHz, 96kbps mp3
#   - loudnorm to -16 LUFS (consistent volume across clips)
#
# Usage:
#   bash scripts/audio-extract.sh audio-source/clips.csv
#
# CSV format (header row required, no quoting needed for the simple case):
#   quote_id,source_file,start,end
#   v1-q03,Visiteurs1.mp4,00:42:13.500,00:42:15.000
#
# - source_file paths are interpreted RELATIVE to where you run the script
#   from (typically the repo root). Absolute paths also fine.
# - start/end use ffmpeg's hh:mm:ss[.ms] format.
# - Skips rows whose output mp3 already exists, so re-running after a
#   partial run only re-extracts the missing ones. Pass --force to
#   re-extract everything.
#
# Why bash and not node: bash is the lingua franca for ffmpeg loops, no
# extra deps, runs from a fresh checkout. The upload step (which DOES
# use the supabase-js SDK) stays in Node.

set -euo pipefail

CSV_FILE="${1:-}"
FORCE="${FORCE:-0}"

if [[ -z "$CSV_FILE" ]]; then
  echo "Usage: bash scripts/audio-extract.sh <path-to-csv> [--force]" >&2
  exit 1
fi

if [[ "${2:-}" == "--force" ]]; then
  FORCE=1
fi

if [[ ! -f "$CSV_FILE" ]]; then
  echo "CSV not found: $CSV_FILE" >&2
  exit 1
fi

if ! command -v ffmpeg >/dev/null 2>&1; then
  echo "ffmpeg is not installed. Install with: brew install ffmpeg" >&2
  exit 1
fi

# audio-source/ holds all the trimmed clips. Created here so a fresh
# clone with no clips yet works without a manual mkdir.
mkdir -p audio-source

# Read CSV — skip the header row (NR > 1). Tab/space-tolerant by using
# IFS=,. The fields go into the named vars; trailing CR (Windows CSVs)
# gets stripped from the last field.
total=0
extracted=0
skipped=0
failed=0

while IFS=',' read -r quote_id source_file start end || [[ -n "$quote_id" ]]; do
  # Skip header / empty lines / comments.
  case "$quote_id" in
    "" | "quote_id" | \#*) continue ;;
  esac

  # Strip trailing carriage return from the last field (windows CSVs).
  end="${end%$'\r'}"

  total=$((total + 1))
  out="audio-source/${quote_id}.mp3"

  if [[ -f "$out" && "$FORCE" != "1" ]]; then
    echo "  skip   $quote_id (already exists; use --force to overwrite)"
    skipped=$((skipped + 1))
    continue
  fi

  if [[ ! -f "$source_file" ]]; then
    echo "  FAIL   $quote_id — source file not found: $source_file" >&2
    failed=$((failed + 1))
    continue
  fi

  printf "  trim   %s  [%s → %s]  ← %s\n" \
    "$quote_id" "$start" "$end" "$source_file"

  # ffmpeg: drop video, mono 44.1kHz 96kbps mp3, loudnorm to -16 LUFS.
  # `-y` overwrites silently (we already gated on existence above).
  # `-loglevel error` keeps the console quiet on success; ffmpeg only
  # speaks up if something actually breaks.
  if ! ffmpeg \
        -y \
        -loglevel error \
        -ss "$start" \
        -to "$end" \
        -i "$source_file" \
        -vn \
        -af "loudnorm=I=-16:TP=-1.5:LRA=11" \
        -b:a 96k \
        -ac 1 \
        -ar 44100 \
        "$out"; then
    echo "  FAIL   $quote_id — ffmpeg returned non-zero" >&2
    failed=$((failed + 1))
    continue
  fi

  extracted=$((extracted + 1))
done < "$CSV_FILE"

echo
echo "── Summary ──"
echo "  total rows: $total"
echo "  extracted:  $extracted"
echo "  skipped:    $skipped (already existed)"
echo "  failed:     $failed"

if [[ "$failed" -gt 0 ]]; then
  exit 1
fi

echo
echo "Next step: npm run audio:upload"
