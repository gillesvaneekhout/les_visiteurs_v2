import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// ─────────────────────────────────────────────────────────────────
// Tests for lib/server/push.ts
//
// We avoid stubbing `web-push` directly. Instead we:
//   - call sendPushToSubscriptions() with an injected `send` impl,
//     which is the supported test seam (see push.ts → SendOptions).
//   - assert the returned SendResult counts + outcomes.
//   - exercise the gone/error branches by making the injected send
//     throw a fake { statusCode: 410 } / generic Error.
//
// For sendPushToUser() we stub the Supabase chain similarly to
// compagnie.test.ts — return canned step results from .from()...
// chain calls. The DB-cleanup branch (drop 410 ids) is asserted by
// inspecting which calls were issued.
// ─────────────────────────────────────────────────────────────────

import {
  _resetVapidConfigCacheForTests,
  isGoneError,
  sendPushToSubscriptions,
  sendPushToUser,
  type PushPayload,
  type PushSubscriptionRow,
} from "./push";

// VAPID env must exist before push.ts ensureVapidConfigured() runs.
// We stash + restore so individual test files don't leak env mutation.
const ORIGINAL_ENV = { ...process.env };

beforeEach(() => {
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY =
    "BFfQVkrvz9ZcNF5KuPCct_Z74YENzKbZdB1BfAlAnjWaVF6TQ3dwCZCp0REoqc7UeoMYc0WUaM_lsauMOwNYAx0";
  process.env.VAPID_PRIVATE_KEY =
    "vONZ1mbE2bz65DdwzzeqPDHFTPMAOHuuuRotU__B788";
  process.env.VAPID_SUBJECT = "mailto:test@example.com";
  _resetVapidConfigCacheForTests();
});

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
  _resetVapidConfigCacheForTests();
});

const fixturePayload: PushPayload = {
  title: "Test",
  body: "Ohé !",
  url: "/",
};

const subA: PushSubscriptionRow = {
  id: 1,
  user_id: "u-1",
  endpoint: "https://push.example/A",
  keys: { p256dh: "p1", auth: "a1" },
};
const subB: PushSubscriptionRow = {
  id: 2,
  user_id: "u-1",
  endpoint: "https://push.example/B",
  keys: { p256dh: "p2", auth: "a2" },
};
const subC: PushSubscriptionRow = {
  id: 3,
  user_id: "u-1",
  endpoint: "https://push.example/C",
  keys: { p256dh: "p3", auth: "a3" },
};

// ─────────────────────────────────────────────────────────────────
// isGoneError
// ─────────────────────────────────────────────────────────────────

