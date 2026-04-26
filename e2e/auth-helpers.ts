/**
 * Test-user helpers for Playwright auth-gated specs.
 *
 * STATUS: STUB. Wave 1c-2 will fill this in alongside swapping the
 * frontend's TanStack Query stubs to real `/api/*` calls.
 *
 * Implementation plan (Wave 1c-2):
 *   1. createSupabaseClient() with SERVICE_ROLE key (this never goes
 *      to the browser; only Playwright Node-side fixtures use it).
 *   2. async function createTestUser(): use admin.auth.admin.createUser
 *      with email_confirm:true to bypass the email step.
 *   3. async function signInAs(page, user): use
 *      admin.auth.admin.generateLink({ type: 'magiclink' }) → page.goto
 *      that URL → app exchanges code for session → page is now authed.
 *   4. afterEach hook: admin.auth.admin.deleteUser(userId) so tests
 *      stay hermetic and don't leak rows in profiles/streaks.
 *
 * Why stub now:
 *   - Frontend uses stubbed hooks in Wave 1b, so authed flows hit
 *     fake data anyway. Real coverage gain is small.
 *   - Wave 1c-2 swaps stubs to real API; THAT'S when we want hermetic
 *     authed E2E to validate the real fetch contracts.
 *
 * Until Wave 1c-2 lands, authed-flow specs stay marked test.skip().
 */

import { test as base, type Page } from "@playwright/test";

export type TestUser = {
  id: string;
  email: string;
};

/** Wave 1c-2: implement. */
export async function createTestUser(): Promise<TestUser> {
  throw new Error(
    "createTestUser() is a Wave 1c-2 stub. See e2e/auth-helpers.ts header."
  );
}

/** Wave 1c-2: implement. */
export async function signInAs(_page: Page, _user: TestUser): Promise<void> {
  throw new Error(
    "signInAs() is a Wave 1c-2 stub. See e2e/auth-helpers.ts header."
  );
}

/** Wave 1c-2: implement. */
export async function deleteTestUser(_user: TestUser): Promise<void> {
  throw new Error(
    "deleteTestUser() is a Wave 1c-2 stub. See e2e/auth-helpers.ts header."
  );
}

/**
 * Re-export of Playwright's test fn — placeholder for the upcoming
 * `authed` fixture that Wave 1c-2 will add via base.extend({...}).
 */
export const test = base;
