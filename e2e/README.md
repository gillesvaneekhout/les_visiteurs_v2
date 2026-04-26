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
| `auth-flow.spec.ts` | Onboarding 4-card flow + `/settings` form render | hermetic test user |
| `session.spec.ts` | 6-exercise loop, both passing (TENUE) and failing (ROMPUE) outros | hermetic test user |
| `profile-api.spec.ts` | `/api/profile` GET + PATCH round-trip + 400 on unknown fields | hermetic test user |

## Hermetic test users

`e2e/auth-helpers.ts` provides a Playwright `authed` fixture. Each
authed spec gets a freshly-created throwaway user (`pw-<ms>-<rand>@grimoire.test`)
who's deleted in the fixture's afterEach. No user state leaks across runs.

The auth happens via Supabase's password-grant REST endpoint plus a
direct cookie injection — see the file header for why we bypass the
magic-link verify URL in tests.

Required env vars (in `.env.local` — gitignored):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`

## Browsers

Chromium only for now (desktop + iPhone 13 viewport). Webkit/Firefox can
be added later — the cache already has Webkit, just unwire the projects.

## Artifacts

- HTML report: `playwright-report/` (gitignored)
- Test results JSON + screenshots on failure: `test-results/` (gitignored)
