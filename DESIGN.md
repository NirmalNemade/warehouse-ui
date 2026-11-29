# Design

## 1. How I read the brief

The warehouse is a fixed 5×5 grid. A1 is only a transfer point, so it never holds stock; the other 24
cells hold at most one pallet each. "Load" means: build the pallet at A1, then the shuttle moves it to a
chosen free cell. "Unload" means: the shuttle brings a cell's pallet back to A1 and it leaves the
warehouse. Both happen instantly. There is no hardware, no animation and no tray-clear step.

The system has to be a real frontend, API and database. The API enforces the role rules; the UI only
reflects them.

## 2. Architecture

```mermaid
flowchart LR
  B[Browser: React + MUI<br/>TanStack Query polls every 3 s] -- "HTTPS JSON<br/>Authorization: Bearer token" --> A[Django REST API]
  A --> D[(SQLite locally<br/>PostgreSQL hosted)]
```

- **UI** (`warehouse-ui`): pages for the map, shuttle, auditor dashboard and users. `src/api/client.ts` is
  the only place that talks to the API. `src/api/queries.ts` holds the data hooks and polling intervals.
  `src/auth/` holds the session and the role helpers.
- **API** (`warehouse-api`): `accounts` (users, tokens, permissions, user admin) and `warehouse`
  (models, the load/unload service, history, seeding). Views stay thin; workflow rules live in
  `warehouse/services.py`.

### Data model

```mermaid
erDiagram
  USER ||--o{ AUTH_TOKEN : has
  LOCATION ||--o{ PALLET : "stores (at most 1 IN_STOCK)"
  PALLET ||--o{ STOCK_MOVEMENT : "LOAD / UNLOAD"
  LOCATION ||--o{ STOCK_MOVEMENT : at
  USER ||--o{ STOCK_MOVEMENT : performed_by
```

| Table | Key fields | Notes |
| --- | --- | --- |
| `User` | username, role (ADMIN/AUDITOR/TECHNICIAN), is_active | Custom Django user. Access is removed with `is_active=false`, never deletion. |
| `AuthToken` | user, key_hash, expires_at | Several per user (one per browser session). Only a SHA-256 hash is stored. |
| `Location` | code, column, row, is_transfer_point | 25 rows created by a migration. |
| `Pallet` | pallet_number, barcode, product_name, quantity, location, status, loaded_at, unloaded_at, loaded_by, unloaded_by | Unloaded pallets are kept (status UNLOADED) for history and inspection. |
| `StockMovement` | type, pallet, location, performed_by, created_at | Append-only audit log. |
| `Shuttle` | identifier, status, battery_percent, last_task | One row, `SHUTTLE-01`. Read-only in the app. |

The rules that matter most are **database constraints**, not just code checks:

- `one_pallet_per_location`: unique `location` where `status = IN_STOCK`.
- Unique `pallet_number` and unique `barcode` among in-stock pallets.
- `quantity >= 1`; `unloaded_at` is set exactly when status is UNLOADED.

## 3. Roles and permissions

| Action | Admin | Technician | Auditor |
| --- | :-: | :-: | :-: |
| View map, pallet details, shuttle | ✓ | ✓ | ✓ |
| Load / unload | ✓ | ✓ | – |
| Auditor dashboard, movement log | ✓ | – | ✓ |
| Create users, reset passwords, set role, remove/restore access | ✓ | – | – |

Enforced in `accounts/permissions.py` on every endpoint. Unauthenticated requests get 401; requests from
the wrong role get 403 with a message. The UI hides controls a role cannot use and shows an access
message if someone opens a restricted address directly.

Decisions:

- Admins assign only **auditor or technician** roles, as the brief describes. Admin accounts come from
  `seed_demo` or `createsuperuser`, and the Users screen cannot change them. This prevents an admin from
  locking out every admin, including themselves.
- **Remove access** deactivates the account and deletes its tokens, so open sessions end at their next
  request. Movements keep pointing at the person. Access can be restored.
- Role changes and password resets also sign the user out everywhere, so a new role takes effect
  immediately.

## 4. Authentication

Login returns a random bearer token. The API stores only its hash, and the token expires after 12 hours
(`AUTH_TOKEN_TTL_HOURS`). I chose bearer tokens over cookies because the hosted UI and API are on
different domains, where third-party cookies and CSRF add complexity for no benefit here.

The UI keeps the token in `sessionStorage`. It survives a reload but not closing the tab, and two tabs can
be signed in as different roles. Any 401 sends the user back to the login screen with a notice. Login is
rate-limited per IP (30/minute by default), and wrong passwords, unknown users and disabled accounts all
get the same message.

## 5. Workflows, validation and failure handling

### Load

1. The technician opens **Load** (or **Load a pallet here** on a free cell) and enters pallet number,
   barcode, product, quantity and destination. The destination list shows free cells only.
2. The API validates and normalises the input:
   - Pallet number: 1–32 characters from `A–Z 0–9 -`.
   - Barcode: 4–64 characters from the same set.
   - Both are trimmed and upper-cased, so `p-1` and `P-1` count as the same pallet.
   - Product name: required; internal spaces are collapsed.
   - Quantity: a whole number from 1 to 100,000.
   - Destination: `A1`–`E5`.
