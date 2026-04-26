import { describe, expect, it } from "vitest";

import { rankAggregates, type LeaderboardAggregate } from "./leaderboard";

// ─────────────────────────────────────────────────────────────────
// All assertions go against rankAggregates because that's the pure
// rule-engine. The DB orchestrator (computeLeaderboard) is a thin
// shim around four reads + this function.
// ─────────────────────────────────────────────────────────────────

const sampleAggregates: LeaderboardAggregate[] = [
  {
    user_id: "u-bertrand",
    display_name: "Bertrand",
    favorite_character: "Jacquouille",
    xp: 240,
    streak: 4,
    mastered_count: 12,
  },
  {
    user_id: "u-gilles",
    display_name: "Gilles",
    favorite_character: "Godefroy",
    xp: 320,
    streak: 7,
    mastered_count: 18,
  },
  {
    user_id: "u-leo",
    display_name: "Léo",
    favorite_character: null,
    xp: 100,
    streak: 1,
    mastered_count: 4,
  },
];

// 41 quotes is the live corpus length as of Wave 1c-2 — see
// lib/seed/quotes.ts. We pin it inside the tests so a future change to
// the corpus won't break us silently.
const TOTAL_QUOTES = 41;

describe("rankAggregates: sort=xp", () => {
  it("orders members by xp descending", () => {
    const entries = rankAggregates({
      aggregates: sampleAggregates,
      sort: "xp",
      totalLiveQuotes: TOTAL_QUOTES,
    });
    expect(entries.map((e) => e.display_name)).toEqual([
      "Gilles", // 320
      "Bertrand", // 240
      "Léo", // 100
    ]);
    expect(entries.map((e) => e.position)).toEqual([1, 2, 3]);
  });

  it("flags the lanterne rouge as the last entry", () => {
    const entries = rankAggregates({
      aggregates: sampleAggregates,
      sort: "xp",
      totalLiveQuotes: TOTAL_QUOTES,
    });
    expect(entries.find((e) => e.display_name === "Léo")?.is_lanterne_rouge).toBe(
      true
    );
    expect(
      entries.filter((e) => e.is_lanterne_rouge).length
    ).toBe(1);
  });
});

describe("rankAggregates: sort=streak", () => {
  it("orders members by current_streak descending, xp tiebreak", () => {
    const tied: LeaderboardAggregate[] = [
      // Same streak (4) but different xp.
      {
        user_id: "u-a",
        display_name: "A",
        favorite_character: null,
        xp: 50,
        streak: 4,
        mastered_count: 5,
      },
      {
        user_id: "u-b",
        display_name: "B",
        favorite_character: null,
        xp: 200,
        streak: 4,
        mastered_count: 5,
      },
      {
        user_id: "u-c",
        display_name: "C",
        favorite_character: null,
        xp: 80,
        streak: 1,
        mastered_count: 2,
      },
    ];
    const entries = rankAggregates({
      aggregates: tied,
      sort: "streak",
      totalLiveQuotes: TOTAL_QUOTES,
    });
    expect(entries.map((e) => e.display_name)).toEqual(["B", "A", "C"]);
  });
});

describe("rankAggregates: sort=mastered", () => {
  it("orders by mastered_count desc, xp tiebreak", () => {
    const entries = rankAggregates({
      aggregates: sampleAggregates,
      sort: "mastered",
      totalLiveQuotes: TOTAL_QUOTES,
    });
    expect(entries.map((e) => e.display_name)).toEqual([
      "Gilles", // 18 mastered
      "Bertrand", // 12
      "Léo", // 4
    ]);
  });
});

describe("rankAggregates: rank_key", () => {
  it("computes rank_key per user from their mastered_count vs corpus length", () => {
    // With totalLiveQuotes=41 and the rank thresholds (25/50/75 by README):
    //   <25%      → pelerin
    //   <50%      → ecuyer
    //   <75%      → chevalier
    //   else      → seigneur
    // 18/41 ≈ 0.439 → ecuyer
    // 12/41 ≈ 0.293 → ecuyer (just above 0.25 threshold)
    // 4/41  ≈ 0.098 → pelerin
    const entries = rankAggregates({
      aggregates: sampleAggregates,
      sort: "xp",
      totalLiveQuotes: TOTAL_QUOTES,
    });
    const byName = Object.fromEntries(
      entries.map((e) => [e.display_name, e.rank_key])
    );
    expect(byName["Gilles"]).toBe("ecuyer");
    expect(byName["Bertrand"]).toBe("ecuyer");
    expect(byName["Léo"]).toBe("pelerin");
  });

  it("returns seigneur when ≥75% of the corpus is mastered", () => {
    const entries = rankAggregates({
      aggregates: [
        {
          user_id: "u-1",
          display_name: "S",
          favorite_character: null,
          xp: 1000,
          streak: 30,
          mastered_count: 35, // 35/41 ≈ 0.85
        },
      ],
      sort: "xp",
      totalLiveQuotes: TOTAL_QUOTES,
    });
    expect(entries[0].rank_key).toBe("seigneur");
  });
});

describe("rankAggregates: edge cases", () => {
  it("returns an empty array for empty input", () => {
    const entries = rankAggregates({
      aggregates: [],
      sort: "xp",
      totalLiveQuotes: TOTAL_QUOTES,
    });
    expect(entries).toEqual([]);
  });

  it("does NOT mark the only entry as lanterne rouge", () => {
    const single: LeaderboardAggregate[] = [
      {
        user_id: "u-solo",
        display_name: "Solo",
        favorite_character: null,
        xp: 12,
        streak: 1,
        mastered_count: 1,
      },
    ];
    const entries = rankAggregates({
      aggregates: single,
      sort: "xp",
      totalLiveQuotes: TOTAL_QUOTES,
    });
    expect(entries.length).toBe(1);
    expect(entries[0].is_lanterne_rouge).toBe(false);
  });

  it("breaks complete ties deterministically by user_id", () => {
    const ties: LeaderboardAggregate[] = [
      {
        user_id: "u-zz",
        display_name: "Zee",
        favorite_character: null,
        xp: 100,
        streak: 2,
        mastered_count: 5,
      },
      {
        user_id: "u-aa",
        display_name: "Ale",
        favorite_character: null,
        xp: 100,
        streak: 2,
        mastered_count: 5,
      },
    ];
    const a = rankAggregates({
      aggregates: ties,
      sort: "xp",
      totalLiveQuotes: TOTAL_QUOTES,
    });
    const b = rankAggregates({
      // Reverse input order — output should still be the same.
      aggregates: [...ties].reverse(),
      sort: "xp",
      totalLiveQuotes: TOTAL_QUOTES,
    });
    expect(a.map((e) => e.user_id)).toEqual(b.map((e) => e.user_id));
    expect(a[0].user_id).toBe("u-aa");
  });
});
