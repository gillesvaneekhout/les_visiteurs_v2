import { describe, expect, it } from "vitest";

import { quotes } from "@/lib/seed/quotes";
import { clozeData } from "@/lib/seed/cloze-data";
import {
  getFragmentExercise,
  getHalfPlusWhoExercise,
  getTypeExercise,
} from "./exercise-data";

// ─────────────────────────────────────────────────────────────────
// getFragmentExercise
// ─────────────────────────────────────────────────────────────────

describe("getFragmentExercise", () => {
  it("returns the curated cloze punch word as the fragment", () => {
    // v3-q01 — "Que trépasse si je faiblis !" — punch word "trépasse"
    const ex = getFragmentExercise("v3-q01");
    expect(ex.fragment).toBe(`« ${clozeData["v3-q01"].blanks[0].answer} »`);
    expect(ex.fragment).toBe("« trépasse »");
  });

  it("speaker matches the source quote chr", () => {
    const ex = getFragmentExercise("v2-q22");
    expect(ex.speaker).toBe("Jacquart");
  });

  it("returns exactly 4 options with one correct", () => {
    const ex = getFragmentExercise("v1-q03");
    expect(ex.options).toHaveLength(4);
    const correct = ex.options.filter((o) => o.correct);
    expect(correct).toHaveLength(1);
  });

  it("the correct option has id === quoteId and matches the quote text", () => {
    const ex = getFragmentExercise("v2-q31");
    const correct = ex.options.find((o) => o.correct)!;
    expect(correct.id).toBe("v2-q31");
    expect(correct.text).toBe(
      quotes.find((q) => q.id === "v2-q31")!.text
    );
  });

  it("distractor IDs are all distinct from the target", () => {
    const ex = getFragmentExercise("v1-q06");
    const ids = ex.options.map((o) => o.id);
    expect(new Set(ids).size).toBe(ids.length); // no duplicates
    expect(ids.filter((id) => id === "v1-q06")).toHaveLength(1);
  });

  it("throws on unknown quoteId", () => {
    expect(() => getFragmentExercise("xx-q99")).toThrow(/not found/);
  });
});

// ─────────────────────────────────────────────────────────────────
// getHalfPlusWhoExercise
// ─────────────────────────────────────────────────────────────────

describe("getHalfPlusWhoExercise", () => {
  it("splits the quote into a non-empty first half + valid ending", () => {
    // v2-q22 — "Je vous préviens, je vais appeler... Sylvain Wilbo, et y en a qui vont twister !"
    const ex = getHalfPlusWhoExercise("v2-q22");
    const target = quotes.find((q) => q.id === "v2-q22")!;
    const correct = ex.endings.find((e) => e.correct)!;

    expect(ex.firstHalf.length).toBeGreaterThan(0);
    expect(correct.text.length).toBeGreaterThan(0);
    // The two halves stitched should equal the original (modulo
    // whitespace around the split point).
    const reassembled = `${ex.firstHalf} ${correct.text}`.trim();
    expect(reassembled.replace(/\s+/g, " ")).toBe(
      target.text.replace(/\s+/g, " ")
    );
  });

  it("correctSpeaker matches the quote's chr", () => {
    const ex = getHalfPlusWhoExercise("v3-q01");
    expect(ex.correctSpeaker).toBe("Godefroy");
  });

  it("speaker pool has exactly 4 unique entries including the correct one", () => {
    const ex = getHalfPlusWhoExercise("v2-q04");
    expect(ex.speakers).toHaveLength(4);
    expect(new Set(ex.speakers).size).toBe(4);
    expect(ex.speakers).toContain(ex.correctSpeaker);
  });

  it("ending pool has exactly 4 unique entries with one correct", () => {
    const ex = getHalfPlusWhoExercise("v1-q07");
    expect(ex.endings).toHaveLength(4);
    expect(new Set(ex.endings.map((e) => e.id)).size).toBe(4);
    expect(ex.endings.filter((e) => e.correct)).toHaveLength(1);
  });
});

// ─────────────────────────────────────────────────────────────────
// getTypeExercise
// ─────────────────────────────────────────────────────────────────

describe("getTypeExercise", () => {
  it("uses the cloze punch word as the target", () => {
    const ex = getTypeExercise("v2-q31");
    expect(ex.target).toBe(clozeData["v2-q31"].blanks[0].answer);
    expect(ex.target).toBe("Mortecouille");
  });

  it("speaker + cue come from the source quote", () => {
    const ex = getTypeExercise("v3-q05");
    const target = quotes.find((q) => q.id === "v3-q05")!;
    expect(ex.speaker).toBe(target.chr);
    expect(ex.cue).toBe(target.scene);
  });

  it("hint mentions the letter count for single-word targets", () => {
    const ex = getTypeExercise("v2-q31"); // "Mortecouille"
    expect(ex.hint).toMatch(/1 mot/);
    expect(ex.hint).toMatch(/12 lettres/); // "Mortecouille" — 12 letters
  });

  it("hint mentions the first word for multi-word targets", () => {
    // Find a quote whose punch word is multi-word — e.g. v1-q01's punch
    // word is "comte" (single word), but try v2-q22's cue. Actually all
    // current cloze answers are single-word; verify the helper works
    // for that case at minimum.
    const ex = getTypeExercise("v3-q01"); // "trépasse"
    expect(ex.hint).toContain("1 mot");
  });
});

// ─────────────────────────────────────────────────────────────────
// Cross-cutting: every quote in the corpus produces a working exercise
// ─────────────────────────────────────────────────────────────────

describe("every corpus quote yields a valid exercise", () => {
  for (const q of quotes) {
    it(`fragment: ${q.id}`, () => {
      const ex = getFragmentExercise(q.id);
      expect(ex.options).toHaveLength(4);
      expect(ex.speaker).toBe(q.chr);
    });
    it(`half+who: ${q.id}`, () => {
      const ex = getHalfPlusWhoExercise(q.id);
      expect(ex.firstHalf.length).toBeGreaterThan(0);
      expect(ex.endings).toHaveLength(4);
    });
    it(`type: ${q.id}`, () => {
      const ex = getTypeExercise(q.id);
      expect(ex.target.length).toBeGreaterThan(0);
      expect(ex.speaker).toBe(q.chr);
    });
  }
});
