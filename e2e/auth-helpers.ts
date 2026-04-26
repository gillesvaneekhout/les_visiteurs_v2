/**
 * Test-user helpers for Playwright auth-gated specs.
 *
 * Wave 1c-2b implementation. Three pieces:
 *
 *   1. createTestUser() — uses the Supabase admin client (service-role
 *      key) to call auth.admin.createUser({ email, password,
 *      email_confirm: true }). The throwaway email uses a UNIX-ms
 *      timestamp + random suffix so two parallel workers can never
 *      collide. Email is auto-confirmed (no inbox needed) and we keep
 *      the password around so signInAs() can mint a session via the
 *      password-grant REST endpoint.
 *
 *   2. signInAs(page, user) — calls Supabase's password-grant REST
 *      endpoint directly with the throwaway password, then writes the
 *      resulting session into Playwright's browser context as the
 *      `sb-<ref>-auth-token` cookie that @supabase/ssr expects. From
 *      that point on, every page.goto() in the context is authed —
 *      the server-side middleware reads the cookie via @supabase/ssr.
 *      We bypass the magic-link verify URL because Supabase emits it
 *      in implicit flow (#access_token=…) which our PKCE callback at
 *      /auth/callback (?code=…) doesn't accept. Switching the project
 *      flow would affect prod, so we sidestep verify in tests.
 *
 *   3. deleteTestUser(user) — auth.admin.deleteUser() so each test is
 *      hermetic. We swallow "user not found" because some tests sign
 *      out mid-flow (e.g. testing the sign-out button).
 *
 * The fixture `test` (export) wraps a fresh user + auto-cleanup around
 * each spec that asks for `authed`. Pattern:
 *
 *     import { test, expect } from "./auth-helpers";
 *     test("settings persists", async ({ authed }) => {
 *       const { page, user } = authed;
 *       await page.goto("/settings");
 *       // ...
 *     });
 *
 * Env vars (loaded from .env.local — see loadEnv() below):
 *   - NEXT_PUBLIC_SUPABASE_URL
 *   - NEXT_PUBLIC_SUPABASE_ANON_KEY  (used by the password-grant fetch)
 *   - SUPABASE_SERVICE_ROLE_KEY      (NEVER goes to the browser, Node-only)
 *   - NEXT_PUBLIC_APP_URL            (sets cookie domain)
 *
 * SECURITY NOTE: this file imports the service-role key. It only runs
 * inside the Playwright Node process — never bundled into a browser
 * page. The service-role key is in .env.local (gitignored).
 */

import { test as base, expect, type Page } from "@playwright/test";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

// ─────────────────────────────────────────────────────────────────
// Env loading
// ─────────────────────────────────────────────────────────────────

/**
 * Load .env.local manually so we don't need to require users to call
 * `node --env-file=.env.local`. Playwright spawns its own Node process
 * to run specs and the existing webServer-launched Next dev already
 * loads .env.local on its own. We mirror that loader here so that
 * Node-side fixtures can read the service-role key.
 *
 * No-op if the file is missing (e.g. CI with secrets in shell env).
 */
function loadEnv() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;

  const raw = readFileSync(envPath, "utf8");
  for (const line of raw.split("\n")) {
    const trimmed = line.trim();
    // Skip comments and empties.
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    // Strip wrapping quotes if present.
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    // Don't clobber values that the harness already set.
    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

loadEnv();

// ─────────────────────────────────────────────────────────────────
// Admin client + types
// ─────────────────────────────────────────────────────────────────

export type TestUser = {
  id: string;
  email: string;
  /** Plain password — only stored so signInAs can re-use it if needed. */
  password: string;
};

/**
 * Build the admin client lazily. Throws a friendly error if the env
 * vars aren't set so the test failure tells you exactly what to fix.
 */
function getAdminClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Auth helpers need NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. " +
        "Copy .env.local from the source repo into the worktree, or set them in your shell."
    );
  }
  // Disable session persistence / auto-refresh — we're a server-side
  // admin caller, we don't store sessions in localStorage.
  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

/**
 * App origin for magic-link redirects. The redirect_to is what Supabase
 * appends `?code=…` to and bounces the browser to. Must match exactly
 * what's allowed in the Supabase Auth URL allow-list — for this app the
 * Dashboard is configured with http://localhost:3000.
 */
