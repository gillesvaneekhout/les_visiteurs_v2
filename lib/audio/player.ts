/**
 * Audio player — single-instance HTML5 <audio> pool.
 *
 * Why ONE shared <audio> instance
 * ───────────────────────────────
 *   The session UI fires audio at lots of moments: voice-line on verdict
 *   open, quote on verdict open, fragment-button on tap, outro line on
 *   completion, etc. If each of those mounted its own <audio> we'd:
 *     - leak Audio objects (the browser keeps the buffer pinned for a
 *       few seconds even after unmount)
 *     - hear two clips overlap if the user swipes fast through verdicts
 *     - have no single chokepoint for the `voice_pref = 'mute'` rule
 *
 *   One shared instance fixes all three: a new play() call cancels the
 *   in-flight clip (we set src + call play() in sequence) and the mute
 *   check happens in one function before we ever instantiate Audio.
 *
 * Why pure functions instead of a class / hook
 * ────────────────────────────────────────────
 *   Two reasons:
 *     1. The player has no React lifecycle. It's UI plumbing, not view.
 *        A hook would imply per-component state we don't actually need.
 *     2. Easier to mock in tests — vitest can spy on the named exports
 *        without rendering a tree.
 *
 * SSR safety
 * ──────────
 *   Audio is a browser-only constructor. We guard every public function
 *   with a `typeof window === 'undefined'` short-circuit so importing
 *   this module from a Server Component is safe (no-ops there).
 *
 * Mute preference
 * ───────────────
 *   We read `voice_pref` from a `setVoicePref()` setter rather than
 *   reaching into the profile hook directly. The component layer
 *   (which has access to the React Query cache) calls setVoicePref on
 *   profile load + on settings change. This module stays free of any
 *   Supabase / TanStack import — keeps the unit test surface tiny.
 */

import type { VoiceLine } from "@/lib/seed/voice";
import { getQuoteAudioUrl } from "@/lib/seed/audio-urls";

// ─────────────────────────────────────────────────────────────────
// Module state
// ─────────────────────────────────────────────────────────────────

/** The single <audio> instance we reuse for every clip. Lazy-init. */
let pooledAudio: HTMLAudioElement | null = null;

/**
 * Current voice preference. Default 'jacquouille' so a brand-new visitor
 * gets audio if a clip exists; the profile hook overrides this once the
 * user's stored pref loads. 'mute' silences every play call.
 */
let voicePref: "jacquouille" | "godefroy" | "mute" = "jacquouille";

/**
 * Set the voice preference. Called once after profile load + on every
 * settings change. Idempotent — passing the same value is a no-op.
 */
export function setVoicePref(pref: "jacquouille" | "godefroy" | "mute"): void {
  voicePref = pref;
  // If muting mid-playback, stop the current clip so the user isn't
  // stuck listening to a clip after toggling mute on.
  if (pref === "mute" && pooledAudio && !pooledAudio.paused) {
    pooledAudio.pause();
    pooledAudio.currentTime = 0;
  }
}

/** Read the current voice pref. Useful for tests + debugging. */
export function getVoicePref(): "jacquouille" | "godefroy" | "mute" {
  return voicePref;
}

// ─────────────────────────────────────────────────────────────────
// Internals
// ─────────────────────────────────────────────────────────────────

/**
 * Lazy-create (or reuse) the pooled Audio element. Returns null in a
 * non-browser environment so callers can early-exit without crashing
 * during SSR / vitest's node env.
 */
function getOrCreateAudio(): HTMLAudioElement | null {
  if (typeof window === "undefined" || typeof Audio === "undefined") {
    return null;
  }
  if (!pooledAudio) {
    pooledAudio = new Audio();
    pooledAudio.preload = "none";
  }
  return pooledAudio;
}

/**
 * Internal: actually play a URL through the pool.
 *
 * We:
 *   1. Pause any in-flight clip + reset its head (prevents overlap).
 *   2. Swap the src — this triggers the browser's "load" cycle.
 *   3. Call play(). Most browsers return a promise; we swallow rejects
 *      because autoplay can be blocked (no user gesture yet, tab
 *      hidden, etc.). Failing silently is the right behavior — text
 *      captions are still on screen, no functionality is lost.
 *
 * Returns a promise that resolves when play() resolves (or null if
 * audio isn't available). Useful for tests that want to await the
 * playback start.
 */
function playUrl(url: string): Promise<void> | null {
  if (voicePref === "mute") return null;

  const audio = getOrCreateAudio();
  if (!audio) return null;

  // Reset before swapping src — without this, Chrome sometimes throws
  // an AbortError when the previous play() promise is still pending.
  if (!audio.paused) {
    audio.pause();
  }
  audio.currentTime = 0;
  audio.src = url;

  // Wrap in a try so a synchronous throw (bad src etc.) doesn't bubble.
  try {
    const p = audio.play();
    // Some browsers (older Safari) return undefined instead of a Promise.
    if (p && typeof p.then === "function") {
      return p.catch(() => {
        // Autoplay blocked / decode error / source 404 — we don't surface.
        // The text caption already covers the user; nothing else to do.
      });
    }
    return Promise.resolve();
  } catch {
    return null;
  }
}

// ─────────────────────────────────────────────────────────────────
// Public API
// ─────────────────────────────────────────────────────────────────

/**
 * Play the audio clip associated with a corpus quote ID.
 *
 * Looks up the URL in the generated `lib/seed/audio-urls.ts` map. If no
 * clip exists for this quote (the common case until Gilles uploads
 * mp3s), the call is a no-op. The text caption still renders.
 *
 * Respects `voice_pref = 'mute'`.
 */
export function playQuoteAudio(quoteId: string): Promise<void> | null {
  const url = getQuoteAudioUrl(quoteId);
  if (!url) return null;
  return playUrl(url);
}

/**
 * Play a voice-bank line (Jacquouille/Godefroy reaction).
 *
 * Voice bank lines have an optional `audioUrl` field (set in
 * `lib/seed/voice.ts` once the voice clips are recorded). When unset,
 * this is a no-op — the existing text caption already covers the user.
 *
 * Respects `voice_pref = 'mute'`.
 */
export function playVoiceLine(line: VoiceLine): Promise<void> | null {
  if (!line.audioUrl) return null;
  return playUrl(line.audioUrl);
}

/**
 * Stop whatever is playing (if anything). Used when the verdict drawer
 * closes mid-clip, when the user navigates away, etc.
 */
export function stopAudio(): void {
  if (pooledAudio && !pooledAudio.paused) {
    pooledAudio.pause();
    pooledAudio.currentTime = 0;
  }
}

/**
 * Test-only: clear the pooled Audio instance so a fresh test gets a
 * brand-new mock. Not part of the production runtime.
 */
export function __resetPlayerForTests(): void {
  pooledAudio = null;
  voicePref = "jacquouille";
}
