/**
 * player.test.ts — unit tests for the audio player module.
 *
 * Why these specific cases
 * ────────────────────────
 *   The player has three branches that matter for correctness:
 *     1. SSR / no-Audio environment → silent no-op (don't crash imports).
 *     2. voice_pref='mute'           → silent no-op even when URL is set.
 *     3. happy path                  → instantiates Audio, calls play().
 *
 *   We also cover the two "no clip yet" paths that should be no-ops:
 *     - playQuoteAudio with an unknown quote_id (no audioUrls entry).
 *     - playVoiceLine with a line that has no audioUrl.
 *
 *   These five tests cover the contract we promise the UI layer:
 *     "Audio is opt-in. The text caption never breaks."
 *
 * Mocking strategy
 * ────────────────
 *   Vitest's default env in this repo is `node`, which has no Audio
 *   constructor. We install a fake on the global object before each
 *   test and tear it down after. We deliberately don't reach for jsdom
 *   — the player module only touches a tiny slice of the Audio API
 *   (preload, src, paused, currentTime, play, pause), so a hand-rolled
 *   stub is leaner and breaks faster if we accidentally use a method
 *   we don't intend to.
 *
 * What we DON'T test here
 * ───────────────────────
 *   - The actual playback (no real <audio> in node).
 *   - Browser-specific autoplay quirks (covered manually in dev).
 *   - The audio-urls.ts map (it's a generated TS module — type system
 *     is its own test).
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  __resetPlayerForTests,
  getVoicePref,
  playQuoteAudio,
  playVoiceLine,
  setVoicePref,
  stopAudio,
} from "./player";
import type { VoiceLine } from "@/lib/seed/voice";

// ─────────────────────────────────────────────────────────────────
// Fake Audio constructor
// ─────────────────────────────────────────────────────────────────
//
// Captures every instance the player creates so tests can assert on
// what got called. Mirror just the surface the player touches.
//
// We use a function constructor (not class) because the player only
// does `new Audio()` — no inheritance, no prototype access patterns.
class FakeAudio {
  src = "";
  preload = "";
  paused = true;
  currentTime = 0;
  play = vi.fn(() => {
    this.paused = false;
    return Promise.resolve();
  });
  pause = vi.fn(() => {
    this.paused = true;
  });
}

// We track which instances the player created so multi-call tests can
// confirm the pool reuses one instance.
const audioInstances: FakeAudio[] = [];

// Cast globalThis once to a permissive shape so we can poke `window`
// and `Audio` onto it without per-line directives. Confined to this
// test file — production code never reaches for global-mutation.
const globalAny = globalThis as unknown as Record<string, unknown>;

beforeEach(() => {
  audioInstances.length = 0;
  // Reset module state between tests so voice_pref resets to default
  // and the pooled Audio reference is null.
  __resetPlayerForTests();

  // Install the fake Audio constructor on the global. The player checks
  // `typeof window === 'undefined'` AND `typeof Audio === 'undefined'`
  // to decide if it's in a browser-y env, so we set BOTH.
  globalAny.window = globalAny.window ?? {};
  globalAny.Audio = function FakeAudioCtor() {
    const instance = new FakeAudio();
    audioInstances.push(instance);
    return instance;
  };
});

afterEach(() => {
  delete globalAny.Audio;
  delete globalAny.window;
  vi.restoreAllMocks();
});

// ─────────────────────────────────────────────────────────────────
// Tests
// ─────────────────────────────────────────────────────────────────

describe("setVoicePref / getVoicePref", () => {
  it("defaults to 'jacquouille'", () => {
    expect(getVoicePref()).toBe("jacquouille");
  });

  it("updates when set", () => {
    setVoicePref("godefroy");
    expect(getVoicePref()).toBe("godefroy");
    setVoicePref("mute");
    expect(getVoicePref()).toBe("mute");
  });

  it("stops in-flight playback when switching to mute", () => {
    // Force a playback first so there's something to stop.
    const line: VoiceLine = {
      who: "Jacquouille",
      line: "Diiingueu !",
      audioUrl: "https://example.test/foo.mp3",
    };
    playVoiceLine(line);
    expect(audioInstances).toHaveLength(1);
    const instance = audioInstances[0];
    expect(instance.paused).toBe(false);

    // Toggle mute — the player should pause + reset currentTime.
    setVoicePref("mute");
    expect(instance.pause).toHaveBeenCalled();
    expect(instance.currentTime).toBe(0);
  });
});

describe("playVoiceLine", () => {
  it("is a no-op when the line has no audioUrl", () => {
    const line: VoiceLine = {
      who: "Jacquouille",
      line: "Diiingueu !",
      // no audioUrl on purpose — represents the until-recorded state.
    };

    const result = playVoiceLine(line);

    expect(result).toBeNull();
    // No Audio instance should have been created.
    expect(audioInstances).toHaveLength(0);
  });

  it("plays when audioUrl is set", () => {
    const line: VoiceLine = {
      who: "Jacquouille",
      line: "Diiingueu !",
      audioUrl: "https://example.test/diiingueu.mp3",
    };

    playVoiceLine(line);

    expect(audioInstances).toHaveLength(1);
    const instance = audioInstances[0];
    expect(instance.src).toBe("https://example.test/diiingueu.mp3");
    expect(instance.preload).toBe("none");
    expect(instance.play).toHaveBeenCalledTimes(1);
  });

  it("respects voice_pref='mute'", () => {
    const line: VoiceLine = {
      who: "Jacquouille",
      line: "Diiingueu !",
      audioUrl: "https://example.test/diiingueu.mp3",
    };

    setVoicePref("mute");
    const result = playVoiceLine(line);

    expect(result).toBeNull();
    // Player short-circuits before instantiating Audio.
    expect(audioInstances).toHaveLength(0);
  });

  it("reuses a single Audio instance across calls (pool)", () => {
    const line1: VoiceLine = {
      who: "Jacquouille",
      line: "Une",
      audioUrl: "https://example.test/one.mp3",
    };
    const line2: VoiceLine = {
      who: "Godefroy",
      line: "Deux",
      audioUrl: "https://example.test/two.mp3",
    };

    playVoiceLine(line1);
    playVoiceLine(line2);

    // Only ONE Audio object — same instance reused, src swapped.
    expect(audioInstances).toHaveLength(1);
    const instance = audioInstances[0];
    expect(instance.src).toBe("https://example.test/two.mp3");
    // Second call paused the first clip before swapping src.
    expect(instance.pause).toHaveBeenCalled();
  });
});

describe("playQuoteAudio", () => {
  it("is a no-op for quote IDs missing from audio-urls.ts", () => {
    // The seed map is empty until Gilles uploads clips, so any ID is
    // unknown right now. This test pins that behavior.
    const result = playQuoteAudio("v3-q05");

    expect(result).toBeNull();
    expect(audioInstances).toHaveLength(0);
  });
});

describe("stopAudio", () => {
  it("does nothing when nothing is playing", () => {
    expect(() => stopAudio()).not.toThrow();
    expect(audioInstances).toHaveLength(0);
  });

  it("pauses + resets when something is playing", () => {
    const line: VoiceLine = {
      who: "Jacquouille",
      line: "x",
      audioUrl: "https://example.test/x.mp3",
    };
    playVoiceLine(line);
    const instance = audioInstances[0];
    expect(instance.paused).toBe(false);

    stopAudio();
    expect(instance.pause).toHaveBeenCalled();
    expect(instance.currentTime).toBe(0);
  });
});