function getAppOrigin(): string {
  return process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

// ─────────────────────────────────────────────────────────────────
// CRUD helpers
// ─────────────────────────────────────────────────────────────────

/**
 * Create a fresh test user with a unique email. The handle_new_user
 * trigger auto-creates a public.profiles row, so the user is fully
 * usable as soon as this returns.
 *
 * Email format: `pw-{ms}-{rand}@grimoire.test`. The ".test" TLD is
 * reserved by RFC 6761 for testing — never resolves to a real mailbox.
 */
export async function createTestUser(): Promise<TestUser> {
  const admin = getAdminClient();
  // Unique-enough: ms-precision timestamp + 6-char random. Two workers
  // running the same ms still collide on email if they share a random
  // — vanishingly unlikely but cheap to defend against.
  const stamp = Date.now();
  const rand = Math.random().toString(36).slice(2, 8);
  const email = `pw-${stamp}-${rand}@grimoire.test`;
  const password = `Pw_${stamp}_${rand}_GrimoireTest!`;

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (error || !data.user) {
    throw new Error(
      `createTestUser failed: ${error?.message ?? "no user returned"}`
    );
  }

  return { id: data.user.id, email, password };
}

/**
 * Sign in a test user by writing the auth-cookie directly.
 *
 * Why not the magic-link URL?
 *   Supabase Auth emits magic-link verify URLs that return tokens in
 *   the URL *fragment* (`#access_token=…`). Our /auth/callback expects
 *   `?code=…` (PKCE flow). Switching the project to PKCE would affect
 *   production. So we bypass the verify step in tests.
 *
 * Why not signInWithPassword from inside the browser?
 *   Bare-specifier ES module imports (`import('@supabase/ssr')`) don't
 *   resolve inside `page.evaluate` — the dev page's module map doesn't
 *   know about that package. Trying to load it via CDN script tag works
 *   but is fragile (network dependency).
 *
 * What this does:
 *   1. Calls Supabase's password-grant REST endpoint
 *      (`POST /auth/v1/token?grant_type=password`) using the throwaway
 *      password set in createTestUser. Gets back access_token,
 *      refresh_token, expires_at, etc — the full Session payload.
 *   2. Constructs the cookie value the exact same way @supabase/ssr's
 *      browser client does: a JSON-stringified array of the session
 *      shape, wrapped with `base64-` prefix and base64url-encoded.
 *   3. Writes the cookie to Playwright's browser context. Subsequent
 *      page navigation includes it, and the middleware
 *      (lib/supabase/middleware.ts) refreshes the session as usual.
 *   4. Navigates to "/" so the server gate sees the cookie.
 *
 * The cookie name is `sb-<project-ref>-auth-token`, where project-ref
 * is the first hostname segment of NEXT_PUBLIC_SUPABASE_URL.
 */

/** Convert a raw string to base64url (no padding, URL-safe alphabet). */
function toBase64Url(s: string): string {
  return Buffer.from(s, "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/** Derive the per-project auth cookie name from the Supabase URL. */
function getAuthCookieName(): string {
  const url = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!);
  const ref = url.hostname.split(".")[0];
  return `sb-${ref}-auth-token`;
}

export async function signInAs(page: Page, user: TestUser): Promise<void> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

  // Step 1: hit the password-grant REST endpoint directly. We don't
  // use supabase-js here because we want the raw Session JSON to
  // marshal into the cookie shape — the SDK wraps things.
  const tokenRes = await fetch(
    `${supabaseUrl}/auth/v1/token?grant_type=password`,
    {
      method: "POST",
      headers: {
        apikey: anonKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email: user.email,
        password: user.password,
      }),
    }
  );

  if (!tokenRes.ok) {
    const text = await tokenRes.text();
    throw new Error(
      `signInAs token grant failed for ${user.email} (HTTP ${tokenRes.status}): ${text}`
    );
  }

  const session = (await tokenRes.json()) as {
    access_token: string;
    refresh_token: string;
    expires_in: number;
    expires_at?: number;
    token_type: string;
    user: { id: string; email: string };
  };

  // Step 2: build the cookie value @supabase/ssr expects.
  //
  // The browser client stores the session under the key
  // `sb-<ref>-auth-token` as a JSON-encoded array shape:
  //
  //   ["<access_token>","<refresh_token>",<provider_token>,
  //    <provider_refresh_token>,<user_object>]
  //
  // (See @supabase/auth-js GoTrueClient _saveSession() for the exact
  // serialization. We mirror only the fields we have; missing slots
  // are null.)
  //
  // Then it's base64url-encoded with the literal "base64-" prefix —
  // see node_modules/@supabase/ssr/dist/main/cookies.js BASE64_PREFIX.
  const sessionPayload = {
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    expires_in: session.expires_in,
    expires_at:
      session.expires_at ??
      Math.floor(Date.now() / 1000) + session.expires_in,
    token_type: session.token_type,
    user: session.user,
  };
  const cookieValue =
    "base64-" + toBase64Url(JSON.stringify(sessionPayload));

  // Step 3: inject the cookie into Playwright's browser context. We
  // use the same URL the dev server runs at so the cookie's domain
  // matches future page.goto() calls.
  const cookieName = getAuthCookieName();
  const appOrigin = getAppOrigin();
  const u = new URL(appOrigin);
  await page.context().addCookies([
    {
      name: cookieName,
      value: cookieValue,
      domain: u.hostname,
      path: "/",
      httpOnly: false, // browser-set cookies are non-HttpOnly
      secure: u.protocol === "https:",
      sameSite: "Lax",
      // 1h matches the access_token's lifetime; the middleware will
      // auto-refresh via refresh_token before this expires.
      expires: Math.floor(Date.now() / 1000) + 3600,
    },
  ]);

  // The cookie is now set. We deliberately do NOT navigate the page
  // here — different specs want to land on different routes (/, /session,
  // /settings, /onboarding), and forcing an initial navigation creates
  // races on slower viewports (mobile-chrome) when SoloHome's client-
  // side onboarding redirect collides with the test's next page.goto().
  //
  // Each spec should call `await page.goto(...)` itself once they're
  // ready. Server middleware reads the cookie on every request, so any
  // navigation from this point on is authed.
}

