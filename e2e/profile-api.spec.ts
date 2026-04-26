/**
 * /api/profile — round-trip via the real route handler.
 *
 * Unlike the screen specs, this spec calls /api/profile directly with
 * the authed context's cookies (Playwright's APIRequestContext shares
 * cookies with the page after signInAs). It verifies:
 *
 *   1. GET returns a valid Profile (handle_new_user trigger fired on
 *      createUser).
 *   2. PATCH with valid fields returns 200 + the updated row.
 *   3. A subsequent GET reads the updated value back — proving the
 *      patch persisted in the DB (not just an optimistic update).
 *   4. PATCH with an unknown field returns 400 (Zod .strict catches
 *      typos before they hit the DB).
 *
 * Note:
 *   The frontend's useUpdateProfile hook is still a stub at the time
 *   this spec is written (Wave 1c-2a is in flight). This spec hits
 *   the route handler directly and is independent of the hook layer —
 *   it tests the API contract and the real Supabase RLS path.
 */

import { test, expect } from "./auth-helpers";

test.describe("/api/profile (authed)", () => {
  test("GET returns the user's profile", async ({ authed }) => {
    const { page, user } = authed;

    // Use the page's request context so cookies are sent automatically.
    const res = await page.request.get("/api/profile");
    expect(res.status()).toBe(200);

    const body = await res.json();
    // The handle_new_user trigger fills these defaults.
    expect(body.id).toBe(user.id);
    expect(body.has_onboarded).toBe(false);
    expect(body.voice_pref).toBe("jacquouille");
    expect(body.notifs_on).toBe(true);
    expect(body.ration_hour).toBe(20);
    // display_name comes from email's local-part (handle_new_user logic)
    // — for "pw-{ms}-{rand}@grimoire.test" the prefix should be the
    // whole "pw-..." string. We don't assert exact value because the
    // trigger may sanitize.
    expect(typeof body.display_name).toBe("string");
    expect(body.display_name.length).toBeGreaterThan(0);
  });

  test("PATCH persists changes and a follow-up GET reads them back", async ({
    authed,
  }) => {
    const { page } = authed;

    const patchBody = {
      voice_pref: "godefroy",
      ration_hour: 9,
      notifs_on: false,
      has_onboarded: true,
    };

    const patchRes = await page.request.patch("/api/profile", {
      data: patchBody,
    });
    expect(patchRes.status()).toBe(200);

    const patched = await patchRes.json();
    expect(patched.voice_pref).toBe("godefroy");
    expect(patched.ration_hour).toBe(9);
    expect(patched.notifs_on).toBe(false);
    expect(patched.has_onboarded).toBe(true);

    // Re-fetch — proves the DB was actually updated, not just the
    // response was massaged.
    const getRes = await page.request.get("/api/profile");
    expect(getRes.status()).toBe(200);

    const reread = await getRes.json();
    expect(reread.voice_pref).toBe("godefroy");
    expect(reread.ration_hour).toBe(9);
    expect(reread.notifs_on).toBe(false);
    expect(reread.has_onboarded).toBe(true);
  });

  test("PATCH rejects unknown fields with 400", async ({ authed }) => {
    const { page } = authed;

    // The Zod schema is .strict() — unknown keys fail fast. This guards
    // against typos like `voicepref` (missing underscore) silently
    // writing nothing.
    const res = await page.request.patch("/api/profile", {
      data: { voicepref: "jacquouille" },
    });
    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("validation");
  });
});
