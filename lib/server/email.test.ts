import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// =====================================================================
// Tests for lib/server/email.ts + lib/server/email-templates/invite.tsx.
//
// Why we mock the Resend SDK at the module level (vi.mock):
//   The wrapper does `new Resend(key)` lazily and then calls
//   `client.emails.send()`. We don't want test runs to hit the real
//   Resend API; we also don't want to construct a real client and
//   intercept its outbound HTTP. Module-mocking lets us return a
//   stable double whose `emails.send` is a vi.fn() we can assert on.
//
// Cache reset: getResendClient() memoises on first call. Tests that
// flip RESEND_API_KEY between cases must call __resetEmailClientCache()
// or the second test still sees the first test's cached client.
// =====================================================================

// Hoisted mock — every `import { Resend }` in code-under-test in this
// file resolves to this constructor. The Resend instance shape exposed
// is the minimal slice the wrapper touches: `emails.send`.
//
// Why a real class (and not vi.fn().mockImplementation()):
//   The wrapper calls `new Resend(key)`. vi.fn() returns a plain
//   function; using `new` on it throws "is not a constructor" in
//   modern runtimes. A real `class` honours `new` and keeps the
//   assertion surface (we still spy on emails.send via sendMock).
const sendMock = vi.fn();
vi.mock("resend", () => {
  class MockResend {
    emails = { send: sendMock };
    // Constructor accepts the API key arg but ignores it; tests
    // assert against sendMock directly.
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    constructor(_apiKey?: string) {}
  }
  return { Resend: MockResend };
});

import {
  __resetEmailClientCache,
  getFromAddress,
  getResendClient,
  sendEmail,
} from "./email";

import {
  inviteEmailSubject,
  renderInviteEmailHtml,
  renderInviteEmailText,
} from "./email-templates/invite";

beforeEach(() => {
  // Reset both the env-state and the memoised client. Each test
  // declares the env shape it expects.
  __resetEmailClientCache();
  sendMock.mockReset();
  vi.unstubAllEnvs();
});

afterEach(() => {
  __resetEmailClientCache();
  vi.unstubAllEnvs();
});

// ─────────────────────────────────────────────────────────────────
// getResendClient — env wiring
// ─────────────────────────────────────────────────────────────────

describe("getResendClient", () => {
  it("returns null when RESEND_API_KEY is unset", () => {
    vi.stubEnv("RESEND_API_KEY", "");
    expect(getResendClient()).toBeNull();
  });

  it("returns null when RESEND_API_KEY is whitespace-only", () => {
    vi.stubEnv("RESEND_API_KEY", "   ");
    expect(getResendClient()).toBeNull();
  });

  it("returns a client when the key is set", () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_abc123");
    const client = getResendClient();
    expect(client).not.toBeNull();
    // Calling twice returns the SAME instance (memoised).
    expect(getResendClient()).toBe(client);
  });
});

describe("getFromAddress", () => {
  it("returns RESEND_FROM_EMAIL when set", () => {
    vi.stubEnv("RESEND_FROM_EMAIL", "feu@visit.app");
    expect(getFromAddress()).toBe("feu@visit.app");
  });

  it("falls back to onboarding@resend.dev when unset", () => {
    vi.stubEnv("RESEND_FROM_EMAIL", "");
    expect(getFromAddress()).toBe("onboarding@resend.dev");
  });
});

// ─────────────────────────────────────────────────────────────────
// sendEmail — graceful degrade + happy path + failure mapping
// ─────────────────────────────────────────────────────────────────

