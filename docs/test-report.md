# Test report

All results below come from real runs. Nothing is skipped or marked as pending.

This report has two parts:

- **[Final run for submission](#final-run-for-submission)**: the latest results of every check, and the business rules that matter most, each matched to the test that covers it.
- **Phase records (Environment onwards)**: the red-green history and the manual browser checks from each phase, kept as they were recorded. The testing approach itself is in [testing-strategy.md](testing-strategy.md).

## Final run for submission

Run again on 2026-12-12 on macOS, Node.js 25.2.1, after the motion and smooth-scrolling work of Prompt 20 ([Phase 20](#phase-20-motion-and-smooth-scrolling)), at commit `cefd0b6`. The backend rows are from the run just before that commit series; the backend code has not changed since `cfeebe8`. The local API health row and the fresh-copy rows are from the Prompt 16 run (commit `0da04e4` plus the Prompt 16 changes); the booking-workflow row is from the run at commit `3776ef8`, and the Gather Match row from [Phase 14](#phase-14-gather-match). The live-site rows are from [Phase 18](#phase-18-production-deployment).

| Check | Command | Result |
| --- | --- | --- |
| Backend tests | `cd backend && npm test` | **297 passed, 0 failed, 0 skipped** (20 files), nothing on stderr |
| Backend coverage | `cd backend && npm run test:coverage` | 297 passed (13.98 s). Statements **96.81 %**, branches **94.01 %**, functions **97.91 %**, lines **97.07 %** |
| Backend lint | `cd backend && npm run lint -- --deny-warnings` | Oxlint, no findings, exit code 0 |
| Migrations | `cd backend && npm run db:status` | 3 migrations found, "Database schema is up to date!" |
| Schema matches migrations | `npx prisma validate`, then `npx prisma migrate diff --from-migrations prisma/migrations --to-schema prisma/schema.prisma --exit-code` | Schema valid. "No difference detected.", exit code 0 |
| Frontend logic tests | `cd frontend && npm run test:unit` | **165 passed, 0 failed, 0 skipped** (13 files, 51 suites) |
| Frontend component tests | `cd frontend && npm run test:components` | **45 passed, 0 failed, 0 skipped** (6 files); no React warnings, nothing on stderr |
| Frontend lint | `cd frontend && npm run lint -- --deny-warnings` | Oxlint, no findings, exit code 0 |
| Frontend build | `cd frontend && npm run build` | Exit code 0, no warnings. JS 494.66 kB (154.19 kB gzip), CSS 60.07 kB (11.40 kB gzip); before Prompt 20: JS 486.15 kB (151.18 kB gzip), CSS 49.92 kB (9.64 kB gzip) |
| Dependencies | `npm audit` in `backend/` and `frontend/` | 0 vulnerabilities in each |
| API health | `curl http://localhost:4000/api/health` | `200`, `"status":"ok","database":"connected"` |
| CI steps from a fresh copy | The 8 steps of `.github/workflows/ci.yml`, on Node.js 24.12.0 and 25.2.1 | All 16 runs exit code 0 ([Phase 16](#phase-16-final-improvements)) |
| Setup from a fresh copy | The README's installation steps, with a new database | Every step worked ([Phase 16](#phase-16-final-improvements)) |
| Booking workflow against the running API | A throwaway customer, created and deleted by a script (at commit `3776ef8`) | 13 of 13 checks passed (below) |
| Gather Match against the running API | Two throwaway customers, created and deleted by a script | 35 of 35 checks passed, including booking and cancelling a recommended event ([Phase 14](#phase-14-gather-match)) |
| API on a throwaway Turso database | A local API on Turso, every feature, by a script | 47 of 47 after the `cfeebe8` fix (43 of 47 before it) ([Phase 18](#phase-18-production-deployment)) |
| Live site without an account | 32 `curl` checks of the deployed site and API | 31 passed; the one failure was the script's search term, and the corrected search passed ([Phase 18](#phase-18-production-deployment)) |
| Live site with accounts | Customer and admin flows in the browser, concurrent booking, restart, layout | Every planned check passed ([Phase 18](#phase-18-production-deployment)) |
| Live motion and scrolling | 48 headless page loads (3 sizes, with and without reduced motion), Log in and Sign up, and signed-in checks in the browser pane, after `cefd0b6` | No sideways scrolling, no console errors, layout shift 0 on every load; scroll restoration, page fade, reveals, ticks and count-up as designed ([Phase 20](#phase-20-motion-and-smooth-scrolling)). Booking, cancelling and saving preferences also passed live, with the author's approval |

**Known failures:** none. **Skipped tests:** none.

### Booking workflow against the running API

A Node script used the running development API and database, the way the frontend does: the session cookie, plus the `Origin` header the API requires for cookie requests that change data. It registered a throwaway customer with a random password that was never printed. At the end it deleted the account and its booking, and checked that the database was back to 1 user, 19 events, 0 bookings, with every seat available.

| Step | Result |
| --- | --- |
| Register with `"role": "ADMIN"` in the body | 201; the account is a `USER` |
| Session cookie set on registration | Yes (the `HttpOnly` flag itself is checked by `tests/session.test.js`) |
| Book without signing in | 401 |
| Book 0 tickets | 400 |
| Book 11 tickets | 400 `Validation failed` |
| Book 2 tickets | 201, `CONFIRMED` |
| Seats after booking | 80 → 78 |
| My bookings | Lists the 1 booking |
| Customer calls `POST /api/events` | 403 |
| Cancel the booking | 200, `CANCELLED` |
| Seats after cancelling | 78 → 80 |
| Cancel again | 409 |
| Read the booking straight from SQLite | `CANCELLED`, quantity 2 |

### Key business rules and the tests that cover them

All tests below are in `backend/tests/` and ran in the final run above. They go through the real Express app with Supertest and a real SQLite test database (`test.db`), so they are integration tests, not mocks.

| Rule | Test file | Test |
| --- | --- | --- |
| Duplicate event codes | `events.test.js` | "rejects a duplicate event code"; "treats event codes as unique whatever their case, and keeps the first event"; "refuses another event's code and leaves both events unchanged" |
| | `persistence.test.js` | "refuses a second event with the same code" (the database's unique index, without the API) |
| Invalid ticket quantities | `bookings.test.js` | "accepts between 1 and 10 whole tickets per booking" (0, -1, 1.5, 11, "two" and a missing quantity are all 400); "rejects a quantity of … and books nothing" (one case each for 0, -2, 1.5, 11 and "2", checking the exact message) |
| Insufficient seats | `bookings.test.js` | "rejects more tickets than there are seats available"; "rejects bookings for a sold-out event"; "lets a customer book exactly the seats that are left, then reports the event sold out" |
| Booking past events | `bookings.test.js` | "rejects bookings for events that have already taken place" |
| | `events.test.js` | "never returns past events" (search), and the start-time boundary tests from Phase 10 |
| Concurrent bookings | `bookings.test.js` | "never oversells when many people book the last seats at once"; "lets only one of two 4-ticket bookings through when 5 seats are left"; "keeps every seat accounted for when bookings and a cancellation arrive together" |
| Unauthorised admin access | `authorization.test.js` | "forbids a customer from admin endpoints and changes nothing"; "reads the role from the database, so a demoted admin loses access at once" |
| | `events.test.js` | "refuses customers on every admin endpoint and changes nothing", plus a "forbids regular users" test for create, update, delete and add-seats |
| | `auth.test.js` | "never lets a public registration choose the ADMIN role" |
| Booking ownership | `bookings.test.js` | "stores a CONFIRMED booking for the signed-in user, whatever userId the request sends"; "returns only the signed-in user's bookings, newest first, with event details"; "does not let a user cancel someone else's booking, or learn that it exists"; "answers 404 for another user's already-cancelled booking too" |
| Cancellation after the event starts | `bookings.test.js` | "refuses to cancel bookings for events that have already taken place"; "keeps a booking confirmed when its event has already started" |
| Duplicate cancellation | `bookings.test.js` | "refuses to cancel the same booking twice and restores seats only once"; "restores seats only once when the same cancellation arrives twice at once"; "restores the seats once when five cancellations of one booking arrive together"; "does not restore the seats twice when the booking was cancelled after it was read" |
| Seat restoration | `bookings.test.js` | "cancels a booking and restores its seats"; "restores exactly the cancelled booking's seats and leaves other bookings untouched"; "reports the event's restored availability in the cancellation response"; "rolls the whole cancellation back" (when restoring the seats fails) |
| Rollback on failure | `bookings.test.js` | "gives the seats back if saving the booking fails" |
| Database persistence | `persistence.test.js` | "keeps a user, event and booking made through the API, with their links, for a new process" (read back by a separate Node process); "will not delete a user or an event that still has bookings"; "will not store a booking for a user or an event that does not exist" |
| Price history | `bookings.test.js` | "keeps the original price, quantity and booking time after a price change and a cancellation" |
| Database errors no service handled | `errorHandler.test.js` | "answers 409 for a unique constraint violation (P2002)"; "answers 404 when the record to change no longer exists (P2025)"; "answers 503 when the database is busy or out of reach, and logs the cause"; "never sends the raw database message to the client" |
| Graceful shutdown | `shutdown.test.js` | "stops accepting connections, disconnects the database, then exits with 0"; "forces the exit with 1 once the timeout passes"; "exits at once with 1 on a second signal (e.g. Ctrl+C pressed twice)" |
| Example secrets refused | `env.test.js` | "refuses to start with the example JWT_SECRET from .env.example" |
| | `createAdmin.test.js` | "refuses the example password from .env.example and creates nothing" |

### Remaining limitations of the tests

- **Concurrency runs on SQLite only.** SQLite serialises writes, so the concurrency tests show the conditional updates are correct under that model. They do not prove behaviour on a database with row-level locking (PostgreSQL, MySQL), which the project does not use.
- **Few automated UI tests.** The frontend's 165 logic tests cover its pure logic: filters, sorting, form validation, redirects, page metadata, `robots.txt`, image sizes, the Gather Match preference form model and sections, and the motion timing and scroll rules. Its 45 component tests render the event page's booking flow, the Gather Match preferences form, the three route guards, the dialog's closing animation, scroll restoration and scroll reveals in jsdom, with the API services mocked. jsdom does no layout or animation, so how the motion looks was checked in a browser ([Phase 20](#phase-20-motion-and-smooth-scrolling)). Other pages and the full flows were checked by hand in a browser against the running API, in each phase below and in [ui-ux-audit.md](ui-ux-audit.md). There are no end-to-end browser tests.
- **jsdom is not a browser.** It does no layout and has no `<dialog>` modal behaviour or `ResizeObserver`; `frontend/vitest.setup.js` adds small stand-ins for the last two. Focus trapping, the dialog backdrop and responsive layout are only checked by hand.
- **Coverage is for the backend only.** The frontend test runner (`node --test`) is not set up to measure coverage.
- **Some red runs are recorded only in this document and the AI conversation history**, not as separate commits. Each commit contains a feature's tests together with its implementation ([tdd-evidence.md](tdd-evidence.md#what-the-repository-can-and-cannot-prove)).

## Environment

| Item | Value |
| --- | --- |
| Date | 2026-12-12 |
| OS | macOS (Darwin 27.2.0) |
| Node.js / npm | 25.2.1 / 11.6.2 (CI steps also on 24.12.0 / 11.6.2) |
| Test runner | Vitest 4.1.12 (backend and frontend components); Node's built-in `node:test` (frontend logic) |
| HTTP testing | Supertest 7.3.2 |
| Component testing | jsdom 29.1.1, @testing-library/react 16.3.3, @testing-library/dom 10.4.2 |
| Coverage | @vitest/coverage-v8 4.1.12 (backend only) |
| Database | SQLite test database `backend/prisma/test.db`, recreated from migrations before every run and deleted after it. The run stops if any other database is configured |

## How to run

```bash
cd backend
npm test                # API: Vitest + Supertest
npm run test:coverage   # the same run with line, branch and function coverage

cd frontend
npm test                  # both suites below
npm run test:unit         # logic: Explore, My bookings and admin logic, registration rules, cancellation rule, post-login redirect, page metadata, robots.txt, image sizes, Gather Match form model (node:test)
npm run test:components   # components: booking flow, preferences form, route guards (Vitest + jsdom)
```

## Summary

The backend table below is from the Prompt 16 run: **18 test files, 285 tests, 285 passed, 0 failed, 0 skipped** (2026-12-12, 12.49 s). Prompt 18 added `tests/databaseConnection.test.js` (6), `tests/prismaErrors.test.js` (4) and 2 tests in `tests/env.test.js`, so the latest run has **20 files and 297 tests**, all passing ([Final run for submission](#final-run-for-submission), [Phase 18](#phase-18-production-deployment)).

| Test file | Feature | Tests | Passed | Failed |
| --- | --- | --- | --- | --- |
| `tests/app.test.js` | API conventions | 5 | 5 | 0 |
| `tests/health.test.js` | Health endpoint | 2 | 2 | 0 |
| `tests/auth.test.js` | Registration (including the 72-byte password limit), login, current user, logging | 20 | 20 | 0 |
| `tests/authorization.test.js` | Token validation, customer vs admin access, token claims | 12 | 12 | 0 |
| `tests/session.test.js` | Session cookie, logout, cross-site request protection, CORS credentials | 18 | 18 | 0 |
| `tests/sessionCookie.test.js` | Cookie options and cookie parsing | 7 | 7 | 0 |
| `tests/events.test.js` | Event listing, search, cities, admin access, create, update, delete and add-seats rules, start-time boundary, events deleted mid-request | 60 | 60 | 0 |
| `tests/bookings.test.js` | Booking, stored records, quantity rules, booking history, ownership, cancellation, seat restoration, rollback, concurrency | 36 | 36 | 0 |
| `tests/createAdmin.test.js` | The `db:create-admin` script, run as a separate process, including refusing the example password | 4 | 4 | 0 |
| `tests/env.test.js` | Environment configuration loaded in a separate process: the example `JWT_SECRET` is refused | 2 | 2 | 0 |
| `tests/errorHandler.test.js` | Central error handler: database errors no service handled (409, 404, 503 or 500), never leaking Prisma's message | 10 | 10 | 0 |
| `tests/shutdown.test.js` | Graceful shutdown: clean exit, waiting for requests in flight, the time limit, a failed disconnect, a second signal | 6 | 6 | 0 |
| `tests/persistence.test.js` | Data read back by a separate process, database constraints | 5 | 5 | 0 |
| `tests/testDatabase.test.js` | The guard that keeps tests on `test.db` | 5 | 5 | 0 |
| `tests/sitemap.test.js` | `GET /api/sitemap.xml`: public pages and upcoming events only, XML escaping, caching | 7 | 7 | 0 |
| `tests/gatherMatch.test.js` | Gather Match engine: config validation (weights, tiers, section sizes, limit), each score component, upcoming tiers, exclusions, ranking and tie-breaks, strict budget, incomplete profiles, sections | 36 | 36 | 0 |
| `tests/preferences.test.js` | `GET`, `PUT` and `DELETE /api/users/me/preferences`: sign-in, origin check, validation, persistence, ownership, reset | 36 | 36 | 0 |
| `tests/recommendations.test.js` | `GET /api/events/recommendations` on stored events and preferences; existing event routes and booking still work | 14 | 14 | 0 |
| **Total** | | **285** | **285** | **0** |

Frontend logic: **13 test files, 165 tests, 165 passed, 0 failed** (Node's built-in test runner): `frontend/src/pages/authValidation.test.js` (4, the registration password rules), `frontend/src/utils/exploreFilters.test.js` (26, the Explore page's filter and sort logic), `frontend/src/utils/authRedirect.test.js` (10, where to go after logging in or registering), `frontend/src/utils/bookingFilters.test.js` (17, My bookings filters, counts and sorting), `frontend/src/components/bookings/bookingRules.test.js` (3, when the Cancel button shows), `frontend/src/utils/adminEvents.test.js` (21, the admin events list and overview figures) `frontend/src/components/admin/eventFormModel.test.js` (17, the admin event form and add-seats validation), `frontend/src/utils/format.test.js` (2, times that do not break across lines), `frontend/src/utils/seo.test.js` (13, page titles, descriptions and structured data built only from real event fields), `frontend/src/utils/robots.test.js` (5, robots.txt), `frontend/src/utils/images.test.js` (3, responsive image candidates) `frontend/src/utils/gatherMatch.test.js` (26, the Gather Match preference form, its validation and the recommendation sections) and `frontend/src/utils/motion.test.js` (18, reduced-motion detection, reveal stagger order, what to do with the scroll position after each navigation, count-up easing).

Frontend components: **6 test files, 45 tests, 45 passed, 0 failed** (Vitest with jsdom and React Testing Library, API services mocked): `frontend/src/pages/EventDetailsPage.test.jsx` (6, the booking flow), `frontend/src/components/match/PreferencesForm.test.jsx` (9, managing Gather Match preferences) `frontend/src/components/routing/routeGuards.test.jsx` (12, `ProtectedRoute`, `AdminRoute` and `GuestRoute`), `frontend/src/components/layout/ScrollManager.test.jsx` (9, scroll position on new pages, Back, reload and `#section` links), `frontend/src/components/ui/Dialog.test.jsx` (4, the closing animation) and `frontend/src/components/ui/Reveal.test.jsx` (5, scroll reveals and the admin count-up's exact figure for screen readers). The first three were written after the components ([Phase 16](#phase-16-final-improvements)); the last three were written first ([Phase 20](#phase-20-motion-and-smooth-scrolling)).

The rest of the frontend was checked with Oxlint, a production build and manual checks in a browser against the running API. Those results are in [Phase 4](#phase-4-frontend-verification), [Phase 5](#phase-5-homepage-and-event-discovery-verification), [Phase 6](#phase-6-explore-events-page), [Phase 7](#phase-7-authentication-and-sessions), [Phase 8](#phase-8-booking-management) [Phase 9](#phase-9-admin-dashboard-and-event-management), [Phase 10](#phase-10-tdd-verification-and-backend-quality-audit), [Phase 11](#phase-11-uiux-responsiveness-seo-and-performance), [Phase 14](#phase-14-gather-match) and [Phase 16](#phase-16-final-improvements).

### Red-green history

Each backend feature followed Red-Green-Refactor. The failing tests were written and run before the implementation existed. Tests that passed on their first run are not in this table; each phase lists them separately.

| Step | Full-suite result |
| --- | --- |
| Phase 1 red | 7 failed |
| Phase 1 green | 7 passed |
| Auth red | 14 failed (auth file) |
| Auth green | 21 passed |
| Events red | 27 failed, 1 passed (events file) |
| Events green | 49 passed |
| Bookings red | 15 failed, 1 passed (bookings file), then 16 failed after tightening one test |
| Bookings green | 65 passed |
| Explore logic red (frontend) | 20 failed, plus 1 suite of 6 tests that failed during setup |
| Explore logic green (frontend) | 26 passed |
| Auth sessions red | 17 failed, 83 passed, plus 1 file (7 tests) that could not load its module |
| Auth sessions green | 107 passed |
| Post-login redirect red (frontend) | 8 failed |
| Post-login redirect green (frontend) | 34 passed (whole frontend suite) |
| Booking management red | 4 failed, 112 passed (bookings file) |
| Booking management green | 116 passed |
| My bookings logic red (frontend) | 1 file could not load its module, 1 failed, 36 passed |
| My bookings logic green (frontend) | 54 passed (whole frontend suite) |
| Admin event rules red | 1 failed, 139 passed (events file) |
| Admin event rules green | 140 passed |
| Admin list and form logic red (frontend) | 1 file could not load its module, 1 missing export, 54 passed; then 10 failed, 6 passed (form model file) |
| Admin list and form logic green (frontend) | 91 passed (whole frontend suite) |
| Empty event code message red (frontend) | 1 failed, 16 passed (form model file) |
| Empty event code message green (frontend) | 92 passed (whole frontend suite) |
| Password byte limit red (API) | 1 failed (auth file, filtered) |
| Password byte limit green (API) | 20 passed (auth file) |
| Admin script byte limit red | 1 failed, 2 passed (admin script file) |
| Admin script byte limit green | 3 passed |
| Password byte limit red (frontend) | 1 failed, 3 passed (new file) |
| Password byte limit green (frontend) | 4 passed |
| Search wildcards red | 1 failed, 12 passed (search tests) |
| Search wildcards green | 57 passed (events file) |
| Start-time boundary red | 1 failed (filtered) |
| Start-time boundary green | 150 passed |
| Test database guard red | 5 failed (new file) |
| Test database guard green | 166 passed |
| Event deleted mid-request red | 2 failed, 1 passed (filtered) |
| Event deleted mid-request green | 173 passed |
| Time format and page metadata red (frontend) | 3 failed; the metadata test file could not load its module |
| Time format and page metadata green (frontend) | 15 passed |
| Sitemap red | Test file could not load its module; then 3 failed, 4 passed (sitemap file) |
| Sitemap green | 7 passed (sitemap file); 180 passed (full suite) |
| robots.txt red (frontend) | Test file could not load its module |
| robots.txt green (frontend) | 5 passed |
| Responsive images red (frontend) | 1 failed (missing export) |
| Responsive images green (frontend) | 2 passed |
| 800 w image candidate red (frontend) | 1 failed, 2 passed (images file) |
| 800 w image candidate green (frontend) | 3 passed; 119 passed (whole frontend suite) |
| Gather Match red | Engine test file could not load its module; 46 failed, 2 passed (the 48 API tests) |
| Gather Match green | 79 passed (the 3 new files); 259 passed (full suite) |
| Gather Match logic red (frontend) | 1 failed, 120 passed; the Gather Match test file could not load its module |
| Gather Match logic green (frontend) | 148 passed (whole frontend suite) |
| Final improvements red (3 backend files) | 11 failed, 35 passed: Gather Match configuration 4 failed; database error handling 7 failed, 3 passed; the shutdown test file could not load its module |
| Final improvements green | 52 passed (the 3 files); 282 passed (full suite) |
| Example secrets red | 2 failed, 4 passed (environment and admin script files) |
| Example secrets green | 6 passed (the 2 files); 285 passed (full suite) |
| Motion logic red (frontend) | The motion test file could not load its module: 1 failed |
| Motion logic green (frontend) | 16 passed (motion file); 18 after two more rules ([Phase 20](#phase-20-motion-and-smooth-scrolling)) |
| Motion components red (frontend) | 3 files failed: ScrollManager and Reveal could not load their modules; Dialog 2 failed, 2 passed |
| Motion components green (frontend) | 45 passed (whole component suite) |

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

## Phase 3: authentication, events and bookings (TDD record)

### Authentication

**Red.** `tests/auth.test.js` (14 tests) was written while no `/api/auth` routes existed. All 14 failed on their assertions. Most failures were `AssertionError: expected 404 to be 201` (or 200, 400, 401, 409), and the bcrypt-hash test failed with `TypeError: Cannot read properties of null (reading 'passwordHash')` because no user had been stored.

```
× creates a USER account and returns a token without exposing the password
× stores a bcrypt hash instead of the plain password
× normalises the email address to lower case
× never lets a public registration choose the ADMIN role
× rejects a second account with the same email
× returns field-level validation errors for invalid input
× returns the user and a token for valid credentials
× rejects a wrong password with 401
× gives an unknown email the same response as a wrong password
× requires an email and password
× returns the signed-in user
× requires a token
× rejects an invalid token
× rejects the token of a user who no longer exists
```

**Green.** After the Zod validators, `validate` middleware, auth service (bcrypt, JWT), `authenticate`/`authorize` middleware and routes were added, the suite ran `Test Files 3 passed (3)`, `Tests 21 passed (21)`.

### Events

**Red.** `tests/events.test.js` (28 tests) was run before any event route existed: `Tests 27 failed | 1 passed (28)`. Typical failures were `expected 404 to be 201`, `expected 404 to be 401` and `expected undefined to deeply equal []`.

The one test that passed was **"does not change seat counts (use add-seats instead)"**. It sends a `PUT` and then checks that the stored seat counts did not change. With no route, the `PUT` returned 404 and nothing changed, so the assertion held trivially. It is a guard test that protects behaviour rather than driving it. After the implementation it passes for the right reason: the update schema has no seat fields, so they are stripped.

**Green.** After the event validators, service and routes were added: `Tests 49 passed (49)`.

### Bookings

**Red.** `tests/bookings.test.js` (16 tests) was run before the booking routes existed: `Tests 15 failed | 1 passed (16)`. The test that passed was **"responds 404 for an unknown event"**: with no route, Express's own 404 satisfied `status === 404`. The test was tightened to also assert the message `Event not found`, and the re-run gave `Tests 16 failed (16)`.

**Green.** After the booking service (interactive transactions with conditional updates), controller and routes were added: `Test Files 5 passed (5)`, `Tests 65 passed (65)`.

### What the feature tests verify

| Area | Behaviour covered |
| --- | --- |
| Registration | Creates a `USER`, returns a token, never returns the password, stores a bcrypt hash, lower-cases the email, ignores a `role: "ADMIN"` field, rejects a duplicate email (409), returns field-level validation errors (400) |
| Login | Valid credentials return a token. A wrong password and an unknown email get the same 401 response. Missing fields give 400 |
| Current user | Returns the user for a valid token. 401 for a missing token, an invalid token and the token of a deleted user |
| Listing | Upcoming events soonest first, past events hidden unless `includePast=true` |
| Search | Text search (case-insensitive), category, city, date range, price range in paise, combined filters, past events never returned, 400 for an unknown category or an inverted date range |
| Cities | Distinct cities with upcoming events, alphabetical |
| Event by id | Returns the event, 404 for an unknown id |
| Admin create | Creates with every seat available, 401 without a token, 403 for a `USER`, 409 for a duplicate code, 400 for invalid details |
| Admin update | Updates details, never changes seat counts, 409 for another event's code, 403 for a `USER`, 404 for an unknown event |
| Admin delete | Deletes an event without bookings. Refuses (409) when bookings exist, and the booking survives. 403 for a `USER` |
| Add seats | Increments total and available seats together, 400 for a non-positive or fractional number, 403 for a `USER`, 404 for an unknown event |
| Booking | Reserves seats and stores unit and total prices. 401 without a token. 409 when too few seats remain or the event is sold out. 400 for a past event. Accepts only 1–10 whole tickets. 404 (with `Event not found`) for an unknown event |
| Concurrency (booking) | 8 users book 1 ticket each for an event with 5 seats, all at once. Exactly 5 succeed (201) and 3 get 409. 0 seats remain and exactly 5 bookings exist |
| Booking history | Only the signed-in user's bookings, newest first, with event details. 401 without a token |
| Cancellation | Cancels and restores seats. A second cancellation gets 409 and does not restore seats again. Another user's booking got 403 at this stage; Phase 8 changed it to 404 so the response no longer reveals that the booking exists. A past event's booking gets 400. 404 for an unknown booking, 401 without a token |
| Concurrency (cancellation) | Two simultaneous cancellations of one 5-ticket booking: one 200 and one 409, and the event ends with exactly its 20 seats |

## Phase 4: frontend verification

The frontend was checked on 2026-12-11 against the running API, with the opt-in demo data loaded (`npm run db:seed:demo`, 19 events whose codes start with `DEMO-`). These are manual checks in the browser, not automated tests.

### Build and static checks

| Check | Result |
| --- | --- |
| `npm run lint` (Oxlint) | Exit code 0, no warnings or errors |
| `npm run build` | Exit code 0. JS 437.92 kB (136.79 kB gzip), CSS 39.99 kB (8.16 kB gzip) |
| `npm audit` (backend and frontend) | 0 vulnerabilities |
| Backend `npm test` after all frontend work | 65/65 passed |

### Flows checked in the browser

| Flow | Result |
| --- | --- |
| Homepage | Featured carousel auto-advances. Category tiles show live counts. The popular rail and the "All events" chips load from the API (the Comedy chip showed 3 events, matching the API) |
| Explore: search | Typing "mumbai" updated the URL to `?q=mumbai` and showed 6 events, with no lost keystrokes |
| Explore: filters | ₹500–₹1,500 in the filter dialog showed "Show 4 events" and a filter count of 1, matching the API's result for the same filter |
| Event details: signed out | "Log in to book" redirects to `/login` |
| Login validation | An empty submit shows required-field errors. A wrong password shows "Invalid email or password" from the API |
| Registration | Mismatched passwords show "Passwords do not match". A valid registration shows a welcome toast and returns to the event |
| Booking | Booking 2 tickets showed a total of ₹1,798, a confirmation dialog with the real booking ID, and availability dropping from 300 to 298 |
| My bookings | The booking card and the details dialog showed the stored values |
| Cancellation | The status changed to Cancelled, a toast confirmed it, and the API showed 300/300 seats again |
| Admin access as a `USER` | `/admin` shows a "no access" page, and the API answers `POST /events` with 403 |
| Admin dashboard | After promotion with `npm run db:create-admin`, the dashboard loaded live statistics |
| Admin create event | An empty submit shows every field error and focuses the first. A valid submit suggested a code from the name, previewed the image, and stored ₹450.50 as 45050 paise, 19:30 IST as 14:00 UTC and 40 seats |
| Admin add seats | Adding 10 seats changed 40/40 to 50/50, with a toast |
| Admin edit event | Saving with no changes shows a notice and sends no request. A name edit sent a `PUT` body containing only `name` (checked by inspecting the request). A price edit saved ₹525 |
| Admin duplicate code | Shows "An event with this code already exists" |
| Admin delete | An event with a booking shows "This event has bookings and cannot be deleted" (409). An event without bookings was deleted, and an API search for it then returned 0 results |
| Responsive layout | 14 routes at 375 px and 768 px wide (28 checks): no horizontal overflow and no broken images. Mobile screens (homepage, event details with the mobile booking bar, filter sheet) were also checked visually |
| Browser console | No errors on a fresh load |

Two layout bugs were found by these checks and fixed: the admin events table widened the whole page to 961 px on a 375 px screen, and the profile page overflowed by 11 px with a long email address.

### Clean-up after the checks

The throwaway accounts, bookings and events created during these checks were deleted afterwards. Development data was left as 1 admin account, the 19 demo events and 0 bookings.

## Phase 5: homepage and event discovery verification

The homepage, search dialog and city picker were checked on 2026-12-11 against the running API with the same demo data. At the time the API returned 18 upcoming events in 4 cities, 4 of them featured, and 0 bookings. These are manual checks in the browser, not automated tests. No backend code changed in this phase.

### Build and static checks

| Check | Result |
| --- | --- |
| `npm run lint` (Oxlint) | Exit code 0, no warnings or errors |
| `npm run build` | Exit code 0. JS 455.49 kB (140.91 kB gzip), CSS 42.03 kB (8.49 kB gzip) |
| Backend `npm test` after the frontend changes | 65/65 passed (4.40 s) |

### Flows checked in the browser

| Flow | Result |
| --- | --- |
| Search: live results | Typing "mumbai" showed 6 results while typing. ↓ then Enter opened the highlighted event's details page |
| Search: shortcuts and focus | `/` and Ctrl/⌘ + K open the dialog with the input focused. Esc closes it and returns focus to the search button |
| Search: full results | "comedy" then Enter (nothing highlighted) opened `/events?q=comedy` with 3 events, matching the API |
| Search: city scope | With New Delhi selected, "neon" showed the empty state. "Search all cities" cleared the city, kept focus in the input, and found the Mumbai event |
| City picker | Opens on the current city. Arrow keys and Enter picked Bengaluru, focus returned to the button, and the homepage switched to Bengaluru events |
| Category tiles | Counts matched the API (Music 3, Comedy 3, Sports 3, Food & Lifestyle 3, Workshops 2, Technology 2, Art & Culture 2). The Comedy tile opened `/events?category=Comedy` with 3 events |
| City tiles | Mumbai 6, Bengaluru 5, Ahmedabad 4, New Delhi 3, matching the API. The Bengaluru tile selected the city and opened Explore with 5 events. The homepage then showed "Upcoming in Bengaluru · 5 events" and marked the tile as selected |
| Popular / featured rail | With 0 bookings, the rail is titled "Featured events" and shows the 4 featured events. It is not called "Popular" without booking data |
| Featured carousel | Previous and next change the slide. "View event details" opens the event |
| Navigation | Home, Explore events and My bookings tabs, every "View all" link and the footer links go to the right routes |
| Responsive layout | Homepage at 1440, 1024, 768, 390 and 360 px: no horizontal overflow and no broken images. Header, carousel, rails, city tiles, footer, the full-screen search dialog and the city popover were also checked visually at 390 and 360 px |
| Browser console | No errors on a fresh load |

These checks found and fixed six problems:

- The search dialog stretched to its full maximum height on desktop.
- Focus fell back to the page after "Search all cities".
- The city tiles' category line was cut off at 1440 px.
- The city tiles stacked in one tall column on phones.
- The carousel dots and "View all" links were too small to tap.
- The city name in the header was cut off at 360 px.

## Phase 6: Explore events page

Checked on 2026-12-11 against the running API with the same demo data: 18 upcoming events in 4 cities, 4 of them featured, and 0 bookings. No backend code changed in this phase.

### Explore filter logic (TDD record)

The URL parsing, API parameters, sorting, labels and draft validation live in `frontend/src/utils/exploreFilters.js`. They were written test-first, with Node's built-in test runner, so no dependency was added.

1. **Tests first.** `exploreFilters.test.js` was written with 26 tests in 6 suites. The first run failed because the module did not exist (`ERR_MODULE_NOT_FOUND`).
2. **Red.** A stub module was added that exports every function but throws "Not implemented". **20 tests failed.** The `toSearchParams` suite (6 tests) also failed, during setup, because its setup calls `readExploreState`.
3. **Green.** After the implementation, **26 passed, 0 failed.**

What the tests verify:

| Area | Checks |
| --- | --- |
| Reading the URL | Defaults; valid values kept; search text trimmed and limited to 100 characters. An unknown category, preset, date, price, sort or page is dropped. Custom dates win over a preset. An end date before the start date and a maximum below the minimum are dropped. Prices are normalised |
| API parameters | Only the 7 parameters the API supports are sent, and nothing when no filter is set. Rupees become paise. A single day becomes that whole local day. A preset becomes a range from now |
| Sorting | Recommended (featured first, then soonest), date, price ascending and descending with ties broken by date. The input list is not changed |
| Labels and drafts | Date and price chip labels. Converting dates between the URL and the filter panel. Draft validation (whole rupees, minimum ≤ maximum, end date ≥ start date) |

### Build and static checks

| Check | Result |
| --- | --- |
| `npm run lint` (Oxlint) | Exit code 0, no warnings or errors |
| `npm test` (frontend) | 26/26 passed |
| `npm run build` | Exit code 0. JS 468.89 kB (144.59 kB gzip), CSS 44.66 kB (8.89 kB gzip) |
| Backend `npm test` | 65/65 passed (4.39 s) |

### Flows checked in the browser

Results were compared with direct calls to `GET /api/events/search` using the same parameters.

| Flow | Result |
| --- | --- |
| Search by name | Typing "neon" updated the URL to `?q=neon` and showed 1 event, matching the API. A chip appeared and focus stayed in the search box |
| Category tabs | Comedy showed 3 events, matching the API, with one request. The sidebar's category choice followed the tab |
| City filter | Choosing Mumbai in the sidebar sent no request until **Apply filters**. After applying, Comedy in Mumbai showed 1 event, matching the API. The navbar city picker and the page header both showed Mumbai |
| Applying several changes | City and category changed together sent one request (`?category=Music&city=Mumbai`) |
| Date: single day | 17 Dec showed 2 events, matching the API for that local day. Chip: "Thu, 17 Dec" |
| Date: range | 24–31 Dec showed 5 events, the same set as the API. An end date before the start date showed "The end date is before the start date." and disabled **Apply filters** |
| Date: presets | This weekend (12–13 Dec) showed 0 events, and the API also returned 0. Next 7 days showed 6 events, the same set as the API |
| Price | A minimum of 1,500 with a maximum of 500 showed an error and disabled **Apply filters**. The ₹1,500 – ₹3,000 shortcut sent `minPriceInPaise=150000&maxPriceInPaise=300000` and showed 2 events, matching the API |
| Sorting | Price low to high matched the API's list sorted the same way. High to low started ₹3,499, ₹2,499, ₹1,999. Date: earliest first was in date order. Changing the sort sent no request |
| Load more | "Showing 12 of 18 events", then **Load 6 more** showed all 18. Focus moved to the 13th card, and no request was sent |
| Event details | Enter on a card opened `/events/<id>` with the matching title. Back restored the sort and all 18 loaded cards |
| Clearing | The sidebar's **Clear all**, the chip row's **Clear all** and the empty state's **Clear filters** each reset the filters (and the city). The two **Clear all** buttons were checked to send one request |
| Empty and error states | `q=zzqx` showed "No results for “zzqx”" with **Clear search**. A search plus a filter also offered **Clear filters**. Filters alone showed "No events match these filters". With the API stopped, the page showed "We couldn’t load events", and **Try again** loaded the events once the API was back |
| Image fallback | A forced image error replaced the photo with the placeholder and category icon, keeping the event name as its label |
| Mobile drawer (390 px) | Opens as a bottom sheet. Up to ₹500 plus Comedy, applied, showed 2 events (matching the API), a "2" badge on the Filters button and two chips. Closing the drawer without applying discarded the change |
| Responsive layout | No horizontal overflow and no broken images at any width: 1440 px (sidebar, 3 columns), 1024 px (sidebar scrolls inside itself, 2 columns), 768 px (drawer, 2 columns), 390 px and 360 px (1 column). The longest sort label fits at 360 px |
| Homepage | Unchanged: the same poster cards (no seats line), quick-filter chips and 4-column grid |
| Browser console | No errors or warnings on a fresh load |

These checks found and fixed four problems:

- Applying or clearing filters while also changing the city sent two requests. The router applies URL changes as a transition, so the city change was rendered on its own first. Both updates now run in one transition.
- On phones the sort label was cut off. At 360 px the search placeholder was cut off too.
- At 768 px the sort control stretched across the whole toolbar.
- Switching between "Pick a date" and "Date range" lost the date already chosen.

## Phase 7: authentication and sessions

Checked on 2026-12-11. The browser session moved from a JWT in `localStorage` to an HttpOnly cookie, with logout, cross-site request protection and stricter token checks. The login, registration, routing and booking-after-login flows were reworked on the frontend.

### Backend (TDD record)

1. **Tests first.** New and extended test files: `tests/session.test.js` (18), `tests/authorization.test.js` (12), `tests/sessionCookie.test.js` (7), plus 5 tests in `tests/auth.test.js` and the helper `tests/helpers/session.js`. Nothing in `src/` had changed.
2. **Red.** `Test Files 3 failed | 5 passed (8)`, `Tests 17 failed | 83 passed (100)`. `tests/sessionCookie.test.js` could not run: `Cannot find module '../src/utils/sessionCookie.js'`. The 17 failures:
   - 15 in `session.test.js`. No cookie was set on login or registration (`expected undefined to be defined`). `POST /api/auth/logout` answered 404. Cookie-only requests got 401. Cross-origin requests that should get 403 got 401. `Access-Control-Allow-Credentials` was missing. A disallowed origin still received `Access-Control-Allow-Origin`.
   - 2 in `authorization.test.js`. A token signed with HS512 was accepted (`expected 200 to be 401`). Tokens carried a `role` claim (`expected [ 'exp', 'iat', 'role', 'sub' ] to deeply equal [ 'exp', 'iat', 'sub' ]`).
3. **Green.** After the implementation (`utils/sessionCookie.js`, `middleware/csrf.js`, cookie support in `middleware/auth.js`, the logout route, HS256-only tokens with minimal claims, CORS with credentials): `Test Files 8 passed (8)`, `Tests 107 passed (107)`.

**Tests that passed before any change.** 18 of the 42 new tests describe behaviour that already existed, so they passed in the red run. They are kept as regression coverage, not counted as red-green evidence:

- the 4 individual registration validation cases;
- "never writes passwords or tokens to the console";
- 10 authorization tests: missing, malformed, forged, expired and unsigned tokens, a valid customer token, admin access, customer refused, role read from the database, HS256 header;
- 3 session tests: no cookie after a failed login or registration, and Bearer requests not subject to the origin check.

| Area | What the tests verify |
| --- | --- |
| Registration | Valid account (USER role, no password hash in the response), bcrypt hash stored, email lower-cased, `role: "ADMIN"` ignored, duplicate email 409, and 400 for a missing name, an invalid email, a missing password or one under 8 characters, with no account created |
| Login | Valid credentials; a wrong password and an unknown email get the same 401; missing credentials 400; a failed login sets no cookie |
| Authorization | 401 for a missing, malformed, forged (other secret), expired or unsigned (`alg: none`) token and for an HS512 token; 200 for a valid customer; 201 for an admin on an admin endpoint; 403 for a customer, with nothing created; a demoted admin loses access at once |
| Session | The cookie is `HttpOnly`, `SameSite=Lax`, `Path=/api`, not `Secure` outside production (`Secure` in production and whenever `SameSite=None`), and expires with the token. It is set on register and login, restores the session on its own (`GET /auth/me`) and opens protected routes. An invalid cookie gets 401 |
| Logout | Clears the cookie (empty value, expiry in the past, same path). It works without a session |
| Cross-site requests | With the cookie, `POST` from the frontend origin (or with its Referer) is accepted; another origin, or no origin at all, gets 403 and nothing is booked. GET requests and Bearer requests are not affected. CORS allows credentials for the frontend origin only |
| Tokens | Only `sub`, `iat` and `exp`; signed with HS256 |
| Logging | Passwords (right and wrong) and tokens never reach `console.*` during register and login |

### Frontend (TDD record)

`frontend/src/utils/authRedirect.js` decides where to go after logging in, and validates the ticket quantity carried through login.

1. **Tests first.** `authRedirect.test.js` was written with 8 tests in 3 suites.
2. **Red.** Against a stub module whose functions throw "Not implemented": **8 tests, 0 passed, 8 failed.**
3. **Green.** After the implementation: **8 passed.** Whole frontend suite: **34 passed, 0 failed.**

The tests cover:

- keeping the path and query string;
- carrying state back to the page;
- going home when nothing was remembered;
- never leaving the app (`https://…`, `//…`, `/\…`, `javascript:`, relative paths);
- never returning to `/login` or `/register`;
- accepting only whole ticket quantities from 1 to 10.

### Build and static checks

| Check | Result |
| --- | --- |
| Backend `npm test` | 107/107 passed (6.34 s) |
| `npm run lint` (Oxlint) | Exit code 0, no warnings or errors |
| `npm test` (frontend) | 34/34 passed |
| `npm run build` | Exit code 0. JS 472.75 kB (145.84 kB gzip), CSS 44.86 kB (8.92 kB gzip) |

### Flows checked in the browser

Checked against the running API and the development database. A throwaway account (`auth-check@example.com`) was registered through the page for these checks.

| Flow | Result |
| --- | --- |
| Logged-out visit | No `GET /auth/me` request, nothing in `localStorage`, navbar shows **Log in** and **Sign up** |
| Log in to book | With 3 tickets selected, **Log in to book** opened `/login` with the event and quantity in router state, and the page said "Log in to finish booking" |
| Login validation | Empty submit: "Email is required" and "Password is required", focus on the email field. Unknown email: "Invalid email or password", focus on the password field, no cookie, no "session ended" toast |
| Registration | **Create an account** kept the booking state. A 5-character password and a mismatched confirmation showed both errors, with focus on the password field. Pressing Enter twice quickly sent **one** register request |
| Back to the booking | After registering: back on the event with **3** tickets selected and "You’re logged in. Check the quantity, then select Book tickets to confirm." `GET /bookings/me` returned 0 bookings, so nothing was booked automatically. Router state was cleared, so a reload showed no note |
| Cookie | `document.cookie` did not contain `gather_session` (HttpOnly). `localStorage` held only `gather.session = "1"` |
| Session restoration | A reload restored the account menu with no "Log in" link. One `GET /auth/me` request (after making the development StrictMode double-run share one request) |
| Booking and cancelling with the cookie | **Book tickets** created the booking and showed its real ID. **My bookings** cancelled it, and seats went back to 300 of 300 |
| Cross-site request | From another origin (`http://localhost:4000`), the browser sent the cookie (`GET /auth/me` → 200), but `POST /events/:id/book` got **403** "Request origin not allowed" |
| Customer on admin pages | `/admin` showed "You don’t have access to this page", with no Admin tab or menu item. `POST /api/events` from the page got **403** "You do not have permission to perform this action" |
| Account menu | Shows the name, email, My bookings and Profile. **Esc** closes it and returns focus to the button |
| Logout failure | With the API stopped, **Log out** showed "We couldn’t log you out…". The user stayed signed in with the `localStorage` flag kept, and the button worked again |
| Logout | From `/bookings`: moved to `/` (not `/login`) with "You’re logged out". `GET /auth/me` then returned 401 and the flag was cleared. **Back** reached only a login redirect. `/bookings` redirected to `/login` with `from: "/bookings"` and no `/auth/me` request |
| Return after login | Logging in from that redirect returned to `/bookings` with "Welcome back, Auth" |
| Session ending mid-use | After the cookie was cleared behind the app's back, opening **My bookings** showed "Your session has ended", signed the user out and redirected to `/login` with `from: "/bookings"` |
| Duplicate email | `Auth-Check@example.com` showed "An account with this email already exists" on the email field, with focus there and no session |
| Two tabs | Logging in in one tab signed the other tab in. Logging out moved the other tab from `/bookings` to `/login` |
| Admin | With the test account promoted to `ADMIN` for the check, `/admin` redirected to login and came back to the dashboard. The Admin tab, an **Admin** badge and **Admin dashboard** appeared. `POST /api/events` with an empty body passed the role check and stopped at validation (400), so nothing was created |
| Mobile (360 px) | No horizontal overflow. The account menu fits (left 88 px, right 344 px). The login page shows the booking note. After logging in, the bottom bar showed the note, quantity 2 and "Book · ₹1,798" |
| Browser console | No errors on a fresh load. The 400, 401, 403 and 409 entries during the session came from the deliberate checks above |

These checks found and fixed two problems:

- In development, React StrictMode sent `GET /auth/me` twice on load. Both runs of the effect now share one request.
- On phones, toasts covered the fixed booking bar, for example the welcome toast after logging in. They now appear at the top of the screen below 640 px and stay at the bottom right on larger screens.

### Clean-up after the checks

The test account's booking had already been cancelled, so seats were back to 300 of 300. The account and its cancelled booking were then deleted. The development database is back to 1 user (the admin), 0 bookings and the demo events unchanged.

## Phase 8: booking management

Checked on 2026-12-11. My bookings moved to `/my-bookings` with filters, sorting, a fuller details view and a reworked cancellation flow. The API now hides other users' bookings completely and returns the event's current availability with each booking.

### Backend (TDD record)

1. **Tests first.** 9 new tests in `tests/bookings.test.js` (suites "booking retrieval", "cancellation rules and seat restoration" and "booking history"). One existing test was changed: a user cancelling someone else's booking used to expect `403 You can only cancel your own bookings`, and now expects the same `404 Booking not found` as an unknown ID, so the response no longer confirms that the booking exists. Nothing in `src/` had changed.
2. **Red.** `Test Files 1 failed | 7 passed (8)`, `Tests 4 failed | 112 passed (116)`:
   - "does not let a user cancel someone else's booking, or learn that it exists": `expected 403 to be 404`;
   - "answers 404 for another user's already-cancelled booking too": `expected 403 to be 404`;
   - "includes each event's current seat availability": the event summary had no `availableSeats` or `totalSeats`;
   - "reports the event's restored availability in the cancellation response": same cause.
3. **Green.** In `src/services/booking.service.js`: the event summary includes `availableSeats` and `totalSeats`; the cancellation looks the booking up with `findFirst({ id, userId })` and adds `userId` to the conditional status update. Result: `Test Files 8 passed (8)`, `Tests 116 passed (116)`.

**Tests that passed before any change.** 6 of the 9 new tests describe behaviour that already existed, so they passed in the red run. They are kept as coverage for the requirements of this phase, not counted as red-green evidence:

- an empty list for a customer with no bookings, even when someone else has bookings;
- restoring exactly the cancelled booking's seats (bookings of 3 and 5 out of 50 leave 42; cancelling the 3 gives 45), with the other booking untouched;
- keeping a booking `CONFIRMED` when its event started 60 seconds ago (400, seats unchanged);
- five simultaneous cancellations of one booking: statuses `[200, 409, 409, 409, 409]`, seats back to 20 of 20 exactly once;
- rollback: with the seat update forced to throw inside the real transaction, the API answers `500 Internal server error`, and afterwards the booking is still `CONFIRMED` with `cancelledAt` null and the seats unchanged;
- history: after booking 3 at ₹499, raising the event's price to ₹999 and cancelling, the booking still shows quantity 3, ₹499 each, ₹1,497 in total and its original `createdAt`, and the response carries no event price to recompute from.

| Area | Tests |
| --- | --- |
| Retrieval | Own bookings only, newest first, with event details; empty list; event availability included; 401 without a session |
| Cancellation | Success by the owner; another user's booking (confirmed or already cancelled) answers 404 with the same body as an unknown ID and changes nothing; already cancelled 409; event started (past, and started 60 s ago) 400; unknown booking 404; 401 without a session |
| Seat restoration | Exact count restored; never twice (sequential and 2 or 5 parallel requests); status set to `CANCELLED` with `cancelledAt`; rollback when restoring seats fails; restored availability in the response |
| History | Original unit price, total, quantity and `createdAt` kept after a price change and a cancellation; booking never deleted |

### Frontend (TDD record)

`frontend/src/utils/bookingFilters.js` holds the My bookings filters, counts, sorting and messages. `canCancelBooking` in `components/bookings/bookingRules.js` gained a `now` parameter so it can be tested.

1. **Tests first.** `utils/bookingFilters.test.js` (17 tests) and `components/bookings/bookingRules.test.js` (3 tests).
2. **Red.** `tests 38, pass 36, fail 2`. `bookingFilters.test.js` could not load its module (`ERR_MODULE_NOT_FOUND`), which Node reports as one failed test. In `bookingRules.test.js`, "does not allow cancelling once the event has started" failed because the function ignored the `now` it was given. The other 2 rule tests passed, because they describe behaviour that already existed.
3. **Green.** After adding `bookingFilters.js` and the `now` parameter: **54 passed, 0 failed** (whole frontend suite).

The tests cover reading the filter and sort from the URL (unknown values fall back to the defaults), each filter (an event starting exactly now counts as past), the counts, the three sort orders with ties broken by booking ID, sorting without changing the input, the results line, and the restored-seats message in singular and plural.

### Build and static checks

| Check | Result |
| --- | --- |
| Backend `npm test` | 116/116 passed (6.83 s) |
| `npm run lint` (Oxlint) | Exit code 0, no warnings or errors |
| `npm test` (frontend) | 54/54 passed |
| `npm run build` | Exit code 0. JS 478.41 kB (147.61 kB gzip), CSS 45.66 kB (9.01 kB gzip) |

### Flows checked in the browser

Checked against the running API and the development database. Two throwaway customers (`booking-check-a@example.com` and `booking-check-b@example.com`) were registered through the page. Before the checks the database held 1 user, 0 bookings, and "Neon Tides: An Indie Night" had 300 of 300 seats.

| Flow | Result |
| --- | --- |
| Register, browse, book | Customer A registered, found Neon Tides through Explore search, opened it and booked 3 tickets. The confirmation showed the real booking ID and ₹2,697. The page went from 300 to **297 of 300** seats |
| My bookings | **View my bookings** opened `/my-bookings`. One `GET /bookings/me` request. The card showed the image, "Music", name, date and time, venue and city, 3 tickets, ₹2,697, booking date, booking ID and a Confirmed badge. Chips: All 1, Upcoming events 1, Past events 0, Confirmed 1, Cancelled 0 |
| Sorting | With a second booking (Open Mic Mayhem, 15 Dec, booked later): newest first put Open Mic first, oldest first put Neon Tides first, upcoming events first put Open Mic (the sooner event) first. The URL became `?sort=oldest` and `?sort=upcoming` |
| Details | Image, category, Confirmed badge, "Your booking is confirmed. Your 3 seats are reserved…", booking ID, full date, time, venue with address, 3 tickets, ₹899 per ticket, ₹2,697, booked on "11 Dec 2026, 2:59 PM" |
| Confirmation step | The dialog explained that the 3 seats go back on sale, the booking stays in the history and nothing is refunded because no payment was taken. Focus started on **Keep booking**, which closed the dialog with the booking still `CONFIRMED` |
| Cancel | **Yes, cancel booking**: the card turned grey with a Cancelled badge and no Cancel button. Toast: "3 seats for Neon Tides: An Indie Night are back on sale. 300 of 300 seats are now available." Focus moved to that booking's **View details**. Chips: Upcoming events 1, Confirmed 1, Cancelled 1 |
| Seats restored | `GET /events/:id`: **300 of 300**. Development database: 300 |
| Cancel again | `POST /bookings/:id/cancel` for the same booking: **409** "This booking is already cancelled". Seats stayed **300** (not 303). The record kept quantity 3, ₹899, ₹2,697 and its creation time |
| Cancelled details | "This booking was cancelled. The 3 seats went back on sale…", a Cancelled on row with date and time, and no Cancel button |
| Filters | Cancelled showed only Neon Tides, Confirmed and Upcoming events only Open Mic, Past events the empty state "No past bookings" with **Show all bookings**, which cleared the filter. Each filter was kept in the URL. **Esc** closed the details dialog |
| Old address | `/bookings?filter=cancelled` redirected to `/my-bookings?filter=cancelled` |
| Refused cancellation | Open Mic was cancelled through the API behind the page's back, then **Yes, cancel booking** was pressed in the stale page. The API answered 409. The dialog showed "This booking can’t be cancelled / This booking is already cancelled" with only **Close**. No success toast appeared, and the list reloaded showing both bookings cancelled |
| Second customer | Customer B saw "No bookings yet" and `GET /bookings/me` returned `[]`. Cancelling A's two bookings and a made-up ID all returned **404** "Booking not found" |
| Ownership the other way | B booked 2 Neon Tides tickets (298 left). Signed in as A, cancelling B's confirmed booking returned **404** "Booking not found". B's booking stayed `CONFIRMED` and the seats stayed 298. A's list contained only A's 2 bookings |
| Signed out | `GET /bookings/me` and `POST /bookings/:id/cancel` without a session: **401** "Authentication required" |
| Desktop (1280 px) | Filter chips and the sort menu on one row, cards with the image on the left and actions on the right |
| Mobile (375 px) | One column, no horizontal overflow (document width 375 px). The chip row scrolls sideways, as on Explore. B cancelled through the phone layout: the dialog's buttons stack full width, and the toast at the top reported 300 of 300 seats |
| Browser console | No errors from these pages. The 401, 404 and 409 entries came from the deliberate checks above |

These checks led to two small changes, both re-checked in the browser afterwards:

- The cancelled details showed the cancellation time twice (in the message and in the Cancelled on row). The message now leaves it to the row.
- After a refusal, the dialog still showed "You are cancelling…" and the list of consequences. It now shows only the API's reason and **Close**.

Not exercised in the browser: a double click on **Yes, cancel booking**, and **Esc** while the cancellation request is in flight. The local request finished too quickly to interrupt. Both are guarded in code (a ref, and a dialog that ignores closing while busy). The API would also answer a duplicate with 409 without restoring seats again, as the concurrency tests show.

### Clean-up after the checks

Every test booking was cancelled before clean-up, so all seats had been restored. The two test accounts and their 4 cancelled bookings were then deleted. The development database matches the snapshot taken before the checks: 1 user (the admin), 0 bookings, and the same `availableSeats` for all 19 events (Neon Tides 300 of 300).

## Phase 9: admin dashboard and event management

Checked on 2026-12-11. The admin area now has its own layout at `/admin` (sidebar on desktop, a drawer on phones), an overview with figures read from the API, a Manage events table with search, filters, sorting and paging kept in the URL, and reworked create, edit, delete and add-seats flows. Access is still decided by the API: every admin endpoint runs `authenticate` then `authorize('ADMIN')`, which reads the role from the database, not from the request.

### Backend (TDD record)

1. **Tests first.** 24 new tests in `tests/events.test.js`, in the suites "admin access to event management", "event creation rules", "event update rules", "event deletion rules" and "seat management rules". Nothing in `src/` had changed.
2. **Red.** `Test Files 1 failed | 7 passed (8)`, `Tests 1 failed | 139 passed (140)`. The failure was "refuses to raise capacity above the 100,000-seat limit that creation enforces": `expected 200 to be 400`. Adding 11 seats to an event with 99,990 succeeded, so add-seats could grow an event past the limit that creation enforces.
3. **Green.** `src/validators/event.validator.js` exports `MAX_SEATS`. `addSeats` in `src/services/event.service.js` now increments with one conditional `updateMany` (`totalSeats <= MAX_SEATS − seats`) and answers `400 Total seats cannot exceed 100000 (this event has 99990)` when no row matched. Result: `Test Files 8 passed (8)`, `Tests 140 passed (140)`.

**Tests that passed before any change.** 23 of the 24 new tests describe behaviour that already existed, so they passed in the red run. They are kept as coverage for this phase's requirements, not counted as red-green evidence:

| Area | Tests |
| --- | --- |
| Admin access | An admin can create (201), update, add seats and delete (200). A customer gets **403** "You do not have permission to perform this action" on all four, and the database is unchanged. No token, or `Bearer not-a-real-token`, gets **401** on all four |
| Creation | `{}` lists all 11 required fields; `not-a-date` and `""` give "Enter a valid date and time"; a past date gives "Event date must be in the future"; −1 gives "Price cannot be negative" and 10.5 paise "Price must be a whole number of paise"; a free event (price 0) is accepted; seats 0, −10, 12.5, `"100"` and `null` are rejected; a duplicate code in any letter case gives **409** "An event with this code already exists" and keeps the first event |
| Updates | Fields that are not sent keep their values; an empty body, an empty name, a blank description, a negative price, a past or invalid date, an unknown category, an `ftp:` image URL and a too-short code are each rejected with nothing changed; the event's own code in another case is accepted; another event's code gives **409** with both events unchanged |
| Deletion | Unknown event **404** "Event not found"; an event whose only booking is cancelled gives **409** "This event has bookings and cannot be deleted", and the event and booking are both kept |
| Seats | +50 on 100/60 gives 150/110; 0 and −5 give "Add at least 1 seat", 2.5 "Seats must be a whole number", and `{}`, `"50"` and `null` are rejected, each leaving the event unchanged; unknown event 404; +10 on 99,990 reaches exactly 100,000 |

### Frontend (TDD record)

The list logic is in `frontend/src/utils/adminEvents.js`: reading the URL state, the status of each event, search by name or code, category and date filters, status counts, sorting, paging and the overview figures. The form rules are in `frontend/src/components/admin/eventFormModel.js`: separate date and start-time fields, validation, the request body, the changed fields for an edit, and `validateSeatsToAdd`.

1. **Tests first.** `utils/adminEvents.test.js` (21 tests) and 10 new or changed tests in `components/admin/eventFormModel.test.js`.
2. **Red.** `tests 56, pass 54, fail 2`: `adminEvents.test.js` could not load its module (`ERR_MODULE_NOT_FOUND`), and the form model file failed on the missing `validateSeatsToAdd` export. With a stub for that export, the form model file alone gave `tests 16, pass 6, fail 10`. The 10 failures covered splitting the saved date into date and time, the list of required fields, invalid dates and times, the start being in the future, the seat messages, the request body, sending the combined date when only the time changes, and the three add-seats checks. The 6 that passed describe existing behaviour (a complete event, an unchanged past start when editing, price rules, changed fields only, server field names).
3. **Green.** `tests 91, pass 91, fail 0` (whole frontend suite).
4. **One more red-green cycle.** The browser check showed an empty event code reporting the format rule instead of saying it was missing. A new assertion (`Event code is required`) failed (`tests 17, pass 16, fail 1`), then passed after the change: **92 passed, 0 failed**. A second new test, that a given but invalid code still explains the format, passed from the start and is kept as coverage.

### Build and static checks

| Check | Result |
| --- | --- |
| Backend `npm test` | 140/140 passed (6.73 s) |
| `npm run lint` (Oxlint) | Exit code 0, no warnings or errors |
| `npm test` (frontend) | 92/92 passed |
| `npm run build` | Exit code 0. JS 496.41 kB (151.78 kB gzip), CSS 46.90 kB (9.20 kB gzip) |

### Flows checked in the browser

Checked against the running API and the development database. A throwaway admin (`admin-check@example.com`) was created with the project's own `npm run db:create-admin`, and a throwaway customer (`customer-check@example.com`) registered through the page. Before the checks the database held 1 user, 19 events and 0 bookings.

| Flow | Result |
| --- | --- |
| Signed out | `/admin` redirected to `/login` |
| Admin login | Landed on `/admin` with "Welcome back, Admin". Header: Gather Admin, name, "Administrator · email", account menu. Sidebar: Overview, Manage events, Create event, Back to website, Log out |
| Overview | 19 total, 18 upcoming, 1 past, 6,879 seats available, 0 tickets booked, and a "Confirmed bookings: Not available" card explaining that the API has no admin bookings endpoint. A query on the development database gave the same four numbers |
| Manage events (1280 px) | All ten columns (image, name, code, category, date, venue, price, seats available, status, actions) fit without scrolling; "Showing 1–10 of 19 events" |
| Create: validation | Submitting the empty form listed 12 errors and moved focus to Event name. A past date, a price of −5 and 12.5 seats gave "The event must start in the future", "Price cannot be negative" and "Total seats must be a whole number of at least 1" |
| Create | "Admin Check Workshop" (Workshops, 20 Jan 2027 6:30 PM, ₹250, 100 seats) was created; the code was suggested from the name. The page moved to `/admin/events?q=ADMIN-CHECK-WORKSHOP` showing the new row, with the toast "Event created" |
| Public site | **View** opened `/events/:id`, showing the new event and its date |
| Duplicate code | Changing the code to `demo-open-mic` (an existing event's code, in lower case) on edit, and on a new event: the API answered **409**, "An event with this code already exists" appeared under the code field, and focus moved there |
| Edit | The form opened prefilled (date 2027-01-20, time 18:30). Name, time (19:00) and price (₹300) were changed; only changed fields were sent (`PUT` 200). The page returned to the filtered list it came from, showing the new values. The database kept the description, venue and city unchanged |
| Add seats | 2.5 gave "Seats must be a whole number" and 0 "Add at least 1 seat", both without a request. 50 showed "After this: 150 available of 150 seats"; after adding, the row showed **150 of 150 left** and the toast "50 seats added … now has 150 of 150 seats available". Focus returned to the row's Add seats button |
| Delete | The dialog showed the event's name, code, date and venue, explained that deletion can't be undone, and focused **Keep event**, which kept the event. A second test event was deleted: the row disappeared, the count went from 22 to 21, and a toast named it |
| Customer | `/admin` and `/admin/events/new` showed "You don’t have access to this page"; the nav had no Admin link. From the customer's session, `POST /events`, `PUT /events/:id`, `POST /events/:id/add-seats` and `DELETE /events/:id` (empty bodies) each returned **403** |
| Delete with bookings | The customer booked 1 ticket on one test event and booked then cancelled 1 ticket on another. As admin: the first showed "This event can’t be deleted" with "1 ticket has been booked…" and only **Close**. The second (no tickets currently booked) asked for confirmation; **Delete event** got **409** "This event has bookings and cannot be deleted", and the dialog switched to the same refused state with focus on **Close** |
| Search, filters, paging | Search "admin-check" matched by code; category Workshops; sort Highest price (₹3,499 first); from/to 20 Jan 2027 matched the 7 PM event on that day; **Next** went to `?page=2`, "Showing 11–20 of 21 events", with focus on that line |
| Phone (375 px) | No horizontal overflow (document width 375 px). Filters two per row, events as cards with View, Edit, Add seats and Delete buttons. The menu button opened a drawer with the same links; choosing Overview navigated and closed it. The overview shows the event figures two per row. Log out in the drawer went home with "You’re logged out" |

These checks led to these changes, each re-checked in the browser:

- The table's images collapsed to a sliver: the CSS reset's `max-width: 100%` lets a table squeeze images. They now have `max-w-none`.
- At 1280 px the table scrolled sideways and hid price, seats and status behind the pinned actions. Tighter cells and a narrower sidebar made all ten columns fit.
- Two URL updates within one render overwrote each other (for example, picking a category within 250 ms of typing a search). Each update now starts from the address bar, and typing then picking a category immediately kept both (`?category=Music&q=jazz`).
- "Please fix the highlighted fields" stayed after the fields were fixed. It now clears when a field changes.
- An empty event code reported the format rule. It now says "Event code is required" (test first, above).
- The Refresh button stretched full width on phones, sort labels were cut off, and the phone filters took a whole screen. These were layout fixes.

### Clean-up after the checks

The 2 test bookings, the 2 remaining test events and the 2 test accounts were deleted. The development database matches the snapshot taken before the checks: 1 user (the original admin), 0 bookings, and the same 19 events with identical `totalSeats`, `availableSeats` and `updatedAt`.

## Phase 10: TDD verification and backend quality audit

Checked on 2026-12-11. The full audit, every red-green cycle and the code review are in [tdd-evidence.md](tdd-evidence.md). In short:

- 33 backend tests and 4 frontend tests were added.
- 12 of them went red before the code changed. The rest passed on their first run and are kept as verification tests. Two guards were removed temporarily to prove those tests fail when they should.
- Six bugs were fixed:
  - Passwords over 72 bytes were accepted by the API, the admin script and the register form, so bcrypt silently ignored the rest.
  - `%` and `_` acted as wildcards in search.
  - Listings showed an event at the instant it started.
  - Updating or deleting an event that was deleted at the same moment gave 500 instead of 404.
- The test setup now refuses to run against any database other than `test.db`, and deletes `test.db` after each run.

### Build and static checks

| Check | Result |
| --- | --- |
| Backend `npm test` | 173/173 passed, 0 skipped (8.07 s) |
| Backend `npm run test:coverage` | Statements 94.48 %, branches 91.40 %, functions 93.90 %, lines 94.73 % (baseline 93.22 / 87.90 / 93.33 / 93.54) |
| `npm run lint` (Oxlint) | Exit code 0 |
| `npm test` (frontend) | 96/96 passed |
| `npm run build` | Exit code 0. JS 496.55 kB (151.84 kB gzip), CSS 46.90 kB (9.20 kB gzip) |

### Flows checked in the browser

Checked against the running API and the development database. Before the checks the database held 1 user, 19 events and 0 bookings, and a copy was kept for comparison. A throwaway admin (`p10-admin@example.com`) was created with `npm run db:create-admin`, and a throwaway customer (`p10-customer@example.com`) registered through the page.

| Flow | Result |
| --- | --- |
| Signed out | `/my-bookings` and `/admin` redirected to `/login` |
| Search | `/events?q=%` showed "No results for “%”" (before the fix, `%` matched every event) |
| Register: invalid | The empty form listed 4 errors. A password of 40 × `€` showed "Password is too long: accented letters and symbols count as more than one character" without sending a request |
| Register | Account created and signed in; the header showed the account menu |
| Book | 3 tickets on a ₹899 event showed "Booking confirmed", 3 tickets, ₹2,697 and the booking ID. Database: quantity 3, 269,700 paise, CONFIRMED, owned by the new account, seats 300 → 297 |
| Duplicate submit | Double-clicking **Book** for 1 ticket created one booking (seats 297 → 296), because the button is disabled while the request is in flight |
| My bookings | Both bookings listed newest first with tickets, total, date and booking ID |
| Cancel | The dialog explained what happens. Double-clicking **Yes, cancel booking** cancelled once: toast "3 seats … are back on sale. 299 of 300 seats are now available". Database: CANCELLED, `cancelledAt` set, quantity, total and `createdAt` unchanged, seats 296 → 299 |
| Customer on admin pages | `/admin/events` showed "You don’t have access to this page" |
| Log out | Went home signed out; `GET /api/auth/me` then answered **401** "Authentication required" |
| Login | A wrong password showed "Invalid email or password"; the right one signed the admin in |
| Create event: invalid | The empty form listed 12 field errors and "Please fix the highlighted fields." |
| Create event | Created and shown in the filtered list. A double-click on **Create event** created one event (19 → 20). Database: ₹500 stored as 50,000 paise, 40/40 seats, 7:00 PM IST stored as 13:30 UTC |
| Edit | Another event's code gave "An event with this code already exists". A new name and price (₹650) saved with "Changes saved" |
| Add seats | 0 gave "Add at least 1 seat"; 15 gave "15 seats added … now has 55 of 55 seats available" |
| Delete | The dialog showed the event's details; deleting it removed it (20 → 19) and the filtered list showed its empty state. Its public page then showed "Event not found" |
| Overview | 19 events, 1 ticket booked (the remaining test booking) |
| Console | Only the expected network errors from the checks above (401, 404, 409); no script errors |

### Clean-up after the checks

The 2 test bookings and the 2 test accounts were deleted, and the 1 seat held by the remaining confirmed booking was given back. Afterwards the development database had 1 user, 19 events and 0 bookings, and every event row (code, name, price, seats and date) was identical to the copy taken before the checks. The temporary password files and the copy were deleted.

## Phase 11: UI/UX, responsiveness, SEO and performance

Checked on 2026-12-11. The full audit is in [ui-ux-audit.md](ui-ux-audit.md): the pages and widths reviewed, each problem with its fix and measured result, the SEO set-up and its limits, and the clean-up. In short:

- Reviewed at 1920, 1440, 1024, 768, 390 and 360 px.
- Fixed:
  - the mobile booking bar covering the footer
  - the admin table scrolling sideways between 768 and 1279 px
  - times wrapping
  - small touch targets
  - text under 4.5:1 contrast
  - missing or skipped headings
  - a focus-scroll glitch in the featured carousel
- Added:
  - per-page titles, descriptions, canonical links, Open Graph and JSON-LD built only from real event data
  - `noindex` on private pages
  - `robots.txt`
  - `GET /api/sitemap.xml`
- Performance:
  - admin pages are split out of the main bundle
  - event images use `srcset` and `sizes`
  - the home page makes one request fewer

### Build and static checks

| Check | Result |
| --- | --- |
| Backend `npm test` | 180/180 passed, 0 skipped (12 files, 8.79 s) |
| Frontend `npm test` | 119/119 passed (11 files) |
| `npm run lint` (Oxlint) | Exit code 0 |
| `npm run build` | Exit code 0. Main JS 464.20 kB (145.01 kB gzip), down from 496.55 kB (151.84 kB gzip); CSS 47.89 kB (9.34 kB gzip); admin chunks about 44 kB; `dist/robots.txt` emitted |

### Clean-up after the checks

The 3 throwaway accounts and their 3 bookings were deleted, and the 2 seats held by the one confirmed booking were given back. Afterwards the development database had 1 user, 19 events and 0 bookings, and every event had all its seats available.

## Phase 14: Gather Match

Checked on 2026-12-11. Gather Match is personalised, rule-based event discovery: saved preferences (interests, city, budget) and ranked recommendations with explanations. The design, the formula, the full test-first record and the limitations are in [gather-match.md](gather-match.md).

### Red and green

- **Backend red:** `gatherMatch.test.js` could not load its module. Of the 48 API tests, 46 failed (404 where 200, 400 or 401 was expected) and 2 passed. The 2 guard existing behaviour (event details and search still work; there is no route taking another user's id), so they count as verification tests.
- **Backend green:** 79 passed in the 3 new files, then 259 in the full suite. Three verification tests were added afterwards for defensive branches that coverage showed untested: 262.
- **Frontend red:** 122 tests, 120 passed, 2 failed. The Gather Match logic file could not load its module, and the new "uses the fallback destination when nothing was remembered" test failed.
- **Frontend green:** 148 passed.
- **Migration:** `20261211155744_add_user_preferences` adds the `user_preferences` table only. It was first tested on a copy of the development database, then applied with `prisma migrate deploy`. No data was reset or deleted.

### Build and static checks

| Check | Result |
| --- | --- |
| Backend `npm test` | 262/262 passed, 0 skipped (15 files, 10.11 s) |
| Backend coverage | Statements 96.19 %, branches 93.67 %, functions 96.24 %, lines 96.44 % |
| Frontend `npm test` | 148/148 passed (12 files, 48 suites) |
| `npm run lint` (Oxlint) | Exit code 0 |
| `npm run build` | Exit code 0, no warnings. Main JS 485.81 kB (151.09 kB gzip), up from 464.20 kB (145.01 kB gzip); CSS 49.92 kB (9.64 kB gzip) |
| `npm run db:status` | 3 migrations, "Database schema is up to date!" |
| `prisma migrate diff` (migrations against schema) | "No difference detected." |

### Checks against the running API

A script registered two throwaway customers and ran 35 checks against the running API and the development database's real events. The first run had 34 passes and 1 failure: check 22 ("no invented metrics") was a false positive, because its pattern `/rating/` matched the word "celebrating" in an event description. The check was narrowed to JSON keys and the whole script was run again: **35 of 35 passed**. The checks covered:

- sign-in required (401) for preferences and recommendations
- the unpersonalised list, equal to every bookable upcoming event (18), with the past event left out
- validation (minimum above maximum, unknown interest) and the cross-site origin check (403)
- persistence of preferences for that user only
- every score equal to an independent recalculation of the formula, and every breakdown adding up to its score
- ranking highest first; no event repeated across sections
- every recommended event an unchanged database row; no account details or invented metrics in the response
- isolation between the two users, including a forged `userId`
- the strict budget option
- event details and search still working, and booking the top recommendation (seats 80 → 79) and cancelling it (seats restored)
- reset falling back to the unpersonalised list

### Flows checked in the browser

In the in-app browser at desktop width, 768 px and 375 px, with a throwaway account:

- Signed out, `/for-you` explains Gather Match and offers log in and registration.
- Registering opens the optional welcome form on `/for-you`.
- A budget error appears on the right field and moves focus to it.
- Saving updates the recommendations without a page reload; scores and reasons match the formula.
- **Edit preferences** moves focus to the form; **Reset preferences** returns to "Coming up next".
- Preferences saved on the Profile page drive `/for-you`.
- A recommendation card opens the existing event page with its booking panel.
- The homepage band links to `/for-you`, and "For You" is in the navigation.
- No horizontal overflow at any width; no console errors or React warnings; every API request answered 2xx.

### Clean-up after the checks

The throwaway accounts and their preferences were deleted. The script's one booking was cancelled during the checks and deleted with its account. Afterwards the development database had 2 users, 19 events, 1 booking and 0 saved preferences, the same as before this phase, and every event's available seats matched the baseline (7,029 in total).

## Phase 16: final improvements

Checked on 2026-12-12. This phase acted on the recommendations in [project-file-report.md](project-file-report.md): backend fixes (written test-first), component tests, CI, a licence, the Gather Match screenshots and documentation.

### Red and green (backend)

The tests for the first three changes were written and run before the code existed (`npx vitest run tests/gatherMatch.test.js tests/errorHandler.test.js tests/shutdown.test.js`):

| Change | Red | Green |
| --- | --- | --- |
| Gather Match configuration checks: at least one upcoming tier, shares that never grow with distance, whole-number section sizes and limit of 1 or more | 4 failed: `upcomingTiers is not iterable` for missing tiers, and "expected [Function] to throw an error" for the other three | 36 passed (engine file) |
| Central handling of database errors no service translated: P2002, P2003 and P2034 → 409, P2025 → 404, P1001, P1008 and connection failures → 503, anything else stays 500 | 7 failed, all `expected 500 to be …` or "error was logged"; 3 passed | 10 passed |
| Shutdown time limit (`src/utils/shutdown.js`, used by `server.js`) | The test file could not load: `Cannot find module '../src/utils/shutdown.js'` | 6 passed |

The red run's totals were 3 files failed, 11 tests failed, 35 passed. The 3 error-handler tests that passed at once ("keeps any other database error a logged 500", "never sends the raw database message to the client", "still prefers an ApiError raised by a service") guard behaviour that already existed, so they are verification tests, not red evidence. Green: 52 passed in the 3 files, then 282 in the full suite.

Writing the README's admin instructions showed that the placeholders in `backend/.env.example` were accepted: an unedited `.env` would sign sessions with a published `JWT_SECRET`, and `db:create-admin` would create an admin with the published example password. Two tests read the placeholders from `.env.example` itself:

- **Red:** `npx vitest run tests/env.test.js tests/createAdmin.test.js`: 2 failed (`expected +0 to be 1`: both commands exited 0), 4 passed.
- **Green:** 6 passed, then 285 in the full suite. The check compared the developer's own `backend/.env` with the placeholders first (printing only true or false). Neither value is a placeholder, so local development is unaffected.

**Shutdown on the real server.** A script started `src/server.js` on port 4123 against the development database. After `SIGTERM` it exited with code 0 in 5 ms. With a connection held open mid-request, it logged "Shutdown did not finish within 10000 ms, forcing exit" and exited with code 1 after 10,014 ms.

### Component tests (frontend, written after the code)

Vitest 4.1.12 (the backend's version), jsdom 29.1.1 and React Testing Library were added as development dependencies, with a separate `frontend/vitest.config.js`. jsdom 30 and later need Node.js 22.22, 24.15 or 26 and later, and do not support Node 25, which this project is developed on. The logic tests stay on `node --test`, and `npm test` runs both.

| File | Tests | What it covers |
| --- | --- | --- |
| `src/pages/EventDetailsPage.test.jsx` | 6 | Booking the chosen quantity and showing the API's booking; signed-out visitors sent to log in with the quantity kept and nothing booked; the quantity restored after login without booking; a refused booking shows the API's reason and reloads; sold out; quantity limits |
| `src/components/match/PreferencesForm.test.jsx` | 9 | Saving in the API's format (paise); loading saved preferences; client-side errors on the right field with focus; the API's field errors; other failures; reset; skip |
| `src/components/routing/routeGuards.test.jsx` | 12 | `ProtectedRoute`, `AdminRoute` and `GuestRoute` for loading, signed-out, customer and admin sessions, including the return address and the refusal of addresses outside the app |

These tests were written after the components, so they are not red-green evidence. To check that they can fail, each component was broken on purpose and the tests run, then the file was restored from git:

| Deliberate break | Result |
| --- | --- |
| `ProtectedRoute` lets signed-out visitors in | 1 failed |
| `AdminRoute` shows the dashboard to customers | 1 failed |
| `GuestRoute` skips Gather Match onboarding after registering | 1 failed |
| The booking ignores the chosen quantity | 1 failed |
| A refused booking does not reload the event | 1 failed |
| The preferences form sends invalid input | 2 failed |
| The API's field errors are dropped | 1 failed |

`git status` afterwards showed no change to any of the source files.

### CI and setup from a fresh copy

`.github/workflows/ci.yml` was parsed as YAML, and every script it calls was checked against the `package.json` files. Its steps were then run in two fresh copies of the files the repository would contain (`git ls-files -co --exclude-standard`, 260 files: no `node_modules`, `.env`, database or build output):

| Step | Node.js 25.2.1 | Node.js 24.12.0 |
| --- | --- | --- |
| backend `npm ci` | exit 0, 0 vulnerabilities | exit 0, 0 vulnerabilities |
| backend `npm run lint -- --deny-warnings` | exit 0 | exit 0 |
| backend `npx --no-install prisma validate` | exit 0, valid | exit 0, valid |
| backend `npm test` | exit 0, 285 passed | exit 0, 285 passed |
| frontend `npm ci` | exit 0, 0 vulnerabilities | exit 0, 0 vulnerabilities |
| frontend `npm test` | exit 0, 147 + 27 passed | exit 0, 147 + 27 passed |
| frontend `npm run lint -- --deny-warnings` | exit 0 | exit 0 |
| frontend `npm run build` | exit 0 | exit 0 |

The only installation warning is the existing one: `prebuild-install@7.1.3` is deprecated (a dependency of `better-sqlite3`). The workflow itself runs on GitHub after the next push; its results are on the repository's Actions tab.

The README's setup steps were then followed in the Node.js 25 copy, with its own new database:

1. `cp .env.example .env`. Loading the configuration with the placeholder `JWT_SECRET` exits with code 1: "JWT_SECRET is still the example value from .env.example".
2. A random `JWT_SECRET` was written into `.env` (not printed).
3. `npm run db:deploy` applied the 3 migrations; `npm run db:status`: "Database schema is up to date!".
4. `npm run db:create-admin` with the placeholder password exits with code 1; with a random password it prints "Created admin account admin@example.com.". The `ADMIN_PASSWORD` line was then removed, as the README advises.
5. `npm run db:seed:demo`: "upserted 19 events".
6. The API started on port 4200: health 200, 18 upcoming events, admin login 200 with role `ADMIN`. `SIGTERM`: exit 0.

### Build and static checks

| Check | Result |
| --- | --- |
| Backend `npm run test:coverage` | 285/285 passed (18 files, 12.49 s), nothing on stderr. Statements 96.91 %, branches 94.25 %, functions 97.84 %, lines 97.19 %. `shutdown.js` and `prismaErrors.js` at 100 % |
| Frontend `npm test` | 147/147 logic tests (12 files, 47 suites), then 27/27 component tests (3 files) |
| Lint, both apps, `--deny-warnings` | No findings |
| `npm run build` | Exit 0. JS 486.15 kB (151.19 kB gzip), CSS 49.92 kB (9.64 kB gzip): both byte-identical to a build of commit `0da04e4`, so this phase changes nothing in the shipped frontend |
| `prisma validate`, `db:status`, `migrate diff` | Valid; up to date; "No difference detected." |
| `npm audit` | 0 vulnerabilities in each app |

While checking the build, the CSS first came out 0.28 kB larger: Tailwind scans every project file for class names, and the word `container` in a component test added a `.container` rule. `src/index.css` now excludes test files (`@source not './**/*.test.{js,jsx}'`). After that the CSS was byte-identical to the previous build.

### Screenshots and clean-up

Screenshots 11 and 12 (`/for-you` at 1440 × 900) were captured with headless Google Chrome against the running app and the development database. A throwaway account was registered from the browser with a random password that was never printed, and it saved preferences of Music and Comedy, Mumbai, ₹0–₹1,000. The account was then deleted, and its preferences with it (`ON DELETE CASCADE`). The database had 2 users, 19 events, 1 booking, 0 saved preferences and 7,029 available seats before the capture and again afterwards.

## Phase 18: production deployment

Checked on 2026-12-12 (Prompts 18 and 19). Gather was deployed to Vercel (website), Render (API) and Turso (database), as described in [deployment-guide.md](deployment-guide.md). Every check below was run against real services. Tests that needed an account used the user's own sign-in in the browser: the user typed every password, and the checks ran in that signed-in page, through the site's own screens or with `fetch` calls from the page (same origin, so they carry the session cookie and the site's `Origin`, like the app's own requests).

### Code changes

| Commit | Change | Tests |
| --- | --- | --- |
| `af6e140` | Driver adapter chosen from `DATABASE_URL` (better-sqlite3 for a file, libSQL for `libsql://`), `TURSO_AUTH_TOKEN` required with a Turso address, `render.yaml`, `frontend/vercel.json`, 60 s frontend timeout | New `databaseConnection.test.js` (6 tests: a relative file URL resolves; three kinds of remote address stay unchanged; each address gets the right driver) and 2 new `env.test.js` tests (a Turso address without a token exits 1 with "TURSO_AUTH_TOKEN is required when DATABASE_URL points to Turso"; with a token it starts). 293 passed, 19 files. The timeout is a single setting and has no test |
| `cfeebe8` | Turso reports constraint failures as Prisma `P2039` with the SQLite message inside, not as `P2002`/`P2003`, so duplicates and protected deletes answered 500. `prismaErrors.js` now also recognises the messages "UNIQUE constraint failed" and "FOREIGN KEY constraint failed" | New `prismaErrors.test.js`, written before the fix. **Red:** 3 of 4 failed (unique, foreign key and the 409 mapping). **Green:** 4 passed, then 297 in the full suite (20 files) |

Before the commits: backend 297/297 and lint clean; frontend 147/147 logic and 27/27 component tests, lint clean; `npm audit` 0 vulnerabilities in each app; `prisma validate`, and `prisma generate` with a `libsql://` URL, both succeeded; `render.yaml` parsed as YAML; a secret scan of the changed files found nothing. A production-style build contained `/api` as the API address, a 60 s timeout and no `localhost:4000`. As an extra check, the whole backend suite was also run in a scratch copy with the libSQL driver forced for every connection: 292 of 293 passed, and the one failure was the test that expects the better-sqlite3 driver for a file, as it should.

### Rehearsal on a throwaway Turso database

A Turso database created only for this check received the 3 migrations through `turso db shell`. Its tables, indexes and triggers (12 objects) were compared with the SQL Prisma generates: identical. A script then started the real API locally (`src/server.js`, `NODE_ENV=production`) against it and ran 47 checks.

The **first run passed 43 of 47**. Three failures were real: a duplicate email, a duplicate event code and deleting an event that has bookings each answered 500 instead of 409 (the `P2039` problem fixed in `cfeebe8`). The fourth was a mistake in the script: it searched for the city `checkpur` when the city filter is an exact match by design. After the fix and the corrected script, **47 of 47 passed**:

- Admin created with `db:create-admin`; health with the database connected.
- Registration creates a `USER` even when the request asks for `ADMIN`; no password hash in responses; a duplicate email gets 409; a wrong password gets 401; the session cookie is `HttpOnly`.
- Admin login; `/auth/me` 401 without a session and 200 with one.
- Event creation by the admin; 403 for a customer; 409 for a duplicate code; 403 without an `Origin` and with another site's `Origin`; update; adding seats (12 of 12); list; case-insensitive search; filters.
- Quantities 0 and 11 refused with 400; booking without a session 401.
- **Concurrent bookings:** two bookings of 4 sent together for 5 seats gave one 201 and one 409, leaving 1 seat.
- Overbooking 409; a booking of 3 takes availability to 9; booking history; another user does not see the booking and gets 404 when cancelling it; the owner cancels and the seats return to 12; a second cancel gets 409.
- Deleting an event with bookings gets 409; without bookings, 200.
- Gather Match preferences saved and read back; recommendations.
- `SIGTERM`: exit code 0. After a restart, the booking, the seats and the preferences were all still there.
- An unknown event gets 404 with no database details; Turso enforces foreign keys (`PRAGMA foreign_keys` is 1) and refuses to delete a user who has bookings.

The throwaway database was then destroyed.

### Production setup

| Step | Result |
| --- | --- |
| Turso database `gather` (Singapore) | 3 migrations applied with `turso db shell`; the 12 schema objects are identical to Prisma's SQL |
| Demo events | `npm run db:seed:demo` pointed at Turso: 19 `DEMO-` events, 18 upcoming and one past ("Winter Jazz Evening", 7 December) |
| Render (Blueprint from `render.yaml`) | The token was missing at first, so the first deploy stopped with exactly "TURSO_AUTH_TOKEN is required when DATABASE_URL points to Turso (libsql://)". After the token was saved on the Environment page, it went live: Node.js 24.24.0, 357 packages, 0 vulnerabilities |
| Vercel | Root directory `frontend`, Vite; `VITE_API_URL=/api` and `VITE_SITE_URL` for Production and Preview; build and deploy succeeded |
| CI and automatic deploys | CI passed for `af6e140` and for `cfeebe8` (all 4 jobs). Render deployed `cfeebe8` by itself after CI passed |
| Admin account | Created by the user with `npm run db:create-admin` pointed at Turso; the database then held exactly 1 `ADMIN` |

### Live checks without an account

A shell script ran 32 checks with `curl` against the live site and API, with no account (a dummy cookie value where a cookie was needed). 31 passed. The failure was the script's choice of search: "JAZZ" found nothing because the only jazz event is in the past, and past events are left out of search by design. Searching for "NEON TIDES" and "neon tides" found the event each time.

- **API through the Vercel proxy:** health (database connected); 18 upcoming events; cities Ahmedabad, Bengaluru, Mumbai, New Delhi; unknown routes give a JSON 404; an unknown event gives 404 with no database details.
- **Sign-in required:** `/auth/me`, creating an event and cancelling a booking each answer 401 without a session.
- **Forgery protection:** a cookie request from another site's `Origin` gets 403; from the site's own `Origin` it is allowed, which shows the proxy passes `Origin` through.
- **Session cookie:** `Set-Cookie` passes through the proxy as `HttpOnly; Secure; SameSite=Lax; Path=/api`, with no `Domain`.
- **Website:** home page HTML; `X-Content-Type-Options`, `X-Frame-Options` and `Referrer-Policy` set; HSTS (`max-age=63072000; includeSubDomains; preload`). Refreshing `/explore`, an event page, `/my-bookings`, `/admin` and an unknown path all serve the app.
- **Bundle and SEO:** the JavaScript bundle calls `/api`, has a 60 s timeout and contains no `localhost:4000`; `robots.txt` points to the live sitemap, which lists 24 live URLs.
- **Render directly:** CORS allows only the site, with credentials, and gives another site nothing; no `X-Powered-By`; plain HTTP redirects to HTTPS.

### Live checks with accounts

Run from the browser on the live site. When the user's sign-in attempts are mentioned, the results are what the browser's network log recorded.

**Sign-in and registration**

| Check | Result |
| --- | --- |
| Admin login with a mistyped password | 401 "Invalid email or password" |
| Registering with the admin's email | 409 "An account with this email already exists" (Turso's unique constraint, answered as 409 since `cfeebe8`) |
| Registering a new customer | 201, role `USER`. This account was used for the customer checks |
| `/auth/me` signed in | 200 with the right role (`USER`, then `ADMIN` after the admin signed in), no password hash |

**Customer, before any test event existed**

| Check | Result |
| --- | --- |
| Booking the past demo event | 400 "Bookings are closed for past events"; its page shows a disabled **Bookings closed** button |
| Quantity 0, 11 or text | 400 each |
| Create, edit, delete and add seats as a customer | 403 each, "You do not have permission to perform this action" |
| `/admin` as a customer | "You don't have access to this page" |
| Cancelling a booking that does not exist | 404 |
| Gather Match | Music, Food & Lifestyle and Mumbai chosen in the form and saved; For You then ranked Neon Tides 80/100 and Coastal Kitchen 73/100 with their reasons |
| Search and filters | Searching for the venue "tidewater" found Neon Tides; the Comedy button showed the 3 comedy events; `/api/events/search` by category, city, maximum price and city plus category returned only matching events; an unknown category and a reversed date range gave 400 |
| Event details, My bookings | Complete details page; empty state |
| Side effects | Seats of the events involved unchanged (300 and 150) |

**Admin**

| Check | Result |
| --- | --- |
| Dashboard | 19 events (18 upcoming, 1 past), 6,879 seats available, 0 tickets booked |
| Create event (form) | `LIVE-CHECK-1`, 3 seats, 20 January 2027 at 6:00 PM, stored as 12:30 UTC (India is UTC+5:30). "Event created … is now on sale" |
| Duplicate code (form, lower case) | 409 "An event with this code already exists" |
| Delete an event without bookings | A second event, `LIVE-CHECK-2`, created and deleted through the confirmation dialog: 200, then 404 |
| Edit | Name and price (₹100 → ₹150) saved; code, date and seats unchanged |
| Add seats | 2 added: 5 of 5. Adding 0 seats: 400 |
| Book as admin | 1 ticket booked from the event page: "Booking confirmed", seats 5 → 4, shown under the admin's My bookings |

**Customer, on `LIVE-CHECK-1` (4 seats left)**

| Check | Result |
| --- | --- |
| **Concurrent bookings:** two bookings of 3 sent at the same moment | One 201, one 409 "Only 1 seat is available"; seats 4 → 1. No overbooking |
| Book the last seat (event page) | "Booking confirmed"; seats 1 → 0 |
| Book a sold-out event | 409 "This event is sold out" |
| My bookings | Only the customer's 2 bookings, not the admin's |
| Cancel the 3-ticket booking (My bookings, confirmation dialog) | "Booking cancelled … 3 of 5 seats are now available"; seats 0 → 3 |
| Cancel it again | 409 "This booking is already cancelled" |
| Cancel the admin's booking | 404 "Booking not found"; seats unchanged |

**Admin, last check**

| Check | Result |
| --- | --- |
| Delete `LIVE-CHECK-1`, which has bookings | The dialog refuses before calling the API ("2 tickets have been booked for this event"); a direct `DELETE` to the API gets 409 "This event has bookings and cannot be deleted"; the event stays |

### Restart, layout and console

| Check | Result |
| --- | --- |
| Data after a restart | Render's **Restart service** replaced the running instance (new instance started 14:32:13 UTC). The test event's name and seats (3 of 5), the customer's two bookings with their statuses, and the saved preferences were identical before and after. The customer was still signed in, so `JWT_SECRET` is stable across restarts |
| Mobile, 375 × 812 | Home, Explore, event details and My bookings: page width equals the screen (no sideways scrolling); the booking bar stays at the bottom of the event page |
| Desktop, 1280 × 800 | Explore shows the filter sidebar and every category; no sideways scrolling |
| Browser console | No JavaScript errors. The only entries are the browser's own "Failed to load resource" notes for responses the checks deliberately provoked (401, 400, 403, 404, 409) |

### Clean-up

With the user's approval, `LIVE-CHECK-1` and its 3 bookings were deleted from the Turso database with SQL matching both the event's id and its code, after counting exactly 3 bookings and 1 event to delete. Afterwards: 19 events (all `DEMO-`), 0 bookings. The test event's page answers 404, and the admin dashboard shows 6,879 seats across 18 upcoming events again. The user kept the admin account, their customer account and its saved preferences.

### Not verified

- Preview deployments: they share the production API through `vercel.json`, and signed-in changes from a preview should get 403 (its origin is not `CLIENT_URL`). Not tried.
- The keep-alive workflow runs only once it is on GitHub. Turso does not define what counts as activity, so whether a daily read prevents archiving is not confirmed.
- No load testing. Concurrency was checked with two simultaneous requests, as above.
- How long the free API takes to wake after sleeping. At 15:21 UTC, about 20 minutes after the previous check, `/api/health` answered `200` in 0.21 s: the instance was still awake (other traffic may have reached it), so no cold start was measured. Render's dashboard says a sleeping free instance "can delay requests by 50 seconds or more"; the frontend waits up to 60 seconds.

## Phase 20: motion and smooth scrolling

Prompt 20 asked for smooth scrolling and restrained animation across the site without rebuilding it. No dependency was added: the animations are CSS, scroll reveals use one shared `IntersectionObserver`, and the dialog exit and page fade use the browser's Web Animations API. How it fits together: [architecture.md](architecture.md#motion-and-scrolling). The backend did not change.

All local checks ran against a scratch copy of the development database (the original `backend/prisma/dev.db` was not touched), with a throwaway customer and a throwaway admin that exist only in that copy.

### Red and green

| Step | Result |
| --- | --- |
| `utils/motion.test.js` written first | **Red:** the file could not load `motion.js` (1 failed). **Green:** 16 passed |
| `ScrollManager.test.jsx`, `Reveal.test.jsx`, `Dialog.test.jsx` written first | **Red:** 3 files failed. ScrollManager and Reveal could not load their modules; Dialog had 2 failures ("keeps the last content on screen until the closing animation ends", "marks its variant for the opening animation") and 2 passes for behaviour that already existed |
| Green | 45 component tests passed, 165 logic tests passed |

Four problems were then found in the browser. Each got a test that failed before the fix:

1. **Back landed in the wrong place.** The position was restored while loading placeholders were still on the page; when they were replaced, Chrome's scroll anchoring moved it (restored at 2,600 px, ended at 3,426 px). New test "waits until loading finishes": 1 failed, 6 passed. Restoration now waits until no `aria-busy` placeholder is left.
2. **A new page scrolled smoothly to the top** (about 800 ms), because the site-wide `scroll-behavior: smooth` also applied to the jump. The tests were changed to expect `behavior: 'instant'`: 4 failed, then passed.
3. **A same-page `#section` link ended at y = 5.** The browser reports that change as a Back/Forward step with the first entry's shared key, so a saved position was restored instead. A new `scrollActionFor` test failed, then passed: a same-page hash change always scrolls to its section.
4. **A fresh visit to `/` opened part-way down,** from a position saved earlier in the same tab. Two new tests failed, then passed: the first page is restored only on a reload or Back/Forward, never on a fresh visit.

The guard for a malformed address such as `#%E0` was added together with its test, without a separate red run. Without it `decodeURIComponent` throws a `URIError` (reasoned from the code, not run).

### Checks in the browser

In the Claude browser pane (Chromium) against the local API, at desktop width:

| Check | Result |
| --- | --- |
| Site-wide settings | `scroll-behavior: smooth`, `scroll-padding-top` 120 px, `--motion` 1 |
| Scroll reveals | Cards below the fold stay hidden until they scroll into view, then fade up 0, 60, 120 ms … apart, capped at 300 ms |
| New page | Opens at the top at once |
| Back and Forward | Back restored 2,200 px and 1,500 px exactly; a reload restored 2,100 px; a fresh visit opened at 0 |
| `#section` link | Smooth scroll; the heading stopped at 120 px from the top, below the 102 px sticky header |
| Explore filters | Changing the category keeps the scroll position (600 px became 648 px because of the page's own results scroll) |
| Phone filter sheet | Slides up with a fading backdrop; the page cannot scroll behind it; on close the content stays during the exit animation, then the page unlocks |
| Register | A throwaway customer registered through the form |
| Gather Match | Preferences saved (toast); 4 scored cards faded in |
| Booking | Quantity 1 → 2 ticked up; the total ₹798 updated with a tick; the confirmation dialog opened with the check mark popping in, and closed with its exit animation |
| My bookings | Cancel dialog; the badge faded to Cancelled; the toast reported 150 of 150 seats |
| Console | No errors |

### Headless checks across sizes

A script drove headless Chrome over 8 pages (`/`, `/events`, an event, `/for-you`, `/login`, `/register`, `/about` and a 404) at 375, 768 and 1440 px wide, each with and without `prefers-reduced-motion`: 48 page loads.

| Check | Result |
| --- | --- |
| Sideways scrolling | None on any page (overflow 0) |
| Console errors | None |
| Layout shift (CLS) | 0 on 46 of 48 loads; desktop home 0.01 with motion and 0.008 without (well under the 0.1 "good" limit) |
| Reveals after scrolling to the bottom | None left hidden |
| Endless animations once loaded | Only the hero backdrop's slow drift, and only on the desktop homepage (the skeleton shimmer runs only while content loads) |
| Reduced motion | `--motion` 0, `scroll-behavior: auto`, every reveal shown at once with no animation, no drift, and the featured slideshow does not autoplay (no Pause button is shown; this was already the case before Prompt 20) |

A second script signed in to the admin overview through the login form:

| Check | Result |
| --- | --- |
| Count-up | Samples 2, 9, 13, 15, 17, 18, 19 for "19 events"; every figure ended exact (19, 18, 1, 6,879, 0 and "Not available") |
| Reduced motion | The figures appear at once (19 in the first sample) |
| Manage events | 10 rows, with the table's fade-up; no console errors, no sideways scrolling |
| Log out | `200` |

### Build and static checks

| Check | Result |
| --- | --- |
| Backend `npm run test:coverage` | 297 passed, 20 files (13.98 s); 96.81 / 94.01 / 97.91 / 97.07 %; nothing on stderr |
| Backend lint, `prisma validate`, `migrate diff --exit-code` | Clean; valid; no difference |
| Frontend `npm run test:unit` | 165 passed (13 files, 51 suites) |
| Frontend `npm run test:components` | 45 passed (6 files); no React warnings |
| Frontend lint `--deny-warnings` | No findings |
| `npm audit --omit=dev` (frontend) | 0 vulnerabilities |
| `npm run build` | Exit 0. JS 494.15 kB (154.08 kB gzip), up 8.0 kB; CSS 59.57 kB (11.29 kB gzip), up 9.65 kB, mostly the keyframes and animation utilities. After the placeholder fix below: JS 494.66 kB (154.19 kB gzip), CSS 60.07 kB (11.40 kB gzip), 5.34 kB under Vite's 500 kB warning |

### Deployment

| Step | Result |
| --- | --- |
| Commits | `e99345f` (deployment guide, keep-alive workflow, live screenshots from Prompt 19), `bfd75dd` (motion and smooth scrolling), `db9a499` (documentation), then `cefd0b6` (the placeholder fix below) |
| CI | GitHub Actions passed for `db9a499` and for `cefd0b6`: backend and frontend on Node 22 and 24, 4 of 4 jobs each |
| Website | Vercel reported both deployments complete. The live page then served the new files: the same CSS file name as the local build, a 494,149-byte script for `db9a499`, then new files for `cefd0b6` (a 494,660-byte script, the local build's size). The script calls `/api` and contains no `localhost:4000` |
| API | Not redeployed. Render's events show nothing after `cfeebe8`, and since that commit only `backend/README.md` has changed under `backend/`, so the live API already runs the current backend code. `/api/health` answered `200` |

### Layout shift found on the live site

The first headless run against the live site measured a layout shift of 0.044 on the phone homepage (0 locally). The browser's layout-shift entries showed why: the "Browse by category" section moved down 157 px when the featured events arrived, because the hero's loading placeholder was shorter than a loaded slide (no row of dots, shorter lines). Locally the API answers before the placeholder is painted, so it never showed. The placeholder was already like this before Prompt 20.

A script that holds every `/api` response for 900 ms reproduced it locally: 0.039 on phone, 0.02 on tablet and 0.01 on desktop. The placeholder now takes a loaded slide's height line for line, including the dots row (and its lower height without the Pause button under reduced motion). The same script then measured 0 at all three sizes, with and without reduced motion. This is a layout fix checked by measurement; there is no automated test for it, because jsdom does no layout. Lint, 165 logic tests, 45 component tests and the build passed before commit `cefd0b6`.

### Live checks

On https://gather-event-booking.vercel.app after `cefd0b6` was deployed.

**Headless Chrome, fresh profile (signed out):** the same 48 page loads as above (8 pages, 3 sizes, with and without reduced motion).

| Check | Result |
| --- | --- |
| Sideways scrolling, console errors | None |
| Layout shift | **0 on all 48 loads**, the phone homepage included |
| Endless animations | Only the hero drift on the desktop homepage |
| Reduced motion | `--motion` 0, no smooth scrolling, no reveal animation, no slideshow autoplay |
| Reveals after scrolling | One load (phone homepage) left 9 items unrevealed: its events had not arrived when the script read the page height, so it stopped scrolling before them. Checked by hand in the browser pane at 375 px: all 15 items revealed and fully opaque |

**Log in and Sign up (headless, signed out):** the card fades up; going from Log in to Sign up keeps the card and fades up only the form inside it; submitting each form empty shows its errors with the slide-in ("Email is required", "Password is required"; four errors on Sign up). No login or sign-up request was sent and there were no console errors.

**Browser pane, signed in as the admin (no data changed):**

| Check | Result |
| --- | --- |
| Settings | `scroll-behavior: smooth`, `scroll-padding-top` 120 px, `--motion` 1 |
| Fresh visit, new page, Back | Opened at 0; an event opened at the top; Back returned to exactly 2,200 px after the live API answered |
| Reload | Restored 1,800 px |
| `#section` link | Smooth scroll over about 600 ms; the heading stopped at 120 px, below the 102 px header |
| Explore | Filter panel fades up; cards use the 300 ms eased hover; choosing Music kept the position (500 → 548 px, as locally) and showed 3 events |
| Event page | Quantity 1 → 2 ticked up and 2 → 1 ticked down; the total changed ₹899 → ₹1,798 → ₹899 with the tick |
| Page fade and fixed bar | Arriving through a link fades the page (opacity 0 → 1); at 612 px wide the booking bar stayed at the bottom of the screen (681–780 px) after scrolling 900 px |
| Admin overview | The first figure counted 2, 8, 11, 14, 15, 17, 18, 19; the exact figures were 19, 18, 1, 6,879 and 0. Manage events: 10 rows with the fade-up |
| For You | The admin has no saved preferences, so the editor faded up with "Coming up next" (8 cards that reveal on scroll) |

**Booking, cancelling and Gather Match, run live with the author's approval** (signed in as the admin; these write to the production database):

| Check | Result |
| --- | --- |
| Book 1 ticket for Neon Tides | "Booking confirmed": 1 ticket, ₹899 and the booking ID. The dialog rose in and the check mark popped in. Seats 300 → 299 on the page and in the API |
| Close the confirmation | The content stayed on screen during the closing animation; the page stayed locked until the dialog closed, then unlocked |
| My bookings | One booking, Confirmed; its card faded in |
| Cancel it ("Cancel this booking?", then "Yes, cancel booking") | The badge changed to Cancelled with a 240 ms fade and the icon pop; the toast slid in: "1 seat for Neon Tides: An Indie Night is back on sale. 300 of 300 seats are now available." The API agreed (300 of 300); the Cancel button is gone; the filters show Cancelled 1 |
| Save preferences: Music, Comedy, Mumbai | Toast "Preferences saved"; the summary rose in; Best Matches, Based on Your Interests and Happening in Your City appeared with scores 80, 76, 55, 51, 48 and 48 out of 100; all 6 grid cards revealed on scroll |
| Afterwards | 18 upcoming events with 6,879 of 6,879 seats available, as before. No console errors |

Afterwards, with the author's approval, the admin's preferences were removed with the page's own **Reset preferences** button: the toast said "Preferences reset", For You went back to "Coming up next", and `GET /api/users/me/preferences` answered `saved: false` with no interests, city or budget. Left in production by these checks: only the admin account's cancelled booking (cancelled bookings are kept on record).

A side finding, not caused by Prompt 20: two interest chips clicked by script in the same instant registered only the second, because each click read the form state from before the other. A person cannot click that fast, and a separate click worked. The preferences form was not changed in this prompt.

### Not verified

- Safari and Firefox. Every check above ran in Chromium.
- Real phones and tablets. Phone and tablet sizes were emulated in desktop Chrome.
- Frame rates on slow devices were not measured. The animations use only opacity and transforms, which browsers can run off the main thread.
