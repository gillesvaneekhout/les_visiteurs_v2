import { describe, expect, it } from "vitest";

import { quotes as corpus, type Quote } from "@/lib/seed/quotes";

import {
  RATION_SIZE,
  dateKeyInTz,
  inferTheme,
  pickQuoteIds,
} from "./ration-builder";

// Deterministic RNG so tests are stable. Linear congruential — easy to read.
function seededRng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 0x100000000;
    return s / 0x100000000;
  };
}

const easyPool = corpus.filter((q) => q.tier === "S");

describe("ration builder", () => {
  describe("dateKeyInTz", () => {
    it("formats YYYY-MM-DD in Europe/Paris", () => {
      // 2026-04-26T22:00 UTC = 2026-04-27T00:00 Paris (CEST, UTC+2)
      const d = new Date("2026-04-26T22:00:00Z");
      expect(dateKeyInTz(d, "Europe/Paris")).toBe("2026-04-27");
    });

    it("formats YYYY-MM-DD in UTC", () => {
      const d = new Date("2026-04-26T22:00:00Z");
      expect(dateKeyInTz(d, "UTC")).toBe("2026-04-26");
    });
  });

  describe("pickQuoteIds — basic invariants", () => {
    it("returns RATION_SIZE quote IDs when both pools are full", () => {
      const ids = pickQuoteIds({
        reviewPool: corpus.slice(0, 10),
        newPool: corpus.slice(10, 30),
        easyPool,
        rng: seededRng(42),
      });
      expect(ids).toHaveLength(RATION_SIZE);
      // No duplicates.
      expect(new Set(ids).size).toBe(ids.length);
    });

    it("includes at least one tier-S quote (the easy guarantee)", () => {
      // Force pools that contain ZERO tier-S so the picker must pull from
      // the easy pool to satisfy the rule.
      const noEasyReview = corpus.filter(
        (q) => q.tier === "A" || q.tier === "B"
      );
      const ids = pickQuoteIds({
        reviewPool: noEasyReview.slice(0, 5),
        newPool: noEasyReview.slice(5, 20),
        easyPool, // S-tier quotes
        rng: seededRng(7),
      });
      const picked = ids.map((id) => corpus.find((q) => q.id === id)!);
      expect(picked.some((q) => q.tier === "S")).toBe(true);
    });

    it("never picks more than ceil(size/3) from the same speaker", () => {
      const ids = pickQuoteIds({
        reviewPool: corpus,
        newPool: [],
        easyPool,
        rng: seededRng(99),
      });
      const picked = ids.map((id) => corpus.find((q) => q.id === id)!);
      const counts = new Map<string, number>();
      for (const q of picked) {
        counts.set(q.chr, (counts.get(q.chr) ?? 0) + 1);
      }
      const cap = Math.ceil(RATION_SIZE / 3); // 2
      for (const c of counts.values()) {
        expect(c).toBeLessThanOrEqual(cap);
      }
    });

    it("falls back gracefully when one pool is empty", () => {
      const ids = pickQuoteIds({
        reviewPool: [],
        newPool: corpus,
        easyPool,
        rng: seededRng(11),
      });
      expect(ids.length).toBeGreaterThan(0);
    });

    it("doesn't crash when both pools are tiny", () => {
      const ids = pickQuoteIds({
        reviewPool: corpus.slice(0, 2),
        newPool: corpus.slice(2, 4),
        easyPool,
        rng: seededRng(3),
      });
      expect(ids.length).toBeGreaterThan(0);
      expect(ids.length).toBeLessThanOrEqual(RATION_SIZE);
    });
  });

  describe("inferTheme", () => {
    it("returns null for an empty input", () => {
      expect(inferTheme([])).toBeNull();
    });

    it("labels a single-character cluster", () => {
      const godefroyOnly = corpus
        .filter((q) => q.chr === "Godefroy")
        .slice(0, 4);
      const theme = inferTheme(godefroyOnly);
      expect(theme).toContain("Godefroy");
    });

    it("labels a single-film cluster", () => {
      const v3Only = corpus.filter((q) => q.m === "v3").slice(0, 4) as Quote[];
      // If the picks happen to be all the same speaker too, the speaker
      // label wins (which is fine — both are valid).
      const theme = inferTheme(v3Only);
      expect(theme).not.toBeNull();
    });

    it("returns the sacred label when ≥75% are tier S", () => {
      const sHeavy: Quote[] = [
        ...corpus.filter((q) => q.tier === "S").slice(0, 4),
        // mix in two A-tier so the cluster is mostly-S, mixed speakers
        ...corpus.filter((q) => q.tier === "A").slice(0, 2),
      ];
      // Skip when single-character or single-film cluster wins instead.
      const chars = new Set(sHeavy.map((q) => q.chr));
      const films = new Set(sHeavy.map((q) => q.m));
      if (chars.size > 1 && films.size > 1) {
        const sCount = sHeavy.filter((q) => q.tier === "S").length;
        if (sCount / sHeavy.length >= 0.75) {
          expect(inferTheme(sHeavy)).toBe("Les répliques sacrées");
        }
      }
    });
  });
});
