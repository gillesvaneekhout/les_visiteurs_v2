# E2E tests (Playwright)

Browser-based smoke tests for the Le Grimoire de Montmirail PWA.

## Run

```bash
npm run e2e          # headless against auto-started dev server
npm run e2e:headed   # see the browser
npm run e2e:ui       # Playwright's interactive UI
```

The config auto-starts `npm run dev` if no server is on :3000 (see
`playwright.config.ts`). On CI it runs once; locally it reuses an existing
server if you already have `npm run dev` running.

## What's covered

| Spec | Covers | Auth |
|---|---|---|
| `login.spec.ts` | Login form renders, validates email, submits, success message | none |
| `redirects.spec.ts` | Gated routes (`/`, `/onboarding`, `/session`, `/settings`) redirect to `/login` when unauth | none |
| `health.spec.ts` | `/api/health` returns `supabase_configured: true`, manifest serves | none |
| `pwa.spec.ts` | Manifest has correct shape, icons exist, fonts load | none |

## What's NOT covered yet (Wave 1c-2)

Authed flows: onboarding, session loop, settings save. These need a
test-user helper that creates a Supabase user via the admin API and
signs them in. Stub at `e2e/auth-helpers.ts` — implementation lives in
Wave 1c-2 alongside the real-API hookups.

## Browsers

Chromium only for now (desktop + iPhone 13 viewport). Webkit/Firefox can
be added later — the cache already has Webkit, just unwire the projects.

## Artifacts

- HTML report: `playwright-report/` (gitignored)
- Test results JSON + screenshots on failure: `test-results/` (gitignored)
