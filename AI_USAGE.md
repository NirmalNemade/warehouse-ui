# AI usage

> Draft written with the AI assistant from the session record. **Review and edit it so it describes your
> own work accurately before submitting**, especially the "My review" section.

## Tools

- **Claude Code** (Anthropic CLI agent, model Claude Opus 5.5), run in my local terminal on Linux.

## What it was used for

| Task | How the AI helped |
| --- | --- |
| Reading the brief | Summarised the requirements, listed the evaluator conventions (env vars, `seed_demo`, JSON reporter, no `webServer`) and proposed a day-by-day plan. |
| API | Generated the Django project: models and constraints, the load/unload service, history calculation, token authentication, permissions, user admin, seed/reset commands, settings and the README. |
| UI | Generated the React app: API client, auth context, map grid, load/unload dialogs, dashboard, shuttle and users pages, Vite config for `HOST`/`PORT`/API URL. |
| Tests | Wrote the Django API tests (27) and the Playwright suite (16), plus a local script that reproduces the evaluator's order of steps. |
| UI redesign | At my request, restyled the UI as a dark "control room" theme and integrated six React Bits components, choosing ones with no extra dependencies and with reduced-motion support. |
| Compliance review | Checked the build against every section of the brief. This found four gaps, which were fixed: login throttling could trip during the test run; CORS allowed only one spelling of the UI origin; there was no attribution section; the Node `engines` range was too narrow. |
| Documentation | Drafted README, DESIGN and this file. |

## How the output was checked

These steps were actually run during development:

1. `python manage.py check` and the Django test suite: 27 tests passing.
2. A curl script against a running API on a fresh SQLite database checked these responses:
   - health without login; 401 without a token;
   - load → 201, then occupied → 409, A1 → 400, bad fields → 400 per field;
   - auditor load → 403, technician dashboard → 403;
   - unload → 200, then empty → 409; token rejected after logout.
3. `seed_demo` run twice: no duplicate users, and existing stock left alone. `reset_demo_stock` refuses a
   wrong database name. A CORS preflight from the UI origin returns the right headers.
4. `tsc -b`, ESLint and `npm run build` pass.
5. The full evaluator flow was run twice, the second time on the same database without reseeding:
   - fresh DB → migrate → seed → API on its own port → `npm start` with `HOST`/`PORT` → `npm test` with
     `PLAYWRIGHT_JSON_OUTPUT_FILE`;
   - both runs: 16/16 passed, and the JSON report showed 0 unexpected, 0 flaky.
6. Screenshots at 390 px and 1366–1440 px wide confirmed the layout (before and after the redesign), with
   0 px horizontal overflow and no browser console errors.
7. After the redesign, the full Playwright suite was rerun (16/16). Animated values (rolling counters,
   split-flap board) keep an exact text value for screen readers, and the tests assert on that value.

## Corrections made along the way

- **Session lost on fast navigation (real UI bug, found by Playwright).**
  - Symptom: navigating twice in a row sometimes showed the login screen.
  - Cause: when a page unloaded, its in-flight "restore session" request was aborted, and the error
    handler cleared the token from `sessionStorage`, which the next page in the same tab shares.
  - Fix: clear the token only on an actual 401 (`src/auth/AuthContext.tsx`).
- **Seed calculation.** The first version of the daily load/unload count in `warehouse/demo.py` could
  produce inconsistent numbers. It was rewritten and then verified: the generated end-of-day values match
  the intended targets.
- **Test defects.**
  - An API test deleted pallets while movements still referenced them (`PROTECT`). It now uses the reset
    function.
  - The test helper used TypeScript parameter properties, which the project's `erasableSyntaxOnly` setting
    forbids. It was rewritten.
- **Removed a dependency.** JWT (`simplejwt`) was dropped in favour of hashed, revocable database tokens.
  Deactivation and password resets then end sessions immediately, which stateless JWTs would not do
  without extra work.

## Deployment

The AI assistant proposed the hosting plan (Neon PostgreSQL, Render for the API through `render.yaml`,
Vercel for the UI) and wrote the configuration. I created the accounts, entered every secret myself in the
hosting dashboards (none were shared with the assistant or committed), and ran the deploys.

- **Startup failure on Render (fixed).** The first deploy failed with `corsheaders.E014` because the
  `CORS_ALLOWED_ORIGINS` value had a trailing slash (`https://…vercel.app/`). I removed the slash on
  Render, and the settings now strip a trailing `/` from each origin so the same mistake cannot stop the
  service again (`config/settings.py`).
- **Checks after deploying:**
  - `/health/` returns ok; API calls without a token return 401; HTTP redirects to HTTPS with HSTS.
  - CORS preflight is allowed for the Vercel origin and refused for others.
  - The Vercel bundle points at the Render URL (no localhost fallback), and `/dashboard` deep links load.
  - A scripted browser check of a wrong login on the hosted UI showed the API's error message with no
    console errors.
  - I then signed in as each demo role on the hosted site (desktop and phone) and ran through load,
    unload, live update in a second browser, dashboard, user create/remove and the shuttle page.

## My review

_To complete before submitting: which files you read line by line, what you changed by hand, and anything
you checked on the hosted deployment._

## Remaining uncertainty

- **Partly verified:** the hosted deployment (Render + Neon) was checked by hand and with scripted HTTP
  checks, but the Playwright suite was run locally on SQLite, and Postgres row locking has not been
  exercised under real concurrent load.
- **Untested in an automated way:** two simultaneous loads into one cell. The database constraint is
  tested directly, but true parallel requests are not.
- **Timing:** the Playwright cross-session test depends on the 3-second polling finishing within its
  5-second window, which may be tight on a very slow machine.
