# Audio pipeline — film clips → Supabase Storage

> **Owner-blocked work.** The Wave 4c PR ships the wiring + scripts.
> The actual mp3s have to come from Gilles's source media (DVDs / a
> licensed streaming rip). Once they're trimmed and named correctly,
> running `npm run audio:upload` does the rest.

---

## What you need

- `ffmpeg` installed (`brew install ffmpeg` on macOS, already on
  most Linux distros).
- A source video file per film (`Visiteurs1.mp4`, etc.). Don't worry
  about resolution — we throw away the video stream.
- The list of quotes from `lib/seed/quotes.ts` — open it once and
  scrub each scene to find the timestamp where the line happens.

---

## File naming

The upload script looks for `audio-source/{quote_id}.mp3`. Use the
exact corpus IDs:

```
audio-source/
  v1-q01.mp3      ← "Je suis Godefroy Amaury de Malfète, comte de…"
  v1-q02.mp3      ← "Je suis Jacquouille la Fripouille…"
  v1-q03.mp3      ← "Je suis ton aïeul."
  …
  v3-q05.mp3      ← "Diiiiingueu !"
```

The full list of IDs is `quotes.map(q => q.id)` in `lib/seed/quotes.ts`.
There are 41 quotes total (v1: 16, v2: 15, v3: 10).

---

## ffmpeg recipe (one quote at a time)

```bash
# Replace SRC, START, END, OUT.
ffmpeg \
  -ss 00:12:34.500 \
  -to 00:12:36.200 \
  -i Visiteurs1.mp4 \
  -vn \
  -af loudnorm=I=-16:TP=-1.5:LRA=11 \
  -b:a 96k \
  -ac 1 \
  -ar 44100 \
  audio-source/v1-q03.mp3
```

What each flag does:

- `-ss / -to` — start / end of the clip, hh:mm:ss.ms. Aim for ≤2s of
  pure dialogue, no leading silence.
- `-vn` — drop the video stream (audio only).
- `-af loudnorm=I=-16:TP=-1.5:LRA=11` — EBU R128 loudness normalisation
  to -16 LUFS so quiet clips and shouty clips play back at consistent
  volume. Critical for "Diiingueu !" not blowing the user's eardrums.
- `-b:a 96k -ac 1 -ar 44100` — 96kbps mono 44.1kHz MP3. ~24KB per 2s clip.
  Total corpus < 1MB, well under Supabase's free-tier 1GB Storage limit.

---

## Bulk extraction with the helper script

Hand-typing 41 ffmpeg commands is brittle. Use `scripts/audio-extract.sh`
plus a CSV of timestamps:

1. Build a CSV at `audio-source/clips.csv`:
   ```csv
   quote_id,source_file,start,end
   v1-q03,Visiteurs1.mp4,00:42:13.500,00:42:15.000
   v1-q05,Visiteurs1.mp4,00:08:45.200,00:08:47.000
   v3-q05,Visiteurs3.mp4,00:23:15.000,00:23:17.500
   ```
2. Run the helper:
   ```bash
   bash scripts/audio-extract.sh audio-source/clips.csv
   ```
   It calls ffmpeg for each row, writes `audio-source/{quote_id}.mp3`,
   and skips rows that already have a file (so re-running after fixing
   one row only re-extracts the changed clips).
3. Verify by ear: `ls audio-source/*.mp3` and play a few in a media
   player. Loud? Quiet? Fix the loudnorm params if needed.

---

## Upload + commit

Once all the mp3s look right:

```bash
npm run audio:upload
```

This:

1. Uploads every mp3 in `audio-source/` to the `quote-audio` Supabase
   Storage bucket (idempotent — `upsert: true`).
2. Rewrites `lib/seed/audio-urls.ts` with the resulting public URLs.

Then:

```bash
git add lib/seed/audio-urls.ts
git commit -m "audio: ship trimmed clips for waves 1+3"
git push
```

The `audio-source/` directory is gitignored — only the URL map is
committed. The actual mp3s live only on your machine + in Supabase.

---

## Copyright note

Per the design handoff README, film clips are technically protected.
For our 5-friend group it's fine. If we ever launch publicly, replace
each clip with a voice-actor recreation (Fiverr is the cheap option).