3. In one transaction, the API locks the location row, then rejects the request if:
   - the destination is A1 (400 `transfer_point`);
   - the cell is occupied (409 `location_occupied`, naming the pallet already there);
   - the pallet number or barcode is already in stock (409, saying where).
4. It creates the pallet and a LOAD movement, and records the shuttle's last task.
5. The UI shows a success message, selects the cell and refreshes the map. On failure, the message appears
   in the dialog, field errors appear next to their fields, and the map refreshes anyway, because a
   conflict usually means the screen was stale.

### Unload

The user selects an occupied cell, chooses **Unload pallet** and confirms. The request includes the
`pallet_id` the user was looking at. If another session has since replaced that pallet, the API refuses
with `stale_pallet` instead of unloading a pallet the user never saw. An already-empty cell returns 409
`location_empty`. On success, the pallet becomes UNLOADED with `unloaded_at` set, a movement is recorded
and the cell turns green.

### Concurrency

On PostgreSQL, `SELECT … FOR UPDATE` on the location row serialises competing operations. SQLite
serialises writers itself. If two requests still race past the checks, the partial unique constraint
rejects the second insert, and the API turns that `IntegrityError` into a 409 "changed at the same moment"
message.

### Reuse of identifiers

A pallet number or barcode can be reused after its pallet leaves, because a physical pallet can come back.
Uniqueness applies to pallets currently in the warehouse.

### Live updates

The map polls every 3 seconds, the dashboard and shuttle every 5 seconds, comfortably inside the brief's
5-second requirement for the map. If polling fails, the UI keeps the last known map and shows a "lost
contact" warning.

### Visual design

The UI uses a dark "control room" look. Safety amber marks A1 and primary actions, signal green and red
show stock state (white text on both meets 4.5:1 contrast), and location codes and pallet numbers use a
monospace face.

Six React Bits components add motion: a drifting grid behind the login screen, rolling KPI digits, a
split-flap board for the shuttle, a liquid battery gauge, spotlight panels and a shimmering loading label.
All of them honour `prefers-reduced-motion`. Each animated value also has an exact text equivalent for
screen readers and tests.

### Map accessibility

Every cell has a text label (FREE / OCCUPIED / TRANSFER), an icon and an `aria-label`, so colour is never
the only signal. A1 has a dashed amber border with hatching. Cells are keyboard-focusable buttons. On
phones, the details open in a bottom sheet; on desktop, they appear in a side panel.

## 6. The occupancy chart (auditor dashboard)

**Definition:** each day's value is the number of storage locations occupied **at the end of that day**
(23:59:59.999999 in the server time zone, `WAREHOUSE_TIME_ZONE`, UTC by default). Free = 24 − occupied.
The last bar is **today, as of now**, so it always equals the live map. The dashboard also shows the values
as a table under the chart.

**How it is computed:** a pallet occupies its location during `[loaded_at, unloaded_at)`. For each day,
the API counts pallets with `loaded_at ≤ end of day` and either no `unloaded_at` or `unloaded_at > end of
day` (`warehouse/history.py`). There is no separate snapshot table, so history cannot drift from the
stock records.

**Sample history and how it relates to current state:**
- `seed_demo` writes sample history as ordinary Pallet and StockMovement rows across the 9 days before the
  seed date. A fixed random seed makes the pattern the same on every fresh database.
- End-of-day occupancy targets are 5, 9, 12, 10, 14, 17, 15, 13, 16. Nothing is seeded for the seed day
  itself.
- The current map is therefore the end state of that sample history (16 occupied).
- Every real load and unload after that extends the same records, so the chart and the map always agree.
- History is seeded only into a warehouse with no pallets, so rerunning the seed never rewrites history.

## 7. Seeding and evaluation setup

- `migrate` creates the floor layout and the shuttle, which are structural.
- `seed_demo` is idempotent:
  - It creates or updates the three demo accounts from the `EVAL_*` variables, matched by username. It
    resets their role, active flag and password to match, and never touches other users.
  - It adds sample history only when there are no pallets.
- `reset_demo_stock --confirm-database <NAME>` is the only destructive command. It is separate and refuses
  to run unless you repeat the exact configured database name.

## 8. Trade-offs

- **Polling instead of WebSockets.** Simpler, works on free hosting, and meets the 5-second target. The
  cost is a request every 3 seconds per open map.
- **One map endpoint returns all 25 cells.** Small enough that a single poll is simpler than per-cell
  queries.
- **History is derived, not snapshotted.** Always consistent, but each chart request runs 7 count queries.
  That is trivial at this scale.
- **Hand-written API views instead of DRF viewsets.** The endpoints are workflow actions (load, unload)
  rather than CRUD, so explicit views read more clearly.
- **Token in sessionStorage.** Readable by scripts on the page if an XSS bug existed. Acceptable here,
  with short-lived, revocable tokens and no user-generated HTML.

## 9. Deferred work

- Editing pallet contents, moving pallets between storage cells, and shuttle status editing (not requested).
- Pagination and CSV export for the movement log.
- Push updates (WebSockets or SSE) instead of polling.
- A Playwright project at phone size; UI tests for password reset and role change.
- Per-user login lockout (there is only per-IP throttling).
