import { test, expect } from "@playwright/test";

/**
 * Health endpoint + manifest smoke tests.
 *
 * If these fail, the server isn't up correctly — every other test will
 * also fail. Keeping them isolated makes it easy to spot infra issues
 * versus app bugs.
 */
test("GET /api/health returns ok and reports supabase configured", async ({
  request,
}) => {
  const res = await request.get("/api/health");
  expect(res.status()).toBe(200);

  const body = await res.json();
  expect(body.status).toBe("ok");
  expect(body.supabase_configured).toBe(true);
  expect(typeof body.timestamp).toBe("string");
});

test("GET /manifest.webmanifest serves valid PWA manifest", async ({
  request,
}) => {
  const res = await request.get("/manifest.webmanifest");
  expect(res.status()).toBe(200);

  const body = await res.json();
  expect(body.name).toBe("Le Grimoire de Montmirail");
  expect(body.short_name).toBe("Grimoire");
  expect(body.lang).toBe("fr");
  expect(body.display).toBe("standalone");
  expect(body.theme_color).toBe("#14100B"); // matches --gr-coal
  expect(Array.isArray(body.icons)).toBe(true);
  expect(body.icons.length).toBeGreaterThanOrEqual(2);
});

test("dynamic icons render as PNG", async ({ request }) => {
  const icon = await request.get("/icon");
  expect(icon.status()).toBe(200);
  expect(icon.headers()["content-type"]).toContain("image");

  const apple = await request.get("/apple-icon");
  expect(apple.status()).toBe(200);
  expect(apple.headers()["content-type"]).toContain("image");
});