describe("sendEmail", () => {
  it("returns { skipped: true } when RESEND_API_KEY is unset", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    // We also silence console.warn in this test so the "would have
    // sent..." log line doesn't pollute the test output. Asserting
    // on the log content separately keeps that check explicit.
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

    const result = await sendEmail({
      to: "ami@example.com",
      subject: "Coucou",
      html: "<p>hi</p>",
    });

    expect(result).toEqual({ skipped: true });
    // The log line tells the developer what would have happened — we
    // assert the shape, not the exact bytes, so future copy tweaks
    // don't break the test.
    expect(warnSpy).toHaveBeenCalledOnce();
    expect(warnSpy.mock.calls[0]?.[0]).toMatch(/RESEND_API_KEY not set/);
    expect(warnSpy.mock.calls[0]?.[0]).toMatch(/ami@example.com/);
    // sendMock should NEVER fire when there's no key.
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("calls Resend client.emails.send when the env is set", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_abc123");
    vi.stubEnv("RESEND_FROM_EMAIL", "feu@visit.app");

    sendMock.mockResolvedValue({
      data: { id: "email-id-1" },
      error: null,
    });

    const result = await sendEmail({
      to: "ami@example.com",
      subject: "Bertrand t'invite",
      html: "<p>Hello</p>",
      text: "Hello",
    });

    expect(result).toEqual({ skipped: false, id: "email-id-1" });
    expect(sendMock).toHaveBeenCalledOnce();
    // Verify the payload shape: from, to, subject, html, text. Order
    // doesn't matter — we assert by property.
    const payload = sendMock.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(payload).toMatchObject({
      from: "feu@visit.app",
      to: "ami@example.com",
      subject: "Bertrand t'invite",
      html: "<p>Hello</p>",
      text: "Hello",
    });
  });

  it("omits the text field when not provided", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_abc123");
    sendMock.mockResolvedValue({ data: { id: "x" }, error: null });

    await sendEmail({
      to: "ami@example.com",
      subject: "s",
      html: "<p>h</p>",
    });

    const payload = sendMock.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(payload).not.toHaveProperty("text");
  });

  it("throws when Resend returns an error", async () => {
    vi.stubEnv("RESEND_API_KEY", "re_test_abc123");
    sendMock.mockResolvedValue({
      data: null,
      error: { message: "Invalid recipient", name: "validation_error" },
    });
    // Silence the expected error log.
    vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(
      sendEmail({ to: "x@x", subject: "s", html: "<p>h</p>" })
    ).rejects.toThrow(/Invalid recipient/);
  });

  it("throws when Resend returns success without an id", async () => {
    // Defensive — should never happen in practice, but if Resend's
    // contract ever drifts we'd rather error than silently claim
    // success.
    vi.stubEnv("RESEND_API_KEY", "re_test_abc123");
    sendMock.mockResolvedValue({ data: {}, error: null });
    vi.spyOn(console, "error").mockImplementation(() => {});

    await expect(
      sendEmail({ to: "x@x", subject: "s", html: "<p>h</p>" })
    ).rejects.toThrow(/no email id/);
  });
});

// ─────────────────────────────────────────────────────────────────
// invite template render — content correctness
// ─────────────────────────────────────────────────────────────────

describe("renderInviteEmailHtml", () => {
  const sample = {
    inviter_display_name: "Bertrand",
    compagnie_name: "Les Mille",
    compagnie_sigil: "⚜",
    invite_code: "TWIST",
    join_url: "https://grimoire.app/compagnie/join?code=TWIST",
  };

  it("includes the inviter's display_name in the headline", () => {
    const html = renderInviteEmailHtml(sample);
    expect(html).toContain("Bertrand");
    // We expect the display name in the headline — appears at least
    // once in the meta strip and again in the H1.
    const occurrences = html.match(/Bertrand/g)?.length ?? 0;
    expect(occurrences).toBeGreaterThanOrEqual(2);
  });

  it("includes the compagnie name", () => {
    expect(renderInviteEmailHtml(sample)).toContain("Les Mille");
  });

  it("includes the compagnie sigil", () => {
    expect(renderInviteEmailHtml(sample)).toContain("⚜");
  });

  it("includes the 5-letter invite code", () => {
    expect(renderInviteEmailHtml(sample)).toContain("TWIST");
  });

  it("includes the CTA href pointing at the join URL", () => {
    const html = renderInviteEmailHtml(sample);
    expect(html).toContain(
      'href="https://grimoire.app/compagnie/join?code=TWIST"'
    );
  });

  it("starts with the HTML5 doctype so Outlook stays in standards mode", () => {
    expect(renderInviteEmailHtml(sample).startsWith("<!doctype html>")).toBe(
      true
    );
  });

  it("uses tables (no flexbox) — basic email-client compatibility", () => {
    const html = renderInviteEmailHtml(sample);
    expect(html).toContain("<table");
    expect(html).not.toMatch(/display\s*:\s*flex/);
    expect(html).not.toMatch(/display\s*:\s*grid/);
  });
});

describe("renderInviteEmailText", () => {
  it("includes inviter, compagnie, code, and join URL", () => {
    const text = renderInviteEmailText({
      inviter_display_name: "Bertrand",
      compagnie_name: "Les Mille",
      compagnie_sigil: "⚜",
      invite_code: "TWIST",
      join_url: "https://grimoire.app/compagnie/join?code=TWIST",
    });
    expect(text).toContain("Bertrand");
    expect(text).toContain("Les Mille");
    expect(text).toContain("TWIST");
    expect(text).toContain("https://grimoire.app/compagnie/join?code=TWIST");
  });
});

describe("inviteEmailSubject", () => {
  it("includes the inviter and the 'Montmirail' frame", () => {
    expect(inviteEmailSubject("Bertrand")).toBe(
      "Bertrand t'invite à sa compagnie de Montmirail"
    );
  });
});
