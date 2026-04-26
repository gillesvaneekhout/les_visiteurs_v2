import { describe, expect, it } from "vitest";

import {
  classifyHandle,
  CompagnieError,
  COMPAGNIE_MAX_MEMBERS,
  createCompagnie,
  joinByCode,
  leaveCompagnie,
  mapDbErrorToFailure,
  normaliseInviteCode,
} from "./compagnie";

// ─────────────────────────────────────────────────────────────────
// Tiny stub builder for the Supabase client surface we use.
//
// Why we don't import the real Supabase client:
//   The whole lib/server/compagnie.ts surface only touches the chained
//   builder API (.from().select()/.insert()/.delete()/.eq()/...). The
//   public TS contract takes a SupabaseClient<Database>. Stubbing that
//   precisely with a real type cast would be more code than the value;
//   instead we declare a structural helper that returns canned results
//   per call and cast-as-any at the call site so vitest can grade the
//   logic, not the type theatre.
// ─────────────────────────────────────────────────────────────────

type Step = {
  // A label that identifies which call this is. Inputs to the chain are
  // recorded here so the assertions can verify call ordering.
  label: string;
  // Either a final value or a thrown error.
  result: { data?: unknown; error?: unknown; count?: number | null };
};

/** Build a stub Supabase client whose chained calls return queued steps. */
function buildStub(steps: Step[]): { client: unknown; calls: string[] } {
  const calls: string[] = [];
  let cursor = 0;

  // The chainable proxy: every method returns itself, until we trigger
  // resolution. We resolve when:
  //  - the test caller awaits .maybeSingle() / .single()
  //  - the consumer hits .then() (the supabase-js client is thenable
  //    on chained queries; we mimic with a Promise return on a few
  //    explicit resolution methods).
  function chain(label: string) {
    const advance = () => {
      const step = steps[cursor++];
      if (!step) {
        throw new Error(
          `compagnie test stub: ran out of queued steps; called ${label}`
        );
      }
      calls.push(`${step.label}:${label}`);
      // .data / .error / .count round-trip the same as the real client.
      return step.result;
    };

    const proxy: Record<string, unknown> = {
      // Selectors / filters — return self, no resolution.
      select: () => proxy,
      insert: () => proxy,
      update: () => proxy,
      delete: () => proxy,
      upsert: () => proxy,
      eq: () => proxy,
      neq: () => proxy,
      lt: () => proxy,
      gt: () => proxy,
      in: () => proxy,
      order: () => proxy,
      limit: () => proxy,

      // Resolutions.
      single: () => Promise.resolve(advance()),
      maybeSingle: () => Promise.resolve(advance()),

      // Some Supabase calls return the result directly when awaited
      // without a resolution method (e.g. .insert(...)); we expose .then
      // to handle that case.
      then: (onFulfilled: (v: unknown) => unknown) => {
        const result = advance();
        return Promise.resolve(onFulfilled(result));
      },
    };

    return proxy;
  }

  // Top-level client API: from(), rpc().
  const client: Record<string, unknown> = {
    from: (table: string) => chain(`from(${table})`),
    rpc: (fn: string) => {
      const step = steps[cursor++];
      if (!step) {
        throw new Error(
          `compagnie test stub: ran out of queued steps; called rpc(${fn})`
        );
      }
      calls.push(`${step.label}:rpc(${fn})`);
      return Promise.resolve(step.result);
    },
  };
  return { client, calls };
}

// ─────────────────────────────────────────────────────────────────
// Pure helpers
// ─────────────────────────────────────────────────────────────────

describe("normaliseInviteCode", () => {
  it("uppercases and trims", () => {
    expect(normaliseInviteCode("  twist ")).toBe("TWIST");
    expect(normaliseInviteCode("Twist")).toBe("TWIST");
  });
});

