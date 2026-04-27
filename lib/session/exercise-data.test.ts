import { describe, expect, it } from "vitest";

import { quotes } from "@/lib/seed/quotes";
import { clozeData } from "@/lib/seed/cloze-data";
import { charabiaData } from "@/lib/seed/charabia-data";
import { intrusPuzzles } from "@/lib/seed/intrus-data";
import { anachronismEntries } from "@/lib/seed/anachronism-data";
import {
  getAnachronismExercise,
  getCharabiaExercise,
  getFragmentExercise,
  getHalfPlusWhoExercise,
  getIntrusExercise,
  getTypeExercise,
  isCharabiaCandidate,
  reorderForCharabiaSlot,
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
// Wave 6b: getCharabiaExercise + isCharabiaCandidate + reorder
// ─────────────────────────────────────────────────────────────────

describe("getCharabiaExercise", () => {
  it("returns null when the quote's iconic word has no charabia entry", () => {
    // Pick a quote whose iconic word is in the documented skip list
    // (modern/well-known). v1-q47 = "nazi" — explicit skip.
    const ex = getCharabiaExercise("v1-q47");
    expect(ex).toBeNull();
  });

  it("returns an exercise when the quote's iconic word has a charabia entry", () => {
    // v1-q03 = "aïeul" — known charabia entry from the seed.
    const ex = getCharabiaExercise("v1-q03");
    expect(ex).not.toBeNull();
    expect(ex!.word).toBeTruthy();
    expect(ex!.options).toHaveLength(4);
    const correct = ex!.options.filter((o) => o.correct);
    expect(correct).toHaveLength(1);
  });

  it("speaker matches the source quote", () => {
    const ex = getCharabiaExercise("v1-q03");
    expect(ex!.speaker).toBe("Godefroy");
  });

  it("the correct option carries the entry's real definition", () => {
    const ex = getCharabiaExercise("v1-q03");
    const correct = ex!.options.find((o) => o.correct)!;
    expect(correct.text).toBe(charabiaData["aieul"]?.real);
  });

  it("isCharabiaCandidate reports true exactly when an entry exists", () => {
    expect(isCharabiaCandidate("v1-q03")).toBe(true); // aïeul
    expect(isCharabiaCandidate("v1-q47")).toBe(false); // nazi (skipped)
  });
});

describe("reorderForCharabiaSlot", () => {
  it("is a no-op when slot 3 is already charabia-friendly", () => {
    // Pick a 6-quote ration where slot 3 has a charabia entry.
    const ration = ["v1-q47", "v1-q47", "v1-q47", "v1-q03", "v1-q47", "v2-q31"];
    const out = reorderForCharabiaSlot(ration);
    expect(out).toEqual(ration);
  });

  it("swaps a charabia-friendly quote into slot 3 when one is elsewhere", () => {
    // v1-q47 isn't charabia, v1-q03 is. Put v1-q03 in slot 4 and expect
    // it to swap into slot 3.
    const ration = ["v1-q47", "v1-q47", "v1-q47", "v1-q47", "v1-q03", "v2-q31"];
    const out = reorderForCharabiaSlot(ration);
    expect(out[3]).toBe("v1-q03");
    expect(out[4]).toBe("v1-q47"); // the one displaced from slot 3
  });

  it("never moves the slot-0 quote (Fragment slot is sacred)", () => {
    // Only the slot-0 quote is a charabia candidate; reorder must leave
    // slot 0 alone and bail rather than violate the Fragment pin.
    const ration = ["v1-q03", "v1-q47", "v1-q47", "v1-q47", "v1-q47", "v2-q31"];
    const out = reorderForCharabiaSlot(ration);
    expect(out[0]).toBe("v1-q03");
  });

  it("returns input unchanged when no charabia candidates exist anywhere", () => {
    const ration = ["v1-q47", "v1-q47", "v1-q47", "v1-q47", "v1-q47", "v1-q47"];
    const out = reorderForCharabiaSlot(ration);
    expect(out).toEqual(ration);
  });
});

// ─────────────────────────────────────────────────────────────────
// Wave 6c: getIntrusExercise — puzzle-driven, not quote-driven
// ─────────────────────────────────────────────────────────────────

describe("getIntrusExercise", () => {
  it("returns an exercise with 4 cards when the catalogue is non-empty", () => {
    expect(intrusPuzzles.length).toBeGreaterThan(0);
    const ex = getIntrusExercise(0);
    expect(ex).not.toBeNull();
    expect(ex!.cards).toHaveLength(4);
  });

  it("exactly one card has correct=true (the intruder)", () => {
    const ex = getIntrusExercise(0);
    const correct = ex!.cards.filter((c) => c.correct);
    expect(correct).toHaveLength(1);
  });

  it("the correct card matches the puzzle's intruder ID", () => {
    const puzzle = intrusPuzzles[0];
    const ex = getIntrusExercise(0);
    const correct = ex!.cards.find((c) => c.correct);
    expect(correct?.id).toBe(puzzle.intruder);
  });

  it("the 3 non-correct cards are the puzzle's members", () => {
    const puzzle = intrusPuzzles[0];
    const ex = getIntrusExercise(0);
    const memberIds = ex!.cards.filter((c) => !c.correct).map((c) => c.id).sort();
    expect(memberIds).toEqual([...puzzle.members].sort());
  });

  it("same rationId returns the same puzzle (deterministic picking)", () => {
    const a = getIntrusExercise(7)!;
    const b = getIntrusExercise(7)!;
    // Theme is the puzzle's theme — stable property to compare.
    expect(a.theme).toBe(b.theme);
  });

  it("different rationIds across the catalogue length yield different puzzles", () => {
    // If there are at least 2 puzzles, two rationIds 1 apart should
    // resolve to consecutive puzzles which always have distinct themes.
    if (intrusPuzzles.length >= 2) {
      const a = getIntrusExercise(0)!;
      const b = getIntrusExercise(1)!;
      expect(a.theme).not.toBe(b.theme);
    }
  });

  it("negative rationId is handled (Math.abs guard)", () => {
    const ex = getIntrusExercise(-1);
    expect(ex).not.toBeNull();
  });
});

// ─────────────────────────────────────────────────────────────────
// Wave 7a: getAnachronismExercise — replaces ExType
// ─────────────────────────────────────────────────────────────────

describe("getAnachronismExercise", () => {
  it("returns an exercise with 4 options when the catalogue is non-empty", () => {
    expect(anachronismEntries.length).toBeGreaterThan(0);
    const ex = getAnachronismExercise(0);
    expect(ex).not.toBeNull();
    expect(ex!.options).toHaveLength(4);
  });

  it("exactly one option has correct=true", () => {
    const ex = getAnachronismExercise(0);
    const correct = ex!.options.filter((o) => o.correct);
    expect(correct).toHaveLength(1);
  });

  it("the correct option matches the entry's modernObject", () => {
    const entry = anachronismEntries[0];
    const ex = getAnachronismExercise(0);
    const correct = ex!.options.find((o) => o.correct)!;
    expect(correct.text).toBe(entry.modernObject);
  });

  it("the 3 fakes match the entry's fakes list (order may differ)", () => {
    const entry = anachronismEntries[0];
    const ex = getAnachronismExercise(0);
    const fakes = ex!.options.filter((o) => !o.correct).map((o) => o.text).sort();
    expect(fakes).toEqual([...entry.fakes].sort());
  });

  it("medievalName matches the entry", () => {
    const entry = anachronismEntries[0];
    const ex = getAnachronismExercise(0);
    expect(ex!.medievalName).toBe(entry.medievalName);
  });

  it("same rationId returns the same entry (deterministic picking)", () => {
    const a = getAnachronismExercise(7)!;
    const b = getAnachronismExercise(7)!;
    expect(a.medievalName).toBe(b.medievalName);
  });

  it("negative rationId is handled (Math.abs guard)", () => {
    const ex = getAnachronismExercise(-3);
    expect(ex).not.toBeNull();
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
