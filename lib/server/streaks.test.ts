import { describe, expect, it } from "vitest";

import {
  computeNextStreak,
  daysBetween,
  isCompletedSession,
} from "./streaks";

describe("streak rules", () => {
  describe("isCompletedSession", () => {
    it("returns true at the default threshold of 4", () => {
      expect(isCompletedSession({ correctCount: 4 })).toBe(true);
    });

    it("returns false below the default threshold", () => {
      expect(isCompletedSession({ correctCount: 3 })).toBe(false);
    });

    it("respects an override threshold", () => {
      expect(
        isCompletedSession({ correctCount: 5, threshold: 6 })
      ).toBe(false);
    });
  });

  describe("daysBetween", () => {
    it("returns 1 for consecutive days", () => {
      expect(daysBetween("2026-04-25", "2026-04-26")).toBe(1);
    });

    it("returns 0 for the same day", () => {
      expect(daysBetween("2026-04-26", "2026-04-26")).toBe(0);
    });

    it("returns the correct gap across a month boundary", () => {
      expect(daysBetween("2026-04-30", "2026-05-02")).toBe(2);
    });
  });

  describe("computeNextStreak", () => {
    const baseUnchanged = {
      current_streak: 5,
      best_streak: 7,
      last_played_date: "2026-04-25" as string | null,
    };

    it("no-ops when the session didn't qualify (completed=false)", () => {
      const next = computeNextStreak({
        prev: baseUnchanged,
        today: "2026-04-26",
        completed: false,
      });
      expect(next.current_streak).toBe(5);
      expect(next.best_streak).toBe(7);
      expect(next.last_played_date).toBe("2026-04-25");
      expect(next.changed).toBe(false);
    });

    it("no-ops when already played today", () => {
      const next = computeNextStreak({
        prev: { ...baseUnchanged, last_played_date: "2026-04-26" },
        today: "2026-04-26",
        completed: true,
      });
      expect(next.current_streak).toBe(5);
      expect(next.changed).toBe(false);
    });

    it("starts at 1 when there's no prior streak (last_played_date null)", () => {
      const next = computeNextStreak({
        prev: { current_streak: 0, best_streak: 0, last_played_date: null },
        today: "2026-04-26",
        completed: true,
      });
      expect(next.current_streak).toBe(1);
      expect(next.best_streak).toBe(1);
      expect(next.last_played_date).toBe("2026-04-26");
      expect(next.changed).toBe(true);
    });

    it("increments by 1 on a consecutive day", () => {
      const next = computeNextStreak({
        prev: baseUnchanged,
        today: "2026-04-26",
        completed: true,
      });
      expect(next.current_streak).toBe(6);
      expect(next.best_streak).toBe(7); // unchanged because 6 < 7
      expect(next.last_played_date).toBe("2026-04-26");
      expect(next.changed).toBe(true);
    });

    it("updates best_streak when current_streak overtakes it", () => {
      const next = computeNextStreak({
        prev: { current_streak: 7, best_streak: 7, last_played_date: "2026-04-25" },
        today: "2026-04-26",
        completed: true,
      });
      expect(next.current_streak).toBe(8);
      expect(next.best_streak).toBe(8);
    });

    it("resets to 1 after a missed day (gap of 2)", () => {
      const next = computeNextStreak({
        prev: { current_streak: 5, best_streak: 7, last_played_date: "2026-04-24" },
        today: "2026-04-26",
        completed: true,
      });
      expect(next.current_streak).toBe(1);
      expect(next.best_streak).toBe(7); // best preserved
      expect(next.last_played_date).toBe("2026-04-26");
    });

    it("resets to 1 after a long gap", () => {
      const next = computeNextStreak({
        prev: {
          current_streak: 12,
          best_streak: 12,
          last_played_date: "2026-01-01",
        },
        today: "2026-04-26",
        completed: true,
      });
      expect(next.current_streak).toBe(1);
      expect(next.best_streak).toBe(12);
    });
  });
});
