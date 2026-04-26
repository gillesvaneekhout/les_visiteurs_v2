import { describe, expect, it } from "vitest";

// ─────────────────────────────────────────────────────────────────
// Tests for lib/server/push-scheduler.ts
//
// All assertions target the pure helpers — currentParisHour,
// todayInParis, daysBetween, isReengagementCandidate,
// buildRationPayload, buildReengagementPayload. The DB-aware
// triggerRationPushes / triggerReengagementPushes are thin loops on
// top of sendPushToUser (already covered in push.test.ts) so they
// don't need their own DB-stubbed coverage here.
// ─────────────────────────────────────────────────────────────────

import {
  buildRationPayload,
  buildReengagementPayload,
  currentParisHour,
  daysBetween,
  isReengagementCandidate,
  todayInParis,
} from "./push-scheduler";

// ─────────────────────────────────────────────────────────────────
// currentParisHour / todayInParis — Intl-based timezone math.
// ─────────────────────────────────────────────────────────────────

describe("currentParisHour", () => {
  it("returns 12 for UTC noon in summer (CEST = UTC+2)", () => {
    // 2026-07-01T10:00:00Z is 12:00 in Europe/Paris (CEST).
    const now = new Date("2026-07-01T10:00:00Z");
    expect(currentParisHour(now)).toBe(12);
  });

  it("returns 11 for UTC noon in winter (CET = UTC+1)", () => {
    // 2026-01-15T10:00:00Z is 11:00 in Europe/Paris (CET).
    const now = new Date("2026-01-15T10:00:00Z");
    expect(currentParisHour(now)).toBe(11);
  });

  it("clamps to 0..23 (sanity)", () => {
    const now = new Date("2026-01-15T22:30:00Z"); // 23:30 in Paris CET
    const hour = currentParisHour(now);
    expect(hour).toBeGreaterThanOrEqual(0);
    expect(hour).toBeLessThanOrEqual(23);
  });
});

describe("todayInParis", () => {
  it("returns YYYY-MM-DD for the local Paris date", () => {
    // 23:00 UTC in winter → 00:00 the next day in Paris.
    const now = new Date("2026-01-15T23:00:00Z");
    expect(todayInParis(now)).toBe("2026-01-16");
  });

  it("matches the UTC date when both fall on the same Paris-local day", () => {
    const now = new Date("2026-04-26T08:00:00Z");
    expect(todayInParis(now)).toBe("2026-04-26");
  });
});

describe("daysBetween", () => {
  it("returns 0 for same day", () => {
    expect(daysBetween("2026-04-26", "2026-04-26")).toBe(0);
  });

  it("returns 1 for consecutive days", () => {
    expect(daysBetween("2026-04-25", "2026-04-26")).toBe(1);
  });

  it("returns 2 for skip-a-day", () => {
    expect(daysBetween("2026-04-24", "2026-04-26")).toBe(2);
  });

  it("returns 0 for an unparseable input", () => {
    expect(daysBetween("not-a-date", "2026-04-26")).toBe(0);
  });
});

// ─────────────────────────────────────────────────────────────────
// isReengagementCandidate — the J+2 selection rule.
// ─────────────────────────────────────────────────────────────────

describe("isReengagementCandidate", () => {
  const today = "2026-04-26";

  it("rejects users with current_streak = 0", () => {
    expect(
      isReengagementCandidate(
        { current_streak: 0, last_played_date: "2026-04-23" },
        today
      )
    ).toBe(false);
  });

  it("rejects users with no last_played_date", () => {
    expect(
      isReengagementCandidate(
        { current_streak: 5, last_played_date: null },
        today
      )
    ).toBe(false);
  });

  it("rejects users who played yesterday (gap=1)", () => {
    expect(
      isReengagementCandidate(
        { current_streak: 5, last_played_date: "2026-04-25" },
        today
      )
    ).toBe(false);
  });

  it("rejects users who played today (gap=0)", () => {
    expect(
      isReengagementCandidate(
        { current_streak: 5, last_played_date: "2026-04-26" },
        today
      )
    ).toBe(false);
  });

  it("accepts users with gap exactly 2", () => {
    expect(
      isReengagementCandidate(
        { current_streak: 5, last_played_date: "2026-04-24" },
        today
      )
    ).toBe(true);
  });

  it("accepts users with gap > 2 (still on the streak)", () => {
    expect(
      isReengagementCandidate(
        { current_streak: 12, last_played_date: "2026-04-20" },
        today
      )
    ).toBe(true);
  });

  it("treats a null current_streak as 0", () => {
    expect(
      isReengagementCandidate(
        { current_streak: null, last_played_date: "2026-04-20" },
        today
      )
    ).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────────
// Payload builders — copy lockdown.
// ─────────────────────────────────────────────────────────────────

describe("buildRationPayload", () => {
  it("returns the README's ration-time copy", () => {
    expect(buildRationPayload()).toEqual({
      title: "Le Grimoire de Montmirail",
      body: "Ohé, mon bon seigneur ! Ta ration t'attend.",
      url: "/",
    });
  });
});

describe("buildReengagementPayload", () => {
  it("uses 'jours' (plural) for streaks > 1", () => {
    const p = buildReengagementPayload(12);
    expect(p.body).toContain("12 jours");
  });

  it("uses 'jour' (singular) for a streak of 1", () => {
    const p = buildReengagementPayload(1);
    expect(p.body).toContain("1 jour");
    // Sanity: not 'jours'.
    expect(p.body).not.toMatch(/1 jours/);
  });

  it("opens with the readme phrase", () => {
    const p = buildReengagementPayload(7);
    expect(p.body.startsWith("Diiiiingueu, t'as déserté")).toBe(true);
  });

  it("targets the home URL", () => {
    expect(buildReengagementPayload(5).url).toBe("/");
  });
});