/**
 * Delete a test user via admin API. Idempotent — a "user not found"
 * is treated as already-deleted (some specs sign out and the next test
 * tries to clean up; that's fine).
 */
export async function deleteTestUser(user: TestUser): Promise<void> {
  const admin = getAdminClient();
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    // 404 / "User not found" is fine — it means we're already clean.
    if (
      error.message.toLowerCase().includes("not found") ||
      // supabase-js sometimes wraps the API error
      (error as { status?: number }).status === 404
    ) {
      return;
    }
    // Don't throw inside afterEach — log instead so the orchestrator
    // can flag undeleted users in the run summary.
    console.warn(
      `[auth-helpers] deleteTestUser failed for ${user.email} (${user.id}): ${error.message}. ` +
        `Manually delete from Supabase Dashboard → Auth → Users.`
    );
  }
}

// ─────────────────────────────────────────────────────────────────
// Playwright fixture
// ─────────────────────────────────────────────────────────────────

/**
 * The shape exposed inside specs that ask for `authed`. We bundle the
 * page + user together so a spec doesn't have to thread two arguments.
 */
export type AuthedFixture = {
  page: Page;
  user: TestUser;
};

/**
 * Extended Playwright `test` with an `authed` fixture. Use this in
 * any spec that needs a logged-in session.
 *
 * Example:
 *
 *     import { test, expect } from "./auth-helpers";
 *     test("authed home", async ({ authed }) => {
 *       const { page } = authed;
 *       await page.goto("/");
 *       await expect(page).toHaveURL("/");
 *     });
 *
 * Lifecycle:
 *   - Before the spec body runs: createTestUser → signInAs(page).
 *   - After (success OR failure): deleteTestUser.
 *
 * The fixture is `auto: false` (default) — only specs that destructure
 * `{ authed }` pay the cost. Unauth specs (login, redirects, health) are
 * unaffected.
 */
export const test = base.extend<{ authed: AuthedFixture }>({
  authed: async ({ page }, use) => {
    const user = await createTestUser();
    try {
      await signInAs(page, user);
      await use({ page, user });
    } finally {
      // Always clean up — even if the spec threw mid-test.
      await deleteTestUser(user);
    }
  },
});

// Re-export expect so authed specs only need one import line.
export { expect };
