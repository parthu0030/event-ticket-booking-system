# TDD evidence

This document explains how Gather was built test-first and what evidence of that exists. It also says plainly where the evidence is weaker. The last part keeps the record of the Prompt 10 audit, which re-checked the whole backend test-first.

- The latest results of every test run are in [test-report.md](test-report.md#final-run-for-submission).
- How the tests are organised is in [testing-strategy.md](testing-strategy.md).

## Red, Green, Refactor as applied here

**Backend features** (authentication, events, search, bookings, cancellation, admin rules, sitemap, Gather Match) were built in this order:

1. **Red.** Write Vitest + Supertest tests that describe the HTTP behaviour: status codes, response bodies, and what the database holds afterwards. Run them before the code exists and record how many fail and why. A test that passes at this point does not count as red evidence; it is recorded as a verification test instead.
2. **Green.** Write the smallest implementation that makes those tests pass, then run the **whole** suite, not only the new file.
3. **Refactor.** Improve names, extract helpers or tighten queries with the full suite still green. If a refactor changed behaviour, a test failed and the change was reconsidered. One example is in Phase 10 ([4.7 below](#47-an-event-deleted-while-an-admin-request-is-in-flight)), where a test that modelled a now-impossible sequence was removed, with the reason recorded.

**Frontend logic** used the same loop with Node's built-in test runner. The logic was kept in pure modules: Explore filters and sorting, My bookings filters, the cancellation rule, the post-login redirect, registration password rules, the admin event form model, page metadata, `robots.txt`, image candidates, and the Gather Match preference form and sections. Those modules were tested first. Pages and components have no automated UI tests; they were checked by hand in a browser against the running API.

## Business rules driven by tests

Each rule below was written as a failing test before the implementation, or, where noted in the phase records, added as a verification test. [test-report.md](test-report.md#key-business-rules-and-the-tests-that-cover-them) maps each one to its test names.

- Public registration always creates a `USER`; a `role` sent by the client is ignored. Passwords are 8–72 characters and at most 72 bytes (the bcrypt limit).
- An unknown email and a wrong password get the same login error.
- Only admins can create, update, delete or add seats to events. The role is read from the database on every request.
- Event codes are unique, ignoring case.
- An event's seat counts change only through add-seats or bookings, never through a normal update.
- Search shows upcoming events only and validates categories, date ranges and price ranges. `%` and `_` are treated as plain characters.
- A booking is 1–10 whole tickets, for an event that has not started, with enough seats free. Seats are taken by one conditional update, so concurrent requests never oversell.
- The booking belongs to the signed-in user, whatever `userId` the request sends. The ticket price is copied onto the booking.
- Cancellation is allowed only for the owner's `CONFIRMED` booking of an event that has not started. Another user's booking answers 404. The seats are restored exactly once, even when duplicate requests arrive together, and a failure rolls the whole cancellation back.
- An event with bookings cannot be deleted, so booking history is never lost.
- Gather Match preferences belong to the signed-in user only; a `userId` in the request is ignored. Budgets are whole paise, the minimum is never above the maximum, and only real event categories are accepted as interests.
- Gather Match never recommends a past or sold-out event. Scores follow the documented formula exactly, the ranking is deterministic, and no event appears in two sections.

## Test coverage by feature

Backend test files (final run: 297 tests, all passing):

| Feature | Test file | Tests |
| --- | --- | --- |
| Registration, login, current user, no secrets in logs | `auth.test.js` | 20 |
| Tokens, roles, admin access | `authorization.test.js` | 12 |
| Session cookie, logout, cross-site request protection | `session.test.js`, `sessionCookie.test.js` | 18 + 7 |
| Events: listing, search, cities, create, update, delete, add seats | `events.test.js` | 60 |
| Bookings: booking, history, ownership, cancellation, concurrency, rollback | `bookings.test.js` | 36 |
| Database persistence and constraints, checked from a separate process | `persistence.test.js` | 5 |
| Admin creation script, including refusing the example password | `createAdmin.test.js` | 4 |
| Environment configuration: the example `JWT_SECRET` is refused; a Turso address needs a token | `env.test.js` | 4 |
| Database driver chosen for a SQLite file or a Turso address | `databaseConnection.test.js` | 6 |
| Database errors no service handled, mapped to safe responses | `errorHandler.test.js` | 10 |
| Turso's form of duplicate and foreign-key errors recognised as 409 | `prismaErrors.test.js` | 4 |
| Graceful shutdown with a time limit | `shutdown.test.js` | 6 |
| Gather Match engine: scoring, ranking, exclusions, sections, config validation | `gatherMatch.test.js` | 36 |
| Gather Match preferences API: validation, persistence, ownership, reset | `preferences.test.js` | 36 |
| Gather Match recommendations API, with booking still working | `recommendations.test.js` | 14 |
| API conventions, health, sitemap, test-database guard | `app.test.js`, `health.test.js`, `sitemap.test.js`, `testDatabase.test.js` | 5 + 2 + 7 + 5 |

Line coverage from `npm run test:coverage` (final run), per area of `backend/src`:

| Area | Statements | Branches | Notes |
| --- | --- | --- | --- |
| `services/booking.service.js` | 100 % | 100 % | Booking and cancellation transactions |
| `services/event.service.js` | 98.24 % | 96.66 % | |
| `services/auth.service.js` | 93.33 % | 87.5 % | |
| `services/preference.service.js`, `services/recommendation.service.js` | 100 % | 100 % | Gather Match |
| `utils/gatherMatch.js` | 99.18 % | 95.95 % | The Gather Match engine. Lines 100 %. The branches left are defensive: interests that are not a list, an event that has started passed straight to the scorer, and the last tie-break steps |
| Controllers, routes, other utils, config | 100 % | 100 % | Every file, including `utils/shutdown.js`, `utils/prismaErrors.js` and `config/databaseAdapter.js`, except `config/env.js` and `config/loadEnv.js`. Their failure branches run in a separate process (`env.test.js`), which coverage does not count |
| Validators | 100 % | 80–100 % | |
| Middleware | 94.73–100 % | 50–100 % | |
| `server.js` | 0 % | 0 % | Starts the HTTP server; the tests use the Express app in-process, so this file is never loaded |
| **All files** | **96.81 %** | **94.01 %** | Functions 97.91 %, lines 97.07 % |

Frontend: 165 logic tests in 13 files cover the pure logic modules listed above and, since Prompt 20, the motion timing and scroll rules in `utils/motion.js`. 45 component tests in 6 files cover the booking flow, the Gather Match preferences form, the route guards, the dialog's closing animation, scroll restoration and scroll reveals ([red and green](test-report.md#phase-20-motion-and-smooth-scrolling)). Coverage is not measured for the frontend.

## Gather Match (Prompt 14)

Gather Match was built test-first in the same way. The full record is in [gather-match.md](gather-match.md#test-coverage); in short:

1. **Red.** The three new backend test files were run against the unchanged application. `gatherMatch.test.js` could not load its module. Of the 48 API tests, 46 failed (404 instead of 200, 400 or 401) and 2 passed; those 2 guard existing behaviour and are counted as verification tests. On the frontend, `gatherMatch.test.js` could not load its module and the new redirect-fallback test failed (122 tests, 120 passed, 2 failed).
2. **Green.** The engine, preferences API, recommendations API and migration were written until the new files passed (79 tests), then the whole suite: 259 backend tests and 148 frontend tests.
3. **Verification tests.** Coverage then showed three untested defensive branches. Three tests were added for them after the code, so they are not red evidence. Final backend total: 262.
4. **Refactor.** No separate refactor step is recorded for Gather Match. The scoring weights were in their own validated config file from the first implementation, and later clean-ups (such as a lint fix in the page) were made with both suites green.

## Final improvements (Prompt 16)

Prompt 16 acted on the recommendations of [project-file-report.md](project-file-report.md). The full record, with outputs, is in [test-report.md](test-report.md#phase-16-final-improvements).

1. **Red, then green, for every backend change.** The tests were written first and run against the unchanged code:
   - Gather Match configuration checks: 4 tests failed.
   - Central handling of database errors: 7 failed. 3 passed at once because they guard existing behaviour, so they count as verification tests.
   - Shutdown time limit: the test file could not load its module.
   - Refusing the example `JWT_SECRET` and admin password: 2 failed.

   The code was then written until they passed. The full suite went from 262 to 285 tests.
2. **Refactor.** `buildSections` now takes its section names from the same list the configuration check uses. The suite stayed green.
3. **Component tests were not test-first.** The 27 frontend component tests describe components that already worked, so they are verification tests. To show they are not vacuous, each component was broken on purpose (seven separate changes), and a test failed every time.
4. **Removed code.** `hasPreferences` in `frontend/src/utils/gatherMatch.js` was used only by its own test. Both were removed, so the frontend logic suite went from 148 to 147 tests. The production build is byte-identical to the one before.

## What the repository can and cannot prove

**Commits.** The history has 9 commits, all made on 2026-12-11. Each one is a phase, with the tests and the implementation together:

| Commit | Time | Test files changed | Source files changed | Phase |
| --- | --- | --- | --- | --- |
| `f8b9a81` | 11:59 | 2 | 45 | Project foundation |
| `575ec28` | 13:12 | 3 | 130 | Auth, events and bookings APIs; frontend |
| `19a768f` | 13:38 | 0 | 16 | Homepage, live search, city picker (frontend only, no backend change) |
| `678a3db` | 14:15 | 1 | 13 | Explore events page |
| `bb16553` | 14:40 | 5 | 26 | HttpOnly cookie sessions, logout, CSRF protection |
| `9fe3f75` | 15:08 | 4 | 17 | Booking management and cancellation |
| `a20390e` | 17:12 | 3 | 22 | Admin dashboard and event management |
| `cc2fa03` | 18:43 | 7 | 4 | TDD verification and backend quality audit |
| `3776ef8` | 19:28 | 5 | 46 | UI/UX, responsiveness, SEO and performance |

So the git history **cannot** show a red state on its own: there are no separate "failing test" commits. The history was not rewritten to add them, and no commit dates were changed.

**Where the red runs are recorded:**

1. [test-report.md](test-report.md#red-green-history): a table of every red and green run with its pass and fail counts, and per-phase sections that quote the failing assertions (for example `expected 403 to be 404`). They were written straight after each run.
2. The Phase 10 cycles below and the Phase 11 record in [ui-ux-audit.md](ui-ux-audit.md#tdd-record).
3. The AI conversation history in [`prompts/`](../prompts/README.md), which contains the actual commands and their full output, including the failing runs. It is the primary evidence that the tests were run before the code.

The raw test logs saved during development were temporary files and are not in the repository. The numbers in these documents were copied from them at the time.

**Where TDD was not strict**, as already recorded in the phase notes:

- **Phase 9 (admin):** 23 of the 24 new backend tests passed on their first run, because the behaviour already existed. They are recorded as coverage, not as red-green evidence.
- **Phase 5 (homepage, search dialog, city picker):** frontend-only work with no new automated tests, checked by hand in the browser.
- **Frontend UI:** pages and components have no automated tests.
- **Phase 11:** one red run (responsive images when the URL already asks for the largest width) was not saved, so it is not counted.

## Phase 10 audit (Prompt 10)

The sections below are the record of the Prompt 10 audit, carried out on 2026-12-11: how the project is tested, what was found, what was changed test-first, and what still is not covered. Every number in them comes from a run made during that audit; the final results are in [test-report.md](test-report.md#final-run-for-submission). Where a test passed the first time it ran, it is reported as a verification test, not as red-green evidence.

### 1. How the project is tested

| Layer | Tool | Where |
| --- | --- | --- |
| API, services and database | Vitest 4.1.12 + Supertest 7.3.2, in-process (no running server) | `backend/tests/*.test.js` |
| Coverage | `@vitest/coverage-v8` 4.1.12 (added in this audit) | `npm run test:coverage` in `backend/` |
| Frontend logic | Node's built-in test runner | `frontend/src/**/*.test.js` |
| Frontend pages | Oxlint, production build, manual checks in a browser against the running API | [test-report.md](test-report.md), Phases 4–10 |

**Test database.** The tests never use the development database.

- `tests/setup/globalSetup.js` deletes `backend/prisma/test.db` and rebuilds it from the committed migrations before a run. Since this audit it also deletes it after the run, so no test data stays on disk.
- `tests/setup/resetDatabase.js` empties the bookings, events and users tables before every test. Since this audit it first checks that the configured database is `prisma/test.db` and stops the whole run otherwise.
- `vitest.config.js` sets `DATABASE_URL=file:./prisma/test.db` and runs test files one at a time (`fileParallelism: false`), because they share one SQLite file.

**Test data.** Tests create their own records with `tests/helpers/factories.js` and remove them through the reset above. The opt-in demo seed (`npm run db:seed:demo`) is never used by tests.

### 2. Earlier test history (before this audit)

The features built in Prompts 01–09 have a red-green record in [test-report.md](test-report.md) ("Red-green history" and the TDD sections of each phase). Those records were written at the time and are not repeated here.

That report also shows where earlier phases were not strict TDD:

- In Phase 9, 23 of 24 new admin tests passed on their first run, because they described behaviour that already existed. They were recorded as coverage, not as red-green evidence.
- Frontend pages and components have no automated UI tests. They were checked manually in the browser in each phase.

This audit does not change or re-label any of that history.

### 3. Initial audit (before any change)

Baseline run, `npm run test:coverage`: **8 files, 140 tests, 140 passed, 0 failed, 0 skipped** (6.93 s).

| Metric | Covered | % |
| --- | --- | --- |
| Statements | 275 / 295 | 93.22 |
| Branches | 109 / 124 | 87.90 |
| Functions | 70 / 75 | 93.33 |
| Lines | 261 / 279 | 93.54 |

What the source and the tests showed:

| Area | Finding |
| --- | --- |
| Booking oversell guard | Covered. The 8-buyers-for-5-seats test reaches the conditional `updateMany` that only takes seats while enough remain |
| Cancellation double-restore guard | **Not covered** (`booking.service.js` line 101). The parallel-cancel tests pass, but SQLite runs Prisma's interactive transactions one at a time, so the second request is stopped by the earlier status check and never reaches this guard |
| Passwords | **Suspected bug.** The register schema limits passwords to 72 *characters*. bcrypt uses only the first 72 *bytes*. A probe confirmed it: a 40-character, 120-byte password matched a different password that shared its first 72 bytes |
| Admin script | `prisma/create-admin.js` had no upper password limit at all, and no tests |
| Search | **Suspected bug.** `q` goes into SQL `LIKE`, so `%` and `_` might act as wildcards |
| "Upcoming" rule | **Inconsistent.** Listings treated an event as upcoming while `date >= now`. Booking, cancellation and event creation treat `date <= now` as past |
| Event update and delete | Each looked the event up and then wrote. If the event was deleted in between, Prisma's "record not found" error (P2025) would reach the client as a 500 |
| Test safety | Nothing stopped `resetDatabase.js` from emptying another database if the configuration changed. `test.db` was left on disk after runs |
| Not covered at all | `src/server.js` (process start-up), the invalid-environment exit in `env.js`, and rethrow paths for unexpected database errors |

### 4. Red-Green-Refactor cycles in this audit

Each cycle: the test was written first and run, its failure was checked to be the expected one, and then the code changed. Raw outputs were saved during the session.

#### 4.1 Passwords longer than 72 bytes (API)

- **Red.** New case in `tests/auth.test.js`: registering with `'€'.repeat(40)` must give 400 with a clear message and create no account. Result: `AssertionError: expected 201 to be 400`, `Tests 1 failed | 19 skipped (20)`.
- **Green.** `src/validators/auth.validator.js` exports one `newPassword` rule. It keeps the 8–72 character checks and adds a UTF-8 byte check, with the message `Password is too long: accented letters and symbols count as more than one character`. A password over 72 characters still gets only the existing message, because that check stops the rest. Result: `Tests 20 passed (20)`.

#### 4.2 Passwords longer than 72 bytes (admin script)

- **Test bug found first.** The first run of the new `tests/createAdmin.test.js` failed 2 tests. One failure was the expected one. The other was a mistake in the test: it passed an `email` option to the `createUser` factory, which takes none and returns `{ user, token }`. The test was corrected and nothing in `src/` changed.
- **Red.** The script, run as a child process against the test database with a 120-byte `ADMIN_PASSWORD`, exited 0 and created the admin: `AssertionError: expected +0 to be 1`, `Tests 1 failed | 2 passed (3)`. The 2 passing tests (creates an ADMIN with a bcrypt hash; promotes an existing account without changing its password) describe existing behaviour.
- **Green.** `create-admin.js` reuses `newPassword` instead of its own rule. Result: `Tests 3 passed (3)`.

#### 4.3 Passwords longer than 72 bytes (registration form)

- **Red.** New `frontend/src/pages/authValidation.test.js` (4 tests). The byte-length case failed with `actual: undefined`, and the 3 tests of existing behaviour passed: `tests 4, pass 3, fail 1`.
- **Green.** `validateRegistration` checks `new TextEncoder().encode(password).length > 72` and shows the same message as the API: `tests 4, pass 4, fail 0`.

#### 4.4 `%` and `_` in the search text

- **Red.** New test in `tests/events.test.js`: with an event named "50% Off Comedy", `q=%` must return only that event and `q=_` must return nothing. Result: `expected [ 'Indie Night', …(3) ] to deeply equal [ '50% Off Comedy' ]`, so `%` matched every upcoming event.
- **Cause.** Query logging showed Prisma turns `contains` into ``LIKE ('%' || ? || '%')`` with no `ESCAPE` clause, so the search text cannot be escaped through Prisma.
- **Green.** `searchEvents` keeps the database filter (every literal match is also a `LIKE` match), then keeps only the rows whose name, venue, category or city contains the text literally. Result: `Tests 57 passed (57)`.
- **Same run.** Four other new search tests passed on their first run: `q` matches the city, the price bounds are inclusive, the date bounds are inclusive, and an inverted price range is rejected. They are verification tests.

#### 4.5 An event at the exact moment it starts

- **First run was not a valid red.** The test froze the clock at the event's start time with `vi.useFakeTimers({ toFake: ['Date'] })`, but signed the customer's token before freezing it. Two days later, in frozen time, the token had expired, and the booking returned 401. The token is now signed after the clock is frozen.
- **Red.** Booking at that instant was refused ("Bookings are closed for past events"), but `GET /api/events` still listed the event: `expected [ 'Starting Now' ] to deeply equal []`.
- **Green.** `upcoming()` in `event.service.js` uses `gt` instead of `gte`. Result: full suite `Tests 150 passed (150)`. The frontend's `isPastEvent` already used `<=`, so it needed no change.

#### 4.6 Guard against running tests on another database

- **Red.** New `tests/testDatabase.test.js` (5 tests). It must allow `file:./prisma/test.db` and refuse the dev database (relative and absolute path) and `not-a-test.db`. It also checks that the database this run actually uses is the test one. All 5 failed because `assertTestDatabase` did not exist (`TypeError … is not a function`).
- **Green.** `assertTestDatabase` resolves both URLs with the app's own `resolveDatabaseUrl` and compares them. `resetDatabase.js` calls it before registering any reset. `globalSetup.js` gained a `teardown` that deletes `test.db`. Result: `Test Files 10 passed (10)`, `Tests 166 passed (166)`, and `prisma/test.db` was gone afterwards.
- **Checked against real data.** An attempt to point a run at the development database itself was blocked by the session's safety rules. Instead, a scratch config pointed the suite at a *copy* of the development database, which held 19 events. The run stopped with `Refusing to run tests against file:…/guard-check.db; tests only use file:./prisma/test.db` and ran no tests, and the copy still had 19 events. A first attempt with a shell `DATABASE_URL` showed that Vitest's own `env` setting wins over the shell, so that route was already safe.

#### 4.7 An event deleted while an admin request is in flight

- **Red.** New tests replay the race deterministically: the event is deleted, but the request's first lookup still returns it. Update and delete answered `500 Internal server error` (`expected 500 to be 404`, 2 failed). Add seats already answered 404 (1 passed), because it looks the event up again after writing.
- **Green and refactor.**
  - `updateEvent` and `deleteEvent` no longer look the event up first. The single write decides, and a new `isRecordNotFoundError` (P2025) in `utils/prismaErrors.js` maps "not found" to `404 Event not found`.
  - `addSeats` lost its first lookup, which was redundant: it already looked the event up after the write.
  - Duplicate-code mapping and not-found mapping now share one `eventWriteError` function.
- **A test removed.** After the refactor, the add-seats case failed. The replay modelled a lookup before the write that no longer exists, so the sequence it described could no longer happen. That case was removed; the existing "404 when adding seats to an unknown event" test still covers a missing event. Final result: `Test Files 11 passed (11)`, `Tests 173 passed (173)`.

### 5. Verification tests (passed on first run)

These tests were added for requirements that had no direct test. They passed the first time, which shows the existing code already behaved correctly. To make sure they would catch a regression, two guards were removed temporarily and the tests re-run. `git diff` confirmed the source was restored afterwards.

| File | Tests | What they verify |
| --- | --- | --- |
| `bookings.test.js` | Stored record | One ticket is stored for the **signed-in** user even when the body sends someone else's `userId` and a fake `totalPriceInPaise`. Event, quantity, unit and total price, CONFIRMED status, `cancelledAt` null, `createdAt` inside the request window, seats 10 → 9 |
| | Exact seats | Booking exactly the 4 seats left succeeds; the next booking gets 409 "This event is sold out" |
| | Quantities | 0 and −2 give "Book at least 1 ticket", 1.5 "Quantity must be a whole number", 11 "You can book up to 10 tickets at a time", `"2"` "Quantity must be a number". Nothing is booked and seats are unchanged |
| | Booking rollback | If saving the booking fails inside the transaction, the response is 500, the seats are given back and no booking exists |
| | 4 + 4 on 5 seats | Two concurrent 4-ticket bookings: one 201 and one 409 "Only 1 seat is available". 1 seat left, exactly one CONFIRMED booking of 4 |
| | Mixed concurrency | A cancellation and three bookings at once: every seat is either available or held by a CONFIRMED booking, and availability never goes below 0 |
| | Stale read | Replays the race a database with concurrent transactions would allow: the booking was read as CONFIRMED, but it had already been cancelled. The response is 409 and the seats are not restored a second time |
| `persistence.test.js` | Survives a restart | A user, event and booking made through the API are read back by a **separate Node process** with a new Prisma client, with the links between them intact and no password hash |
| | Constraints | Duplicate email and duplicate event code are refused by the database (P2002). A user or event with bookings cannot be deleted (P2003, `ON DELETE RESTRICT`). A booking for a missing user or event cannot be stored (P2003) |
| `events.test.js` | Search | Listed in 4.4 |

**Mutation checks.**

| Temporary break | Tests that failed |
| --- | --- |
| Removed the cancellation guard (`count === 0` throws 409) | 1: the new stale-read test (`expected 200 to be 409`). No earlier test noticed, which confirms the coverage gap in section 3 |
| Removed `availableSeats: { gte: quantity }` from the booking update | 6: more than available, sold out, 8 buyers for 5 seats, exact seats, 4 + 4, mixed concurrency (seats reached −1) |

### 6. Bugs found and fixed

| # | Bug | Effect | Fix | Test |
| --- | --- | --- | --- | --- |
| 1 | Registration accepted passwords over 72 bytes | bcrypt ignored the rest, so a different password with the same first 72 bytes also signed in | Byte check in `newPassword` | `auth.test.js` |
| 2 | The admin script had no maximum password length | Same truncation for admin accounts | Script uses `newPassword` | `createAdmin.test.js` |
| 3 | The register form only counted characters | Such passwords reached the API before being refused | Same byte check in `authValidation.js` | `authValidation.test.js` |
| 4 | `%` and `_` in the search text were SQL wildcards | `q=%` returned every upcoming event | Literal re-check after the query | `events.test.js` |
| 5 | Listings included an event at the exact instant it started | It showed as bookable while booking refused it | `gt` instead of `gte` | `events.test.js` |
| 6 | An event deleted during an update or delete gave 500 | A misleading server error, logged as a failure | Write first, map P2025 to 404 | `events.test.js` |

Bugs 5 and 6 are narrow races: one needs the request to land on the exact millisecond, the other two admins acting on the same event at once. Both are fixed because the rule should hold everywhere, not because they were seen in use.

### 7. Code quality review

| Area | Result |
| --- | --- |
| Separation of concerns | Routes → validation middleware → controllers (HTTP only) → services (rules and Prisma) → utils. Unchanged |
| Validation | Zod schemas per route; unknown fields such as `role` and `userId` are dropped. The password rule now lives in one place (`newPassword`) and serves both registration and the admin script |
| Error handling | One error handler: `ApiError`, Zod errors, malformed JSON, safe 4xx errors; anything else is a logged 500 with no details sent. Event writes now map P2025, P2002 and P2003 to 404 or 409 in one place |
| Authentication and authorization | Unchanged and covered by 57 tests (auth 20, authorization 12, sessions 18, cookies 7), plus 3 for the admin script. The user ID always comes from the verified token and is loaded from the database, never from the request |
| Transaction boundaries | Booking and cancellation each run in one `prisma.$transaction`, with conditional updates so that concurrent requests cannot oversell or double-restore. Rollback is tested for both |
| Duplication | `addSeats` looked the event up twice; now once. The test-only Proxy that made one query fail became `replaceInTransaction`, used by three tests |
| Unused code | No unused modules. Two exported constants (`EVENT_CATEGORIES`, `MAX_TICKETS_PER_BOOKING`) are only used in their own file; they were left as they are. The new `BCRYPT_MAX_BYTES` is not exported |
| Naming | Consistent with the codebase; new names describe intent (`eventWriteError`, `assertTestDatabase`, `expectSeatsAccountedFor`) |
| Secrets | None in `src/`. `JWT_SECRET` must come from the environment (32+ characters) or the API refuses to start. The only secret in the repository is the test-only JWT secret in `vitest.config.js` |
| HTTP status codes | 201 for register, event creation and booking; 200 otherwise; 400 validation; 401 no or invalid session; 403 wrong role or origin; 404 missing; 409 conflicts (duplicates, no seats, already cancelled, event has bookings) |
| Static analysis | The backend has no linter configured. The frontend's Oxlint run exits 0 |

No abstractions were added beyond what the fixes needed. A repository layer or service classes were considered and not added, because the services are short and already depend only on Prisma.

### 8. Commands and results after the audit

```bash
cd backend
npm test                 # 11 files, 173 tests: 173 passed, 0 failed, 0 skipped (8.07 s)
npm run test:coverage    # same tests plus coverage (9.00 s)

cd ../frontend
npm test                 # 96 tests: 96 passed, 0 failed, 0 skipped
npm run lint             # exit 0
npm run build            # exit 0; JS 496.55 kB (151.84 kB gzip), CSS 46.90 kB (9.20 kB gzip)
```

| Coverage | Before | After |
| --- | --- | --- |
| Statements | 93.22 % (275/295) | **94.48 %** (291/308) |
| Branches | 87.90 % (109/124) | **91.40 %** (117/128) |
| Functions | 93.33 % (70/75) | **93.90 %** (77/82) |
| Lines | 93.54 % (261/279) | **94.73 %** (270/285) |

`booking.service.js` is now fully covered. Still not covered:

- `src/server.js`, the process entry point (listen and shutdown).
- The invalid-environment branch in `env.js`.
- `errorHandler.js` line 36 (an error after the response has started).
- The rethrow of unexpected database errors in `auth.service.js` and `event.service.js`.
- A few validator branches.

None of these holds a business rule. `prisma/create-admin.js` runs in a child process, so coverage does not count it, but `createAdmin.test.js` tests it.

### 9. Remaining gaps

- Concurrency is tested on SQLite only. The booking and cancellation guards are conditional updates, which also hold on databases that run transactions concurrently. On those databases the stale-read case is covered by the replay test, not by a real race.
- `contains` search is case-insensitive only for ASCII letters (a SQLite `LIKE` limit).
- There is no rate limiting on login or registration.
- A booking request has no idempotency key. The page disables the button while a booking is sent, and a real double-click made one booking, but two scripted requests would make two.
- Login does not apply the 72-byte limit. A user whose password is exactly 72 bytes could also sign in with that password plus extra characters, because bcrypt ignores them.
- Frontend pages have no automated UI tests; they are checked by hand (see [test-report.md](test-report.md), Phase 10).
