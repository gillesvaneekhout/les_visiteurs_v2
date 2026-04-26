import { describe, expect, it } from "vitest";

import { dateKey, shouldDemote, shouldPromote } from "./mastery";

describe("mastery rules", () => {
  describe("dateKey", () => {
    it("extracts YYYY-MM-DD in UTC from a Date", () => {
      const d = new Date("2026-04-26T18:30:00Z");
      expect(dateKey(d)).toBe("2026-04-26");
    });

    it("extracts YYYY-MM-DD in UTC from an ISO string", () => {
      expect(dateKey("2026-04-26T03:00:00Z")).toBe("2026-04-26");
    });
  });

  describe("shouldPromote", () => {
    it("does NOT promote on 3 corrects in a single day (multi-day rule)", () => {
      expect(
        shouldPromote({
          state: "seen",
          correctCountAfter: 3,
          missCountAfter: 0,
          lastSeenDate: "2026-04-26",
          todayDate: "2026-04-26",
        })
      ).toBe(false);
    });

    it("promotes on 3 corrects spread across 2 distinct days", () => {
      expect(
        shouldPromote({
          state: "seen",
          correctCountAfter: 3,
          missCountAfter: 0,
          lastSeenDate: "2026-04-25",
          todayDate: "2026-04-26",
        })
      ).toBe(true);
    });

    it("does NOT promote if there's any miss in the streak (miss_count != 0)", () => {
      expect(
        shouldPromote({
          state: "seen",
          correctCountAfter: 3,
          missCountAfter: 1,
          lastSeenDate: "2026-04-25",
          todayDate: "2026-04-26",
        })
      ).toBe(false);
    });

    it("does NOT promote if correctCountAfter < 3", () => {
      expect(
        shouldPromote({
          state: "seen",
          correctCountAfter: 2,
          missCountAfter: 0,
          lastSeenDate: "2026-04-25",
          todayDate: "2026-04-26",
        })
      ).toBe(false);
    });

    it("does NOT promote if already mastered", () => {
      expect(
        shouldPromote({
          state: "mastered",
          correctCountAfter: 4,
          missCountAfter: 0,
          lastSeenDate: "2026-04-25",
          todayDate: "2026-04-26",
        })
      ).toBe(false);
    });
  });

  describe("shouldDemote", () => {
    it("demotes mastered → seen after 3 misses in a row", () => {
      expect(
        shouldDemote({
          state: "mastered",
          missCountAfter: 3,
        })
      ).toBe(true);
    });

    it("demotes mastered after 4+ misses (still satisfies threshold)", () => {
      expect(
        shouldDemote({
          state: "mastered",
          missCountAfter: 5,
        })
      ).toBe(true);
    });

    it("does NOT demote on 1 or 2 misses", () => {
      expect(
        shouldDemote({
          state: "mastered",
          missCountAfter: 1,
        })
      ).toBe(false);
      expect(
        shouldDemote({
          state: "mastered",
          missCountAfter: 2,
        })
      ).toBe(false);
    });

    it("does NOT demote if not currently mastered", () => {
      expect(
        shouldDemote({
          state: "seen",
          missCountAfter: 5,
        })
      ).toBe(false);
    });
  });
});
