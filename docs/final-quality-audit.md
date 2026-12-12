# Final quality audit

An audit of the whole project before submission (Prompt 13, 2026-12-11). Every check below was run on this machine against the code at commit `3776ef8` plus the documentation, screenshots and AI history added afterwards. No application code changed during the audit; the only file removed is an empty placeholder (issue 1).

Environment: macOS, Node 25.2.1, npm 11.6.2, SQLite through Prisma 7.10.1.

> **Historical record.** The figures below (test counts, coverage, bundle sizes, file counts) describe the project at the time of this audit. Later work, such as Gather Match (Prompt 14) and the final improvements (Prompt 16), changed them. The current results are in [test-report.md](test-report.md#final-run-for-submission). Statements that the project is not deployed were true then; it has been live since 2026-12-12 ([deployment-guide.md](deployment-guide.md)), and the website now sends some of the headers issue 10 mentions (`X-Content-Type-Options`, plus `X-Frame-Options`, `Referrer-Policy` and HSTS). There is still no Content-Security-Policy.

**Severity:** Critical (data loss, security breach, broken core flow) · High (a required feature wrong for some users) · Medium (a real weakness with limited impact) · Low (minor, or hardening) · Info (reviewed, no defect).

## Summary

| | Result |
| --- | --- |
| Issues found | 18: 0 critical, 0 high, 2 medium, 7 low, 9 info |
| Fixed during this audit | 1 (issue 1) |
| Left as they are, with reasons | 17 (2 of them need the author: issues 16 and 17) |
| Backend tests | 180 passed, 0 failed, 0 skipped |
| Frontend tests | 119 passed, 0 failed, 0 skipped |
| Functional checks against the running app | 47 passed, 0 failed (API), plus the customer and admin journeys in the browser |
| Lint | Frontend: 0 errors, 0 warnings. Backend: no linter is configured |
| Production build | Succeeds, with no warnings |
| Dependency audit | 0 known vulnerabilities in either app |
| Console | No React warnings or errors on any page |
| Fresh clone | A clean `git clone` of the commit installs with `npm ci`, migrates a new database, passes every test, lints and builds |
| GitHub | Public repository created and pushed; contents, README and diagrams checked on GitHub (section 13) |

## 1. Backend audit

| Check | Command or method | Result |
| --- | --- | --- |
| Dependencies install and resolve | `npm ls --depth=0` | Exit 0. 11 direct dependencies, none missing or invalid. `npm ls --all` lists only unmet *optional* peers (TypeScript, Vitest browser mode, OpenTelemetry), which this project does not use |
| JavaScript syntax | `node --check` on the 56 tracked `.js` files in `backend/` | 0 errors |
| Imports and exports | A script that resolves every relative import from `src/server.js`, the scripts and the tests | No missing imports. No unreachable files. Four exported constants are only used inside their own file (issue 3) |
| Express configuration | Read `src/app.js` | `x-powered-by` off; CORS limited to `CLIENT_URL` with credentials; JSON body limit 100 kB; origin check on every `/api` route; JSON 404 and error handlers last |
| Route registration | Read `src/routes/` | All 11 required endpoints, plus logout, me, cities, event by id, health and sitemap. Fixed paths are registered before `/:id` |
| Middleware order | Read the routes | `authenticate` before `authorize` before `validate` before the controller. Booking routes use a router-level `authenticate` |
| Authentication | Tests, and the functional checks | Cookie and Bearer both work. Missing, malformed, forged-signature, `alg: none` and expired tokens all get 401 |
| JWT verification | Read `src/utils/token.js` | HS256 only (`algorithms: ['HS256']`), expiry checked, the payload carries only the user id. The role is re-read from the database on every request |
| Password hashing | Read `src/services/auth.service.js` | bcrypt, cost 10. Passwords over 72 bytes are refused. A dummy hash is compared for unknown emails, so timing does not reveal which accounts exist |
| Role-based authorization | Tests, and the functional checks | Customers get 403 on create, update, delete and add-seats |
| Request validation | Read the Zod schemas; tests | Every body and query is validated. Seat counts cannot be edited directly |
| Error handling | Read `src/middleware/errorHandler.js` | Known errors map to 4xx JSON. Anything else is logged on the server and answered with a generic 500, with no stack trace |
| Prisma configuration | `npx prisma validate` | Exit 0, "The schema at prisma/schema.prisma is valid" |
| Migrations | `npm run db:status`; `npx prisma migrate diff --from-migrations prisma/migrations --to-schema prisma/schema.prisma --exit-code` | Exit 0, "Database schema is up to date!"; exit 0, "No difference detected" |
| Environment variables | Compared `.env.example` with the code | Every variable the code reads is documented. `JWT_SECRET` is required and must be at least 32 characters; the server refuses to start otherwise |
| Unhandled rejections and exceptions | Read `server.js`; Express 5 forwards rejected async handlers to the error handler | No handler swallows errors. Nothing was printed to stderr during the test run |
| Deprecated APIs | Test and build output | No deprecation warnings |

## 2. Frontend audit

| Check | Command or method | Result |
| --- | --- | --- |
| Lint | `npm run lint` (oxlint 1.97 with the project's `.oxlintrc.json`) | Exit 0, no warnings. The default rule set already includes `react-hooks/exhaustive-deps` and `react/jsx-key`; both were confirmed to fire on a deliberately broken sample file |
| Stricter rules, run once and not added to the config | `oxlint -D react/jsx-key -D react/no-array-index-key -D react/jsx-no-target-blank -D react/no-danger -D eslint/no-unused-vars src` | 0 findings |
| Newer effect-dependency rule | `oxlint -D react/exhaustive-effect-dependencies src` | 8 findings, all intentional (issue 5) |
| Accessibility lint | `oxlint --jsx-a11y-plugin src` | 30 warnings, all reviewed (issue 6) |
| Imports | The same import-graph script, from `src/main.jsx` and the tests | No missing imports, no unreachable files |
| Unsafe HTML | Searched for `dangerouslySetInnerHTML`, `innerHTML`, `eval` and `new Function` | None. The structured-data script escapes `<` (covered by `seo.test.js`) |
| Session storage | Read `src/services/api.js` | The token stays in the HttpOnly cookie. `localStorage` holds only a `'1'` hint |
| Production build | `npm run build` | Exit 0, no warnings. JavaScript 464.20 kB (145.01 kB gzipped), CSS 47.89 kB (9.34 kB gzipped). Admin pages are split into their own chunks |

### Browser check

Run in the desktop app's browser against `npm run dev` (frontend) and the API on port 4000, at 1024 px and 375 px wide. For each page the check scrolled to the bottom, then read the console, failed requests, broken images and horizontal overflow.

| Pages | Console warnings | Failed requests | Broken images | Horizontal overflow |
| --- | --- | --- | --- | --- |
| Home, Explore, Explore with search, category, city and sort, event details, login, register, about, terms, 404 page | None | None | None (21 images on Home) | None at either width |
| My bookings, profile, admin overview, Manage events, Create event (signed in) | None | None | None | None at 375 px |
| Unknown event (`/events/does-not-exist`) | None | The expected 404 from the API, which the page shows as "Event not found" (issue 13) | — | None |

Signed-out visits to `/my-bookings` and `/admin/events` redirect to `/login`.

## 3. Functional testing

### API, against the running server and the development database

A script (not part of the repository) created throwaway accounts with random passwords that were never printed, created `AUDIT-` events, ran the checks below, and then deleted everything it had made. Before: 1 user, 19 events, 0 bookings. After: the same, with every seat available again.

| Area | Checks | Result |
| --- | --- | --- |
| Customer journey | Register (a `"role": "ADMIN"` in the body is ignored), HttpOnly cookie, log in, the same 401 for a wrong password and an unknown email, browse upcoming events in date order, text search, category, city and price filters, min-above-max refused, details, book 2, seats 25 → 23, booking listed in My bookings, cancel, seats 23 → 25, second cancel 409 | 16 passed |
| Admin journey | Admin log in with the role read from the database, create, duplicate code in another case refused (409), update, seat counts not editable through update, add 5 seats (total and available both rise), search, delete refused for an event with booking history (409), delete allowed for an event without bookings and then 404 | 9 passed |
| Security | Customer cannot create, update, delete or add seats (403); cannot cancel another user's booking (404, existence hidden); registration cannot create an admin; invalid, forged and `alg: none` tokens refused (401); invalid input refused (400); no password or hash in any response; cookie request from another origin refused (403); CORS answers only the frontend origin; no `X-Powered-By`; error bodies carry no stack trace | 12 passed |
| Database and concurrency | See section 4 | 10 passed |

One check failed on the first run because the script expected `/auth/me` to return `{ data: { user } }`. The API returns `{ data: user }`, which is what [api-documentation.md](api-documentation.md) says, so the script was corrected and the whole run repeated: **47 passed, 0 failed**.

### In the browser

| Journey | Steps | Result |
| --- | --- | --- |
| Customer | Register (mismatched passwords blocked first), signed in automatically, search "night" (3 results), Comedy filter (1), open the event, raise the quantity to 2, book (confirmation: 2 tickets, ₹998), seats 90 → 88, My bookings shows it, cancel with confirmation, status Cancelled and no cancel button, seats back to 90 | Works |
| Admin | Same account promoted to admin in the database, overview page, Create event submitted empty (12 fields flagged, focus moved to the first), filled and created, edited the name, added 15 seats (40 → 55), deleted, log out (cookie cleared, `/auth/me` then 401) | Works |

The browser test account and its cancelled booking were deleted afterwards.

## 4. Database audit

| Check | Result |
| --- | --- |
| Persistent database | SQLite file `backend/prisma/dev.db`, configured by `DATABASE_URL`. `fileMustExist: true`, so a wrong path fails instead of creating an empty database |
| Schema | Users, events and bookings. Unique `users.email` and `events.code`. Indexes on event date, category and city, and on booking user and event. Money in integer paise |
| Relationships | Both booking foreign keys use `ON DELETE RESTRICT`. `PRAGMA foreign_keys` is 1, `PRAGMA foreign_key_check` finds nothing, and inserting a booking for a user that does not exist is refused by the database |
| Unique event codes | Codes are upper-cased before saving, so a code differing only in case gets 409 |
| Migrations | 2 migrations; status up to date; no drift from the schema |
| Seed data | Optional demo data only (`npm run db:seed:demo`, codes start with `DEMO-`). The first admin comes from `npm run db:create-admin` and `.env` |
| Transactions | Booking and cancellation each run in one transaction with a conditional update |

| Edge case | Result |
| --- | --- |
| Two users book the last seats at the same moment (3 seats, 2 + 2) | One 201, one 409, 1 seat left |
| 8 buyers at once for 5 seats | 5 succeed, 3 get 409, 0 seats left, exactly 5 booking rows |
| Booking more than available | 409 `Only 1 seat is available` |
| Quantity 0, −2, 1.5, `"1"` and 11 | All 400 |
| Booking a past event; creating a past event | 400; 400 |
| Cancelling an already cancelled booking | 409 |
| Cancelling after the event started | 400, seats unchanged |
| Three cancellations of one booking at the same moment | One 200, two 409, seats restored exactly once |
| Adding seats | Total and available rise together, capped at 100,000 |
| After all of the above | For every test event, seats never went below zero, and total = available + confirmed tickets |

## 5. Authentication and security audit

| Area | Finding |
| --- | --- |
| Secrets in the repository | All 224 files that would be published were scanned, including every file inside the two AI-history zips. No private keys, JWTs, API keys or bcrypt hashes were found. The real `JWT_SECRET` and `ADMIN_PASSWORD` values from `backend/.env` appear nowhere |
| Environment files | `backend/.env`, `frontend/.env`, `dev.db`, `node_modules`, `dist` and `coverage` are git-ignored and were confirmed absent from the file list. Only the two `.env.example` files are included, with placeholder values |
| Personal data | Commits use the GitHub no-reply address. The AI history is redacted ([prompts/README.md](../prompts/README.md#redactions)). The only email addresses in plain files are on `example.com`. The transcript shows the local admin login, which is on the reserved `.test` domain (issue 18) |
| SQL injection | All queries go through Prisma with parameters. No raw SQL in `src/` |
| Unsafe HTML rendering | None (section 2) |
| Authentication practices | HttpOnly, SameSite=Lax cookie, Secure in production; HS256 with a 32-character minimum secret; bcrypt; the same error for unknown emails and wrong passwords; role re-read on each request |
| CORS and CSRF | Only `CLIENT_URL` is allowed, with credentials. Cookie requests that change data must come from that origin |
| Authorization | Every write route requires sign-in; every event write requires ADMIN; booking ownership comes from the session, never from the request |
| Known weaknesses | No rate limiting (issue 9); no security headers (issue 10); stateless logout and the token in response bodies (issue 12) |

Passing these checks and `npm audit` does not make the application completely secure. They cover the risks listed above, not every possible attack.

## 6. Dependency audit

| App | `npm audit` | Production only (`--omit=dev`) | Deprecated | Outdated |
| --- | --- | --- | --- | --- |
| Backend | 0 critical, 0 high, 0 moderate, 0 low | 0 | `prebuild-install` 7.1.3, a transitive install-time dependency of `better-sqlite3` (issue 7) | `@vitest/coverage-v8` 5.1.2 exists; 4.1.12 is kept to match Vitest 4 (issue 8) |
| Frontend | 0 critical, 0 high, 0 moderate, 0 low | 0 | None | None |

No dependency was upgraded or added.

## 7. Test results

| Suite | Command | Exit | Passed | Failed | Skipped | Time |
| --- | --- | --- | --- | --- | --- | --- |
| Backend (Vitest + Supertest, real SQLite test database) | `npm run test:coverage` | 0 | 180 | 0 | 0 | 8.95 s |
| Frontend (`node:test`, logic only) | `npm test` | 0 | 119 (38 suites) | 0 | 0 | 0.3 s |

Backend coverage: statements 94.76 %, branches 91.53 %, functions 94.44 %, lines 95.00 %. `src/server.js` is 0 % because the tests load the app without starting a server.

There are no component or end-to-end browser tests. The UI was checked by hand (section 3).

## 8. Build results

| Check | Command | Exit | Notes |
| --- | --- | --- | --- |
| Frontend production build | `npm run build` | 0 | No warnings. Run again after issue 1 was fixed: still exit 0 |
| Frontend lint | `npm run lint` | 0 | No warnings |
| Backend build | None configured | — | The backend runs directly on Node. Syntax was checked with `node --check` (section 1) |
| Backend lint | None configured | — | Issue 4 |
| Database migration check | `npm run db:status`, `prisma validate`, `prisma migrate diff` | 0 | Section 1 |

### Fresh clone

To check that the repository works on its own, commit `b404bd1` was cloned into an empty folder and set up from scratch, following the README:

| Step | Command | Exit | Result |
| --- | --- | --- | --- |
| Clone | `git clone` | 0 | 224 files |
| Backend install | `npm ci` | 0 | 337 packages |
| Backend environment | `.env` copied from `.env.example`, with a newly generated `JWT_SECRET` | — | — |
| Database | `npm run db:deploy` | 0 | "All migrations have been successfully applied" |
| Backend tests | `npm test` | 0 | 180 passed |
| Frontend install | `npm ci` | 0 | — |
| Frontend tests | `npm test` | 0 | 119 passed |
| Frontend lint | `npm run lint` | 0 | — |
| Frontend build | `npm run build` | 0 | Same bundle sizes as above |

## 9. Console warnings

None from React, React Router or Vite on any page checked. The console showed only Vite's connection messages and React's suggestion to install DevTools. The two "Failed to load resource: 404" lines on the unknown-event page are expected (issue 13).

## 10. Runtime errors

None. The backend printed nothing to stderr during the tests or the functional checks. No uncaught errors appeared in the browser.

## 11. Issues

| # | Severity | File or component | Description | Fix, or why it stays | Verification |
| --- | --- | --- | --- | --- | --- |
| 1 | Low | `frontend/src/assets/.gitkeep` | An empty placeholder folder left by the Vite template. Nothing uses it | **Fixed:** removed | No references in the repository; build and lint still pass |
| 2 | Info | `frontend/src/utils/images.test.js` | Tests image helpers that live in `utils/events.js`, so the file name does not match its module | Kept. The test report refers to it by name; renaming changes nothing for users | 119 frontend tests pass |
| 3 | Info | `ADMIN_PAGE_SIZE`, `MAX_TICKETS_PER_BOOKING`, `EVENT_CATEGORIES`, backend `SESSION_COOKIE` | Exported, but only used inside their own file | Kept. They are used, and exporting them documents the limits | Import-graph script |
| 4 | Low | `backend/` | No linter is configured. Only syntax is checked | Not added: it would mean new dev dependencies and a rule set this late. Reported instead | `node --check`, 0 errors; coverage above 94 % |
| 5 | Info | `ScrollRail`, `FeaturedCarousel`, `MyBookingsPage`, `ScrollToTop`, `useAsync`, `CategoryNav`, `ManageEventsPage`, `ExploreEventsPage` | oxlint's newer `exhaustive-effect-dependencies` rule flags 8 effects | Kept. Each one re-runs on purpose when a value changes (scroll to top on a new page, refocus after "Load more", re-measure when the content changes). `useAsync` is keyed on a request key on purpose. The standard `exhaustive-deps` rule reports none of them | Each effect read; browser check found no extra requests or renders |
| 6 | Info | Several components | 30 accessibility-lint warnings: 18 suggest a native tag instead of an ARIA role, 3 flag `autoFocus` on the first form field, 2 are false positives in `EventForm` (a `<datalist>` option, and a label whose text is in a nested `<span>`), and 7 concern the ARIA patterns in the dialog backdrop, search box and city picker | Kept. The roles follow the ARIA patterns; dialogs close with Escape | Keyboard and screen-reader checks in [ui-ux-audit.md](ui-ux-audit.md) |
| 7 | Low | `better-sqlite3` → `prebuild-install` 7.1.3 | Marked deprecated by its author | Cannot be fixed here: it comes with the Prisma SQLite adapter, and it runs only at install time | `npm audit`: 0 vulnerabilities |
| 8 | Info | `@vitest/coverage-v8` | A newer major version (5.x) exists | Not upgraded. It must match Vitest 4, and major upgrades are breaking | Coverage runs |
| 9 | Medium | `POST /api/auth/login`, `POST /api/auth/register` | No rate limiting, so passwords can be guessed by repeated requests | Not fixed. A side session built it on branch `claude/auth-rate-limit`; the author chose to leave it out of this submission | Documented in the README's known limitations |
| 10 | Low | Express app | No security headers (`X-Content-Type-Options`, `Content-Security-Policy` and so on) | Not added. The API serves JSON and one XML file; headers belong with the hosting setup, which does not exist yet | — |
| 11 | Low | `prisma/schema.prisma` | The database has no `CHECK` constraints (seats ≥ 0, quantity ≥ 1). The rules live in validation and conditional updates | Not changed: SQLite would need the tables rebuilt in a new migration. The application rules are tested, including under concurrent requests | Section 4: seats never negative |
| 12 | Low | Auth | Logout does not revoke tokens on the server, and register and login also return the JWT in the body | Kept, and documented in the README | Logout clears the cookie; `/auth/me` then 401 |
| 13 | Info | Event details page | In development, an unknown event triggers two requests and two "404" lines in the console | Expected: React's development mode runs effects twice, and browsers log every 404. Production builds request once. The page handles the 404 | Browser check |
| 14 | Info | `npm ls --all` | Unmet optional peer dependencies | Optional; nothing uses them | `npm ls --depth=0` exit 0 |
| 15 | Info | `backend/vitest.config.js` | Contains a hardcoded `JWT_SECRET` | Intentional: a test-only value, labelled as such, used only with the separate test database | Not the real secret (section 5) |
| 16 | Medium | `README.md` → My AI Usage | Three parts marked ✍️ still have to be written or confirmed by the author | **Needs the author** | — |
| 17 | Low | `prompts/` | The main AI export ends during Prompt 12, so Prompt 13 is not in it | **Needs the author:** export the session again at the end | [prompts/README.md](../prompts/README.md#what-the-exports-cover) |
| 18 | Info | `prompts/01-gather-main-session.zip` | The transcript shows the local admin login (on the reserved `.test` domain) | Kept: it is not a real address and not a secret | Section 5 |

## 12. Known limitations

These are stated in the [README](../README.md#known-limitations):

- no payments;
- no rate limiting;
- stateless logout;
- one ticket type per event;
- no password reset or email verification;
- no admin list of bookings;
- no server-side paging;
- SQLite only;
- client-side rendering;
- no component or end-to-end UI tests;
- not deployed, with no CI.

## 13. GitHub repository status

Before creating anything, these were checked: Git was already set up on `main` with 9 commits; there was no remote; the GitHub CLI (2.76.1) was signed in with `repo` scope; and no repository named `event-ticket-booking-system` existed on the account. After the author approved, the repository was created new for this assessment and `main` was pushed. No older repository was reused, and the commit history was kept as it was, with no rewriting.

| Check | Result |
| --- | --- |
| URL | <https://github.com/parthu0030/event-ticket-booking-system> |
| Visibility | Public |
| Created | 2026-12-11 15:18 UTC |
| Description and topics | The description and all 11 topics are set (`event-ticket-booking`, `react`, `nodejs`, `express`, `javascript`, `prisma`, `sqlite`, `jwt`, `test-driven-development`, `fullstack`, `incubyte-tdd-kata`) |
| Branches | `main` only. The unmerged rate-limiting branch was not pushed |
| Pushed commit | `origin/main` matched local `b404bd1` after the first push, with 10 commits on GitHub |
| Commit author | The GitHub no-reply address. Every commit carries `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` |
| Files | The file list on GitHub is identical to the 224 tracked files. No `.env`, database, `node_modules`, `dist`, `coverage` or `.DS_Store` |
| `.env.example` files | Present in `backend/` and `frontend/` |
| Prisma migrations and tests | Present |
| README | Renders with all 14 sections, 7 tables and 11 images (the homepage image and 10 screenshots), none broken. Both Mermaid diagrams (architecture and ER) draw correctly |
| Docs | The 4 Mermaid diagrams in `architecture.md` and the ER diagram in `database-design.md` draw correctly. All relative links were checked locally (0 broken) |
| AI history | `prompts/` holds the two redacted exports and their prompt extracts. The main export ends during Prompt 12 (issue 17) |

This section was then committed and pushed as a follow-up commit.
