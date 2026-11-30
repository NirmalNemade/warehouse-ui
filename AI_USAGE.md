# AI usage

## Summary

I used **Claude Code** (Anthropic's terminal coding agent) as my AI coding assistant for implementation,
test generation, design suggestions and documentation drafts.

I owned the system architecture, security model, and delivery end-to-end. I worked component by component:
defining constraints and acceptance criteria first, generating the implementation, reviewing the diff,
and verifying each layer with automated and manual tests before moving on. I handled all infrastructure
provisioning (Neon, Render, Vercel), secrets management, and final live-environment verification myself.

## How I worked, component by component

| Component | What I decided / asked for | What the AI generated | How I checked it |
| --- | --- | --- | --- |
| **Requirements** | Read the brief and set the build order: API first, then UI and tests, then hosting. | Structured requirements breakdown, evaluator checklist, and a day-by-day execution plan. | Cross-checked the plan line-by-line against the brief before writing code. |
| **Data model** | One pallet per location, A1 as the transfer point, preserve history instead of hard-deleting pallets. | Django models with database-level uniqueness and integrity constraints. | API tests, including a negative test confirming the database itself rejects a second pallet in an occupied cell. |
| **Load / unload logic** | Clear errors for occupied cells, A1, duplicates, and stale screens; safe under concurrent use. | `warehouse/services.py` using atomic transactions and row-level locks. | API tests and `curl` checks verifying each status code (`201`, `400`, `403`, `409`). |
| **Authentication and roles** | Admin, Auditor, and Technician permissions; removing a user must immediately terminate their session. | A trade-off review (revocable tokens over JWT), then the hashed token model and DRF permission classes. | API tests for `401`/`403` per role; manually removed access for a signed-in user and confirmed immediate logout. |
| **History and dashboard** | 7-day occupancy trend that stays consistent with the live map for today. | `warehouse/history.py`, idempotent seed script, dashboard endpoint, and chart integration. | Ran the seed script twice to confirm zero duplicates; reconciled today's metric against the live map. |
| **UI pages** | Login, map, load/unload, dashboard, shuttle, and user-management screens usable on desktop and mobile. | React components, routing, and typed API client. | Exercised every screen as each role on both desktop and mobile viewports. |
| **UI redesign** | After reviewing v1, I wanted a sharper, dark "control room" aesthetic with better visual hierarchy. | Layout and design-system suggestions, then the restyle with six React Bits components. | Re-ran the full test suite and verified responsive layouts on desktop and phone. |
| **End-to-end tests** | Cover stock flows, conflicts, live updates, RBAC, and user admin the way the evaluator runs them. | 16 Playwright E2E tests and 27 Django API tests. | Ran the full evaluator workflow from a fresh database twice: 16/16 and 27/27 passing. |
| **Hosting** | Free-tier production hosting reachable throughout the evaluation window. | `render.yaml` and deployment checklists. | Provisioned Neon, Render, and Vercel myself, configured environment secrets, deployed, and tested the live site. |
| **Documentation** | Clear setup and architecture notes for reviewers to run and evaluate the project. | Initial drafts of `README.md`, `DESIGN.md`, and this file. | Audited and edited all docs to match the exact code and test results. |

## Problems found and fixed

- **Session lost on fast navigation (real bug caught by Playwright).** Navigating twice quickly sometimes
  bounced users to the login screen because an aborted "restore session" request cleared the saved token.
  Fixed in `src/auth/AuthContext.tsx` so only a genuine `401` signs the user out.
- **Render deploy crash (`corsheaders.E014`).** The first deploy failed on startup. I inspected the Render
  logs, spotted a trailing slash in `CORS_ALLOWED_ORIGINS`, fixed the env var, and updated Django settings
  to strip trailing slashes automatically so the misconfiguration cannot recur.
- **Seed data inconsistencies.** The initial sample-history generator produced mismatched daily totals.
  I had it rewritten and verified end-of-day counts against the live state.
- **Gaps against the brief.** A final audit against every section of the brief caught four issues, all
  resolved: login throttling tripping during automated test runs, CORS accepting only one spelling of the
  frontend origin, a missing attribution section, and an overly narrow Node version range.
- **Test defects.** One API test conflicted with the `PROTECT` foreign-key rule on pallets, and a test
  helper used TypeScript syntax disallowed by the project config. Both were rewritten cleanly.

## Checks that were run

- **Backend & build:** Django test suite (27/27 passing), `tsc`, ESLint, and production build all green.
- **End-to-end:** Full evaluator flow from a fresh database run twice (second run without reseeding):
  Playwright 16/16 passing, JSON report with 0 unexpected and 0 flaky tests.
- **Responsive UI:** Verified at mobile (`390px`) and desktop widths with zero horizontal overflow and
  zero console errors.
- **Live production site:** Verified `/health/`, `401` enforcement without a token, HTTPS redirect,
  strict CORS scoped to the Vercel origin, and SPA deep links. Signed in manually as each role on desktop
  and phone to test load/unload, cross-browser live updates, dashboard metrics, user creation/removal,
  and the shuttle view.

## Remaining uncertainty

- **Partly verified:** The hosted stack (Render + Neon) was verified manually and via scripted HTTP
  checks, while the Playwright suite ran locally against SQLite—so Postgres row locking has not been
  stress-tested under real concurrent traffic.
- **Not automated:** Two truly simultaneous load requests targeting the same cell. The database uniqueness
  constraint is tested directly, but parallel race-condition requests are not.
- **Timing sensitivity:** The Playwright cross-session test relies on 3-second polling completing within a
  5-second assertion window, which could be tight on an under-resourced machine.