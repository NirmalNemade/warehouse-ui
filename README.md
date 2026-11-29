# Warehouse Management System

A small warehouse management application for a 5×5 floor (columns A–E, rows 1–5). A1 is the transfer
point where pallets enter and leave; the other 24 locations each store one pallet. Technicians load and
unload pallets, auditors inspect occupancy on a dashboard, and admins manage users. Every role can see
the live map, pallet details and the shuttle status.

| | |
| --- | --- |
| UI repository (this one) | https://github.com/NirmalNemade/warehouse-ui |
| API repository | https://github.com/NirmalNemade/warehouse-api, with its [setup README](https://github.com/NirmalNemade/warehouse-api#readme) |
| Hosted UI / login | https://warehouse-ui-yw13.vercel.app/ (the login screen is the start page) |
| Hosted API | https://warehouse-api-1dad.onrender.com/ (health check: [`/health/`](https://warehouse-api-1dad.onrender.com/health/)) |
| Design | [DESIGN.md](DESIGN.md) |
| AI usage | [AI_USAGE.md](AI_USAGE.md) |

**Demo usernames:** `demo_admin`, `demo_auditor`, `demo_technician`. Hosted passwords are supplied
separately and are not stored in either repository.

## Stack and runtimes

- **UI:** React 19 + TypeScript, Vite 6, MUI 6 (dark theme), TanStack Query (polling), Recharts, React Router, plus six components from [React Bits](https://reactbits.dev) (see Attribution). **Node.js 22** (20.19 or newer; see `.nvmrc`).
- **API:** Django 5.1 + Django REST Framework. **Python 3.12**. SQLite locally, PostgreSQL when hosted.
- **Tests:** Playwright 1.65 (Chromium) end-to-end against the running UI and API, plus a Django API test suite in the API repo.

## Run locally

Start the API first (full details in the API README):

```bash
cd warehouse-api
python3.12 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
export SQLITE_PATH=./db.sqlite3
export EVAL_ADMIN_USERNAME=demo_admin             EVAL_ADMIN_PASSWORD='<12+ chars>'
export EVAL_AUDITOR_USERNAME=demo_auditor         EVAL_AUDITOR_PASSWORD='<12+ chars>'
export EVAL_TECHNICIAN_USERNAME=demo_technician   EVAL_TECHNICIAN_PASSWORD='<12+ chars>'
export CORS_ALLOWED_ORIGINS=http://127.0.0.1:5173
python manage.py migrate --noinput
python manage.py seed_demo          # safe to rerun; see API README
python manage.py runserver 127.0.0.1:8000 --noreload
```

Then the UI:

```bash
cd warehouse-ui
npm install
API_BASE_URL=http://127.0.0.1:8000 HOST=127.0.0.1 PORT=5173 npm start
```

Open http://127.0.0.1:5173 and sign in with one of the demo accounts.

## Environment variables (UI)

| Variable | Used by | Purpose |
| --- | --- | --- |
| `VITE_API_BASE_URL`, `REACT_APP_API_BASE_URL`, `API_BASE_URL` | app | API address. The first one set wins; default `http://127.0.0.1:8000`. Fixed at dev-server start / build time. |
| `HOST`, `PORT` | `npm start` | Dev server address. Defaults `127.0.0.1:5173`. The port is strict: the server fails instead of picking another one. |
| `UI_BASE_URL` or `BASE_URL` | tests | UI under test. Default `http://127.0.0.1:5173`. |
| `API_BASE_URL` | tests | API used for set-up, cross-session actions and clean-up. |
| `EVAL_{ADMIN,AUDITOR,TECHNICIAN}_{USERNAME,PASSWORD}` | tests | Demo credentials. Tests read these and never embed passwords. |
| `PLAYWRIGHT_JSON_OUTPUT_FILE` | tests | Full JSON report path. Default `test-results/results.json`. |

`.env.example` lists them with placeholder values.

## Tests

```bash
npx playwright install chromium   # once
npm test                          # = playwright test; noninteractive, Chromium, 1 worker
```

The suite expects the UI and API to be running already; it does not start servers (no `webServer`).
Reporters: `list` on the console plus a full JSON report at `PLAYWRIGHT_JSON_OUTPUT_FILE`.

**What it covers** (16 tests in `e2e/`):

| File | Scenarios |
| --- | --- |
| `stock.spec.ts` | Technician loads into a free cell, checks the map, counts and details, then unloads (both checked through the API too). Invalid input shows field errors and stores nothing. Loading into a cell another session filled while the dialog was open fails with a clear message. A change made in another session appears on an open map within 5 seconds. |
| `permissions.spec.ts` | Auditor can inspect but has no unload control. The API returns 403 to an auditor for load and user admin. A technician gets an access message on `/users` and `/dashboard`. All three roles can see the shuttle. |
| `auth.spec.ts` | Wrong password. The navigation for each role. Sign-out survives a reload. |
| `dashboard.spec.ts` | Dashboard counts equal the API. The chart renders. 7 daily rows, each summing to 24, with today's row equal to the live map. |
| `users.spec.ts` | Admin creates a technician, who signs in in a separate browser; the admin removes access, the open session ends and login is refused. Weak password rejected. |

**Data preparation:** tests use the seeded demo data, pick free locations at runtime through the API, use
unique pallet numbers and usernames per run, and unload any pallet they created in `afterEach`. Users that
tests create are deactivated, not deleted, so they remain listed (as "Removed") in the users table.

**Recorded results** (local, 29 Nov 2026, fresh SQLite database, evaluator-style order: migrate → seed →
start API and UI → `npm test`):

```
Running 16 tests using 1 worker
  16 passed (50.2s)
```

A second run on the same database without reseeding also gave **16 passed** (JSON stats: expected 16,
unexpected 0, skipped 0, flaky 0). The API suite (`python manage.py test`) gives **27 passed**.

**Known gaps:** no mobile-viewport Playwright project; the tests do not exercise password reset or role
change through the UI (the API tests cover them); there is no automated test of two simultaneous API
writes (the database constraint is covered by an API unit test).

## Hosting

| Part | Service | Notes |
| --- | --- | --- |
| UI | Vercel (free) | Built with `npm run build`; `VITE_API_BASE_URL=https://warehouse-api-1dad.onrender.com`. `vercel.json` rewrites every path to `index.html` so deep links such as `/dashboard` work. |
| API | Render free web service, Singapore (`render.yaml` in the API repo) | Each start runs `migrate` and `seed_demo`, then `gunicorn`. HTTPS is enforced (redirect plus HSTS). `CORS_ALLOWED_ORIGINS` allows only the Vercel origin. |
| Database | Neon PostgreSQL (free), Singapore | Connection string set only as `DATABASE_URL` on Render. |

Secrets (database URL, Django secret key, demo passwords) exist only in the hosting dashboards, never in
either repository. **Cold start:** the free Render plan sleeps after about 15 minutes idle, so the first
request after a pause can take up to a minute; later requests are fast. The deployment is kept unchanged
for at least 14 days after the submission deadline.

**Checked on the hosted deployment** (29 Nov 2026): health check, 401 without a token, HTTP→HTTPS
redirect, CORS limited to the Vercel origin, deep links on Vercel, and a manual walkthrough of every role
(load and unload as technician, live update in a second browser as auditor, dashboard, user create and
remove as admin, shuttle page, phone layout).

## Attribution and pre-existing work

| Source | Used for | Notes |
| --- | --- | --- |
| [Vite `react-ts` template](https://vite.dev) | Initial project scaffold (`tsconfig*`, `eslint.config.js`, `vite.config.ts` skeleton) | Replaced or extended for this project. |
| [React Bits](https://reactbits.dev) by David Haz (MIT + Commons Clause) | `src/components/reactbits/`: `ShapeGrid` (login background), `SplitFlapText` (shuttle board), `SloshGauge` (battery gauge), `Counter` (KPI digits), `SpotlightCard` (panels), `ShinyText` (loading text) | Copied from the React Bits registry (TypeScript + CSS variants). Unmodified except one type-only import fix in `SplitFlapText.tsx` for this project's TypeScript settings. Excluded from ESLint as vendored code. |
| MUI, MUI Icons, TanStack Query, React Router, Recharts | UI components, data fetching, routing, chart | npm dependencies, used through their public APIs. |
| Fontsource (Inter, Space Grotesk, JetBrains Mono) | Typefaces | Self-hosted through npm; SIL Open Font License. |
| Django, Django REST Framework, django-cors-headers, dj-database-url, WhiteNoise, gunicorn | API | npm/pip dependencies; see `requirements.txt` in the API repo. |

Everything else in both repositories was written for this assessment, with AI assistance as described in
[AI_USAGE.md](AI_USAGE.md).

## Known limitations

- The hosted API runs on a free plan that sleeps when idle; the first request after a pause can take about a minute.
- Sample history is generated once, relative to the day the database is seeded. Later days show only real operations.
- Day boundaries for the chart use the server time zone (UTC by default), which can differ from the viewer's local date near midnight.
- Updates use polling every 3 seconds, not push.
- Admin accounts can only be created by the server setup (`seed_demo` / `createsuperuser`), not from the Users screen.
- The animated React Bits elements respect the operating system's reduced-motion setting; the UI has no in-app toggle for it.
