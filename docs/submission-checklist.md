# Submission checklist

Each assessment requirement, its status, and how it was checked. The checks first ran on 2026-12-11 against commit `3776ef8`, and were run again in the final audit ([final-quality-audit.md](final-quality-audit.md)), which also tested every user journey against the running app.

Gather Match (Prompt 14) was added afterwards and changed application code. The tests, coverage, lint, build, migration and dependency checks were then run again, on 2026-12-11, on the working tree with the Gather Match changes; the numbers below are from that run ([test-report.md](test-report.md#final-run-for-submission)). Booking, cancellation, event details and search were re-checked against the running API, and the Gather Match pages in the browser ([Phase 14](test-report.md#phase-14-gather-match)). The other browser journeys (admin pages, My bookings) were not repeated by hand after Gather Match; their API tests all pass.

The final improvements (Prompt 16, 2026-12-12) changed application code again: backend fixes, component tests, CI and a licence. Every automated check was run again afterwards, on the working tree before commit, and the numbers below are from that run ([test-report.md](test-report.md#final-run-for-submission)). The CI steps and the README's setup steps were also run from a fresh copy of the repository ([Phase 16](test-report.md#phase-16-final-improvements)). The frontend build is byte-identical to the one before Prompt 16, so the earlier browser checks still describe the shipped pages.

**Key:** ✅ done and checked · ⚠️ partly done, or needs the author · ❌ not done

## Summary

| Area | Status |
| --- | --- |
| Backend API, database, auth, events, booking, cancellation | ✅ |
| Gather Match (personalised, rule-based recommendations) | ✅ ([gather-match.md](gather-match.md)) |
| Tests and TDD evidence | ✅ (with the limits in [tdd-evidence.md](tdd-evidence.md#what-the-repository-can-and-cannot-prove)) |
| Frontend | ✅ |
| Documentation and screenshots | ✅ |
| AI conversation history | ⚠️ Exported and redacted, but it ends part-way through Prompt 12. Prompts 12–20 are in the same session and still need exporting ([steps](../prompts/README.md#not-yet-exported)) |
| "My AI Usage" | ⚠️ Three short parts must be written or confirmed by the author |
| GitHub | ✅ Public repository created and pushed: <https://github.com/parthu0030/event-ticket-booking-system>. The Prompt 16 changes (`87079c9`) and the deployment code (`af6e140`, `cfeebe8`) are pushed |
| Deployment | ✅ Live at <https://gather-event-booking.vercel.app> (Vercel, Render, Turso), checked feature by feature on the live site ([deployment-guide.md](deployment-guide.md), [test-report.md](test-report.md#phase-18-production-deployment)) |
| CI and licence | ✅ GitHub Actions workflow, passing on GitHub for the latest pushed commits; Apache License 2.0 |

## Backend

| Requirement | Status | How it was checked |
| --- | --- | --- |
| REST API with the 11 required endpoints | ✅ | Each endpoint was found in `backend/src/routes`. All 285 backend tests pass. Gather Match adds 4 more endpoints |
| Persistent database | ✅ | SQLite through Prisma. `npm run db:status` reports 3 migrations, "Database schema is up to date!", and `prisma migrate diff` finds no difference between the migrations and the schema. `tests/persistence.test.js` checks that a user, event and booking made through the API are still there, with their links, for a new process, and that the database's own constraints hold |
| Registration and login | ✅ | `tests/auth.test.js`. In the API workflow check, registering with `role: "ADMIN"` in the body still created a `USER` |
| JWT authentication | ✅ | `tests/session.test.js` (HttpOnly cookie, Bearer header, origin check), `tests/authorization.test.js` (malformed and expired tokens) and `tests/auth.test.js` (invalid token) |
| Admin-only routes | ✅ | `tests/authorization.test.js`. In the workflow check, a customer creating an event got 403 |
| Event create, list, update, delete | ✅ | `tests/events.test.js` |
| Event search and filters | ✅ | `tests/events.test.js` (text, category, city, dates, prices, and `%` and `_` treated as ordinary characters) |
| Booking with seat checks | ✅ | `tests/bookings.test.js`. In the workflow check, booking 2 tickets took the seats from 80 to 78 |
| No overselling under concurrent bookings | ✅ | `tests/bookings.test.js` sends parallel bookings with `Promise.all` and checks the seat count never goes below zero |
| Transaction rollback | ✅ | `tests/bookings.test.js` makes saving a booking fail inside the transaction and checks the seats were given back and no booking was saved. A second test does the same for cancellation |
| Cancellation restores seats exactly once | ✅ | `tests/bookings.test.js`. In the workflow check, cancelling restored the seats from 78 to 80, and a second cancel got 409 |
| Users cannot cancel other users' bookings | ✅ | `tests/bookings.test.js`: the answer is 404, so the booking's existence is not revealed |
| Add seats (admin) | ✅ | `tests/events.test.js`, including the 100,000-seat ceiling |
| Validation and error messages | ✅ | All 32 status and message pairs in [api-documentation.md](api-documentation.md) were found in `backend/src`. The messages in its Gather Match section were checked the same way |
| Health check | ✅ | `GET /api/health` answered 200 with `"database":"connected"` |
| Safe errors and shutdown | ✅ | `tests/errorHandler.test.js`: database errors no service handled answer 409, 404 or 503 and never include Prisma's message. `tests/shutdown.test.js`, plus a check on the real server: `SIGTERM` exits cleanly, and a stuck connection is closed after 10 seconds |
| Example secrets refused | ✅ | `tests/env.test.js` and `tests/createAdmin.test.js`: the placeholder `JWT_SECRET` and admin password from `.env.example` are refused |

Each business rule is mapped to its tests in [test-report.md](test-report.md#key-business-rules-and-the-tests-that-cover-them).

## Tests and TDD

| Requirement | Status | How it was checked |
| --- | --- | --- |
| Backend tests pass | ✅ | `npm test` in `backend/`: **285 passed, 0 failed, 0 skipped**, 18 files |
| Backend coverage | ✅ | `npm run test:coverage`: statements 96.91 %, branches 94.25 %, functions 97.84 %, lines 97.19 % |
| Backend lint | ✅ | `npm run lint -- --deny-warnings` in `backend/`: no findings |
| Frontend tests pass | ✅ | `npm test` in `frontend/`: **165 logic tests** (13 files, 51 suites) and **45 component tests** (6 files), 0 failed |
| Tests use a real, separate database | ✅ | Tests run against `test.db`, reset before each test. A guard refuses to reset any other file ([testing-strategy.md](testing-strategy.md)) |
| Red-Green-Refactor evidence | ✅ | The red runs of each phase are recorded in [test-report.md](test-report.md#red-green-history) and in the AI conversation history |
| Commit history shows TDD | ⚠️ | The commits are one per phase, so each holds both tests and code, and the history does not show red states on its own. This is explained in [tdd-evidence.md](tdd-evidence.md#what-the-repository-can-and-cannot-prove). History was not rewritten |
| UI tests | ⚠️ | 45 component tests (jsdom) cover the booking flow, Gather Match preferences, the route guards, the dialog's closing animation, scroll restoration and scroll reveals. The first 27 were written after the components; the 18 for motion and scrolling were written first ([Phase 20](test-report.md#phase-20-motion-and-smooth-scrolling)). There are no end-to-end browser tests; the UI was checked by hand in a browser ([ui-ux-audit.md](ui-ux-audit.md)) |
| Continuous integration | ✅ | [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) runs on every push and pull request (Node.js 22 and 24). Its steps were run locally from a fresh copy on Node.js 24 and 25, all exit 0. On GitHub it passed for `af6e140` and `cfeebe8` (all 4 jobs), and Render deploys a commit only after it passes |

## Frontend

| Requirement | Status | How it was checked |
| --- | --- | --- |
| Uses the real API only | ✅ | The pages call the API through `src/services/`. No mock data in `frontend/src` |
| Browse, search and event details | ✅ | Checked in the browser, and in screenshots 01–03 |
| Login and registration | ✅ | Checked in the browser, and in screenshots 04–05 |
| Booking and My bookings | ✅ | Checked in the browser with a throwaway account, and in screenshot 06 |
| Admin dashboard and event management | ✅ | Checked in the browser, and in screenshots 07–08 |
| Gather Match page (`/for-you`) | ✅ | Checked in the browser with a throwaway account at desktop width, 768 px and 375 px ([test-report.md](test-report.md#phase-14-gather-match)), and in screenshots 11–12 |
| Responsive layout | ✅ | Checked by hand at 1920, 1440, 1024, 768, 390 and 360 px ([ui-ux-audit.md](ui-ux-audit.md)), and in screenshots 09–10 |
| Lint | ✅ | `npm run lint -- --deny-warnings`: no findings |
| Production build | ✅ | `npm run build`: exit 0, no warnings. JavaScript 494.66 kB (154.19 kB gzipped), CSS 60.07 kB (11.40 kB gzipped). A build is not a deployment |

## Documentation

| Requirement | Status | Where |
| --- | --- | --- |
| README with setup steps | ✅ | [README.md](../README.md#installation-and-setup), using the real npm scripts. Followed from a fresh copy with a new database on 2026-12-12; every step worked |
| Licence | ✅ | [LICENSE](../LICENSE): the Apache License 2.0, unmodified, as chosen by the author |
| API documentation | ✅ | [api-documentation.md](api-documentation.md), and a summary table in the README |
| Database design | ✅ | [database-design.md](database-design.md), with an ER diagram |
| Gather Match | ✅ | [gather-match.md](gather-match.md): journey, data model, algorithm, formula, APIs, privacy, tests, limitations |
| Architecture | ✅ | [architecture.md](architecture.md) |
| Test report | ✅ | [test-report.md](test-report.md) |
| Testing strategy | ✅ | [testing-strategy.md](testing-strategy.md) |
| TDD evidence | ✅ | [tdd-evidence.md](tdd-evidence.md) |
| Screenshots | ✅ | 12 PNGs in [`screenshots/`](../screenshots/), captured from the running app with headless Chrome. All events shown are demo seed data. The admin screenshots show a throwaway account's email (`screenshots-…@example.com`), and screenshots 11–12 a throwaway account named "Screenshot Account"; both accounts were deleted afterwards |
| Known limitations stated | ✅ | [README.md](../README.md#known-limitations) |
| "My AI Usage" section | ⚠️ | [README.md](../README.md#my-ai-usage). The author still has to write what they reviewed personally and what they learned, and confirm whether any other AI tool was used |

## AI conversation history

| Requirement | Status | Detail |
| --- | --- | --- |
| Exports of the AI sessions | ⚠️ | [prompts/](../prompts/README.md) has the main Claude Code session and the rate-limiting side session, exported with the Claude desktop app. The main export ends at 14:11 UTC, part-way through Prompt 12. The rest of Prompt 12 and Prompts 13–20 are in the same session; export it again once the work is finished ([steps](../prompts/README.md#not-yet-exported)) |
| Content preserved | ✅ | Every message, reply, tool call and tool result is kept, in order. Only API request records and app state files were left out; each is listed |
| Sensitive data removed | ✅ | Test passwords, the author's email, account IDs, unrelated local project names and the macOS username were replaced. Every replacement is counted in [prompts/README.md](../prompts/README.md#redactions). A rescan found none left |
| Other AI tools | ⚠️ | Unknown. Prompts 03 and 06 do not appear in either session. The author must confirm and, if needed, add those conversations |

## Repository and GitHub

| Requirement | Status | Detail |
| --- | --- | --- |
| No secrets committed | ✅ | No `.env`, database or build output is tracked. `.gitignore` covers `.env*` (except `.env.example`), `*.db`, `node_modules`, `dist`, `coverage`, logs and `.DS_Store` |
| AI co-author attribution | ✅ | Every commit ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` |
| History preserved | ✅ | No rebase, amend or date change |
| Prompt 12 and 13 changes committed | ✅ | Committed together in one commit on top of the existing history, with the AI co-author trailer |
| Gather Match changes committed | ✅ | Committed as `0e3706e` on top of the existing history, with the AI co-author trailer, and pushed with the author's approval |
| File report committed | ✅ | Committed as `0da04e4` and pushed with the author's approval |
| Prompt 16 changes committed | ✅ | Committed as `87079c9` and pushed |
| Deployment code committed | ✅ | `af6e140` (hosting configuration, Turso support) and `cfeebe8` (Turso error handling), each committed and pushed with the author's approval. The deployment documentation follows them |
| Public GitHub repository | ✅ | <https://github.com/parthu0030/event-ticket-booking-system>, created new for this assessment and pushed with the author's approval. The README, screenshots and diagrams were checked on GitHub ([final-quality-audit.md](final-quality-audit.md#13-github-repository-status)) |
| Large files | ✅ | The largest file is the main export, at 24.6 MB. That is under GitHub's 50 MB warning and 100 MB limit. A new export of the whole session will be larger; check its size before adding it |

## Not built

These are stated in the README and are not hidden:

- payments;
- login rate limiting (written in a side session on branch `claude/auth-rate-limit`, but uncommitted and not merged);
- password reset and email verification;
- an admin list of all bookings;
- server-side paging.

## Before submitting

1. Write the three ✍️ parts of "My AI Usage" in the README.
2. Export the main session again now that the deployment (Prompts 18 and 19) is finished, redact it the same way and add it to `prompts/` as a new file, keeping the original export ([steps](../prompts/README.md#not-yet-exported)).
3. Commit and push those changes to the GitHub repository, then check that the CI run on the Actions tab passes.
