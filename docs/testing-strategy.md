# Testing strategy

This document describes how Gather is tested and why. Results are in [test-report.md](test-report.md). How the tests drove the code is in [tdd-evidence.md](tdd-evidence.md).

## Goals

1. **Prove the business rules**, especially the ones that touch money and seats: no overselling, exact seat restoration, ownership, and closed bookings for past events.
2. **Test through the real HTTP API and a real database**, so routing, validation, authentication, transactions and constraints are all exercised together.
3. **Write the test first** for every backend rule and every piece of frontend logic (see [tdd-evidence.md](tdd-evidence.md)).
4. **Never touch development data.** Tests run on their own database file.

## Test levels

| Level | What | Tool | Where | Count |
| --- | --- | --- | --- | --- |
| API integration | HTTP requests to the Express app in-process, against a real SQLite file, checking responses **and** what is stored | Vitest 4 + Supertest 7 | `backend/tests/*.test.js` | 15 files, 262 tests |
| Process-level | Scripts and data read back by a separate Node process: `db:create-admin`, persistence across processes | Vitest + `child_process` | `createAdmin.test.js`, `persistence.test.js` | Part of the 262 |
| Unit (Gather Match engine) | The scoring and ranking function, called directly with a fixed `now` and hand-built events | Vitest | `gatherMatch.test.js` | Part of the 262 (32 tests) |
| Unit (frontend logic) | Pure functions: filters, sorting, form models, redirects, metadata, `robots.txt`, image candidates, Gather Match preferences and sections | Node's built-in `node:test` (no extra dependency) | `frontend/src/**/*.test.js` | 12 files, 148 tests |
| Manual UI checks | Pages, flows, responsive layout and accessibility in a browser against the running API | Browser | Recorded per phase in [test-report.md](test-report.md) and [ui-ux-audit.md](ui-ux-audit.md) | — |

Most backend tests go through the HTTP API. A few test helpers directly: cookie options and parsing (`sessionCookie.test.js`), the test-database guard (`testDatabase.test.js`) and the sitemap XML builder (`sitemap.test.js`).

The database is not mocked. The services are thin over Prisma, and their important behaviour (transactions, conditional updates, constraint errors) only shows up against a real database. The one exception is the rollback tests, which use `vi.spyOn` to make a single Prisma call fail.

## Backend test set-up

- **Separate database.**
  - `vitest.config.js` sets `DATABASE_URL=file:./prisma/test.db`.
  - `tests/setup/globalSetup.js` deletes `test.db`, applies the committed migrations before the run, and deletes the file again afterwards.
  - `tests/setup/resetDatabase.js` empties the tables before **every** test. It first checks that the configured database really is `test.db`, and stops the run if not (`testDatabase.test.js` covers that guard).
- **One file at a time.** `fileParallelism: false`, because every file shares one SQLite file.
- **Factories, not fixtures.** `tests/helpers/factories.js` creates users, admins, events and tokens for each test, with only the fields that test cares about. The opt-in demo seed is never used by tests.
- **Sessions.** `tests/helpers/session.js` reads `Set-Cookie` headers and builds cookies, so the cookie flow can be tested the way a browser uses it.
- **Concurrency.** Tests start several requests together with `Promise.all`, for example many bookings for the last seats or five cancellations of one booking. They then check the response codes **and** that the seat counts still add up (`expectSeatsAccountedFor`).
- **Failure paths.** Rollback tests make one step of a transaction throw, with `vi.spyOn` on the Prisma call, then check that nothing was half-applied: seats were not taken, or the status was not changed.
- **Coverage.** `npm run test:coverage` uses `@vitest/coverage-v8` over every file in `backend/src`, including files no test loads.

## Frontend test set-up

- Logic is kept out of components on purpose, so it can be tested as plain functions:
  - Explore filters: `utils/exploreFilters.js`
  - My bookings filters: `utils/bookingFilters.js`
  - Cancel-button rule: `components/bookings/bookingRules.js`
  - Admin form model: `components/admin/eventFormModel.js`
  - Admin list figures: `utils/adminEvents.js`
  - Post-login redirect: `utils/authRedirect.js`
  - Registration password rules: `pages/authValidation.js`
  - Page metadata and structured data: `utils/seo.js`
  - `robots.txt`: `utils/robots.js`
  - Image candidates and time formatting: `utils/events.js`, `utils/format.js`
- `npm test` runs `node --test`, which finds every `*.test.js` file. There are no extra dependencies and no DOM.
- Components and pages are verified by hand in a browser at the widths listed in [ui-ux-audit.md](ui-ux-audit.md). No browser-automation framework was added.

## Writing a test

1. Name it after the behaviour, in plain words: *"refuses to cancel the same booking twice and restores seats only once"*.
2. Check the outcome through the API (status and body), then check the database directly where the rule is about stored state: seats, status, totals, timestamps.
3. Run the new test and watch it fail for the right reason before writing the code. A test that passes immediately is a verification test and is recorded as one.
4. Run the **whole** suite before committing.

## Commands

```bash
cd backend
npm test                  # all API tests (Vitest + Supertest)
npm run test:coverage     # same run with coverage (report in backend/coverage/)
npm run test:watch        # re-run on change while developing

cd frontend
npm test                  # frontend logic tests (node --test)
npm run lint              # Oxlint
npm run build             # production build
```

## What is deliberately not automated

| Area | Why | How it is checked instead |
| --- | --- | --- |
| React components and pages | Adding a UI-testing stack (jsdom, Testing Library, Playwright) was out of scope, and the assessment's rules sit in the API | Manual browser checks per phase, plus the pure-logic unit tests |
| Frontend coverage | `node --test` is not configured to measure coverage | — |
| Other databases | The project uses SQLite only | The concurrency tests prove the conditional updates under SQLite's write model |
| `server.js` | It only starts the HTTP server; the tests use the app in-process | Starting the API with `npm run dev` and calling `GET /api/health` |