describe("isGoneError", () => {
  it("returns true for 410", () => {
    expect(isGoneError({ statusCode: 410 })).toBe(true);
  });

  it("returns true for 404", () => {
    expect(isGoneError({ statusCode: 404 })).toBe(true);
  });

  it("returns false for 500", () => {
    expect(isGoneError({ statusCode: 500 })).toBe(false);
  });

  it("returns false for null/undefined", () => {
    expect(isGoneError(null)).toBe(false);
    expect(isGoneError(undefined)).toBe(false);
  });

  it("returns false for non-statusCode errors", () => {
    expect(isGoneError(new Error("network"))).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────────
// sendPushToSubscriptions — pure send-loop
// ─────────────────────────────────────────────────────────────────

describe("sendPushToSubscriptions", () => {
  it("returns zeros for an empty list (no VAPID required)", async () => {
    const result = await sendPushToSubscriptions([], fixturePayload);
    expect(result).toEqual({ sent: 0, cleaned_up: 0, errors: 0, outcomes: [] });
  });

  it("calls the injected send once per subscription with the serialised payload", async () => {
    const send = vi.fn().mockResolvedValue({});
    const result = await sendPushToSubscriptions(
      [subA, subB],
      fixturePayload,
      { send }
    );
    expect(send).toHaveBeenCalledTimes(2);
    expect(result).toEqual({
      sent: 2,
      cleaned_up: 0,
      errors: 0,
      outcomes: [
        { id: 1, status: "sent" },
        { id: 2, status: "sent" },
      ],
    });

    // Payload was JSON.stringify'd with title/body/url.
    const [, body] = send.mock.calls[0];
    const parsed = JSON.parse(body);
    expect(parsed).toEqual({ title: "Test", body: "Ohé !", url: "/" });

    // Subscription handed to web-push has only endpoint+keys.
    const [subscription] = send.mock.calls[0];
    expect(subscription).toEqual({
      endpoint: subA.endpoint,
      keys: subA.keys,
    });
  });

  it("forwards TTL from opts (default 3 hours)", async () => {
    const send = vi.fn().mockResolvedValue({});
    await sendPushToSubscriptions([subA], fixturePayload, { send });
    const [, , options] = send.mock.calls[0];
    expect(options.TTL).toBe(3 * 60 * 60);

    send.mockClear();
    await sendPushToSubscriptions([subA], fixturePayload, {
      send,
      ttl: 60,
    });
    expect(send.mock.calls[0][2].TTL).toBe(60);
  });

  it("classifies a 410 response as 'gone' (cleanup path)", async () => {
    const send = vi.fn().mockImplementation((sub) => {
      if (sub.endpoint === subB.endpoint) {
        // Mimic web-push's WebPushError shape.
        const err = Object.assign(new Error("Gone"), { statusCode: 410 });
        return Promise.reject(err);
      }
      return Promise.resolve({});
    });
    const result = await sendPushToSubscriptions(
      [subA, subB, subC],
      fixturePayload,
      { send }
    );
    expect(result.sent).toBe(2);
    expect(result.cleaned_up).toBe(1);
    expect(result.errors).toBe(0);
    expect(result.outcomes).toEqual([
      { id: 1, status: "sent" },
      { id: 2, status: "gone" },
      { id: 3, status: "sent" },
    ]);
  });

  it("classifies non-410 failures as 'error' and keeps going", async () => {
    const send = vi.fn().mockImplementation((sub) => {
      if (sub.endpoint === subA.endpoint) {
        return Promise.reject(
          Object.assign(new Error("Boom"), { statusCode: 500 })
        );
      }
      return Promise.resolve({});
    });
    const result = await sendPushToSubscriptions(
      [subA, subB],
      fixturePayload,
      { send }
    );
    expect(result.sent).toBe(1);
    expect(result.cleaned_up).toBe(0);
    expect(result.errors).toBe(1);
    expect(result.outcomes[0]).toMatchObject({
      id: 1,
      status: "error",
      message: "Boom",
    });
  });

  it("defaults payload.url to '/' when omitted", async () => {
    const send = vi.fn().mockResolvedValue({});
    await sendPushToSubscriptions(
      [subA],
      { title: "T", body: "B" },
      { send }
    );
    const parsed = JSON.parse(send.mock.calls[0][1]);
    expect(parsed.url).toBe("/");
  });
});

// ─────────────────────────────────────────────────────────────────
// sendPushToUser — DB-aware fan-out
//
// We stub the Supabase client surface using the same chainable proxy
// pattern lib/server/compagnie.test.ts uses. Each .from() call returns
// the next queued step's result; the test asserts call ordering and
// shape.
// ─────────────────────────────────────────────────────────────────

type Step = {
  label: string;
  result: { data?: unknown; error?: unknown; count?: number | null };
};

function buildStub(steps: Step[]): { client: unknown; calls: string[] } {
  const calls: string[] = [];
  let cursor = 0;

  function chain(label: string) {
    const advance = () => {
      const step = steps[cursor++];
      if (!step) {
        throw new Error(
          `push test stub: ran out of queued steps; called ${label}`
        );
      }
      calls.push(`${step.label}:${label}`);
      return step.result;
    };

    const proxy: Record<string, unknown> = {
      select: () => proxy,
      insert: () => proxy,
      update: () => proxy,
      delete: () => proxy,
      upsert: () => proxy,
      eq: () => proxy,
      in: () => proxy,
      gt: () => proxy,
      not: () => proxy,
      order: () => proxy,
      limit: () => proxy,
      single: () => Promise.resolve(advance()),
      maybeSingle: () => Promise.resolve(advance()),
      then: (onFulfilled: (v: unknown) => unknown) => {
        const result = advance();
        return Promise.resolve(onFulfilled(result));
      },
    };

    return proxy;
  }

  const client: Record<string, unknown> = {
    from: (table: string) => chain(`from(${table})`),
  };
  return { client, calls };
}

describe("sendPushToUser", () => {
  it("reads subscriptions, sends to each, bumps last_used_at, returns result", async () => {
    const send = vi.fn().mockResolvedValue({});
    const { client, calls } = buildStub([
      // Read.
      {
        label: "read-subs",
        result: {
          data: [
            {
              id: 1,
              user_id: "u-1",
              endpoint: subA.endpoint,
              keys: subA.keys,
            },
            {
              id: 2,
              user_id: "u-1",
              endpoint: subB.endpoint,
              keys: subB.keys,
            },
          ],
          error: null,
        },
      },
      // last_used_at update for sent ids.
      { label: "bump-last-used", result: { data: null, error: null } },
    ]);

    const result = await sendPushToUser(
      client as never,
      "u-1",
      fixturePayload,
      { send }
    );

    expect(result.sent).toBe(2);
    expect(result.cleaned_up).toBe(0);
    expect(send).toHaveBeenCalledTimes(2);
    // Ordering: read-subs first, then the bump update.
    expect(calls.slice(0, 1)).toEqual([
      "read-subs:from(push_subscriptions)",
    ]);
    expect(calls).toContain("bump-last-used:from(push_subscriptions)");
  });

  it("deletes 410-Gone rows from the DB", async () => {
    const send = vi.fn().mockImplementation((sub) => {
      if (sub.endpoint === subB.endpoint) {
        return Promise.reject(
          Object.assign(new Error("Gone"), { statusCode: 410 })
        );
      }
      return Promise.resolve({});
    });
    const { client, calls } = buildStub([
      {
        label: "read-subs",
        result: {
          data: [
            { id: 1, user_id: "u-1", endpoint: subA.endpoint, keys: subA.keys },
            { id: 2, user_id: "u-1", endpoint: subB.endpoint, keys: subB.keys },
          ],
          error: null,
        },
      },
      // Delete-gone runs first because we drop bad rows before we
      // bump the surviving ones.
      { label: "delete-gone", result: { data: null, error: null } },
      { label: "bump-last-used", result: { data: null, error: null } },
    ]);

    const result = await sendPushToUser(
      client as never,
      "u-1",
      fixturePayload,
      { send }
    );

    expect(result.sent).toBe(1);
    expect(result.cleaned_up).toBe(1);
    expect(calls).toContain("delete-gone:from(push_subscriptions)");
    expect(calls).toContain("bump-last-used:from(push_subscriptions)");
  });

  it("skips the delete branch when no rows are gone", async () => {
    const send = vi.fn().mockResolvedValue({});
    const { client, calls } = buildStub([
      {
        label: "read-subs",
        result: {
          data: [
            { id: 1, user_id: "u-1", endpoint: subA.endpoint, keys: subA.keys },
          ],
          error: null,
        },
      },
      { label: "bump-last-used", result: { data: null, error: null } },
    ]);

    await sendPushToUser(client as never, "u-1", fixturePayload, { send });

    // Two from() calls total: read + bump. No delete.
    expect(
      calls.filter((c) => c.startsWith("delete-gone")).length
    ).toBe(0);
  });

  it("returns zeros and does no DB writes when the user has no subscriptions", async () => {
    const send = vi.fn();
    const { client, calls } = buildStub([
      { label: "read-subs", result: { data: [], error: null } },
    ]);

    const result = await sendPushToUser(
      client as never,
      "u-1",
      fixturePayload,
      { send }
    );

    expect(result).toEqual({
      sent: 0,
      cleaned_up: 0,
      errors: 0,
      outcomes: [],
    });
    expect(send).not.toHaveBeenCalled();
    expect(calls).toEqual(["read-subs:from(push_subscriptions)"]);
  });

  it("skips rows with malformed keys", async () => {
    const send = vi.fn().mockResolvedValue({});
    const { client } = buildStub([
      {
        label: "read-subs",
        result: {
          data: [
            // Missing auth — should be skipped with a warning.
            {
              id: 1,
              user_id: "u-1",
              endpoint: "https://push/x",
              keys: { p256dh: "ok" },
            },
            // Healthy.
            { id: 2, user_id: "u-1", endpoint: subB.endpoint, keys: subB.keys },
          ],
          error: null,
        },
      },
      { label: "bump-last-used", result: { data: null, error: null } },
    ]);

    const result = await sendPushToUser(
      client as never,
      "u-1",
      fixturePayload,
      { send }
    );
    expect(result.sent).toBe(1);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("rethrows the read error when the initial select fails", async () => {
    const send = vi.fn();
    const { client } = buildStub([
      {
        label: "read-subs",
        result: { data: null, error: { message: "kaboom" } },
      },
    ]);

    await expect(
      sendPushToUser(client as never, "u-1", fixturePayload, { send })
    ).rejects.toEqual({ message: "kaboom" });
    expect(send).not.toHaveBeenCalled();
  });
});