describe("classifyHandle", () => {
  it("recognises a valid 5-letter code (case-insensitive)", () => {
    expect(classifyHandle("TWIST")).toEqual({ kind: "code", code: "TWIST" });
    expect(classifyHandle("twist")).toEqual({ kind: "code", code: "TWIST" });
    expect(classifyHandle(" Twist ")).toEqual({
      kind: "code",
      code: "TWIST",
    });
  });

  it("recognises a UUID (lowercase or upper)", () => {
    expect(
      classifyHandle("a1b2c3d4-e5f6-4789-9012-3456789abcde")
    ).toEqual({ kind: "id", id: "a1b2c3d4-e5f6-4789-9012-3456789abcde" });
    expect(
      classifyHandle("A1B2C3D4-E5F6-4789-9012-3456789ABCDE")
    ).toEqual({ kind: "id", id: "A1B2C3D4-E5F6-4789-9012-3456789ABCDE" });
  });

  it("returns null for inputs that fit neither shape", () => {
    expect(classifyHandle("AB")).toBeNull();
    expect(classifyHandle("123456")).toBeNull();
    expect(classifyHandle("not-a-uuid")).toBeNull();
  });
});

describe("mapDbErrorToFailure", () => {
  it("classifies 23505 with invite_code as code_collision_exhausted", () => {
    expect(
      mapDbErrorToFailure({
        code: "23505",
        message: 'duplicate key value violates unique constraint "compagnies_invite_code_key"',
      })
    ).toBe("code_collision_exhausted");
  });

  it("classifies 23505 without invite_code as already_in_compagnie (PK violation)", () => {
    expect(
      mapDbErrorToFailure({
        code: "23505",
        message: "duplicate key value violates unique constraint",
      })
    ).toBe("already_in_compagnie");
  });

  it("classifies 23514 with the cap message as compagnie_full", () => {
    expect(
      mapDbErrorToFailure({
        code: "23514",
        message: "Compagnie xxx already has the maximum of 5 members",
      })
    ).toBe("compagnie_full");
  });

  it("classifies an unknown error as internal", () => {
    expect(mapDbErrorToFailure({ code: "42703", message: "boom" })).toBe(
      "internal"
    );
    expect(mapDbErrorToFailure(null)).toBe("internal");
    expect(mapDbErrorToFailure(undefined)).toBe("internal");
  });
});

// ─────────────────────────────────────────────────────────────────
// createCompagnie — single SECURITY DEFINER RPC (migration 0010)
// ─────────────────────────────────────────────────────────────────
//
// Wave 2 originally did the INSERT directly with retry-on-collision
// in TS. The bugfix in migration 0010 moves the INSERT (and the
// invite-code retry) into a SECURITY DEFINER RPC so we bypass the
// runtime RLS mismatch on the compagnies INSERT policy. From TS we
// now make exactly one rpc('create_compagnie', ...) call and map
// SQLSTATE codes to CompagnieError variants.
//
// What we test here:
//   - happy path: RPC returns the compagnies row; we wrap it
//   - SQLSTATE 40001 (the function's bespoke "all 5 retries collided")
//     surfaces as CompagnieError(code_collision_exhausted)
//   - SQLSTATE 23505 with invite_code message → mapped via existing
//     mapDbErrorToFailure → still code_collision_exhausted
//   - SQLSTATE 23505 without invite_code → already_in_compagnie
//   - any other error code → bubbled raw

