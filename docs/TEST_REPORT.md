# Test report

All results below come from real runs. Nothing is skipped or marked as pending.

## Environment

| Item | Value |
| --- | --- |
| Date | 2026-12-11 |
| OS | macOS (Darwin 27.2.0) |
| Node.js / npm | 25.2.1 / 11.6.2 |
| Test runner | Vitest 4.1.12 |
| HTTP testing | Supertest 7.3.2 |
| Database | SQLite test database `backend/prisma/test.db`, recreated from migrations before every run |

## How to run

```bash
cd backend
npm test
```

## Summary

| Phase | Test files | Tests | Passed | Failed |
| --- | --- | --- | --- | --- |
| Phase 1: API foundation | 2 | 7 | 7 | 0 |

## Phase 1: API foundation (TDD record)

### Red: tests written first

The tests in `tests/app.test.js` and `tests/health.test.js` were written before the implementation and run against a bare Express app (`express()` with no routes or middleware). All 7 failed on their assertions, not on import errors:

```
× returns a JSON 404 for unknown routes
× returns a JSON 400 for a malformed JSON body
× rejects request bodies larger than 100kb with a JSON 413
× allows the configured frontend origin through CORS
× does not advertise the server framework
× reports the API and database as healthy
× responds with 503 and logs the cause when the database is unreachable
Test Files  2 failed (2)
     Tests  7 failed (7)
```

Two of the assertion failures, for example:

```
FAIL  tests/health.test.js > GET /api/health > reports the API and database as healthy
AssertionError: expected 404 to be 200

FAIL  tests/health.test.js > GET /api/health > responds with 503 and logs the cause when the database is unreachable
AssertionError: expected 404 to be 503
```

### Green: implementation

The health route, controller and service, the `notFound` and `errorHandler` middleware, the JSON body limit, CORS and the disabled `X-Powered-By` header were then implemented. Verbose output of the passing run:

```
 RUN  v4.1.12 backend

 ✓ tests/app.test.js > API conventions > returns a JSON 404 for unknown routes 13ms
 ✓ tests/app.test.js > API conventions > returns a JSON 400 for a malformed JSON body 9ms
 ✓ tests/app.test.js > API conventions > rejects request bodies larger than 100kb with a JSON 413 2ms
 ✓ tests/app.test.js > API conventions > allows the configured frontend origin through CORS 41ms
 ✓ tests/app.test.js > API conventions > does not advertise the server framework 1ms
 ✓ tests/health.test.js > GET /api/health > reports the API and database as healthy 49ms
 ✓ tests/health.test.js > GET /api/health > responds with 503 and logs the cause when the database is unreachable 4ms

 Test Files  2 passed (2)
      Tests  7 passed (7)
```

### What each test verifies

| Test | Verifies |
| --- | --- |
| JSON 404 for unknown routes | Unmatched routes return the standard error shape instead of Express's HTML page |
| JSON 400 for malformed JSON | Body-parser errors are converted by the centralized error handler |
| JSON 413 for bodies over 100 kb | The request body size limit is enforced |
| CORS for the configured origin | `Access-Control-Allow-Origin` matches `CLIENT_URL` |
| No `X-Powered-By` header | The server framework is not advertised |
| Healthy API and database | `GET /api/health` runs a real query against the migrated test database |
| 503 when the database is unreachable | Database failures become a 503 with a generic message, and the cause is logged on the server |

## Phase 2: environment verification

These checks were run manually against the running applications on 2026-12-11.

| Check | Result |
| --- | --- |
| `prisma migrate dev --name init` | Created and applied `20261211061856_init` |
| `prisma migrate status` | 1 migration found, "Database schema is up to date!" |
| Tables in `dev.db` | `users`, `events`, `bookings`, `_prisma_migrations` |
| Foreign keys | `bookings.userId` → `users.id` and `bookings.eventId` → `events.id`, both `ON DELETE RESTRICT` |
| Foreign key enforcement through the Prisma client | Inserting a booking with unknown user and event IDs is rejected with `P2003`, and no row is written |
| Seeded data | None (0 users, 0 events, 0 bookings) |
| Backend starts (`npm run dev`) | "Gather API listening on http://localhost:4000 (development)" |
| `GET /api/health` on the running API | `200` with `database: "connected"` |
| Unknown route / malformed JSON on the running API | `404` and `400` JSON responses |
| Port already in use | Exits with "Failed to start the API on port 4000: listen EADDRINUSE" |
| Missing `JWT_SECRET` | Exits with "JWT_SECRET is required. Copy .env.example to .env and set it." |
| `JWT_SECRET` shorter than 32 characters | Exits with "JWT_SECRET must be at least 32 characters long" |
| Missing database file | Health check returns `503`, and no empty database file is created |
| Tests leave development data untouched | `dev.db` still has 0 users after the test run |
| Frontend starts (`npm run dev`) | Vite 8.4.2 ready on http://localhost:5173 |
| All 11 routes load directly by URL | Each shows its expected heading and document title, and the browser console has no errors |
| Frontend → API through the shared Axios client | `200` from `GET /api/health` from origin `http://localhost:5173` (CORS works end to end) |
| Responsive layout | Checked at desktop width and on a 375 × 812 mobile viewport |
| `npm run build` (frontend) | Exit code 0, JS 274.16 kB (86.76 kB gzip), CSS 11.15 kB (3.16 kB gzip) |
| `npm run lint` (frontend, Oxlint) | Exit code 0, no warnings |
| `npm audit` (backend and frontend) | 0 vulnerabilities |
| Fresh clone (no `node_modules`, `.env` or database): `npm ci`, `db:deploy`, `npm test`, frontend `npm ci` and `build` | All succeeded. The Prisma client generated without a `.env`, and 7/7 tests passed |