describe("createCompagnie", () => {
  const baseInput = { name: "Les Mille", sigil: "⚜", ration_hour: 20 };

  it("returns the compagnies row from the RPC on success", async () => {
    const { client } = buildStub([
      {
        label: "rpc-create-compagnie",
        result: {
          data: {
            id: "comp-1",
            name: baseInput.name,
            sigil: baseInput.sigil,
            ration_hour: 20,
            invite_code: "TWIST",
            created_at: "2026-04-26T00:00:00Z",
            created_by: "user-1",
          },
        },
      },
    ]);

    const result = await createCompagnie(
      client as never,
      "user-1",
      baseInput
    );

    expect(result.invite_code).toBe("TWIST");
    expect(result.id).toBe("comp-1");
  });

  it("maps SQLSTATE 40001 (collision exhausted) to CompagnieError", async () => {
    const { client } = buildStub([
      {
        label: "rpc-collision-exhausted",
        result: {
          error: { code: "40001", message: "invite_code_collision_exhausted" },
        },
      },
    ]);

    let caught: unknown = null;
    try {
      await createCompagnie(client as never, "user-1", baseInput);
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(CompagnieError);
    expect((caught as CompagnieError).reason).toBe(
      "code_collision_exhausted"
    );
  });

  it("maps SQLSTATE 23505 with invite_code to code_collision_exhausted", async () => {
    const { client } = buildStub([
      {
        label: "rpc-23505-invite-code",
        result: {
          error: {
            code: "23505",
            message: "duplicate key value violates unique constraint compagnies_invite_code_key",
          },
        },
      },
    ]);

    let caught: unknown = null;
    try {
      await createCompagnie(client as never, "user-1", baseInput);
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(CompagnieError);
    expect((caught as CompagnieError).reason).toBe(
      "code_collision_exhausted"
    );
  });

  it("maps SQLSTATE 23505 without invite_code to already_in_compagnie", async () => {
    const { client } = buildStub([
      {
        label: "rpc-23505-already",
        result: {
          error: { code: "23505", message: "already_in_compagnie" },
        },
      },
    ]);

    let caught: unknown = null;
    try {
      await createCompagnie(client as never, "user-1", baseInput);
    } catch (err) {
      caught = err;
    }

    expect(caught).toBeInstanceOf(CompagnieError);
    expect((caught as CompagnieError).reason).toBe("already_in_compagnie");
  });

  it("bubbles unknown error codes raw", async () => {
    const { client } = buildStub([
      {
        label: "rpc-unknown",
        result: {
          error: { code: "42703", message: "column does not exist" },
        },
      },
    ]);

    await expect(
      createCompagnie(client as never, "user-1", baseInput)
    ).rejects.toMatchObject({ code: "42703" });
  });
});

// ─────────────────────────────────────────────────────────────────
// joinByCode — one-compagnie-per-user, code-not-found, full-cap
// ─────────────────────────────────────────────────────────────────

describe("joinByCode", () => {
  it("rejects when the user is already in a compagnie", async () => {
    const { client: supabase } = buildStub([
      // step 1: existing membership read returns a row.
      {
        label: "existing-membership",
        result: { data: { compagnie_id: "comp-existing" } },
      },
    ]);
    const { client: admin } = buildStub([]);

    await expect(
      joinByCode(supabase as never, admin as never, "user-1", "TWIST")
    ).rejects.toMatchObject({ reason: "already_in_compagnie" });
  });

  it("rejects when the code does not match any compagnie", async () => {
    const { client: supabase } = buildStub([
      // step 1: existing membership read returns null.
      { label: "existing-membership", result: { data: null } },
    ]);
    const { client: admin } = buildStub([
      // step 2: lookup returns null.
      { label: "lookup-by-code", result: { data: null } },
    ]);

    await expect(
      joinByCode(supabase as never, admin as never, "user-1", "TWIST")
    ).rejects.toMatchObject({ reason: "code_not_found" });
  });

  it("rejects when the compagnie is at the 5-member cap", async () => {
    const { client: supabase } = buildStub([
      { label: "existing-membership", result: { data: null } },
    ]);
    const { client: admin } = buildStub([
      {
        label: "lookup-by-code",
        result: {
          data: {
            id: "comp-1",
            name: "Full",
            sigil: "⚜",
            ration_hour: 20,
            invite_code: "TWIST",
            created_at: "2026-04-26T00:00:00Z",
            created_by: "user-leader",
          },
        },
      },
      {
        label: "member-count",
        result: { data: null, count: COMPAGNIE_MAX_MEMBERS },
      },
    ]);

    await expect(
      joinByCode(supabase as never, admin as never, "user-1", "TWIST")
    ).rejects.toMatchObject({ reason: "compagnie_full" });
  });

  it("succeeds when not in any compagnie + code matches + room remains", async () => {
    const { client: supabase } = buildStub([
      { label: "existing-membership", result: { data: null } },
    ]);
    const { client: admin } = buildStub([
      {
        label: "lookup-by-code",
        result: {
          data: {
            id: "comp-1",
            name: "Les Mille",
            sigil: "⚜",
            ration_hour: 20,
            invite_code: "TWIST",
            created_at: "2026-04-26T00:00:00Z",
            created_by: "user-leader",
          },
        },
      },
      { label: "member-count", result: { data: null, count: 2 } },
      { label: "insert-member", result: {} },
    ]);

    const result = await joinByCode(
      supabase as never,
      admin as never,
      "user-1",
      "twist" // intentionally lowercase to verify normalisation
    );
    expect(result.id).toBe("comp-1");
    expect(result.invite_code).toBe("TWIST");
  });

  it("surfaces a trigger-emitted compagnie_full as the right reason", async () => {
    // Even when the up-front count says <5, a parallel join might tip
    // it over and the BEFORE-INSERT trigger raises 23514. Verify we
    // map that to compagnie_full.
    const { client: supabase } = buildStub([
      { label: "existing-membership", result: { data: null } },
    ]);
    const { client: admin } = buildStub([
      {
        label: "lookup-by-code",
        result: {
          data: {
            id: "comp-1",
            name: "Almost full",
            sigil: "⚜",
            ration_hour: 20,
            invite_code: "TWIST",
            created_at: "2026-04-26T00:00:00Z",
            created_by: "user-leader",
          },
        },
      },
      { label: "member-count", result: { data: null, count: 4 } },
      {
        label: "insert-member",
        result: {
          error: {
            code: "23514",
            message:
              "Compagnie comp-1 already has the maximum of 5 members",
          },
        },
      },
    ]);

    await expect(
      joinByCode(supabase as never, admin as never, "user-1", "TWIST")
    ).rejects.toMatchObject({ reason: "compagnie_full" });
  });
});

// ─────────────────────────────────────────────────────────────────
// leaveCompagnie — three branches
// ─────────────────────────────────────────────────────────────────

describe("leaveCompagnie", () => {
  it("rejects with not_a_member when the user has no row", async () => {
    const { client: supabase } = buildStub([
      { label: "my-row", result: { data: null } },
    ]);
    const { client: admin } = buildStub([]);

    await expect(
      leaveCompagnie(supabase as never, admin as never, "user-1")
    ).rejects.toMatchObject({ reason: "not_a_member" });
  });

  it("disbands the compagnie when the user is the last member", async () => {
    const { client: supabase } = buildStub([
      {
        label: "my-row",
        result: { data: { compagnie_id: "comp-1", role: "leader" } },
      },
    ]);
    const { client: admin } = buildStub([
      // member count BEFORE leaving: 1 (just us)
      { label: "member-count", result: { data: null, count: 1 } },
      // delete compagnie row
      { label: "delete-compagnie", result: {} },
    ]);

    const result = await leaveCompagnie(
      supabase as never,
      admin as never,
      "user-1"
    );

    expect(result.disbanded).toBe(true);
    expect(result.promoted_user_id).toBeNull();
  });

  it("promotes the oldest member when the leaving leader leaves others behind", async () => {
    const { client: supabase } = buildStub([
      {
        label: "my-row",
        result: { data: { compagnie_id: "comp-1", role: "leader" } },
      },
      // delete-self
      { label: "delete-self", result: {} },
    ]);
    const { client: admin } = buildStub([
      { label: "member-count", result: { data: null, count: 3 } },
      { label: "rpc-promote", result: { data: "user-2" } },
    ]);

    const result = await leaveCompagnie(
      supabase as never,
      admin as never,
      "user-1"
    );

    expect(result.disbanded).toBe(false);
    expect(result.promoted_user_id).toBe("user-2");
  });

  it("does not promote anyone when a regular member leaves", async () => {
    const { client: supabase } = buildStub([
      {
        label: "my-row",
        result: { data: { compagnie_id: "comp-1", role: "member" } },
      },
      { label: "delete-self", result: {} },
    ]);
    const { client: admin } = buildStub([
      { label: "member-count", result: { data: null, count: 3 } },
    ]);

    const result = await leaveCompagnie(
      supabase as never,
      admin as never,
      "user-1"
    );

    expect(result.disbanded).toBe(false);
    expect(result.promoted_user_id).toBeNull();
  });
});
