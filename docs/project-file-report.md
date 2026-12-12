# Gather: project file report

A file-by-file technical report of the Gather repository (Event Ticket Booking System, Incubyte TDD Kata assessment). It is meant to let a developer understand the whole repository without opening every file.

**Inspected on 2026-12-12 at commit `8cff377`** (`main`, identical to `origin/main`, clean working tree). The inspection was read-only: no application file was changed. This report is the only file added, and it is not counted in its own inventory.

**Fixed after the inspection (2026-12-12).** At the author's request, three problems this report found were then fixed: the Privacy page text (`frontend/src/pages/InfoPage.jsx`), `backend/README.md` and `frontend/README.md`. The report has been updated to match; each fix is marked where it appears, and the counts below include them.

**Updated after the final improvements (Prompt 16, 2026-12-12).** Prompt 16 acted on most of this report's recommendations: backend hardening, component tests, a CI workflow, a backend linter, a licence, the Gather Match screenshots and documentation updates. The report now describes the working tree after those changes: 259 files, the 245 inspected plus 14 new ones. **The Prompt 16 changes are not committed yet.** Rows and findings that changed are marked "Prompt 16". [Section 16](#16-prompt-16-final-improvements) lists every new and modified file, the checks run afterwards with their results, what is still incomplete and what the author still has to do.

**Deployment (Prompts 18 and 19, 2026-12-12).** The project has since been deployed (Vercel, Render, Turso), so statements below that it runs locally only, or that deployment is not implemented, are out of date. The Prompt 16 changes were committed as `87079c9`. New files: `render.yaml`, `frontend/vercel.json`, `backend/src/config/databaseAdapter.js`, `backend/tests/databaseConnection.test.js`, `backend/tests/prismaErrors.test.js`, `.github/workflows/keep-alive.yml`, `docs/deployment-guide.md` and screenshots 13–16. Changed: `backend/src/config/database.js`, `databaseUrl.js` and `env.js`, `backend/src/utils/prismaErrors.js`, `frontend/src/services/api.js` (60 s timeout), both `.env.example` files, the READMEs and several documents. The file-by-file sections below were not re-inspected for these changes; they are described in [deployment-guide.md](deployment-guide.md) and [test-report.md](test-report.md#phase-18-production-deployment).

**How the inspection was done**

1. Every tracked file was listed with `git ls-files` (245 files). Ignored folders and files were listed separately (see [Excluded from the inventory](#excluded-from-the-inventory)).
2. A script parsed every JavaScript and JSX file's `import` and `export` statements, resolved the relative imports and built an import graph. It also searched all text files for references to each file name (package scripts, config files, `index.html`, child-process paths). This is how unused files and unused exports were looked for.
3. Every file was read in full and described, except the two lockfiles (described from their headers and `npm ls --depth=0`), the two `.zip` exports (listed with `unzip -l`, not extracted) and the ten screenshots (dimensions read; two opened). Every finding was then checked against the code before being used here, and the ones that did not hold up were corrected or dropped.
4. The test suites, coverage, lint, build and Prisma checks were run on 2026-12-12. Results are quoted only from those runs.

Secret values are never shown. For `.env` files only the variable names are listed.

## Summary

| Measure | Count |
| --- | --- |
| Relevant files (245 tracked at the inspection, plus 14 added in Prompt 16) | **259** |
| Files marked COMPLETE | **256** (including 3 fixed after the inspection and 1 fixed in Prompt 16) |
| Files PARTIALLY IMPLEMENTED | **3** (`README.md`, `prompts/01-gather-main-session.zip`, `prompts/01-gather-main-session-prompts.md`) |
| EMPTY files | **0** |
| UNUSED files | **0** |
| Files that NEED REVIEW | **0**. Four were found; all have been fixed (the last one, `frontend/src/utils/gatherMatch.js`, in Prompt 16) |
| Missing expected files | **3**, all absent by design (root `package.json`, `tailwind.config.js`, ESLint config). The 4 worth adding (CI workflow, LICENSE, a backend lint configuration, a Gather Match screenshot) were added in Prompt 16. See [section 10](#10-missing-and-unused-files) |

What the code is made of:

| Area | Files | Lines |
| --- | --- | --- |
| Backend source (`backend/src`) | 43 | 1,528 |
| Backend tests, helpers and setup (`backend/tests`) | 24 | 3,684 |
| Frontend source (`frontend/src`, without tests) | 122 | 8,751 |
| Frontend logic tests (`frontend/src/**/*.test.js`) | 12 | 1,332 |
| Frontend component tests (`frontend/src/**/*.test.jsx`, Prompt 16) | 3 | 490 |
| Documentation (`docs/` and the three READMEs, plus `prompts/README.md`; not this report) | 14 | 4,924 |

Results of the checks run on 2026-12-12 after Prompt 16, on the working tree. The inspection's own results, at `8cff377`, are in [section 16](#checks-run-after-prompt-16) for comparison.

| Check | Command | Result |
| --- | --- | --- |
| Backend tests and coverage | `cd backend && npm run test:coverage` | **285 passed, 0 failed, 0 skipped**, 18 files, 12.49 s, nothing on stderr. Statements 96.91 %, branches 94.25 %, functions 97.84 %, lines 97.19 % |
| Backend lint | `cd backend && npm run lint -- --deny-warnings` | Oxlint, exit code 0, no findings |
| Frontend tests | `cd frontend && npm test` | **147 logic tests passed** (12 files, 47 suites), then **27 component tests passed** (3 files). 0 failed, 0 skipped |
| Frontend lint | `cd frontend && npm run lint -- --deny-warnings` | Oxlint, exit code 0, 0 findings in 139 files |
| Frontend build | `cd frontend && npm run build` | Exit code 0. JS 486.15 kB (151.19 kB gzip), CSS 49.92 kB (9.64 kB gzip) |
| Prisma schema | `npx prisma validate` | Valid |
| Migrations | `npm run db:status`; `prisma migrate diff --from-migrations prisma/migrations --to-schema prisma/schema.prisma --exit-code` | 3 migrations, "Database schema is up to date!"; "No difference detected." |
| Outdated packages | `npm outdated` in both apps | Backend: only `@vitest/coverage-v8` (4.1.12, latest 5.1.2). Frontend: only `lucide-react` (1.90.0, 1.91.0 available within its range) |
| Security advisories | `npm audit` in both apps | 0 vulnerabilities in each |

## Contents

1. [Project overview](#1-project-overview)
2. [Repository directory tree](#2-repository-directory-tree)
3. [Folder explanations](#3-folder-explanations)
4. [File-by-file inventory](#4-file-by-file-inventory)
5. [Backend architecture](#5-backend-architecture)
6. [Frontend architecture](#6-frontend-architecture)
7. [Database structure](#7-database-structure)
8. [Testing structure](#8-testing-structure)
9. [Dependencies and configurations](#9-dependencies-and-configurations)
10. [Missing and unused files](#10-missing-and-unused-files)
11. [Implementation status](#11-implementation-status)
12. [Assessment requirement mapping](#12-assessment-requirement-mapping)
13. [Technical observations](#13-technical-observations)
14. [Recommendations](#14-recommendations)
15. [Limits of this inspection](#15-limits-of-this-inspection)
16. [Prompt 16: final improvements](#16-prompt-16-final-improvements)

## 1. Project overview

Gather is a full-stack event ticket booking system:

- **Visitors** browse, search and filter upcoming events.
- **Customers** (role `USER`) register, sign in, book 1–10 tickets and cancel their own bookings.
- **Administrators** (role `ADMIN`) create, edit and delete events and add seats.
- **Gather Match** ranks upcoming events for a signed-in user from saved interests, city and budget, using a transparent rule-based score (no machine learning).

The repository holds two independent npm projects and supporting material:

| Part | Technology | Role |
| --- | --- | --- |
| `backend/` | Node.js (ES modules, `>=22.12`), Express 5, Prisma 7.10.1 with SQLite through `better-sqlite3`, Zod 4, bcrypt, jsonwebtoken | REST API under `/api`, 21 endpoints |
| `frontend/` | React 19, React Router 8, Vite 8, Tailwind CSS 4, Axios, lucide-react | Single-page web client that uses only the real API |
| `docs/` | Markdown with Mermaid diagrams | Architecture, API, database, testing, TDD evidence, audits, Gather Match, checklist |
| `prompts/` | Zip exports and Markdown | Redacted AI (Claude Code) conversation history |
| `screenshots/` | PNG | 12 screenshots of the running app used by the README |
| `.github/workflows/` | GitHub Actions | CI: tests, lint, Prisma validation and build on every push and pull request (Prompt 16) |

There is no root `package.json` and no workspace tool: each app is installed and run from its own folder. The project runs locally only; there is no deployment. The code is licensed under the Apache License 2.0 (`LICENSE`, Prompt 16).

## 2. Repository directory tree

All 259 files: the 245 tracked at the inspection and the 14 added in Prompt 16 (not committed yet), plus the ignored items that exist on disk (marked). This report itself is not listed.

```
event-ticket-booking-system/
├── .git/   (not tracked: see "Excluded from the inventory")
├── .github/
│   └── workflows/
│       └── ci.yml
├── backend/
│   ├── coverage/   (not tracked: see "Excluded from the inventory")
│   ├── node_modules/   (not tracked: see "Excluded from the inventory")
│   ├── prisma/
│   │   ├── migrations/
│   │   │   ├── 20261211061856_init/
│   │   │   │   └── migration.sql
│   │   │   ├── 20261211063544_add_event_location_organizer_featured/
│   │   │   │   └── migration.sql
│   │   │   ├── 20261211155744_add_user_preferences/
│   │   │   │   └── migration.sql
│   │   │   └── migration_lock.toml
│   │   ├── create-admin.js
│   │   ├── dev.db   (not tracked: see "Excluded from the inventory")
│   │   ├── schema.prisma
│   │   └── seed-demo.js
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.js
│   │   │   ├── databaseUrl.js
│   │   │   ├── env.js
│   │   │   ├── gatherMatch.js
│   │   │   └── loadEnv.js
│   │   ├── controllers/
│   │   │   ├── auth.controller.js
│   │   │   ├── booking.controller.js
│   │   │   ├── event.controller.js
│   │   │   ├── health.controller.js
│   │   │   ├── preference.controller.js
│   │   │   ├── recommendation.controller.js
│   │   │   └── sitemap.controller.js
│   │   ├── middleware/
│   │   │   ├── auth.js
│   │   │   ├── csrf.js
│   │   │   ├── errorHandler.js
│   │   │   ├── notFound.js
│   │   │   └── validate.js
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   ├── booking.routes.js
│   │   │   ├── event.routes.js
│   │   │   ├── health.routes.js
│   │   │   ├── index.js
│   │   │   └── user.routes.js
│   │   ├── services/
│   │   │   ├── auth.service.js
│   │   │   ├── booking.service.js
│   │   │   ├── event.service.js
│   │   │   ├── health.service.js
│   │   │   ├── preference.service.js
│   │   │   └── recommendation.service.js
│   │   ├── utils/
│   │   │   ├── ApiError.js
│   │   │   ├── apiResponse.js
│   │   │   ├── gatherMatch.js
│   │   │   ├── prismaErrors.js
│   │   │   ├── sessionCookie.js
│   │   │   ├── shutdown.js
│   │   │   ├── sitemap.js
│   │   │   └── token.js
│   │   ├── validators/
│   │   │   ├── auth.validator.js
│   │   │   ├── booking.validator.js
│   │   │   ├── event.validator.js
│   │   │   └── preference.validator.js
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   │   ├── helpers/
│   │   │   ├── factories.js
│   │   │   ├── readBooking.script.js
│   │   │   └── session.js
│   │   ├── setup/
│   │   │   ├── globalSetup.js
│   │   │   ├── resetDatabase.js
│   │   │   └── testDatabase.js
│   │   ├── app.test.js
│   │   ├── auth.test.js
│   │   ├── authorization.test.js
│   │   ├── bookings.test.js
│   │   ├── createAdmin.test.js
│   │   ├── env.test.js
│   │   ├── errorHandler.test.js
│   │   ├── events.test.js
│   │   ├── gatherMatch.test.js
│   │   ├── health.test.js
│   │   ├── persistence.test.js
│   │   ├── preferences.test.js
│   │   ├── recommendations.test.js
│   │   ├── session.test.js
│   │   ├── sessionCookie.test.js
│   │   ├── shutdown.test.js
│   │   ├── sitemap.test.js
│   │   └── testDatabase.test.js
│   ├── .DS_Store   (not tracked: see "Excluded from the inventory")
│   ├── .env   (not tracked: see "Excluded from the inventory")
│   ├── .env.example
│   ├── .oxlintrc.json
│   ├── package-lock.json
│   ├── package.json
│   ├── prisma.config.js
│   ├── README.md
│   └── vitest.config.js
├── docs/
│   ├── api-documentation.md
│   ├── architecture.md
│   ├── database-design.md
│   ├── final-quality-audit.md
│   ├── gather-match.md
│   ├── submission-checklist.md
│   ├── tdd-evidence.md
│   ├── test-report.md
│   ├── testing-strategy.md
│   └── ui-ux-audit.md
├── frontend/
│   ├── dist/   (not tracked: see "Excluded from the inventory")
│   ├── node_modules/   (not tracked: see "Excluded from the inventory")
│   ├── public/
│   │   └── favicon.svg
│   ├── src/
│   │   ├── components/
│   │   │   ├── admin/
│   │   │   │   ├── AddSeatsDialog.jsx
│   │   │   │   ├── AdminNav.jsx
│   │   │   │   ├── DeleteEventDialog.jsx
│   │   │   │   ├── EventAdminStatus.jsx
│   │   │   │   ├── EventForm.jsx
│   │   │   │   ├── eventFormModel.js
│   │   │   │   ├── eventFormModel.test.js
│   │   │   │   ├── EventsTable.jsx
│   │   │   │   └── StatCard.jsx
│   │   │   ├── bookings/
│   │   │   │   ├── BookingCard.jsx
│   │   │   │   ├── BookingDetailsDialog.jsx
│   │   │   │   ├── bookingRules.js
│   │   │   │   ├── bookingRules.test.js
│   │   │   │   ├── BookingStatusBadge.jsx
│   │   │   │   └── CancelBookingDialog.jsx
│   │   │   ├── events/
│   │   │   │   ├── AvailabilityMeter.jsx
│   │   │   │   ├── BookingConfirmationDialog.jsx
│   │   │   │   ├── BookingPanel.jsx
│   │   │   │   ├── bookingState.js
│   │   │   │   ├── CategoryIcon.jsx
│   │   │   │   ├── CategoryTiles.jsx
│   │   │   │   ├── CityTiles.jsx
│   │   │   │   ├── EventCard.jsx
│   │   │   │   ├── EventCardSkeleton.jsx
│   │   │   │   ├── EventFilters.jsx
│   │   │   │   ├── EventGrid.jsx
│   │   │   │   ├── EventImage.jsx
│   │   │   │   ├── EventInfoCard.jsx
│   │   │   │   ├── EventRail.jsx
│   │   │   │   ├── EventStatusBadge.jsx
│   │   │   │   ├── FeaturedCarousel.jsx
│   │   │   │   ├── MobileBookingBar.jsx
│   │   │   │   ├── QuantitySelector.jsx
│   │   │   │   ├── QuickFilters.jsx
│   │   │   │   └── SectionHeader.jsx
│   │   │   ├── explore/
│   │   │   │   ├── ActiveFilters.jsx
│   │   │   │   ├── CategoryNav.jsx
│   │   │   │   └── SortSelect.jsx
│   │   │   ├── layout/
│   │   │   │   ├── BackLink.jsx
│   │   │   │   ├── CityPicker.jsx
│   │   │   │   ├── Container.jsx
│   │   │   │   ├── Footer.jsx
│   │   │   │   ├── LocationSelector.jsx
│   │   │   │   ├── Navbar.jsx
│   │   │   │   ├── PageHeader.jsx
│   │   │   │   ├── ProfileMenu.jsx
│   │   │   │   ├── ScrollToTop.jsx
│   │   │   │   └── Wordmark.jsx
│   │   │   ├── match/
│   │   │   │   ├── MatchCollage.jsx
│   │   │   │   ├── MatchPromo.jsx
│   │   │   │   ├── PreferencesForm.jsx
│   │   │   │   ├── PreferencesForm.test.jsx
│   │   │   │   └── PreferenceSummary.jsx
│   │   │   ├── routing/
│   │   │   │   ├── AdminRoute.jsx
│   │   │   │   ├── GuestRoute.jsx
│   │   │   │   ├── ProtectedRoute.jsx
│   │   │   │   └── routeGuards.test.jsx
│   │   │   ├── search/
│   │   │   │   └── SearchDialog.jsx
│   │   │   └── ui/
│   │   │       ├── Alert.jsx
│   │   │       ├── Badge.jsx
│   │   │       ├── Button.jsx
│   │   │       ├── Dialog.jsx
│   │   │       ├── EmptyState.jsx
│   │   │       ├── ErrorState.jsx
│   │   │       ├── FieldMessage.jsx
│   │   │       ├── fieldUtils.js
│   │   │       ├── FilterChip.jsx
│   │   │       ├── PasswordField.jsx
│   │   │       ├── ScrollRail.jsx
│   │   │       ├── SelectField.jsx
│   │   │       ├── Skeleton.jsx
│   │   │       ├── Spinner.jsx
│   │   │       ├── TextareaField.jsx
│   │   │       └── TextField.jsx
│   │   ├── context/
│   │   │   ├── authContext.js
│   │   │   ├── AuthProvider.jsx
│   │   │   ├── cityContext.js
│   │   │   ├── CityProvider.jsx
│   │   │   ├── toastContext.js
│   │   │   └── ToastProvider.jsx
│   │   ├── hooks/
│   │   │   ├── useAsync.js
│   │   │   ├── useAuth.js
│   │   │   ├── useCity.js
│   │   │   ├── useLogout.js
│   │   │   ├── usePageMeta.js
│   │   │   └── useToast.js
│   │   ├── layouts/
│   │   │   ├── AdminLayout.jsx
│   │   │   ├── AuthLayout.jsx
│   │   │   └── MainLayout.jsx
│   │   ├── pages/
│   │   │   ├── admin/
│   │   │   │   ├── AdminDashboardPage.jsx
│   │   │   │   ├── CreateEventPage.jsx
│   │   │   │   ├── EditEventPage.jsx
│   │   │   │   └── ManageEventsPage.jsx
│   │   │   ├── authValidation.js
│   │   │   ├── authValidation.test.js
│   │   │   ├── EventDetailsPage.jsx
│   │   │   ├── EventDetailsPage.test.jsx
│   │   │   ├── ExploreEventsPage.jsx
│   │   │   ├── ForYouPage.jsx
│   │   │   ├── HomePage.jsx
│   │   │   ├── InfoPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── MyBookingsPage.jsx
│   │   │   ├── NotFoundPage.jsx
│   │   │   ├── ProfilePage.jsx
│   │   │   └── RegisterPage.jsx
│   │   ├── services/
│   │   │   ├── api.js
│   │   │   ├── authService.js
│   │   │   ├── bookingService.js
│   │   │   ├── eventService.js
│   │   │   └── preferenceService.js
│   │   ├── utils/
│   │   │   ├── adminEvents.js
│   │   │   ├── adminEvents.test.js
│   │   │   ├── authRedirect.js
│   │   │   ├── authRedirect.test.js
│   │   │   ├── bookingFilters.js
│   │   │   ├── bookingFilters.test.js
│   │   │   ├── categories.js
│   │   │   ├── dateRanges.js
│   │   │   ├── errors.js
│   │   │   ├── events.js
│   │   │   ├── exploreFilters.js
│   │   │   ├── exploreFilters.test.js
│   │   │   ├── format.js
│   │   │   ├── format.test.js
│   │   │   ├── gatherMatch.js
│   │   │   ├── gatherMatch.test.js
│   │   │   ├── images.test.js
│   │   │   ├── priceRanges.js
│   │   │   ├── robots.js
│   │   │   ├── robots.test.js
│   │   │   ├── seo.js
│   │   │   ├── seo.test.js
│   │   │   └── siteConfig.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .DS_Store   (not tracked: see "Excluded from the inventory")
│   ├── .env   (not tracked: see "Excluded from the inventory")
│   ├── .env.example
│   ├── .oxlintrc.json
│   ├── index.html
│   ├── package-lock.json
│   ├── package.json
│   ├── README.md
│   ├── vite.config.js
│   ├── vitest.config.js
│   └── vitest.setup.js
├── prompts/
│   ├── 01-gather-main-session-prompts.md
│   ├── 01-gather-main-session.zip
│   ├── 02-rate-limiting-side-session-prompts.md
│   ├── 02-rate-limiting-side-session.zip
│   └── README.md
├── screenshots/
│   ├── 01-home.png
│   ├── 02-explore-events.png
│   ├── 03-event-details.png
│   ├── 04-login.png
│   ├── 05-register.png
│   ├── 06-my-bookings.png
│   ├── 07-admin-dashboard.png
│   ├── 08-admin-manage-events.png
│   ├── 09-home-mobile.png
│   ├── 10-event-details-mobile.png
│   ├── 11-for-you.png
│   └── 12-for-you-matches.png
├── .DS_Store   (not tracked: see "Excluded from the inventory")
├── .gitignore
├── LICENSE
└── README.md
```

### Excluded from the inventory

These exist on disk but are not counted as source files. Git ignores all of them (`.gitignore`), so none is in the repository.

| Item | Size on disk | What it is | Why excluded |
| --- | --- | --- | --- |
| `.git/` | 30 MB | Git object store and metadata | Version-control internals, not project files. Only the local config keys were read (`core.*`, one `origin` remote, `branch.main.*`); `.git/hooks` holds only Git's sample hooks |
| `backend/node_modules/`, `frontend/node_modules/` | 409 MB, 138 MB | Installed npm packages | Generated by `npm install` from the lockfiles |
| `frontend/dist/` | 620 KB | Production build output | Generated by `npm run build` |
| `backend/coverage/` | 552 KB | Coverage report (text, HTML, `coverage-summary.json`) | Generated by `npm run test:coverage` |
| `backend/.env`, `frontend/.env` | — | Local environment files | Contain local settings and a secret. Values not read into this report. Variable names: backend `NODE_ENV`, `PORT`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`; frontend `VITE_API_URL`. The backend file omits the optional `COOKIE_SAME_SITE` (default `lax`) |
| `backend/prisma/dev.db` | 90 KB | The local SQLite development database | Runtime data, not source. It currently holds 2 users, 19 events, 1 booking and 0 saved preferences (counted read-only) |
| `backend/prisma/test.db` | — | Test database | Created by the test run's global setup and deleted at teardown; not present between runs |
| `.DS_Store` (root, `backend/`, `frontend/`) | — | macOS Finder metadata | Operating-system files |

## 3. Folder explanations

| Folder | Files | Purpose | Main contents |
| --- | --- | --- | --- |
| (root) | 3 | Entry point of the repository | `README.md` (overview, setup, API summary, testing, limitations, My AI Usage, License), `.gitignore`, `LICENSE` (Apache License 2.0, Prompt 16) |
| `.github/workflows/` | 1 | Continuous integration (Prompt 16) | `ci.yml`: backend and frontend jobs on Node 22 and 24 |
| `backend/` | 7 | Backend npm project | `package.json` (scripts, dependencies), `package-lock.json`, `.env.example`, `.oxlintrc.json` (lint config, Prompt 16), `prisma.config.js` (Prisma CLI config), `vitest.config.js` (test config), `README.md` |
| `backend/prisma/` | 3 + 4 | Database schema, migrations and scripts | `schema.prisma` (4 models, 2 enums), `migrations/` (3 SQL migrations and `migration_lock.toml`), `create-admin.js` (`npm run db:create-admin`), `seed-demo.js` (opt-in demo events) |
| `backend/src/` | 2 | Application entry files | `server.js` (starts the HTTP server, graceful shutdown), `app.js` (Express app, exported for tests) |
| `backend/src/config/` | 5 | Configuration | `loadEnv.js`, `env.js` (Zod-validated environment), `databaseUrl.js`, `database.js` (shared Prisma client), `gatherMatch.js` (scoring weights) |
| `backend/src/routes/` | 6 | URL → middleware → controller mapping | `index.js` mounts `auth`, `events`, `bookings`, `users`, `health` routers and the sitemap |
| `backend/src/controllers/` | 7 | Thin HTTP layer | Read `req.validated` and `req.user`, call a service, send `{ success, message, data }` |
| `backend/src/services/` | 6 | Business rules and database access | Auth, events, bookings (transactions), health, preferences, recommendations |
| `backend/src/middleware/` | 5 | Cross-cutting request handling | `authenticate`/`authorize`, origin check (CSRF), Zod `validate`, `notFound`, `errorHandler` |
| `backend/src/validators/` | 4 | Zod request schemas | Auth, booking, event (fields and search query), Gather Match preferences |
| `backend/src/utils/` | 8 | Helpers | `ApiError`, `sendSuccess`, JWT helpers, session cookie, Prisma error codes and fallback responses, graceful shutdown (Prompt 16), sitemap XML, the Gather Match engine |
| `backend/tests/` | 18 | Vitest + Supertest test files | One file per feature area, 285 tests |
| `backend/tests/helpers/` | 3 | Test helpers | Record factories, cookie helpers, a script run by the persistence test in a separate process |
| `backend/tests/setup/` | 3 | Test harness | Test database URL, global setup (migrate a fresh `test.db`), per-test reset with a guard |
| `frontend/` | 9 | Frontend npm project | `package.json`, `package-lock.json`, `index.html`, `vite.config.js`, `vitest.config.js` and `vitest.setup.js` (component tests, Prompt 16), `.oxlintrc.json`, `.env.example`, `README.md` |
| `frontend/public/` | 1 | Static files copied as-is | `favicon.svg` |
| `frontend/src/` | 3 | App entry | `main.jsx` (providers and router), `App.jsx` (all routes), `index.css` (Tailwind and theme tokens) |
| `frontend/src/components/` | 70 + 2 logic tests + 2 component tests | Reusable UI, in 9 feature folders | `admin`, `bookings`, `events`, `explore`, `layout`, `match`, `routing`, `search`, `ui` (explained in [section 6](#components-frontendsrccomponents)) |
| `frontend/src/pages/` | 13 | One component per route | Home, Explore, Event details, For You, Login, Register, My bookings, Profile, Info (about/contact/terms/privacy), 404, plus `authValidation.js` and its test, and the booking-flow component test (Prompt 16) |
| `frontend/src/pages/admin/` | 4 | Admin pages (lazy-loaded) | Overview, Manage events, Create event, Edit event |
| `frontend/src/layouts/` | 3 | Page shells | `MainLayout`, `AuthLayout`, `AdminLayout` |
| `frontend/src/context/` | 6 | React context | `AuthProvider`, `CityProvider`, `ToastProvider` and their context objects |
| `frontend/src/hooks/` | 6 | Custom hooks | `useAsync`, `useAuth`, `useCity`, `useToast`, `useLogout`, `usePageMeta` |
| `frontend/src/services/` | 5 | API access layer | Axios instance (`api.js`) and one module each for auth, events, bookings, preferences |
| `frontend/src/utils/` | 14 + 9 tests | Pure logic | Filters, sorting, form models, formatting, dates, prices, categories, SEO, robots, redirects, Gather Match helpers |
| `docs/` | 10 | Project documentation | See [Documentation](#documentation-docs) |
| `prompts/` | 5 | AI conversation history | Two redacted session exports (`.zip`), two prompt indexes, a README |
| `screenshots/` | 12 | Screenshots for the README | 10 desktop (1440 × 900), 2 mobile (780 × 1688). Screenshots 11–12 (Gather Match) were added in Prompt 16 |

**Expected folders that do not exist:**

| Folder | Status |
| --- | --- |
| `.github/` (CI workflows) | Present since Prompt 16 (`.github/workflows/ci.yml`) |
| `frontend/src/assets/` | Absent and not needed: images are remote URLs and the font loads from Google Fonts |
| `frontend/src/__tests__/` or a component-test folder | Absent by choice: the 3 component tests added in Prompt 16 sit next to the code they test (`*.test.jsx`), like the logic tests (see [section 8](#8-testing-structure)) |
| `backend/src/models/` | Absent and not needed: Prisma's generated client replaces hand-written models |
| `backend/prisma/seed.js` (Prisma's default seed hook) | Absent by design: seeding is opt-in through `npm run db:seed:demo` and never automatic |

<a id="documentation-docs"></a>
**Documentation (`docs/`):**

| Document | Contents |
| --- | --- |
| `api-documentation.md` | All 21 endpoints with rules, status codes and real example responses (the 17 original endpoints, then a Gather Match section) |
| `architecture.md` | Layers, request lifecycle, authentication and booking flows (Mermaid) |
| `database-design.md` | ER diagram, every table, constraints, integrity rules, migration history |
| `gather-match.md` | Gather Match journey, data model, algorithm, scoring formula, APIs, privacy, tests, limitations |
| `testing-strategy.md` | Test levels, database isolation, conventions, what is not automated |
| `test-report.md` | Final run, key-rule-to-test map, red-green history and phase records 1–11, 14 and 16 |
| `tdd-evidence.md` | How TDD was applied, coverage by feature, what the repository can and cannot prove, the Prompt 10 audit |
| `ui-ux-audit.md` | Responsive, accessibility, SEO and performance review (Prompt 11, dated) |
| `final-quality-audit.md` | Final audit at commit `3776ef8` (dated; its counts of 180/119 tests and 17 endpoints predate Gather Match, and since Prompt 16 it says so at the top) |
| `submission-checklist.md` | Each assessment requirement with its status and evidence |

## 4. File-by-file inventory

Every tracked file, grouped by folder. **Status** follows these rules, decided from each file's contents and the import graph, not from its name:

- **COMPLETE**: implements its purpose, is used (imported, referenced by a script or config, or is an entry point, test or document) and has no stubs.
- **PARTIALLY IMPLEMENTED**: has placeholders or missing parts.
- **EMPTY**: no meaningful content.
- **UNUSED**: nothing imports or references it and it is not an entry point, test or config.
- **NEEDS REVIEW**: works, but has a concrete problem worth a developer's attention (explained under the folder's table).

Lockfiles were described from their headers and `npm ls`; zips from `unzip -l`; images from their dimensions and captions.

#### `(repository root)`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| .gitignore | `.gitignore` | (none) | Git ignore rules | Keep dependencies, secrets, databases, build output, logs and OS/editor files out of git. | 24 lines: node_modules/, .env and .env.* (except !.env.example), *.db and journal/wal/shm, dist/, coverage/, *.log, npm-debug.log*, .DS_Store, .idea/, .vscode/* (except !.vscode/extensions.json). | - | backend/.env.example, frontend/.env.example (tracked); README Installation; docs/submission-checklist.md (Repository section) | **COMPLETE** |
| LICENSE | `LICENSE` | (none) | Licence text | States the terms under which the code may be used (added in Prompt 16). | The Apache License 2.0, copied unmodified from apache.org (202 lines). The author chose this licence; the README's License section names the copyright holder. | - | README.md (License section) | **COMPLETE** |
| README.md | `README.md` | .md | Markdown project README | Top-level overview, setup, API summary, testing, limitations and the My AI Usage disclosure. | 585 lines: objectives, feature status table, Gather Match, stack, architecture, DB design, install steps (environment variable table, safe admin creation), API table, 12-screenshot gallery, structure tree, testing (285 backend, 147 + 27 frontend), CI, known limitations, docs index, My AI Usage, License. Updated in Prompt 16. | - | docs/*.md, prompts/README.md, screenshots/*.png, backend/README.md, frontend/README.md | **PARTIALLY IMPLEMENTED** |

Status notes for this folder:

- `README.md`: **PARTIALLY IMPLEMENTED**. Everything except the My AI Usage section is complete and matches the code. That section still has three author placeholders: confirming whether other AI tools were used, what the author personally reviewed, and What I learned. Since Prompt 16 it also has a to-do for the author: export the rest of the main AI session.

#### `.github/workflows/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ci.yml | `.github/workflows/ci.yml` | .yml | GitHub Actions workflow | Runs the project's checks on every push and pull request (added in Prompt 16). | Two jobs, backend and frontend, each on Node 22 and 24 (ubuntu-latest, 15-minute limit, read-only token, credentials not kept). Backend: npm ci, lint with --deny-warnings, prisma validate, npm test. Frontend: npm ci, npm test (logic, then component tests), lint with --deny-warnings, build. A newer push cancels the run in progress. Needs no secrets or .env file. | actions/checkout@v7, actions/setup-node@v7 (npm cache per lockfile) | backend/package.json and frontend/package.json scripts, README (Running the tests) | **COMPLETE** |

Status notes for this folder:

- `.github/workflows/ci.yml`: **COMPLETE**. It has not run on GitHub yet: it runs after the next push. Its steps were run locally from a fresh copy of the repository on Node 24 and 25 ([section 16](#checks-run-after-prompt-16)).

#### `backend/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| .env.example | `backend/.env.example` | .example | Environment variable template | Documents the variables the backend reads, with safe placeholder values. | Lists NODE_ENV, PORT, DATABASE_URL, JWT_SECRET, JWT_EXPIRES_IN, CLIENT_URL, COOKIE_SAME_SITE and the script-only ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD, with comments. | - | src/config/env.js, prisma/create-admin.js, README.md | **COMPLETE** |
| .oxlintrc.json | `backend/.oxlintrc.json` | .json | Oxlint config | Configures the linter run by npm run lint (added in Prompt 16). | Oxlint's default plugins (typescript, unicorn, oxc) plus node, with the Node environment and Oxlint's default rules. | oxlint | package.json (lint script), CI workflow | **COMPLETE** |
| README.md | `backend/README.md` | .md | Markdown documentation | Backend setup, scripts, env, structure, API overview and testing guide. | Describes setup, admin creation, demo seed, env table, project structure, request flow, API overview (all 21 endpoints), auth, booking integrity, Gather Match, response format, database and testing notes (238 lines). Updated in Prompt 16 for lint, the example-secret checks, safe admin creation, database-error fallbacks, shutdown and 285 tests. | - | docs/api-documentation.md, docs/gather-match.md, docs/database-design.md | **COMPLETE** |
| package-lock.json | `backend/package-lock.json` | .json | npm lockfile (JSON) | Pins exact dependency versions for reproducible installs. | lockfileVersion 3, name gather-backend 1.0.0. Only the header was read. npm ls --depth=0 shows: @prisma/adapter-better-sqlite3 7.10.1, @prisma/client 7.10.1, @vitest/coverage-v8 4.1.12, bcrypt 6.0.0, cors 2.8.6, express 5.3.0, jsonwebtoken 9.0.3, oxlint 1.97.0, prisma 7.10.1, supertest 7.3.2, vitest 4.1.12, zod 4.6.7. | - | package.json | **COMPLETE** |
| package.json | `backend/package.json` | .json | npm manifest | Declares the backend package, scripts, dependencies and engine. | ESM package (type module), main src/server.js, Node >=22.12. Scripts: dev, start, test, test:watch, test:coverage, lint (oxlint, Prompt 16), db:generate/migrate/deploy/status/studio, postinstall (prisma generate), db:create-admin, db:seed:demo. Overrides effect to 3.22.6. | express 5, cors, jsonwebtoken, bcrypt, zod 4, @prisma/client + adapter-better-sqlite3 7.10.1, vitest, supertest, prisma, oxlint | package-lock.json, vitest.config.js, prisma.config.js, .oxlintrc.json | **COMPLETE** |
| prisma.config.js | `backend/prisma.config.js` | .js | Prisma 7 CLI config | Gives the Prisma CLI the schema path, migrations path and datasource URL. | Imports loadEnv.js, then defineConfig with schema prisma/schema.prisma, migrations path prisma/migrations and datasource url from resolveDatabaseUrl(process.env.DATABASE_URL) (falls back to file:./prisma/dev.db). | prisma/config, src/config/loadEnv.js, src/config/databaseUrl.js | prisma/schema.prisma, README.md | **COMPLETE** |
| vitest.config.js | `backend/vitest.config.js` | .js | Vitest config | Configures the test run. | Node environment, global setup and per-test reset, fixed test env (NODE_ENV test, DATABASE_URL, JWT_SECRET, CLIENT_URL), no file parallelism, v8 coverage over src/**/*.js. | vitest, tests/setup/testDatabase.js | tests/setup, package.json test scripts | **COMPLETE** |

Status notes for this folder:

- `backend/README.md`: **COMPLETE** (was NEEDS REVIEW). Fixed on 2026-12-12 after the inspection: it was not updated for Gather Match. It now lists UserPreference, the Gather Match config, controllers, services, validator, engine and user routes, all 15 test files, the 4 Gather Match endpoints and the CASCADE rule, and has a short Gather Match section. Updated again in Prompt 16 (18 test files, lint, safe admin creation, database-error fallbacks, shutdown).

#### `backend/prisma/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| create-admin.js | `backend/prisma/create-admin.js` | .js | Node CLI script (ESM) | Creates the first ADMIN account or promotes an existing user. | Validates ADMIN_NAME (default Gather Admin), ADMIN_EMAIL and ADMIN_PASSWORD (newPassword rules, and not the .env.example placeholder since Prompt 16) from process.env with Zod and exits 1 on failure. If the email exists it only sets role ADMIN (password unchanged); otherwise it bcrypt-hashes (10 rounds) and creates an ADMIN. Always disconnects Prisma. | bcrypt, zod, src/config/database.js, src/validators/auth.validator.js | package.json script db:create-admin, tests/createAdmin.test.js | **COMPLETE** |
| schema.prisma | `backend/prisma/schema.prisma` | .prisma | Prisma schema | Defines the data model, enums and client generator. | Generator prisma-client-js, datasource sqlite (no url, supplied by prisma.config.js). Enums Role, BookingStatus. Models User, UserPreference, Event, Booking mapped to users, user_preferences, events, bookings; money stored as integer paise. | - | prisma.config.js, migrations, src/config/database.js, all services | **COMPLETE** |
| seed-demo.js | `backend/prisma/seed-demo.js` | .js | Node CLI script (ESM) | Optional fictional demo events for local exploration. | Upserts 19 events with codes starting DEMO- (4 featured, one 5 days in the past) keyed by code; dates are relative to today; on update it refreshes details but never touches totalSeats or availableSeats. Photos are hot-linked Unsplash URLs. | src/config/database.js | package.json script db:seed:demo, README.md | **COMPLETE** |

#### `backend/prisma/migrations/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| migration_lock.toml | `backend/prisma/migrations/migration_lock.toml` | .toml | Prisma migration lock | Records the migration provider. | Contains provider = sqlite. | - | prisma/migrations | **COMPLETE** |

#### `backend/prisma/migrations/20261211061856_init/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| migration.sql | `backend/prisma/migrations/20261211061856_init/migration.sql` | .sql | Prisma SQL migration | Initial schema. | Creates tables users, events, bookings with TEXT ids, defaults (role USER, status CONFIRMED, CURRENT_TIMESTAMP), bookings FKs to users and events ON DELETE RESTRICT ON UPDATE CASCADE, unique indexes on users.email and events.code, indexes on events.date, events.category, bookings.userId, bookings.eventId. | - | prisma/schema.prisma, next migration | **COMPLETE** |

#### `backend/prisma/migrations/20261211063544_add_event_location_organizer_featured/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| migration.sql | `backend/prisma/migrations/20261211063544_add_event_location_organizer_featured/migration.sql` | .sql | Prisma SQL migration | Adds organizer, address, city and isFeatured to events. | Redefines events via new_events (PRAGMA foreign_keys off), adds NOT NULL organizer, address, city (no defaults) and isFeatured BOOLEAN DEFAULT false, copies old rows, drops and renames the table, recreates indexes (code unique, date, category, new city). | - | prisma/schema.prisma, init migration | **COMPLETE** |

#### `backend/prisma/migrations/20261211155744_add_user_preferences/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| migration.sql | `backend/prisma/migrations/20261211155744_add_user_preferences/migration.sql` | .sql | Prisma SQL migration | Adds the Gather Match preferences table. | Creates user_preferences (interests JSONB NOT NULL, preferredCity, minBudgetInPaise, maxBudgetInPaise nullable, onlyWithinBudget BOOLEAN DEFAULT false, timestamps), FK userId to users ON DELETE CASCADE ON UPDATE CASCADE, and a unique index on userId. | - | prisma/schema.prisma UserPreference | **COMPLETE** |

#### `backend/src/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| app.js | `backend/src/app.js` | .js | Express app factory | Builds the Express application without listening. | Disables x-powered-by, enables CORS for the single CLIENT_ORIGIN with credentials, JSON body parser with 100kb limit, mounts /api with requireTrustedOrigin then the router, then notFound and errorHandler. Default export used by server.js and Supertest. | express, cors, src/config/env.js, middleware/csrf.js, errorHandler.js, notFound.js, routes/index.js | src/server.js, tests | **COMPLETE** |
| server.js | `backend/src/server.js` | .js | Node entry point | Starts the HTTP server. | Listens on env.PORT, exits 1 on listen error. SIGINT/SIGTERM run createShutdown from utils/shutdown.js with a 10-second limit (Prompt 16): close the server, disconnect Prisma, exit 0, or exit 1 if that takes too long. | app.js, config/database.js, config/env.js, utils/shutdown.js | package.json scripts | **COMPLETE** |

#### `backend/src/config/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| database.js | `backend/src/config/database.js` | .js | Prisma client singleton | Provides the shared PrismaClient. | Creates PrismaBetterSqlite3 adapter with the resolved DATABASE_URL and fileMustExist true, and a PrismaClient that omits user.passwordHash by default. | @prisma/adapter-better-sqlite3, @prisma/client, databaseUrl.js, env.js | all services, auth middleware, server.js, scripts | **COMPLETE** |
| databaseUrl.js | `backend/src/config/databaseUrl.js` | .js | Config helper | Resolves a relative SQLite file URL against the backend folder. | Exports DEFAULT_DATABASE_URL (file:./prisma/dev.db) and resolveDatabaseUrl(url): absolute paths are returned unchanged, relative ones become file:<backendRoot>/<path>. | node:path, node:url | database.js, env.js, prisma.config.js, tests/setup/testDatabase.js | **COMPLETE** |
| env.js | `backend/src/config/env.js` | .js | Config module | Validates and exports environment configuration. | Loads .env, parses process.env with Zod (NODE_ENV, PORT, DATABASE_URL, JWT_SECRET min 32 required and not the .env.example placeholder (Prompt 16), JWT_EXPIRES_IN, CLIENT_URL url, COOKIE_SAME_SITE) and throws on error. Exports a frozen env with derived CLIENT_ORIGIN. | zod, loadEnv.js, databaseUrl.js | app.js, csrf.js, token.js, sessionCookie.js, sitemap.controller.js, database.js, server.js, tests/env.test.js | **COMPLETE** |
| gatherMatch.js | `backend/src/config/gatherMatch.js` | .js | Config module | Single place to tune Gather Match scoring. | Exports frozen DEFAULT_SCORING: weights interest 40, city 25, budget 20, upcoming 10, availability 5 (sum 100); upcomingTiers 7d 1.0, 14d 0.6, 30d 0.3; sectionSizes bestMatches 4, interests 8, budget 8, city 8; limit 50. | - | utils/gatherMatch.js, services/recommendation.service.js, tests/gatherMatch.test.js | **COMPLETE** |
| loadEnv.js | `backend/src/config/loadEnv.js` | .js | Config module | Loads backend/.env if present. | Calls process.loadEnvFile on backend/.env when it exists; already-set variables win. | node:fs, node:url | env.js, prisma.config.js | **COMPLETE** |

#### `backend/src/controllers/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| auth.controller.js | `backend/src/controllers/auth.controller.js` | .js | Express controller | HTTP layer for authentication. | register (201) and login call authService, set the session cookie and return user plus token; getCurrentUser returns req.user; logout clears the cookie and returns data null. | services/auth.service.js, utils/apiResponse.js, utils/sessionCookie.js | routes/auth.routes.js | **COMPLETE** |
| booking.controller.js | `backend/src/controllers/booking.controller.js` | .js | Express controller | HTTP layer for bookings. | bookTickets (201) uses req.user.id, req.params.id and validated quantity; listMyBookings; cancelBooking by id for req.user.id. | services/booking.service.js | routes/booking.routes.js, routes/event.routes.js | **COMPLETE** |
| event.controller.js | `backend/src/controllers/event.controller.js` | .js | Express controller | HTTP layer for events. | listEvents, searchEvents, listCities, getEvent, createEvent (201), updateEvent, deleteEvent (data null), addSeats. | services/event.service.js | routes/event.routes.js | **COMPLETE** |
| health.controller.js | `backend/src/controllers/health.controller.js` | .js | Express controller | Health endpoint handler. | getHealth returns checkHealth() result with message 'Service is healthy'. | services/health.service.js | routes/health.routes.js | **COMPLETE** |
| preference.controller.js | `backend/src/controllers/preference.controller.js` | .js | Express controller | HTTP layer for Gather Match preferences. | get/save/reset preferences always for req.user.id, never an id from URL or body. | services/preference.service.js | routes/user.routes.js | **COMPLETE** |
| recommendation.controller.js | `backend/src/controllers/recommendation.controller.js` | .js | Express controller | HTTP layer for recommendations. | getRecommendations passes req.user.id to the service. | services/recommendation.service.js | routes/event.routes.js | **COMPLETE** |
| sitemap.controller.js | `backend/src/controllers/sitemap.controller.js` | .js | Express controller | Serves the XML sitemap. | Builds entries for fixed public frontend paths (/, /events, /about, /contact, /terms, /privacy) plus upcoming events (lastmod updatedAt) using CLIENT_URL, and sends application/xml with Cache-Control public max-age 3600. | config/env.js, services/event.service.js, utils/sitemap.js | routes/index.js, tests/sitemap.test.js | **COMPLETE** |

#### `backend/src/middleware/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| auth.js | `backend/src/middleware/auth.js` | .js | Express middleware | Authentication and role authorization. | authenticate reads Bearer header (else session cookie), verifies the JWT, loads the user from the database and sets req.user, else 401. authorize(...roles) returns 403 if req.user.role is not allowed. | prisma, ApiError, sessionCookie.js, token.js | all route files except health, tests/authorization.test.js | **COMPLETE** |
| csrf.js | `backend/src/middleware/csrf.js` | .js | Express middleware | Origin check against cross-site request forgery. | requireTrustedOrigin skips GET/HEAD/OPTIONS and requests without the session cookie; otherwise Origin (or Referer origin) must equal CLIENT_ORIGIN or it throws 403. | config/env.js, ApiError, sessionCookie.js | app.js, tests/session.test.js | **COMPLETE** |
| errorHandler.js | `backend/src/middleware/errorHandler.js` | .js | Express error middleware | Turns errors into JSON responses. | Maps ApiError to its status, ZodError to 400 with errors[{field,message}], body-parser entity.parse.failed to 400, exposed 4xx errors (e.g. 413) to their status, Prisma errors no service translated through prismaErrorToHttp to 409, 404 or 503 with a generic message (Prompt 16), anything else to 500 'Internal server error'. Logs 5xx with console.error; defers to next if headers were sent. | zod, ApiError, utils/prismaErrors.js | app.js, tests/errorHandler.test.js | **COMPLETE** |
| notFound.js | `backend/src/middleware/notFound.js` | .js | Express middleware | 404 for unknown routes. | Forwards ApiError 404 'Route not found: METHOD url'. | ApiError | app.js | **COMPLETE** |
| validate.js | `backend/src/middleware/validate.js` | .js | Express middleware | Zod validation helper. | validate({body, query}) parses each request part and stores results in req.validated; ZodError propagates to errorHandler. | - | auth, event, user routes | **COMPLETE** |

#### `backend/src/routes/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| auth.routes.js | `backend/src/routes/auth.routes.js` | .js | Express router | Auth endpoints. | POST /register, POST /login (validated), GET /me (authenticate), POST /logout. | express, validate, authenticate, auth.validator | routes/index.js, auth.controller.js | **COMPLETE** |
| booking.routes.js | `backend/src/routes/booking.routes.js` | .js | Express router | Booking endpoints. | router.use(authenticate); GET /me, POST /:id/cancel. | express, authenticate | routes/index.js, booking.controller.js | **COMPLETE** |
| event.routes.js | `backend/src/routes/event.routes.js` | .js | Express router | Event, recommendation and admin event endpoints. | Public GET /, /search, /cities, /:id; GET /recommendations (authenticate, registered before /:id); POST /:id/book; admin-only POST /, PUT /:id, DELETE /:id, POST /:id/add-seats via [authenticate, authorize('ADMIN')]. | express, controllers, validators, middleware | routes/index.js | **COMPLETE** |
| health.routes.js | `backend/src/routes/health.routes.js` | .js | Express router | Health endpoint route. | GET / -> getHealth. | express | routes/index.js | **COMPLETE** |
| index.js | `backend/src/routes/index.js` | .js | Express router | Root API router. | Mounts /health, /auth, /events, /bookings, /users and GET /sitemap.xml. | express, route modules, sitemap.controller.js | app.js | **COMPLETE** |
| user.routes.js | `backend/src/routes/user.routes.js` | .js | Express router | Preference endpoints. | GET, PUT (validated by preferencesSchema), DELETE /me/preferences, all with authenticate; no /users/:id route. | express, preference.controller, preferencesSchema | routes/index.js | **COMPLETE** |

#### `backend/src/services/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| auth.service.js | `backend/src/services/auth.service.js` | .js | Service | Registration and login logic. | register hashes with bcrypt (10 rounds), creates a USER, maps P2002 to 409, returns user+token. login loads user with passwordHash, compares against a dummy hash when the email is unknown (timing safety), 401 on mismatch, strips the hash. | bcrypt, prisma, ApiError, prismaErrors, token.js | controllers/auth.controller.js | **COMPLETE** |
| booking.service.js | `backend/src/services/booking.service.js` | .js | Service | Booking, history and cancellation. | bookTickets in a transaction: 404 missing event, 400 past event, conditional updateMany decrement (409 if not enough), creates booking with price snapshot. listUserBookings newest first with event details. cancelBooking in a transaction scoped to the user: 404, 409 already cancelled, 400 past event, guarded status update, restores seats. | prisma, ApiError | controllers/booking.controller.js, tests/bookings.test.js | **COMPLETE** |
| event.service.js | `backend/src/services/event.service.js` | .js | Service | Event queries and admin writes. | listEvents (upcoming unless includePast), listSitemapEvents, searchEvents (AND filters plus an in-code literal re-check of q to neutralise LIKE wildcards), listCities, getEventById (404), createEvent (availableSeats=totalSeats), updateEvent, deleteEvent (P2003 -> 409), addSeats (conditional update to MAX_SEATS). | prisma, ApiError, prismaErrors, event.validator.js (MAX_SEATS) | controllers/event.controller.js, sitemap.controller.js | **COMPLETE** |
| health.service.js | `backend/src/services/health.service.js` | .js | Service | Database health check. | Runs SELECT 1, throws ApiError 503 with cause on failure, else returns status, database, ISO timestamp. | prisma, ApiError | controllers/health.controller.js | **COMPLETE** |
| preference.service.js | `backend/src/services/preference.service.js` | .js | Service | Gather Match preference persistence. | getPreferences returns defaults with saved false when no row; savePreferences upserts by unique userId; resetPreferences deleteMany then returns defaults. Interests are filtered to current EVENT_CATEGORIES on read. | prisma, event.validator.js | preference.controller.js, recommendation.service.js | **COMPLETE** |
| recommendation.service.js | `backend/src/services/recommendation.service.js` | .js | Service | Builds Gather Match recommendations for a user. | Validates DEFAULT_SCORING at module load, loads preferences and bookable events (date > now, availableSeats > 0) in parallel, calls recommendEvents and returns personalized, preferences, scoring {maxScore 100, weights}, recommendations, sections. | prisma, config/gatherMatch.js, utils/gatherMatch.js, preference.service.js | recommendation.controller.js, tests/recommendations.test.js | **COMPLETE** |

#### `backend/src/utils/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ApiError.js | `backend/src/utils/ApiError.js` | .js | Utility class | HTTP-mapped error. | ApiError extends Error with name and statusCode, accepts cause options. | - | services, middleware, errorHandler | **COMPLETE** |
| apiResponse.js | `backend/src/utils/apiResponse.js` | .js | Utility | Success response helper. | sendSuccess(res, {statusCode=200, message, data}) sends {success:true, message, data}. | - | controllers | **COMPLETE** |
| gatherMatch.js | `backend/src/utils/gatherMatch.js` | .js | Pure engine module | Gather Match scoring and ranking engine. | validateScoringConfig (weights, tiers and shares; Prompt 16 added checks for missing or growing tiers, section sizes and the limit), hasPreferences, scoreEvent (0-100 with breakdown, matches, reasons) and recommendEvents (filters past/sold-out, requires one match when personalized, optional budget-only, deterministic sort score desc, date, name, id, cap at config.limit, builds sections). | config/gatherMatch.js | services/recommendation.service.js, tests/gatherMatch.test.js | **COMPLETE** |
| prismaErrors.js | `backend/src/utils/prismaErrors.js` | .js | Utility | Prisma error code checks. | isUniqueConstraintError (P2002), isForeignKeyError (P2003), isRecordNotFoundError (P2025). prismaErrorToHttp (Prompt 16) gives a safe status and message for errors no service handled: P2002, P2003 and P2034 409; P2025 404; P1001, P1008 and initialization errors 503; anything else null (stays 500). | @prisma/client | auth.service.js, event.service.js, middleware/errorHandler.js, tests/errorHandler.test.js | **COMPLETE** |
| sessionCookie.js | `backend/src/utils/sessionCookie.js` | .js | Utility | Session cookie helpers. | Cookie name gather_session; options httpOnly, secure in production or SameSite none, sameSite from env, path /api; setSessionCookie sets expires from the token exp; clearSessionCookie; readSessionCookie parses the Cookie header manually. | env.js, token.js | auth.controller.js, middleware/auth.js, csrf.js, tests | **COMPLETE** |
| shutdown.js | `backend/src/utils/shutdown.js` | .js | Utility | Graceful shutdown with a time limit (added in Prompt 16). | createShutdown({ server, prisma, timeoutMs, exit, logger }) returns shutdown(signal): stops accepting connections, lets requests in flight finish, disconnects Prisma and exits 0. After timeoutMs it closes the remaining connections and exits 1; a second signal exits 1 at once. The timer is unref'd. | - (Node HTTP server API) | src/server.js, tests/shutdown.test.js | **COMPLETE** |
| sitemap.js | `backend/src/utils/sitemap.js` | .js | Utility | XML sitemap builder. | buildSitemap(entries) escapes XML and emits urlset with loc and optional lastmod. | - | sitemap.controller.js, tests/sitemap.test.js | **COMPLETE** |
| token.js | `backend/src/utils/token.js` | .js | Utility | JWT helpers. | signToken (HS256, empty payload, subject user.id, expiresIn from env), verifyToken (algorithms HS256 only), getTokenExpiry. | jsonwebtoken, env.js | middleware/auth.js, auth.service.js, sessionCookie.js | **COMPLETE** |

#### `backend/src/validators/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| auth.validator.js | `backend/src/validators/auth.validator.js` | .js | Zod validator | Auth request schemas. | Exports newPassword (8-72 chars and <=72 bytes), registerSchema (name 2-80, normalised email, password; strips unknown keys such as role) and loginSchema. | zod | auth.routes.js, prisma/create-admin.js | **COMPLETE** |
| booking.validator.js | `backend/src/validators/booking.validator.js` | .js | Zod validator | Booking request schema. | bookTicketsSchema: integer quantity 1 to MAX_TICKETS_PER_BOOKING (10). | zod | event.routes.js | **COMPLETE** |
| event.validator.js | `backend/src/validators/event.validator.js` | .js | Zod validator | Event schemas and shared limits. | Exports EVENT_CATEGORIES (7), MAX_PRICE_IN_PAISE (10,000,000), MAX_SEATS (100,000), createEventSchema, updateEventSchema (partial, needs one field, no seat fields), addSeatsSchema, listEventsQuerySchema, searchEventsQuerySchema (with date and price range refinements). | zod | event.routes.js, event.service.js, preference files | **COMPLETE** |
| preference.validator.js | `backend/src/validators/preference.validator.js` | .js | Zod validator | Preferences body schema. | preferencesSchema: interests (categories, max 20, de-duplicated), preferredCity (trim, 2-60, empty to null), min/max budget (paise ints 0..MAX_PRICE, nullable), onlyWithinBudget (default false); refinements min<=max and onlyWithinBudget requires a budget. | zod, event.validator.js | user.routes.js | **COMPLETE** |

#### `backend/tests/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| app.test.js | `backend/tests/app.test.js` | .js | Vitest + Supertest integration test | Tests app-wide API conventions. | Five tests of cross-cutting behaviour (error format, body limit, CORS, header hardening). | supertest, vitest, src/app.js | backend/src/app.js, middleware/notFound.js, errorHandler.js | **COMPLETE** |
| auth.test.js | `backend/tests/auth.test.js` | .js | Vitest + Supertest integration test | Tests registration, login and /me endpoints. | Counts 15 it() calls plus an it.each with 5 cases (20 tests at run time). | bcrypt, supertest, vitest, src/app.js, src/config/database.js | backend/src/services/auth.service.js, tests/helpers/factories.js | **COMPLETE** |
| authorization.test.js | `backend/tests/authorization.test.js` | .js | Vitest + Supertest integration test | Tests JWT validation and role-based access. | Verifies bearer token handling and admin gating. | jsonwebtoken, supertest, vitest, src/app.js, src/config/env.js, helpers/factories.js | backend/src/middleware/auth.js, utils/token.js | **COMPLETE** |
| bookings.test.js | `backend/tests/bookings.test.js` | .js | Vitest + Supertest integration test | Tests booking creation, listing and cancellation including race conditions. | 31 it() calls plus one it.each with 5 cases = 36; some tests loop over invalid inputs inside one test (not counted separately). | supertest, vitest, src/app.js, prisma (real client, vi.spyOn on transaction) | backend/src/services/booking.service.js, helpers/factories.js | **COMPLETE** |
| createAdmin.test.js | `backend/tests/createAdmin.test.js` | .js | Vitest + Supertest integration test | Tests the operator CLI that creates an admin. | Runs the script via execFile with ADMIN_* env vars and DATABASE_URL pointing to the test DB. 4 tests; Prompt 16 added the refusal of the .env.example placeholder password, read from that file. | node:child_process, bcrypt, vitest, helpers/factories.js, setup/testDatabase.js | backend/prisma/create-admin.js | **COMPLETE** |
| env.test.js | `backend/tests/env.test.js` | .js | Vitest process-level test | Tests that the API refuses the example JWT_SECRET (added in Prompt 16). | Loads src/config/env.js in a separate Node process: the .env.example placeholder (read from that file) exits 1 with the message; a random secret loads. 2 tests. | node:child_process, node:crypto, node:fs, vitest | backend/src/config/env.js, backend/.env.example | **COMPLETE** |
| errorHandler.test.js | `backend/tests/errorHandler.test.js` | .js | Vitest + Supertest unit test | Tests the error handler's database-error fallbacks (added in Prompt 16). | A minimal Express app throws real Prisma error classes. 10 tests: P2002, P2003 and P2034 give 409; P2025 404; P1008, P1001 and an initialization error 503; an unmapped code a logged 500; Prisma's message never reaches the client; 4xx are not logged; an ApiError still wins. | @prisma/client, express, supertest, vitest | backend/src/middleware/errorHandler.js, src/utils/prismaErrors.js | **COMPLETE** |
| events.test.js | `backend/tests/events.test.js` | .js | Vitest + Supertest integration test | Tests public event discovery and admin event management. | 58 it() calls plus one it.each with 2 cases = 60; for-loops inside tests do not add tests. | supertest, vitest, src/app.js, src/config/database.js | backend/src/services/event.service.js, helpers/factories.js | **COMPLETE** |
| gatherMatch.test.js | `backend/tests/gatherMatch.test.js` | .js | Vitest unit test | Unit tests for the Gather Match scoring engine. | Pure unit test; no app or DB use (setupFiles still resets DB before each test). 36 tests, 4 of them for the configuration checks added in Prompt 16. | vitest, src/config/gatherMatch.js, src/utils/gatherMatch.js | backend/src/utils/gatherMatch.js, recommendation.service.js | **COMPLETE** |
| health.test.js | `backend/tests/health.test.js` | .js | Vitest + Supertest integration test | Tests GET /api/health. | Second test mocks prisma.$queryRaw and console.error. | supertest, vitest, src/app.js, src/config/database.js | backend/src/services/health.service.js | **COMPLETE** |
| persistence.test.js | `backend/tests/persistence.test.js` | .js | Vitest + Supertest integration test | Proves data really persists in the DB file and that schema constraints hold. | Cross-process read confirms the booking is committed to disk. | node:child_process, supertest, vitest, src/app.js, src/config/database.js | backend/prisma/schema.prisma, tests/helpers/readBooking.script.js | **COMPLETE** |
| preferences.test.js | `backend/tests/preferences.test.js` | .js | Vitest + Supertest integration test | Tests the Gather Match preferences API. | 22 it() plus it.each cases (3 + 6 + 5 = 14) = 36 tests. | supertest, vitest, src/app.js, helpers/factories.js, helpers/session.js | backend/src/services/preference.service.js, tests/helpers/session.js | **COMPLETE** |
| recommendations.test.js | `backend/tests/recommendations.test.js` | .js | Vitest + Supertest integration test | Tests the recommendations endpoint end to end. | Covers integration of the scoring engine with real DB rows. | supertest, vitest, src/app.js, helpers/factories.js | backend/src/services/recommendation.service.js | **COMPLETE** |
| session.test.js | `backend/tests/session.test.js` | .js | Vitest + Supertest integration test | Tests cookie-based browser sessions, logout, cross-site protection and CORS. | - | jsonwebtoken, supertest, vitest, src/app.js, helpers/session.js, helpers/factories.js | backend/src/middleware/csrf.js, src/utils/sessionCookie.js, tests/helpers/session.js | **COMPLETE** |
| sessionCookie.test.js | `backend/tests/sessionCookie.test.js` | .js | Vitest unit test | Unit tests for cookie option and cookie-reading helpers. | Setup file still empties the DB before each test. | vitest, src/utils/sessionCookie.js | backend/src/utils/sessionCookie.js, tests/session.test.js | **COMPLETE** |
| shutdown.test.js | `backend/tests/shutdown.test.js` | .js | Vitest unit test | Tests graceful shutdown (added in Prompt 16). | Stand-in server and Prisma with fake timers. 6 tests: clean exit 0; waits for requests in flight; forced exit 1 at the time limit; timer cancelled after a clean exit; failed disconnect exits 1; a second signal exits 1 at once. | vitest | backend/src/utils/shutdown.js, src/server.js | **COMPLETE** |
| sitemap.test.js | `backend/tests/sitemap.test.js` | .js | Vitest + Supertest integration test | Tests GET /api/sitemap.xml and the XML builder. | 5 HTTP tests plus 2 pure-function tests. | supertest, vitest, src/app.js, src/utils/sitemap.js, helpers/factories.js | backend/src/utils/sitemap.js, frontend robots.js | **COMPLETE** |
| testDatabase.test.js | `backend/tests/testDatabase.test.js` | .js | Vitest + Supertest integration test | Verifies the safety guard that stops the suite from wiping a non-test database. | Checks assertTestDatabase accepts the test DB and rejects dev DB paths, and that the running suite is on the test DB. | vitest, src/config/env.js, setup/testDatabase.js | backend/tests/setup/testDatabase.js | **COMPLETE** |

#### `backend/tests/helpers/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| factories.js | `backend/tests/helpers/factories.js` | .js | Test helper module | Creates users, tokens and events for tests. | Exports TEST_PASSWORD, daysFromNow, createUser/createAdmin (with signed JWT), authHeader, eventInput (valid POST body, unique codes) and createEvent (direct DB insert). | bcrypt, src/config/database.js, src/utils/token.js | Imported by auth, authorization, bookings, createAdmin, events, persistence, preferences, recommendations, session, sitemap tests | **COMPLETE** |
| readBooking.script.js | `backend/tests/helpers/readBooking.script.js` | .js | Node helper script (child process) | Reads one booking from the DB in a fresh process. | Opens a new Prisma client, finds the booking by argv id with user and event, prints JSON, disconnects. | src/config/database.js | Spawned by persistence.test.js | **COMPLETE** |
| session.js | `backend/tests/helpers/session.js` | .js | Test helper module | Helpers for cookie-session tests. | Exports SESSION_COOKIE, FRONTEND_ORIGIN, findSessionCookie, sessionCookiePair, sessionCookieFor and cookieAttributes (parses Set-Cookie). | - | Used by session.test.js and preferences.test.js | **COMPLETE** |

#### `backend/tests/setup/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| globalSetup.js | `backend/tests/setup/globalSetup.js` | .js | Vitest globalSetup | Builds and removes the test database. | setup() deletes prisma/test.db and runs prisma migrate deploy against it; teardown() deletes the file. | node:child_process, node:fs, setup/testDatabase.js | Referenced by backend/vitest.config.js globalSetup | **COMPLETE** |
| resetDatabase.js | `backend/tests/setup/resetDatabase.js` | .js | Vitest setupFile | Guards and empties the database before every test. | Calls assertTestDatabase(env.DATABASE_URL), then beforeEach deletes bookings, preferences, events, users in FK order. | vitest, src/config/database.js, src/config/env.js, setup/testDatabase.js | Referenced by vitest.config.js setupFiles | **COMPLETE** |
| testDatabase.js | `backend/tests/setup/testDatabase.js` | .js | Test configuration module | Defines the test DB URL and the guard. | Exports TEST_DATABASE_URL (file:./prisma/test.db) and assertTestDatabase(url) that throws unless the resolved URL equals the test one. | src/config/databaseUrl.js | Used by vitest.config.js, globalSetup, resetDatabase, createAdmin/persistence/testDatabase tests | **COMPLETE** |

#### `docs/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| api-documentation.md | `docs/api-documentation.md` | .md | Markdown documentation | Reference for every REST endpoint with rules, status codes and captured example responses. | 958 lines: conventions, auth/roles, 21-row endpoint summary, common errors (with the database-error fallbacks since Prompt 16), per-endpoint sections (health, sitemap, auth, events public/admin, bookings, Gather Match), data shapes, curl examples. | - | backend/src/routes/*.js, backend/src/controllers, docs/test-report.md | **COMPLETE** |
| architecture.md | `docs/architecture.md` | .md | Markdown documentation | Explain the system layers, request lifecycle, auth flow and booking workflow. | 196 lines with Mermaid diagrams: frontend SPA over HTTP JSON to Express and Prisma/SQLite, HttpOnly cookie session, middleware order, booking transaction, error fallbacks and graceful shutdown (Prompt 16). | - | backend/src, frontend/src, docs/database-design.md | **COMPLETE** |
| database-design.md | `docs/database-design.md` | .md | Markdown documentation | Document the SQLite/Prisma schema, ER diagram, constraints and migrations. | 213 lines: ER diagram, tables, constraints and integrity rules, category stored as text, migrations table, db scripts. | - | backend/prisma/schema.prisma, backend/prisma/migrations, backend/prisma.config.js | **COMPLETE** |
| final-quality-audit.md | `docs/final-quality-audit.md` | .md | Markdown documentation | Record of the pre-submission audit (Prompt 13) at commit 3776ef8. | 253 lines, opening with a note that its figures are historical (Prompt 16): summary of 18 issues (0 critical/high, 2 medium, 7 low, 9 info), backend/frontend/functional/security checks, fresh clone, GitHub status. | - | docs/submission-checklist.md, docs/test-report.md | **COMPLETE** |
| gather-match.md | `docs/gather-match.md` | .md | Markdown documentation | Specify the Gather Match recommendation feature: journey, preference model, algorithm, scoring, APIs, privacy, tests, limitations. | 286 lines describing a transparent rule-based recommender with stored preferences and ranked events with reasons; links to the four new endpoints. | - | backend/src (recommendation and preference services/controllers), frontend ForYouPage.jsx, backend/tests/gatherMatch.test.js, recommendations.test.js, preferences.test.js | **COMPLETE** |
| submission-checklist.md | `docs/submission-checklist.md` | .md | Markdown documentation | Checklist of each assessment requirement with status and how it was verified. | 132 lines: summary, backend/tests/frontend/documentation/AI history/repository tables, not-built list, before-submitting steps. Updated in Prompt 16 (CI, licence, component tests, 285 tests). | - | README.md, docs/test-report.md, prompts/README.md | **COMPLETE** |
| tdd-evidence.md | `docs/tdd-evidence.md` | .md | Markdown documentation | Explain how red-green-refactor was applied and what evidence the repository can and cannot prove. | 327 lines: RGR process, per-feature test file coverage, Prompt 16 red-green record, honest limits (one commit per phase), Prompt 10 audit record. | - | docs/test-report.md, docs/testing-strategy.md, backend/tests | **COMPLETE** |
| test-report.md | `docs/test-report.md` | .md | Markdown documentation | Test results and the red-green history of every phase. | 985 lines: final run table (285/285 backend, 147/147 logic and 27/27 component frontend tests, coverage 96.91/94.25/97.84/97.19, 3 migrations), key-rule test map, phase records 1 to 11, 14 and 16. | - | backend/coverage/coverage-summary.json, backend/tests, frontend tests | **COMPLETE** |
| testing-strategy.md | `docs/testing-strategy.md` | .md | Markdown documentation | Describe how Gather is tested and why. | 96 lines: goals, test-level table, backend setup (separate test.db, per-test reset, factories, concurrency, rollback tests), frontend node:test and component-test setup, what is not automated. | - | backend/vitest.config.js, backend/tests/setup, backend/tests/helpers | **COMPLETE** |
| ui-ux-audit.md | `docs/ui-ux-audit.md` | .md | Markdown documentation | Record of the responsive, accessibility, SEO and performance audit (Prompt 11). | 272 lines, opening with a note that its figures are historical (Prompt 16): method, pages reviewed, responsive fixes, accessibility, SEO, performance, security checks, build/test results. | - | frontend/src, docs/test-report.md | **COMPLETE** |

#### `frontend/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| .env.example | `frontend/.env.example` | .example | Env template | Documents the Vite env variables. | Declares VITE_API_URL (default http://localhost:4000/api) and a commented VITE_SITE_URL; warns not to put secrets in VITE_ vars. | - | src/services/api.js, src/hooks/usePageMeta.js, vite.config.js, README.md | **COMPLETE** |
| .oxlintrc.json | `frontend/.oxlintrc.json` | .json | Oxlint config | Configures the linter run by npm run lint. | Enables react and oxc plugins; react/rules-of-hooks as error and react/only-export-components as warn (constants allowed). | oxlint | package.json (lint script) | **COMPLETE** |
| README.md | `frontend/README.md` | .md | Markdown documentation | Describes the frontend: setup, routes, auth, API, pages, design system. | 267-line README covering requirements, scripts (including the logic and component test scripts since Prompt 16), env vars, route table, guards, session cookie flow, service/endpoint table, homepage (including the Gather Match band), explore, bookings, admin, project structure, design tokens and images. | - | ../docs/*, backend/README.md, all of src/ | **COMPLETE** |
| index.html | `frontend/index.html` | .html | HTML entry document | Vite HTML shell with SEO defaults and font loading. | Declares lang=en, viewport, default title/description, Open Graph and Twitter tags, theme-color #FAFAF9, SVG favicon, preconnects (Google Fonts, gstatic, images.unsplash.com), Inter 400-700 stylesheet from Google Fonts, #root div, a noscript message and the module script /src/main.jsx. | Google Fonts (remote) | src/main.jsx, src/hooks/usePageMeta.js, public/favicon.svg | **COMPLETE** |
| package-lock.json | `frontend/package-lock.json` | .json | npm lockfile | Pins exact dependency versions. | lockfileVersion 3 for gather-frontend@1.0.0 (3,267 lines after Prompt 16). Read only the header; npm ls --depth=0 shows 16 top-level packages that agree with package.json. | - | package.json | **COMPLETE** |
| package.json | `frontend/package.json` | .json | npm manifest | Declares the frontend package, scripts and dependencies. | gather-frontend 1.0.0, ESM, Node >=22.12; scripts dev, build, lint (oxlint), test (test:unit then test:components), test:unit (node --test), test:components (vitest run), preview. Runtime deps axios, lucide-react, react, react-dom, react-router; dev deps Tailwind 4, @tailwindcss/vite, @vitejs/plugin-react, vite, oxlint, React types, and since Prompt 16 vitest 4, jsdom 29, @testing-library/react and @testing-library/dom. | axios, react 19, react-router 8, vite 8, tailwindcss 4 | package-lock.json, vite.config.js, vitest.config.js | **COMPLETE** |
| vite.config.js | `frontend/vite.config.js` | .js | Vite config | Build and dev server config. | Plugins react(), tailwindcss() and a custom robotsTxtPlugin (dev middleware at /robots.txt and emitted robots.txt in build); dev server port 5173 with strictPort. No proxy configured. | vite, @vitejs/plugin-react, @tailwindcss/vite, src/utils/robots.js | package.json, .env.example | **COMPLETE** |
| vitest.config.js | `frontend/vitest.config.js` | .js | Vitest config | Configures the component tests (added in Prompt 16). | react() plugin, jsdom environment, only src/**/*.test.jsx (the *.test.js logic tests stay with node --test), setup file vitest.setup.js. | vitest/config, @vitejs/plugin-react | package.json (test:components), vitest.setup.js, *.test.jsx | **COMPLETE** |
| vitest.setup.js | `frontend/vitest.setup.js` | .js | Vitest setup file | Prepares jsdom for the component tests (added in Prompt 16). | Unmounts rendered components after each test; adds stand-ins for HTMLDialogElement showModal/close and ResizeObserver, which jsdom lacks. | @testing-library/react, vitest | vitest.config.js, ui/Dialog, events/MobileBookingBar | **COMPLETE** |

Status notes for this folder:

- `frontend/README.md`: **COMPLETE** (was NEEDS REVIEW). Fixed on 2026-12-12 after the inspection: it said the homepage loads events twice (it makes one request), listed a useDocumentTitle hook that was replaced by usePageMeta, and gave pre-contrast-fix colours. It now matches HomePage.jsx, the hooks folder and index.css, and lists the homepage Gather Match band.

#### `frontend/public/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| favicon.svg | `frontend/public/favicon.svg` | .svg | SVG asset | Browser tab icon. | One-line 32x32 SVG: dark #171717 square with an off-white #FAFAF9 ring. | - | index.html:25 (link rel=icon) | **COMPLETE** |

#### `frontend/src/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| App.jsx | `frontend/src/App.jsx` | .jsx | React route table | Defines every route and which guard/layout wraps it. | Routes under MainLayout (public pages, /bookings redirect, GuestRoute+AuthLayout for login/register, ProtectedRoute for my-bookings/profile, * 404) and /admin under AdminRoute with lazy AdminLayout and four lazy admin pages; mounts ScrollToTop. | react, react-router | main.jsx, layouts/*, components/routing/*, pages/* | **COMPLETE** |
| index.css | `frontend/src/index.css` | .css | Tailwind 4 stylesheet | Global styles and design tokens. | @import tailwindcss; @theme defines font Inter plus colours canvas, ink, muted, line, subtle, accent (+hover, soft) and card/raised shadows; base layer sets border colour, body colours and bottom padding, focus ring, selection and dialog backdrop; scrollbar-none utility. Since Prompt 16, `@source not` keeps test files out of Tailwind's class scan. | tailwindcss | main.jsx | **COMPLETE** |
| main.jsx | `frontend/src/main.jsx` | .jsx | App entry point | Mounts React. | createRoot on #root with StrictMode, BrowserRouter, ToastProvider, AuthProvider, CityProvider, App and index.css. | react-dom, react-router | index.html, App.jsx, context providers | **COMPLETE** |

#### `frontend/src/components/admin/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| AddSeatsDialog.jsx | `frontend/src/components/admin/AddSeatsDialog.jsx` | .jsx | React component (dialog + form) | Lets an admin add seats to an event. | Dialog with one number field; validates with validateSeatsToAdd, calls eventService.addSeats, shows a live before/after preview, maps server field error to the field and other errors to an Alert. Guards double submit with a ref and blocks close while submitting. | react, eventService, utils/errors, ui/Alert Button Dialog TextField, eventFormModel | Used by pages/admin/ManageEventsPage.jsx; eventFormModel.js | **COMPLETE** |
| AdminNav.jsx | `frontend/src/components/admin/AdminNav.jsx` | .jsx | React component (navigation) | Admin sidebar/drawer navigation. | Renders Overview, Manage events, Create event links with aria-current on the active one, plus Back to website and a Log out button using useLogout. onNavigate closes the drawer on small screens. | react-router, lucide-react, hooks/useLogout | Used by layouts/AdminLayout.jsx | **COMPLETE** |
| DeleteEventDialog.jsx | `frontend/src/components/admin/DeleteEventDialog.jsx` | .jsx | React component (confirmation dialog) | Confirms and performs event deletion, explaining when it is blocked. | If seats are sold, or the API answers 409, shows an info Alert and only a Close button; otherwise Keep event / Delete event. Calls eventService.deleteEvent, moves focus to Close when the API refuses. | react, eventService, utils/events seatsSold, utils/format, ui/Alert Button Dialog | Used by pages/admin/ManageEventsPage.jsx | **COMPLETE** |
| EventAdminStatus.jsx | `frontend/src/components/admin/EventAdminStatus.jsx` | .jsx | React component (status badge) | Admin-side status label for an event. | Shows Ended, Sold out or On sale Badge from isPastEvent / isSoldOut. | utils/events, ui/Badge | Used by admin/EventsTable.jsx and pages/admin/AdminDashboardPage.jsx | **COMPLETE** |
| EventForm.jsx | `frontend/src/components/admin/EventForm.jsx` | .jsx | React component (form) | Shared create/edit event form. | Controlled form in four sections; validates with validateEventValues, on edit sends only changed fields, shows no-changes notice, maps server field errors (and 409 to the code field), focuses the first invalid field, previews the cover image, offers city datalist from useCity. | react, hooks/useCity, utils/categories, utils/errors, eventFormModel, ui/* fields, events/EventImage | Used by pages/admin/CreateEventPage.jsx and EditEventPage.jsx | **COMPLETE** |
| EventsTable.jsx | `frontend/src/components/admin/EventsTable.jsx` | .jsx | React component (data table / cards) | Lists events for admin with row actions. | Renders a real table from xl up (sticky actions column, scope=col headers) and a card list below; each row has View, Edit (passes returnTo state), Add seats and Delete with per-event aria-labels, availability meter and status badge. | react-router, utils/format, events/AvailabilityMeter EventImage, ui/Badge, EventAdminStatus | Used by pages/admin/ManageEventsPage.jsx | **COMPLETE** |
| StatCard.jsx | `frontend/src/components/admin/StatCard.jsx` | .jsx | React component | Dashboard figure tile. | Shows label, value and optional detail; unavailable flag gives a dashed border and muted value. | - | Used by pages/admin/AdminDashboardPage.jsx | **COMPLETE** |
| eventFormModel.js | `frontend/src/components/admin/eventFormModel.js` | .js | JS module (form model and validation) | Pure form logic for event create/edit and add-seats. | Exports limits, EMPTY_EVENT_VALUES, toFormValues, suggestCode, validateEventValues, toEventPayload, changedFields, mapServerField, validateSeatsToAdd; converts rupees to paise and local date+time to ISO. | utils/adminEvents, utils/categories, utils/dateRanges | EventForm.jsx, AddSeatsDialog.jsx, eventFormModel.test.js | **COMPLETE** |
| eventFormModel.test.js | `frontend/src/components/admin/eventFormModel.test.js` | .js | node:test + node:assert unit test | Tests the admin event form logic. | Pure-function unit tests with node:assert/strict; no DOM, no network. | node:test, node:assert/strict, ./eventFormModel.js | EventForm.jsx, AddSeatsDialog.jsx | **COMPLETE** |

#### `frontend/src/components/bookings/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| BookingCard.jsx | `frontend/src/components/bookings/BookingCard.jsx` | .jsx | React component | One booking in My bookings. | Article with image, status badge, event ended badge, event info, quantity/total/date/ID list and View details / Cancel booking buttons; cancel shown only when canCancelBooking. | react-router, utils/events, utils/format, events/EventImage, ui/Badge Button, bookingRules, BookingStatusBadge | Used by pages/MyBookingsPage.jsx | **COMPLETE** |
| BookingDetailsDialog.jsx | `frontend/src/components/bookings/BookingDetailsDialog.jsx` | .jsx | React component (dialog) | Full details of one booking. | Shows image, status, a status Alert (cancelled / event taken place / confirmed), a definition list of ID, date, time, venue, quantity, unit price, total, booked/cancelled dates, with View event and Cancel actions. | utils/format, utils/events, events/EventImage, ui/Alert Button Dialog, bookingRules, BookingStatusBadge | Used by pages/MyBookingsPage.jsx | **COMPLETE** |
| BookingStatusBadge.jsx | `frontend/src/components/bookings/BookingStatusBadge.jsx` | .jsx | React component (badge) | Confirmed / Cancelled badge for a booking. | Maps status to a Badge with an icon. | lucide-react, ui/Badge | Used by BookingCard.jsx and BookingDetailsDialog.jsx | **COMPLETE** |
| CancelBookingDialog.jsx | `frontend/src/components/bookings/CancelBookingDialog.jsx` | .jsx | React component (confirmation dialog) | Confirms and performs cancellation of a booking. | Explains consequences, calls bookingService.cancelBooking, shows the API error, treats 400/403/404/409 as final (hides retry, calls onRejected), blocks double click with a ref. | react, bookingService, utils/errors, utils/format, ui/Alert Button Dialog | Used by pages/MyBookingsPage.jsx | **COMPLETE** |
| bookingRules.js | `frontend/src/components/bookings/bookingRules.js` | .js | JS module (rule helper) | Client-side mirror of the cancel rule. | canCancelBooking: status CONFIRMED and event date in the future. | - | BookingCard, BookingDetailsDialog, bookingRules.test.js | **COMPLETE** |
| bookingRules.test.js | `frontend/src/components/bookings/bookingRules.test.js` | .js | node:test + node:assert unit test | Tests the cancel-eligibility rule. | Pure-function unit tests with node:assert/strict; no DOM, no network. | node:test, node:assert/strict, ./bookingRules.js | BookingCard.jsx, backend booking.service.js | **COMPLETE** |

#### `frontend/src/components/events/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| AvailabilityMeter.jsx | `frontend/src/components/events/AvailabilityMeter.jsx` | .jsx | React component | Seat availability bar. | role=meter bar with aria-label and value attributes, colour by sold out / selling fast, optional text label. | utils/events isSellingFast | Used by admin/EventsTable, events/BookingPanel, pages/EventDetailsPage, pages/admin/AdminDashboardPage | **COMPLETE** |
| BookingConfirmationDialog.jsx | `frontend/src/components/events/BookingConfirmationDialog.jsx` | .jsx | React component (dialog) | Success dialog after booking. | Shows event, time, tickets, total and booking ID from the API response, with Done and View my bookings. | utils/format, ui/Button Dialog | Used by pages/EventDetailsPage.jsx | **COMPLETE** |
| BookingPanel.jsx | `frontend/src/components/events/BookingPanel.jsx` | .jsx | React component | Desktop ticket purchase card. | Shows price, availability meter, quantity selector, running total, error/resume Alerts and Book / Log in button; when booking is closed shows a reason Alert and a disabled button. | utils/format, ui/Alert Button, AvailabilityMeter, bookingState, QuantitySelector | Used by pages/EventDetailsPage.jsx; mobile twin is MobileBookingBar.jsx | **COMPLETE** |
| CategoryIcon.jsx | `frontend/src/components/events/CategoryIcon.jsx` | .jsx | React component | Renders the Lucide icon for a category. | createElement(getCategoryIcon(category), props). | utils/categories | Used by EventImage, search/SearchDialog, pages/EventDetailsPage | **COMPLETE** |
| CategoryTiles.jsx | `frontend/src/components/events/CategoryTiles.jsx` | .jsx | React component | Homepage Browse by category rail. | Tile per category with count from the events prop, skeleton while loading, and a final Browse all tile; links to /events?category=. | react-router, utils/categories, ui/ScrollRail Skeleton, EventImage | Used by pages/HomePage.jsx | **COMPLETE** |
| CityTiles.jsx | `frontend/src/components/events/CityTiles.jsx` | .jsx | React component | Homepage Explore by location tiles. | Groups events by city, shows count and top categories, selects the city via useCity.setCity then links to /events; renders nothing when no cities and not loading. | hooks/useCity, utils/format, ui/Skeleton, SectionHeader | Used by pages/HomePage.jsx | **COMPLETE** |
| EventCard.jsx | `frontend/src/components/events/EventCard.jsx` | .jsx | React component | Event card used in grids and rails. | Link card with image, status badge, date, name, venue, price, category; poster and explore variants; explore variant shows availability; optional Gather Match score and reasons. | react-router, utils/events, utils/format, utils/gatherMatch, EventImage, EventStatusBadge | Used by EventGrid, EventRail, pages/ForYouPage | **COMPLETE** |
| EventCardSkeleton.jsx | `frontend/src/components/events/EventCardSkeleton.jsx` | .jsx | React component (loading skeleton) | Placeholder for EventCard. | Skeleton blocks shaped like a card. | ui/Skeleton | Used by EventGrid and EventRail | **COMPLETE** |
| EventFilters.jsx | `frontend/src/components/events/EventFilters.jsx` | .jsx | React component (filter panel) | Explore filter form (location, date, price, category). | Controlled by a draft from the page; filter groups are fieldsets, date and price inputs show aria-invalid and aria-describedby with role=alert error text, chips for presets and categories. | react, utils/categories dateRanges priceRanges, layout/LocationSelector, ui/FilterChip, fieldUtils | Used by pages/ExploreEventsPage.jsx | **COMPLETE** |
| EventGrid.jsx | `frontend/src/components/events/EventGrid.jsx` | .jsx | React component | Grid of EventCards or skeletons. | Poster or explore layout, aria-busy while loading, renders skeletons or cards. | EventCard, EventCardSkeleton | Used by pages/ExploreEventsPage, ForYouPage, HomePage | **COMPLETE** |
| EventImage.jsx | `frontend/src/components/events/EventImage.jsx` | .jsx | React component | Event photo with fallback. | Renders an img with srcset via imageVariant/imageSrcSet, lazy or priority loading, and on missing or failed image shows a placeholder with the category icon (role=img with label only when alt given). | react, utils/events, CategoryIcon | Used in 10 files (admin form/table, bookings, tiles, cards, carousel, match, search, details) | **COMPLETE** |
| EventInfoCard.jsx | `frontend/src/components/events/EventInfoCard.jsx` | .jsx | React component | Venue and start time card on the event page. | Two rows: venue with address, full date with start time. | lucide-react, utils/format | Used by pages/EventDetailsPage.jsx | **COMPLETE** |
| EventRail.jsx | `frontend/src/components/events/EventRail.jsx` | .jsx | React component | Horizontal rail of event cards. | Wraps ScrollRail; shows 4 skeletons or EventCards. | ui/ScrollRail, EventCard, EventCardSkeleton | Used by pages/HomePage.jsx | **COMPLETE** |
| EventStatusBadge.jsx | `frontend/src/components/events/EventStatusBadge.jsx` | .jsx | React component (badge) | Event ended / Sold out / Selling fast badge. | Returns a Badge by status or null. | utils/events, ui/Badge | Used by EventCard and pages/EventDetailsPage | **COMPLETE** |
| FeaturedCarousel.jsx | `frontend/src/components/events/FeaturedCarousel.jsx` | .jsx | React component | Homepage hero carousel plus its skeleton. | Exports FeaturedCarousel and FeaturedCarouselSkeleton; autoplay every 6s, pauses on hover/focus/stop button, off for reduced motion, swipe and arrow/dot controls, preloads next image, aria-roledescription carousel/slide and aria-live toggled by autoplay. | react, react-router, utils/events imageVariant, ui/Button Skeleton, layout/Container, EventImage | Used by pages/HomePage.jsx | **COMPLETE** |
| MobileBookingBar.jsx | `frontend/src/components/events/MobileBookingBar.jsx` | .jsx | React component | Fixed bottom booking bar below lg. | Shows price, total, quantity selector and Book button, error with role=alert, resume notice with role=status; publishes its height to the CSS variable --mobile-booking-bar-height using ResizeObserver. | react, utils/format, ui/Button, bookingState, QuantitySelector | Used by pages/EventDetailsPage.jsx | **COMPLETE** |
| QuantitySelector.jsx | `frontend/src/components/events/QuantitySelector.jsx` | .jsx | React component | Ticket quantity stepper. | role=group with minus/plus buttons disabled at limits and an output with aria-live polite. | lucide-react | Used by BookingPanel and MobileBookingBar | **COMPLETE** |
| QuickFilters.jsx | `frontend/src/components/events/QuickFilters.jsx` | .jsx | React component | Homepage one-tap filter chip row. | Filters button (aria-haspopup dialog, badge with active count), Today/Tomorrow/Weekend and category chips using FilterChip aria-pressed. | utils/categories dateRanges, ui/FilterChip | Used by pages/HomePage.jsx | **COMPLETE** |
| SectionHeader.jsx | `frontend/src/components/events/SectionHeader.jsx` | .jsx | React component | Section heading with optional View all link. | Renders h2 with id, description, link and extra controls. | react-router | Used by CityTiles, ui/ScrollRail, pages/ForYouPage, pages/HomePage | **COMPLETE** |
| bookingState.js | `frontend/src/components/events/bookingState.js` | .js | JS module (helper) | Shared booking availability logic. | getBookingState returns canBook, maxQuantity or a reason and label for ended / sold out events. | utils/events | BookingPanel, MobileBookingBar, pages/EventDetailsPage | **COMPLETE** |

#### `frontend/src/components/explore/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ActiveFilters.jsx | `frontend/src/components/explore/ActiveFilters.jsx` | .jsx | React component | Removable active filter chips. | Chips each with a Remove filter button, Clear all button and sr-only label; renders nothing when empty. | lucide-react | Used by pages/ExploreEventsPage.jsx | **COMPLETE** |
| CategoryNav.jsx | `frontend/src/components/explore/CategoryNav.jsx` | .jsx | React component | Explore category tabs. | Button row (aria-pressed) with All plus categories; scrolls active tab into view. | lucide-react, utils/categories | Used by pages/ExploreEventsPage.jsx | **COMPLETE** |
| SortSelect.jsx | `frontend/src/components/explore/SortSelect.jsx` | .jsx | React component | Sort dropdown. | Native select with label (sr-only below lg) and icons; options default to SORT_OPTIONS. | utils/exploreFilters | Used by pages/ExploreEventsPage and pages/MyBookingsPage | **COMPLETE** |

#### `frontend/src/components/layout/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| BackLink.jsx | `frontend/src/components/layout/BackLink.jsx` | .jsx | React component | Back link with arrow. | Link with icon and children. | react-router | Used by EventDetailsPage, CreateEventPage, EditEventPage | **COMPLETE** |
| CityPicker.jsx | `frontend/src/components/layout/CityPicker.jsx` | .jsx | React component | Navbar city dropdown. | Button + listbox of cities from useCity with All cities, arrow/Home/End/Escape/Tab keys, outside-click close, loading/error/empty messages and retry. | hooks/useCity | Used by layout/Navbar.jsx | **COMPLETE** |
| Container.jsx | `frontend/src/components/layout/Container.jsx` | .jsx | React component | Page width container. | max-w-7xl centred wrapper with responsive padding. | - | Used by 13 files (layouts, pages, Footer, Navbar, AdminRoute, FeaturedCarousel) | **COMPLETE** |
| Footer.jsx | `frontend/src/components/layout/Footer.jsx` | .jsx | React component | Site footer. | Link columns (Explore, Your account, Gather) with auth-aware links, optional social links from SOCIAL_LINKS, legal nav, copyright year. | react-router, hooks/useAuth, utils/siteConfig, Container, Wordmark | Used by layouts/MainLayout.jsx | **COMPLETE** |
| LocationSelector.jsx | `frontend/src/components/layout/LocationSelector.jsx` | .jsx | React component | City select for the Explore filters. | Native select with sr-only label; edits a draft if value/onChange given, else sets the global city. | hooks/useCity | Used by events/EventFilters.jsx | **COMPLETE** |
| Navbar.jsx | `frontend/src/components/layout/Navbar.jsx` | .jsx | React component | Site header. | Brand, CityPicker, search button, auth buttons or ProfileMenu, primary nav (NavLink, adds Admin for admins), global shortcuts / and Ctrl/Cmd+K to open SearchDialog. | react-router, hooks/useAuth, SearchDialog, CityPicker, ProfileMenu, Wordmark, ui/Button | Used by layouts/MainLayout.jsx | **COMPLETE** |
| PageHeader.jsx | `frontend/src/components/layout/PageHeader.jsx` | .jsx | React component | Page title block. | header with eyebrow, h1, description and actions. | - | Used by MyBookingsPage and ProfilePage | **COMPLETE** |
| ProfileMenu.jsx | `frontend/src/components/layout/ProfileMenu.jsx` | .jsx | React component | Account dropdown. | Disclosure button (aria-expanded, aria-controls) with links to bookings, profile, admin and Log out; closes on Escape (returns focus), outside click and focus leaving. | hooks/useAuth, hooks/useLogout, ui/Badge | Used by Navbar and layouts/AdminLayout.jsx | **COMPLETE** |
| ScrollToTop.jsx | `frontend/src/components/layout/ScrollToTop.jsx` | .jsx | React component | Scroll reset on route change. | Calls window.scrollTo(0,0) when pathname changes. | react-router | Used by App.jsx | **COMPLETE** |
| Wordmark.jsx | `frontend/src/components/layout/Wordmark.jsx` | .jsx | React component | Gather logo link. | Link to / with aria-label Gather home. | react-router | Used by Footer and Navbar | **COMPLETE** |

#### `frontend/src/components/match/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| MatchCollage.jsx | `frontend/src/components/match/MatchCollage.jsx` | .jsx | React component | Decorative three-photo collage. | Grid of up to three EventImage photos, aria-hidden. | events/EventImage | Used by MatchPromo and pages/ForYouPage | **COMPLETE** |
| MatchPromo.jsx | `frontend/src/components/match/MatchPromo.jsx` | .jsx | React component | Homepage promo for Gather Match. | Section with heading, copy, button to /for-you and a collage of category photos. | utils/categories, ui/Button, MatchCollage | Used by pages/HomePage.jsx | **COMPLETE** |
| PreferenceSummary.jsx | `frontend/src/components/match/PreferenceSummary.jsx` | .jsx | React component | Read-only saved preference chips. | List of interests, city and budget description. | utils/categories, utils/gatherMatch | Used by pages/ForYouPage and pages/ProfilePage | **COMPLETE** |
| PreferencesForm.jsx | `frontend/src/components/match/PreferencesForm.jsx` | .jsx | React component (form) | Edit Gather Match preferences. | Interest chips, city select, min/max budget, only-within-budget checkbox; validates client side, saves or resets via preferenceService, maps API errors, focuses first invalid field, toasts on success. | react, hooks/useCity useToast, preferenceService, utils/gatherMatch errors, ui/* | Used by pages/ForYouPage and pages/ProfilePage | **COMPLETE** |
| PreferencesForm.test.jsx | `frontend/src/components/match/PreferencesForm.test.jsx` | .jsx | Vitest + Testing Library component test | Tests the Gather Match preferences form (added in Prompt 16). | 9 tests with preferenceService mocked: saving sends budgets in paise; saved values load (0 kept); client-side errors focus the field; strict-budget error; the API's field errors land on the right field; a 503 shows an alert; reset; reset offered only when saved; skip. | @testing-library/react, vitest, context/cityContext, context/toastContext | PreferencesForm.jsx, services/preferenceService.js | **COMPLETE** |

#### `frontend/src/components/routing/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| AdminRoute.jsx | `frontend/src/components/routing/AdminRoute.jsx` | .jsx | React route guard | Restrict admin pages to admins. | Loading shows full-page spinner; signed out redirects to /login with return state; non-admin sees a No access page in MainLayout; admins render Outlet inside Suspense. | react-router, hooks/useAuth usePageMeta, layouts/MainLayout, utils/authRedirect, ui/* | Used by App.jsx | **COMPLETE** |
| GuestRoute.jsx | `frontend/src/components/routing/GuestRoute.jsx` | .jsx | React route guard | Restrict login/register to signed-out users. | While loading shows spinner; authenticated users are redirected to the saved return location or /for-you (onboarding) after register, else home. | react-router, hooks/useAuth, utils/authRedirect, ui/Spinner | Used by App.jsx | **COMPLETE** |
| ProtectedRoute.jsx | `frontend/src/components/routing/ProtectedRoute.jsx` | .jsx | React route guard | Require sign in. | Loading shows spinner; signed out redirects to /login with return state; else Outlet. | react-router, hooks/useAuth, utils/authRedirect, ui/Spinner | Used by App.jsx | **COMPLETE** |
| routeGuards.test.jsx | `frontend/src/components/routing/routeGuards.test.jsx` | .jsx | Vitest + Testing Library component test | Tests the three route guards (added in Prompt 16). | 12 tests in a MemoryRouter with the auth state set per test (MainLayout mocked): ProtectedRoute 3, AdminRoute 4, GuestRoute 5 (including the post-registration welcome, returning to the saved location and refusing an external //evil.example address). | @testing-library/react, react-router, vitest, context/authContext | ProtectedRoute.jsx, AdminRoute.jsx, GuestRoute.jsx, utils/authRedirect.js | **COMPLETE** |

#### `frontend/src/components/search/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SearchDialog.jsx | `frontend/src/components/search/SearchDialog.jsx` | .jsx | React component (dialog + combobox) | Site-wide event search. | Native dialog with debounced search (250ms, min 2 chars) via eventService.searchEvents, ARIA combobox with arrow-key navigation, skeleton, empty, error and retry states, city scope with Search all cities, live-region announcement. | react, react-router, hooks/useCity, eventService, utils/categories format, CategoryIcon, EventImage, ui/Skeleton | Used by layout/Navbar.jsx | **COMPLETE** |

#### `frontend/src/components/ui/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Alert.jsx | `frontend/src/components/ui/Alert.jsx` | .jsx | React component (UI primitive) | Inline message box. | Error / success / info tones with icon; role=alert for error, role=status otherwise. | lucide-react | Used in 12 files (forms, dialogs, login/register, pages) | **COMPLETE** |
| Badge.jsx | `frontend/src/components/ui/Badge.jsx` | .jsx | React component (UI primitive) | Small pill label. | Tones neutral, dark, light, lightAccent, accent, success. | - | Used in 8 files | **COMPLETE** |
| Button.jsx | `frontend/src/components/ui/Button.jsx` | .jsx | React component (UI primitive) | Shared button or link button. | Renders Link when to is given, else button type=button; variants, sizes, radii, loading spinner with aria-busy, disabled while loading, focus-visible outline. | react-router, lucide-react | Used in 27 files | **COMPLETE** |
| Dialog.jsx | `frontend/src/components/ui/Dialog.jsx` | .jsx | React component (UI primitive) | Modal built on native dialog. | showModal/close driven by open prop, labelled by title id, Escape and backdrop click call onClose, body scroll lock, data-autofocus support, centre/sheet/drawer variants and sm/md/lg sizes. | react, lucide-react | Used by 5 dialogs plus AdminLayout and ExploreEventsPage | **COMPLETE** |
| EmptyState.jsx | `frontend/src/components/ui/EmptyState.jsx` | .jsx | React component (UI primitive) | Empty-result block. | Icon, title (heading level configurable), description and actions. | - | Used by ErrorState, AdminRoute and 9 pages | **COMPLETE** |
| ErrorState.jsx | `frontend/src/components/ui/ErrorState.jsx` | .jsx | React component (UI primitive) | Error block with retry. | EmptyState with alert icon, message from getErrorMessage and a Try again button. | utils/errors, ui/Button EmptyState | Used by 8 pages | **COMPLETE** |
| FieldMessage.jsx | `frontend/src/components/ui/FieldMessage.jsx` | .jsx | React component (UI primitive) | Error or hint text under a field. | Renders p with id suffix -error or -hint. | - | TextField, PasswordField, SelectField, TextareaField, PreferencesForm | **COMPLETE** |
| FilterChip.jsx | `frontend/src/components/ui/FilterChip.jsx` | .jsx | React component (UI primitive) | Toggle chip. | Button with aria-pressed when selected is provided, optional icon, sizes. | - | Used by EventFilters, QuickFilters, PreferencesForm, MyBookingsPage, ManageEventsPage | **COMPLETE** |
| PasswordField.jsx | `frontend/src/components/ui/PasswordField.jsx` | .jsx | React component (UI primitive) | Password input with show/hide. | Label, input, toggle button with aria-label and aria-controls, aria-invalid, FieldMessage. | react, lucide-react, FieldMessage, fieldUtils | Used by LoginPage and RegisterPage | **COMPLETE** |
| ScrollRail.jsx | `frontend/src/components/ui/ScrollRail.jsx` | .jsx | React component (UI primitive) | Titled horizontal scroller. | Section with SectionHeader, scroll-snap track and back/forward buttons shown only when scrollable, respects prefers-reduced-motion. | react, events/SectionHeader | Used by CategoryTiles, EventRail, pages/ForYouPage | **COMPLETE** |
| SelectField.jsx | `frontend/src/components/ui/SelectField.jsx` | .jsx | React component (UI primitive) | Labelled select. | Label, native select with chevron, aria-invalid/describedby, FieldMessage. | lucide-react, FieldMessage, fieldUtils | Used by EventForm, PreferencesForm, ManageEventsPage | **COMPLETE** |
| Skeleton.jsx | `frontend/src/components/ui/Skeleton.jsx` | .jsx | React component (UI primitive) | Loading placeholder block. | aria-hidden pulsing div, default radius unless a rounded class is passed. | - | Used in 10 files | **COMPLETE** |
| Spinner.jsx | `frontend/src/components/ui/Spinner.jsx` | .jsx | React component (UI primitive) | Centred spinner. | role=status with icon and sr-only label. | lucide-react | Used by the 3 route guards, AdminLayout, ForYouPage, EditEventPage | **COMPLETE** |
| TextField.jsx | `frontend/src/components/ui/TextField.jsx` | .jsx | React component (UI primitive) | Labelled text input. | Label, input, aria-invalid/describedby, FieldMessage; extra props forwarded. | FieldMessage, fieldUtils | Used by 6 files (admin forms, login/register, preferences) | **COMPLETE** |
| TextareaField.jsx | `frontend/src/components/ui/TextareaField.jsx` | .jsx | React component (UI primitive) | Labelled textarea. | Same pattern as TextField with a textarea. | FieldMessage, fieldUtils | Used by admin/EventForm.jsx | **COMPLETE** |
| fieldUtils.js | `frontend/src/components/ui/fieldUtils.js` | .js | JS module (helper) | Shared field styling and aria helpers. | fieldControl(error) returns class string; describedBy(id,error,hint) returns the id of the message. | - | TextField, TextareaField, SelectField, PasswordField, EventFilters, ManageEventsPage | **COMPLETE** |

#### `frontend/src/context/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| AuthProvider.jsx | `frontend/src/context/AuthProvider.jsx` | .jsx | React context provider | Holds the signed-in user and session status. | Starts loading if localStorage flag gather.session is set, calls GET /auth/me (deduplicated), handles 401, session-expired window event, cross-tab storage events, login, register and logout (with startTransition and navigate home). Exposes user, status, isAuthenticated, isAdmin, login, register, logout. | react, react-router, services/api.js, services/authService.js, hooks/useToast.js | context/authContext.js, hooks/useAuth.js, hooks/useLogout.js, main.jsx | **COMPLETE** |
| CityProvider.jsx | `frontend/src/context/CityProvider.jsx` | .jsx | React context provider | Holds the selected city and the list of cities. | Keeps city in state and localStorage key gather.city; loads cities with GET /events/cities on mount; exposes city, setCity, cities, citiesStatus, refreshCities. | react, services/eventService.js | context/cityContext.js, hooks/useCity.js, CityPicker, admin pages (refreshCities) | **COMPLETE** |
| ToastProvider.jsx | `frontend/src/context/ToastProvider.jsx` | .jsx | React context provider | Shows toast notifications. | showToast({title, description, tone}) adds a toast with crypto.randomUUID id, auto-dismissed after 4500 ms or by a dismiss button; renders an aria-live stack, top on phones and bottom-right from sm up. | react, lucide-react | context/toastContext.js, hooks/useToast.js | **COMPLETE** |
| authContext.js | `frontend/src/context/authContext.js` | .js | React context object | Defines AuthContext. | createContext(null), kept in its own file so providers satisfy only-export-components. | react | AuthProvider.jsx, hooks/useAuth.js | **COMPLETE** |
| cityContext.js | `frontend/src/context/cityContext.js` | .js | React context object | Defines CityContext. | createContext(null). | react | CityProvider.jsx, hooks/useCity.js | **COMPLETE** |
| toastContext.js | `frontend/src/context/toastContext.js` | .js | React context object | Defines ToastContext. | createContext(null). | react | ToastProvider.jsx, hooks/useToast.js | **COMPLETE** |

#### `frontend/src/hooks/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| useAsync.js | `frontend/src/hooks/useAsync.js` | .js | React hook | Generic async loader with loading and error state. | Runs load() when the JSON-stringified deps change, ignores stale results, keeps previous data while reloading; returns data, error, isLoading, reload, setData. | react | Used by Home, Explore, Details, MyBookings, ForYou, Profile and admin pages | **COMPLETE** |
| useAuth.js | `frontend/src/hooks/useAuth.js` | .js | React hook | Reads AuthContext. | Returns the context value or throws if used outside AuthProvider. | react | context/authContext.js | **COMPLETE** |
| useCity.js | `frontend/src/hooks/useCity.js` | .js | React hook | Reads CityContext. | Returns the context or throws outside CityProvider. | react | context/cityContext.js | **COMPLETE** |
| useLogout.js | `frontend/src/hooks/useLogout.js` | .js | React hook | Shared logout action for menus and profile. | Calls auth logout, shows a success toast, or an error toast (staying signed in) and exposes isLoggingOut. | react, useAuth, useToast, utils/errors.js | ProfileMenu, AdminNav, ProfilePage | **COMPLETE** |
| usePageMeta.js | `frontend/src/hooks/usePageMeta.js` | .js | React hook | Sets per-page head metadata. | Updates document.title, description, robots noindex, canonical, Open Graph, Twitter tags and a JSON-LD script; exports SITE_URL from VITE_SITE_URL or window.location.origin. | react, react-router, utils/seo.js | Every page, EventDetailsPage, HomePage, usePageMeta tests | **COMPLETE** |
| useToast.js | `frontend/src/hooks/useToast.js` | .js | React hook | Reads ToastContext. | Returns showToast or throws outside ToastProvider. | react | context/toastContext.js | **COMPLETE** |

#### `frontend/src/layouts/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| AdminLayout.jsx | `frontend/src/layouts/AdminLayout.jsx` | .jsx | React layout | Admin area shell. | Sticky header with Gather Admin brand, user name and email and ProfileMenu; sidebar AdminNav on lg, drawer Dialog below; Outlet wrapped in Suspense with a spinner; skip link. | lucide-react, react-router, components/admin/AdminNav, ProfileMenu, Dialog, useAuth | App.jsx (lazy), AdminRoute | **COMPLETE** |
| AuthLayout.jsx | `frontend/src/layouts/AuthLayout.jsx` | .jsx | React layout | Card wrapper for login and register. | Centres a max-w-md bordered white card containing the Outlet. | react-router, Container | App.jsx | **COMPLETE** |
| MainLayout.jsx | `frontend/src/layouts/MainLayout.jsx` | .jsx | React layout | Public site shell. | Skip link, Navbar, main with Outlet (or children, used by AdminRoute NoAccess), Footer. | react-router, Navbar, Footer | App.jsx, AdminRoute.jsx | **COMPLETE** |

#### `frontend/src/pages/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| EventDetailsPage.jsx | `frontend/src/pages/EventDetailsPage.jsx` | .jsx | React page component | Event details and booking. | Loads event by id with useAsync, shows skeleton, 404 EmptyState or ErrorState; booking via bookingService.bookTickets with quantity limits, login redirect that restores quantity, 400/409 reload, 401 login, confirmation dialog; sets SEO meta and Event JSON-LD. | react-router, bookingService, eventService, usePageMeta, utils/seo.js | components/events/*, App.jsx route events/:eventId | **COMPLETE** |
| EventDetailsPage.test.jsx | `frontend/src/pages/EventDetailsPage.test.jsx` | .jsx | Vitest + Testing Library component test | Tests the booking flow on the event page (added in Prompt 16). | 6 tests with eventService and bookingService mocked: booking 2 tickets calls bookTickets('evt-1', 2), shows the confirmation and reloads the event; signed out goes to /login keeping the quantity; coming back restores it without booking; a 409 shows the API's reason and reloads; sold out; quantity limits. | @testing-library/react, react-router, vitest, context/authContext, context/toastContext | EventDetailsPage.jsx, services/bookingService.js, services/eventService.js | **COMPLETE** |
| ExploreEventsPage.jsx | `frontend/src/pages/ExploreEventsPage.jsx` | .jsx | React page component | Explore and search events. | URL-driven filters, debounced search, draft filter panel with Apply, category tabs, client sorting and Load more over GET /events/search; skeleton, empty (three variants) and error states. | react-router, eventService, utils/exploreFilters.js, useCity | components/explore/*, EventFilters, EventGrid | **COMPLETE** |
| ForYouPage.jsx | `frontend/src/pages/ForYouPage.jsx` | .jsx | React page component | Gather Match page. | Guest view with login/register CTAs; signed-in view loads GET /events/recommendations, builds sections via buildMatchSections, shows the preferences editor, scoring note and states. | eventService, utils/gatherMatch.js, components/match/* | preferenceService via PreferencesForm | **COMPLETE** |
| HomePage.jsx | `frontend/src/pages/HomePage.jsx` | .jsx | React page component | Homepage. | One GET /events call; featured carousel, category tiles, Gather Match promo, popular-or-featured rail, upcoming section with quick filters (searchEvents) and city tiles; WebSite JSON-LD. | eventService, useCity, utils/events.js, utils/seo.js | components/events/* | **COMPLETE** |
| InfoPage.jsx | `frontend/src/pages/InfoPage.jsx` | .jsx | React page component | Static About, Contact, Terms and Privacy pages. | Renders one of four hard-coded content objects chosen by the page prop with usePageMeta and a link to Explore. | react-router, usePageMeta, utils/events.js, utils/seo.js | App.jsx routes about/contact/terms/privacy | **COMPLETE** |
| LoginPage.jsx | `frontend/src/pages/LoginPage.jsx` | .jsx | React page component | Login form. | Controlled form with validateEmail and required password, double-submit ref guard, API field errors or single form error, focus management, resume-booking notice; GuestRoute performs the redirect after login. | useAuth, useToast, utils/errors.js, authValidation.js | AuthLayout, GuestRoute | **COMPLETE** |
| MyBookingsPage.jsx | `frontend/src/pages/MyBookingsPage.jsx` | .jsx | React page component | Customer booking list. | One GET /bookings/me, filter and sort kept in the URL, filter counts, skeleton, error, refresh-failed alert, empty states, details and cancel dialogs with focus handling. | bookingService, utils/bookingFilters.js | components/bookings/* | **COMPLETE** |
| NotFoundPage.jsx | `frontend/src/pages/NotFoundPage.jsx` | .jsx | React page component | 404 page. | noindex EmptyState with links home and to Explore. | usePageMeta, EmptyState | App.jsx path * | **COMPLETE** |
| ProfilePage.jsx | `frontend/src/pages/ProfilePage.jsx` | .jsx | React page component | Account page. | Shows name, email, role badge, member-since, shortcuts and logout; MatchPreferences block loads GET preferences and edits via PreferencesForm. | useAuth, useLogout, preferenceService, useAsync | components/match/* | **COMPLETE** |
| RegisterPage.jsx | `frontend/src/pages/RegisterPage.jsx` | .jsx | React page component | Registration form. | Validates with validateRegistration, double-submit guard, maps API field errors and 409 duplicate email to the email field; no role field. | useAuth, authValidation.js, utils/errors.js | AuthLayout, GuestRoute | **COMPLETE** |
| authValidation.js | `frontend/src/pages/authValidation.js` | .js | Validation helper | Client-side auth form rules. | validateEmail and validateRegistration mirror the API: name 2-80, email regex, password 8-72 chars and 72 UTF-8 bytes, matching confirmation. | - | LoginPage, RegisterPage, authValidation.test.js | **COMPLETE** |
| authValidation.test.js | `frontend/src/pages/authValidation.test.js` | .js | node:test + node:assert unit test | Tests registration validation incl. bcrypt 72-byte limit. | Pure-function unit tests with node:assert/strict; no DOM, no network. | node:test, node:assert/strict, ./authValidation.js | RegisterPage.jsx, backend auth.validator.js | **COMPLETE** |

Status notes for this folder:

- `frontend/src/pages/InfoPage.jsx`: **COMPLETE** (was NEEDS REVIEW). Fixed on 2026-12-12 after the inspection: the Privacy page said the sign-in token is kept in local storage. It now says the token is in a cookie that scripts cannot read and that only a signed-in note and the chosen city are in local storage. It also now mentions stored Gather Match preferences.

#### `frontend/src/pages/admin/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| AdminDashboardPage.jsx | `frontend/src/pages/admin/AdminDashboardPage.jsx` | .jsx | React page component | Admin overview. | Loads GET /events?includePast=true; stat cards from summarizeEvents, Next up and Low availability lists, refresh button, skeleton, empty and error states; bookings count shown as Not available. | eventService, utils/adminEvents.js | StatCard, AvailabilityMeter | **COMPLETE** |
| CreateEventPage.jsx | `frontend/src/pages/admin/CreateEventPage.jsx` | .jsx | React page component | Create event page. | Renders EventForm and on submit calls createEvent, refreshes cities, toasts and opens the list filtered by the new code. | eventService, EventForm, useCity | App.jsx admin/events/new | **COMPLETE** |
| EditEventPage.jsx | `frontend/src/pages/admin/EditEventPage.jsx` | .jsx | React page component | Edit event page. | Loads event by id, 404 or error states, EventForm for changed fields via updateEvent, returns to the originating list URL. | eventService, EventForm, useAsync | App.jsx admin/events/:eventId/edit | **COMPLETE** |
| ManageEventsPage.jsx | `frontend/src/pages/admin/ManageEventsPage.jsx` | .jsx | React page component | Admin event list. | One includePast request; search, category, date, status, sort and paging (10 per page) in the URL; add-seats and delete dialogs update local data. | eventService, utils/adminEvents.js | EventsTable, AddSeatsDialog, DeleteEventDialog | **COMPLETE** |

#### `frontend/src/services/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| api.js | `frontend/src/services/api.js` | .js | Axios instance module | Shared HTTP client and session hint. | axios instance with baseURL VITE_API_URL or localhost:4000/api, JSON header, 10 s timeout, withCredentials; response interceptor dispatches gather:session-expired on 401 except auth login/register/logout; exports unwrap (response.data.data) and sessionHint; removes legacy gather.token. | axios | All services, AuthProvider | **COMPLETE** |
| authService.js | `frontend/src/services/authService.js` | .js | API service | Auth calls. | register POST /auth/register, login POST /auth/login (both return data.user), logout POST /auth/logout, getCurrentUser GET /auth/me. | api.js | AuthProvider | **COMPLETE** |
| bookingService.js | `frontend/src/services/bookingService.js` | .js | API service | Booking calls. | bookTickets POST /events/:id/book {quantity}; listMyBookings GET /bookings/me with in-flight request sharing; cancelBooking POST /bookings/:id/cancel. | api.js | EventDetailsPage, MyBookingsPage | **COMPLETE** |
| eventService.js | `frontend/src/services/eventService.js` | .js | API service | Event calls. | listEvents GET /events (includePast param), searchEvents GET /events/search (empty params dropped), listCities GET /events/cities, getEvent GET /events/:id, getRecommendations GET /events/recommendations, createEvent POST /events, updateEvent PUT /events/:id, deleteEvent DELETE /events/:id, addSeats POST /events/:id/add-seats. | api.js | Home, Explore, Details, ForYou, admin pages, CityProvider | **COMPLETE** |
| preferenceService.js | `frontend/src/services/preferenceService.js` | .js | API service | Gather Match preference calls. | getPreferences GET, savePreferences PUT and resetPreferences DELETE on /users/me/preferences. | api.js | PreferencesForm, ProfilePage | **COMPLETE** |

#### `frontend/src/utils/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| adminEvents.js | `frontend/src/utils/adminEvents.js` | .js | Utility module | Admin list state and figures. | Parses URL state, eventStatus, filter, count, sort and paginate events, and summarizeEvents totals. | utils/categories.js | ManageEventsPage, AdminDashboardPage, adminEvents.test.js | **COMPLETE** |
| adminEvents.test.js | `frontend/src/utils/adminEvents.test.js` | .js | node:test + node:assert unit test | Tests admin event list logic. | Pure-function unit tests with node:assert/strict; no DOM, no network. | node:test, node:assert/strict, ./adminEvents.js | ManageEventsPage.jsx | **COMPLETE** |
| authRedirect.js | `frontend/src/utils/authRedirect.js` | .js | Utility module | Post-login redirect logic. | loginRedirectState, getReturnTo (only in-app paths, not /login or /register) and readResumeBooking (validates quantity 1-10). | utils/events.js | GuestRoute, ProtectedRoute, AdminRoute, Login/Register, EventDetailsPage | **COMPLETE** |
| authRedirect.test.js | `frontend/src/utils/authRedirect.test.js` | .js | node:test + node:assert unit test | Tests post-login redirect logic. | Pure-function unit tests with node:assert/strict; no DOM, no network. | node:test, node:assert/strict, ./authRedirect.js | LoginPage.jsx, ProtectedRoute.jsx | **COMPLETE** |
| bookingFilters.js | `frontend/src/utils/bookingFilters.js` | .js | Utility module | My bookings filtering and sorting. | Filter definitions, URL state reader, filterBookings, countBookings, sortBookings, resultsSummary and restoredSeatsMessage. | utils/format.js | MyBookingsPage | **COMPLETE** |
| bookingFilters.test.js | `frontend/src/utils/bookingFilters.test.js` | .js | node:test + node:assert unit test | Tests My Bookings filtering and sorting. | Pure-function unit tests with node:assert/strict; no DOM, no network. | node:test, node:assert/strict, ./bookingFilters.js | MyBookingsPage.jsx | **COMPLETE** |
| categories.js | `frontend/src/utils/categories.js` | .js | Utility module | Category list. | Seven categories with lucide icon and fixed Unsplash cover URL; CATEGORY_NAMES and getCategoryIcon. | lucide-react | Home, Explore, ForYou, admin, forms | **COMPLETE** |
| dateRanges.js | `frontend/src/utils/dateRanges.js` | .js | Utility module | Date helpers. | Date presets, rangeForPreset, rangeForCustomDates and date-input formatters in local time. | - | exploreFilters.js, HomePage, EventForm | **COMPLETE** |
| errors.js | `frontend/src/utils/errors.js` | .js | Utility module | API error extraction. | getErrorMessage uses response.data.message, then timeout and no-response messages, then a fallback; getFieldErrors maps errors[{field,message}]. | - | Pages, useLogout | **COMPLETE** |
| events.js | `frontend/src/utils/events.js` | .js | Utility module | Event helpers. | MAX_TICKETS_PER_BOOKING 10, past/sold-out/selling-fast checks, availabilityLabel, byPopularity, imageVariant and imageSrcSet for images.unsplash.com. | - | Cards, pages, seo.js | **COMPLETE** |
| exploreFilters.js | `frontend/src/utils/exploreFilters.js` | .js | Utility module | Explore page state. | Reads and sanitises URL filters, builds the search query (paise), sorts, labels and validates the filter draft. | categories.js, dateRanges.js, format.js | ExploreEventsPage, EventFilters | **COMPLETE** |
| exploreFilters.test.js | `frontend/src/utils/exploreFilters.test.js` | .js | node:test + node:assert unit test | Tests Explore page filter state. | Pure-function unit tests with node:assert/strict; no DOM, no network. | node:test, node:assert/strict, ./exploreFilters.js | ExploreEventsPage.jsx, backend event search | **COMPLETE** |
| format.js | `frontend/src/utils/format.js` | .js | Utility module | Formatting helpers. | INR amount and price formatting from paise, en-IN date and time formatters, pluralize. | Intl | Most components | **COMPLETE** |
| format.test.js | `frontend/src/utils/format.test.js` | .js | node:test + node:assert unit test | Tests date and time formatting. | Pure-function unit tests with node:assert/strict; no DOM, no network. | node:test, node:assert/strict, ./format.js | - | **COMPLETE** |
| gatherMatch.js | `frontend/src/utils/gatherMatch.js` | .js | Utility module | Gather Match client model. | Preference form model, validation, payload mapping, describeBudget, city options, score labels and buildMatchSections for the For You page; never computes scores. | categories.js, format.js | ForYouPage, PreferencesForm, PreferenceSummary, gatherMatch.test.js | **COMPLETE** |
| gatherMatch.test.js | `frontend/src/utils/gatherMatch.test.js` | .js | node:test + node:assert unit test | Tests the Gather Match client helpers. | Pure-function unit tests with node:assert/strict; no DOM, no network. | node:test, node:assert/strict, ./gatherMatch.js, ./categories.js | ForYouPage.jsx, backend gatherMatch tests | **COMPLETE** |
| images.test.js | `frontend/src/utils/images.test.js` | .js | node:test + node:assert unit test | Tests responsive image srcset generation. | Pure-function unit tests with node:assert/strict; no DOM, no network. | node:test, node:assert/strict, ./events.js | EventImage.jsx | **COMPLETE** |
| priceRanges.js | `frontend/src/utils/priceRanges.js` | .js | Utility module | Price shortcuts. | Exports PRICE_SHORTCUTS for the Explore filters. | - | components/events/EventFilters.jsx | **COMPLETE** |
| robots.js | `frontend/src/utils/robots.js` | .js | Utility module | robots.txt builder. | robotsTxt disallows login, register, my-bookings, bookings, profile, admin and adds a Sitemap line pointing to the API sitemap.xml. | - | vite.config.js, robots.test.js | **COMPLETE** |
| robots.test.js | `frontend/src/utils/robots.test.js` | .js | node:test + node:assert unit test | Tests robots.txt text generation. | Pure-function unit tests with node:assert/strict; no DOM, no network. | node:test, node:assert/strict, ./robots.js | backend sitemap.test.js | **COMPLETE** |
| seo.js | `frontend/src/utils/seo.js` | .js | Utility module | SEO helpers. | Site name and default title and description, pageTitle, exploreTitle, absoluteUrl, shorten, eventDescription, eventJsonLd (Event with Offer) and siteJsonLd (WebSite SearchAction and Organization), serializeJsonLd escaping <. | utils/events.js, utils/format.js | usePageMeta, EventDetailsPage, HomePage | **COMPLETE** |
| seo.test.js | `frontend/src/utils/seo.test.js` | .js | node:test + node:assert unit test | Tests SEO titles and structured data. | Pure-function unit tests with node:assert/strict; no DOM, no network. | node:test, node:assert/strict, ./seo.js | usePageMeta.js | **COMPLETE** |
| siteConfig.js | `frontend/src/utils/siteConfig.js` | .js | Config module | Social links list. | SOCIAL_LINKS with four entries whose href values are all empty, so the Footer renders none. | - | components/layout/Footer.jsx | **COMPLETE** |

Status notes for this folder:

- `frontend/src/utils/gatherMatch.js`: **COMPLETE** (was NEEDS REVIEW). `hasPreferences` was exported and tested but no production frontend file imported it (the backend has its own copy, which is used). Removed with its test in Prompt 16; the production build is byte-identical to the one before.

#### `prompts/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 01-gather-main-session-prompts.md | `prompts/01-gather-main-session-prompts.md` | .md | Markdown prompt extract | Readable verbatim extract of the author's 23 messages from the main Claude Code session. | 2878 lines: 23 numbered entries (headings 1 to 23, 2026-12-11 06:11 to 13:58 UTC), each copied word for word, including one interruption and one automatic app notice; images not reproduced. | - | prompts/01-gather-main-session.zip, prompts/README.md | **PARTIALLY IMPLEMENTED** |
| 01-gather-main-session.zip | `prompts/01-gather-main-session.zip` | .zip | Zip archive (Claude Code session export) | Full redacted export of the main build session. | 24,633,489 bytes zipped, 189 entries, 54,182,233 bytes unzipped: transcript.jsonl (48,996,576 bytes, 9,023 lines, matching README), session-id/custom-title.json, and ~185 screenshot images plus one .txt under session-id/tool-results/. | - | prompts/README.md, prompts/01-gather-main-session-prompts.md | **PARTIALLY IMPLEMENTED** |
| 02-rate-limiting-side-session-prompts.md | `prompts/02-rate-limiting-side-session-prompts.md` | .md | Markdown prompt extract | Extract of the single opening message of the rate-limiting side session. | 28 lines: one entry, the session brief written by Claude in the main session (timestamp 13:13:27 UTC), labelled as such, not typed by the author. | - | prompts/02-rate-limiting-side-session.zip, prompts/README.md | **COMPLETE** |
| 02-rate-limiting-side-session.zip | `prompts/02-rate-limiting-side-session.zip` | .zip | Zip archive (Claude Code session export) | Redacted export of the side session that wrote auth rate limiting on branch claude/auth-rate-limit. | 367,520 bytes zipped, 3 entries: transcript.jsonl (1,595,738 bytes), session-id/custom-title.json (105 bytes); no tool-results folder. | - | prompts/README.md | **COMPLETE** |
| README.md | `prompts/README.md` | .md | Markdown documentation | Explain the AI conversation exports, coverage, redactions and checks. | 116 lines: file table, conversation log, zip contents, how exports were made, time coverage (main 06:11 to 14:11 UTC, side 13:13 to 14:05 UTC), a Not yet exported section with steps for exporting the rest of the main session (Prompt 16), gaps (no prompt 03 or 06; only Claude Code sessions), counted redaction table, records left out, post-redaction checks, side-session explanation. | - | prompts zips and -prompts.md files, README.md My AI Usage | **COMPLETE** |

Status notes for this folder:

- `prompts/01-gather-main-session-prompts.md`: **PARTIALLY IMPLEMENTED**. Index of the 23 author messages in the export above; complete for that export, but it stops at the same point (part-way through Prompt 12).
- `prompts/01-gather-main-session.zip`: **PARTIALLY IMPLEMENTED**. An accurate, redacted export, but it ends at 14:11 UTC part-way through Prompt 12. The rest of Prompt 12 and Prompts 13-16 (final docs, GitHub publication, Gather Match, this report, the final improvements) are not in it, so the assessment's complete-history requirement is not yet met.

#### `screenshots/`

| File | Path | Ext | Type | Purpose | Main functionality | Important imports / dependencies | Related modules | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 01-home.png | `screenshots/01-home.png` | .png | PNG screenshot | Homepage (desktop) for the README gallery. | PNG image, 1440x900 px, 332410 bytes; captured from the running app per docs/submission-checklist.md. | - | README.md Screenshots table, docs/submission-checklist.md | **COMPLETE** |
| 02-explore-events.png | `screenshots/02-explore-events.png` | .png | PNG screenshot | Explore events page for the README gallery. | PNG image, 1440x900 px, 394173 bytes; captured from the running app per docs/submission-checklist.md. | - | README.md Screenshots table, docs/submission-checklist.md | **COMPLETE** |
| 03-event-details.png | `screenshots/03-event-details.png` | .png | PNG screenshot | Event details page for the README gallery. | PNG image, 1440x900 px, 590560 bytes; captured from the running app per docs/submission-checklist.md. | - | README.md Screenshots table, docs/submission-checklist.md | **COMPLETE** |
| 04-login.png | `screenshots/04-login.png` | .png | PNG screenshot | Log in page for the README gallery. | PNG image, 1440x900 px, 60399 bytes; captured from the running app per docs/submission-checklist.md. | - | README.md Screenshots table, docs/submission-checklist.md | **COMPLETE** |
| 05-register.png | `screenshots/05-register.png` | .png | PNG screenshot | Create-account page for the README gallery. | PNG image, 1440x900 px, 48587 bytes; captured from the running app per docs/submission-checklist.md. | - | README.md Screenshots table, docs/submission-checklist.md | **COMPLETE** |
| 06-my-bookings.png | `screenshots/06-my-bookings.png` | .png | PNG screenshot | My bookings page for the README gallery. | PNG image, 1440x900 px, 181138 bytes; captured from the running app per docs/submission-checklist.md. | - | README.md Screenshots table, docs/submission-checklist.md | **COMPLETE** |
| 07-admin-dashboard.png | `screenshots/07-admin-dashboard.png` | .png | PNG screenshot | Admin Overview dashboard (viewed; shows event and ticket figures, Next up list, and a throwaway admin email in the header) for the README gallery. | PNG image, 1440x900 px, 110276 bytes; captured from the running app per docs/submission-checklist.md. | - | README.md Screenshots table, docs/submission-checklist.md | **COMPLETE** |
| 08-admin-manage-events.png | `screenshots/08-admin-manage-events.png` | .png | PNG screenshot | Admin Manage events page for the README gallery. | PNG image, 1440x900 px, 170533 bytes; captured from the running app per docs/submission-checklist.md. | - | README.md Screenshots table, docs/submission-checklist.md | **COMPLETE** |
| 09-home-mobile.png | `screenshots/09-home-mobile.png` | .png | PNG screenshot | Homepage at mobile width for the README gallery. | PNG image, 780x1688 px, 452755 bytes; captured from the running app per docs/submission-checklist.md. | - | README.md Screenshots table, docs/submission-checklist.md | **COMPLETE** |
| 10-event-details-mobile.png | `screenshots/10-event-details-mobile.png` | .png | PNG screenshot | Mobile event details with sticky booking bar (viewed; Log in to book, Neon Tides event) for the README gallery. | PNG image, 780x1688 px, 382317 bytes; captured from the running app per docs/submission-checklist.md. | - | README.md Screenshots table, docs/submission-checklist.md | **COMPLETE** |
| 11-for-you.png | `screenshots/11-for-you.png` | .png | PNG screenshot | Gather Match page (`/for-you`, desktop): heading and saved preference chips Music, Comedy, Mumbai, ₹0–₹1,000 (added in Prompt 16). | PNG image, 1440x900 px, 321122 bytes; captured from the running app with headless Chrome and a throwaway account (deleted afterwards). Events are demo seed data. | - | README.md Screenshots table, docs/submission-checklist.md | **COMPLETE** |
| 12-for-you-matches.png | `screenshots/12-for-you-matches.png` | .png | PNG screenshot | Gather Match Best Matches section with match scores and reasons (added in Prompt 16). | PNG image, 1440x900 px, 458748 bytes; captured the same way as 11-for-you.png. | - | README.md Screenshots table, docs/submission-checklist.md | **COMPLETE** |

## 5. Backend architecture

### Entry point and application

- **`backend/src/server.js`** imports the app and calls `app.listen(env.PORT)` (default 4000). On `SIGINT` or `SIGTERM` it calls `createShutdown` (`utils/shutdown.js`): the server stops accepting connections, requests in flight may finish, Prisma disconnects and the process exits 0. If that takes more than 10 seconds, the remaining connections are dropped and it exits 1 (time limit added in Prompt 16). It is started by `npm run dev` (`node --watch`) and `npm start`.
- **`backend/src/app.js`** builds the Express app without listening, so Supertest can use it in-process. In order:
  1. `app.disable('x-powered-by')`
  2. `cors({ origin: [env.CLIENT_ORIGIN], credentials: true })`: only the frontend origin may call the API from a browser, with cookies
  3. `express.json({ limit: '100kb' })`
  4. `app.use('/api', requireTrustedOrigin, routes)`
  5. `notFound`, then `errorHandler`

There is no `cookie-parser`: the session cookie is read by `readSessionCookie` in `src/utils/sessionCookie.js`.

### How a request travels through the backend

```
HTTP request
  → cors → express.json (100 kB limit)
  → requireTrustedOrigin (middleware/csrf.js)
       GET/HEAD/OPTIONS and requests without the session cookie pass;
       otherwise Origin/Referer must equal CLIENT_ORIGIN, else 403
  → routes/index.js → feature router (auth | events | bookings | users | health, or GET /sitemap.xml)
  → authenticate (middleware/auth.js)      where the route needs a signed-in user
  → authorize('ADMIN')                     on admin routes
  → validate({ body | query: zodSchema })  parsed values go to req.validated
  → controller                             reads req.validated and req.user, calls one service
  → service                                business rules, Prisma queries and transactions
  → Prisma client (config/database.js) → SQLite via better-sqlite3
  → sendSuccess(res, { statusCode, message, data })  →  { success: true, message, data }

Any thrown error (ApiError, ZodError, JSON parse error, unexpected error)
  → Express 5 forwards it (async handlers included, so controllers have no try/catch)
  → errorHandler → { success: false, message, errors? } with the right status
Unknown route → notFound → 404 "Route not found: METHOD url"
```

### API routes (21 endpoints, all under `/api`)

| Method | Path | Middleware chain | Controller | Access |
| --- | --- | --- | --- | --- |
| GET | `/health` | — | `getHealth` | Public (503 if the database is unreachable) |
| GET | `/sitemap.xml` | — | `getSitemap` | Public |
| POST | `/auth/register` | `validate(registerSchema)` | `register` | Public |
| POST | `/auth/login` | `validate(loginSchema)` | `login` | Public |
| GET | `/auth/me` | `authenticate` | `getCurrentUser` | Signed in |
| POST | `/auth/logout` | — | `logout` | Public (clears the cookie) |
| GET | `/events` | `validate(query listEventsQuerySchema)` | `listEvents` | Public |
| GET | `/events/search` | `validate(query searchEventsQuerySchema)` | `searchEvents` | Public |
| GET | `/events/cities` | — | `listCities` | Public |
| GET | `/events/recommendations` | `authenticate` | `getRecommendations` | Signed in (Gather Match) |
| GET | `/events/:id` | — | `getEvent` | Public |
| POST | `/events` | `authenticate`, `authorize('ADMIN')`, `validate(createEventSchema)` | `createEvent` | Admin |
| PUT | `/events/:id` | `authenticate`, `authorize('ADMIN')`, `validate(updateEventSchema)` | `updateEvent` | Admin |
| DELETE | `/events/:id` | `authenticate`, `authorize('ADMIN')` | `deleteEvent` | Admin |
| POST | `/events/:id/add-seats` | `authenticate`, `authorize('ADMIN')`, `validate(addSeatsSchema)` | `addSeats` | Admin |
| POST | `/events/:id/book` | `authenticate`, `validate(bookTicketsSchema)` | `bookTickets` | Signed in |
| GET | `/bookings/me` | `authenticate` | `listMyBookings` | Signed in |
| POST | `/bookings/:id/cancel` | `authenticate` | `cancelBooking` | Owner of the booking |
| GET | `/users/me/preferences` | `authenticate` | `getMyPreferences` | Signed in (own data) |
| PUT | `/users/me/preferences` | `authenticate`, `validate(preferencesSchema)` | `saveMyPreferences` | Signed in (own data) |
| DELETE | `/users/me/preferences` | `authenticate` | `resetMyPreferences` | Signed in (own data) |

Fixed paths (`/search`, `/cities`, `/recommendations`) are registered before `/:id` in `event.routes.js`, so they are not mistaken for an event id.

### Controllers and services

| Controller | Service | What the service does |
| --- | --- | --- |
| `auth.controller.js` | `auth.service.js` | Register (bcrypt hash, always role `USER`, 409 on a duplicate email) and login (the same 401 for an unknown email and a wrong password; an unknown email is compared against a dummy hash so timing does not reveal it). The controller sets the session cookie and also returns `{ user, token }` |
| `event.controller.js` | `event.service.js` | List upcoming events (or all with `includePast=true`), search with text, category, city, date and price filters (`%` and `_` treated literally), cities, details, admin create/update/delete (409 for a duplicate code, 409 when deleting an event with bookings) and add-seats (both counts raised together, 100,000-seat ceiling) |
| `booking.controller.js` | `booking.service.js` | `bookTickets` in one transaction: 404 unknown event, 400 past event, a conditional `updateMany` that decrements seats only if enough are left (409 otherwise), then the booking with a price snapshot. `listUserBookings` newest first. `cancelBooking` in one transaction scoped to the user: 404 for someone else's booking, 409 if already cancelled, 400 if the event has started, a guarded status change, seats restored exactly once |
| `health.controller.js` | `health.service.js` | Runs a trivial query; 200 `{ status: "ok", database: "connected" }` or 503 |
| `sitemap.controller.js` | (uses `utils/sitemap.js` and the event service) | XML sitemap of the frontend's public pages and upcoming events, with caching headers |
| `preference.controller.js` | `preference.service.js` | Get, upsert or delete the signed-in user's `UserPreference` row; returns empty defaults with `saved: false` when there is none |
| `recommendation.controller.js` | `recommendation.service.js` | Loads the user's preferences and the bookable upcoming events, runs the Gather Match engine and returns `{ personalized, preferences, scoring, recommendations, sections }` |

### Middleware

| File | Exports | Behaviour |
| --- | --- | --- |
| `middleware/auth.js` | `authenticate`, `authorize(...roles)` | `authenticate` takes the token from `Authorization: Bearer …` if a header is present, otherwise from the `gather_session` cookie. It verifies the JWT (HS256 only), loads the user from the database on every request (so deleted users and role changes apply at once) and sets `req.user` without `passwordHash`. 401 `Authentication required` or `Invalid or expired token`. `authorize` returns 403 `You do not have permission to perform this action` when the role is not allowed |
| `middleware/csrf.js` | `requireTrustedOrigin` | Cross-site request forgery protection for cookie sessions: a request that changes data and carries the session cookie must come from `CLIENT_URL` (Origin or Referer), else 403 `Request origin not allowed` |
| `middleware/validate.js` | `validate(schemas)` | Parses `body`, `query` or `params` with Zod into `req.validated`; a `ZodError` goes to the error handler |
| `middleware/notFound.js` | `notFound` | Throws `ApiError(404, "Route not found: …")` |
| `middleware/errorHandler.js` | `errorHandler` | `ApiError` → its status; `ZodError` → 400 `Validation failed` with `errors: [{ field, message }]`; malformed JSON → 400 `Malformed JSON request body`; other client errors that Express marks as exposable (such as 413 for a body over 100 kB) → their status; Prisma errors no service translated → 409, 404 or 503 with a generic message (`prismaErrorToHttp`, Prompt 16); anything else → 500 `Internal server error`. Only 5xx errors are logged (`console.error`); clients never see internal details |

### Validation (Zod schemas in `src/validators/`)

| File | Schemas and rules |
| --- | --- |
| `auth.validator.js` | `registerSchema`: name 2–80 (trimmed), email (trimmed, lower-cased), password 8–72 characters and at most 72 bytes in UTF-8 (the bcrypt limit). `loginSchema`: email and a non-empty password. Unknown keys such as `role` are stripped |
| `booking.validator.js` | `bookTicketsSchema`: `quantity` whole number 1–10 |
| `event.validator.js` | `createEventSchema`: code (upper-cased, 3–30 of A–Z, 0–9 and hyphens), name, description, category (one of 7), organizer, venue, address, city, a future date, `priceInPaise` 0–10,000,000, optional image URL (http/https), optional `isFeatured`, `totalSeats` 1–100,000. `updateEventSchema`: the same fields, all optional, without seat counts, at least one required. `addSeatsSchema`, `listEventsQuerySchema`, `searchEventsQuerySchema` (from ≤ to, min ≤ max) |
| `preference.validator.js` | `preferencesSchema`: interests (event categories, at most 20, de-duplicated), preferred city (2–60 or null), minimum and maximum budget in paise (0 to the maximum event price, or null) with min ≤ max, and `onlyWithinBudget`, which needs a budget |

### Authentication and authorization

- **Tokens.** `utils/token.js` signs HS256 JWTs with `JWT_SECRET` (at least 32 characters, required). The payload carries only `sub` (user id), `iat` and `exp` (`JWT_EXPIRES_IN`, default `1d`); the role is never in the token.
- **Session cookie.** `utils/sessionCookie.js` sets `gather_session`: `HttpOnly`, `SameSite` from `COOKIE_SAME_SITE` (default `lax`), `Secure` in production or when `SameSite=None`, path `/api`, expiring with the token. Logout clears it. Tokens are not revoked server-side.
- **API clients** may send `Authorization: Bearer <jwt>` instead; a header, when present, takes precedence over the cookie.
- **Roles.** `USER` and `ADMIN` (Prisma enum). Public registration always creates `USER`. Only `prisma/create-admin.js` creates or promotes an admin.
- **Ownership.** Services filter by `req.user.id`: bookings are listed and cancelled only for their owner (another user's booking answers 404, so its existence is not revealed); preference routes have no user id in the URL at all.

### Database configuration

- `config/loadEnv.js` loads `backend/.env` with Node's `process.loadEnvFile` if the file exists; real environment variables win.
- `config/env.js` validates the environment with Zod and exports a frozen `env` plus `CLIENT_ORIGIN`. Required: `JWT_SECRET`. Optional with defaults: `NODE_ENV` (`development`), `PORT` (4000), `DATABASE_URL` (`file:./prisma/dev.db`), `JWT_EXPIRES_IN` (`1d`), `CLIENT_URL` (`http://localhost:5173`), `COOKIE_SAME_SITE` (`lax`).
- `config/databaseUrl.js` resolves a relative SQLite path against `backend/`, so commands work from any folder.
- `config/database.js` creates one `PrismaClient` with the `PrismaBetterSqlite3` adapter (`fileMustExist: true`, so a wrong path fails instead of creating an empty database) and omits `passwordHash` from every user query by default.
- `prisma.config.js` tells the Prisma CLI where the schema and migrations are and which database URL to use.

### Seed and admin scripts

| Script | Command | Behaviour |
| --- | --- | --- |
| `prisma/create-admin.js` | `npm run db:create-admin` | Reads `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` from the environment, validates them with the registration rules, then creates an `ADMIN` or promotes an existing user (password unchanged). Exits 1 with readable errors on invalid input |
| `prisma/seed-demo.js` | `npm run db:seed:demo` | Opt-in only. Upserts 19 clearly labelled demo events (codes `DEMO-…`, 4 featured, all 7 categories, one in the past) with dates relative to today. Re-running updates details but never changes seat counts. Not run on install or start |

### Error handling

`utils/ApiError.js` carries a status and message. Services throw it for business-rule failures (404, 409, 400). Prisma unique, foreign-key and not-found errors (`P2002`, `P2003`, `P2025`) are recognised by `utils/prismaErrors.js` and converted by the auth and event services. Since Prompt 16, `errorHandler` maps the ones no service converted through `prismaErrorToHttp`: `P2002`, `P2003` and `P2034` → 409, `P2025` → 404, `P1001`, `P1008` (SQLite busy) and initialization errors → 503, each with a generic message that never includes Prisma's text. Any other error becomes a 500. The response shape is always `{ success: false, message, errors? }`.

### Gather Match engine

| File | Role |
| --- | --- |
| `config/gatherMatch.js` | `DEFAULT_SCORING`: weights interest 40, city 25, budget 20, upcoming 10, availability 5; upcoming tiers 7 days (100 % of 10), 14 days (60 %), 30 days (30 %); section sizes; a limit of 50 |
| `utils/gatherMatch.js` | Pure functions. `validateScoringConfig` (weights are whole numbers that add up to 100; at least one tier, tiers increasing, shares 0–1 and never growing; section sizes and the limit whole numbers of 1 or more. Prompt 16 added the last checks), `hasPreferences`, `scoreEvent` (score, breakdown, matches and plain-language reasons), `recommendEvents` (drops started and sold-out events, keeps only events matching at least one preference when a profile exists, applies the strict-budget option, sorts by score then date, name and id, and fills the sections so no event appears twice) |
| `services/recommendation.service.js` | Validates the config once at load, queries events with `date > now` and `availableSeats > 0`, runs the engine |
| `services/preference.service.js`, `validators/preference.validator.js` | Store and validate the user's preferences |

## 6. Frontend architecture

### Entry point

- **`frontend/index.html`**: the Vite shell. Default title, description, Open Graph and Twitter tags (replaced per page at runtime), theme colour, SVG favicon, Inter from Google Fonts, `<div id="root">`, a `<noscript>` message and `<script type="module" src="/src/main.jsx">`.
- **`frontend/src/main.jsx`**: renders `StrictMode > BrowserRouter > ToastProvider > AuthProvider > CityProvider > App` and imports `index.css`. The toast provider wraps auth so an expired session can show a toast.

### Routing (`frontend/src/App.jsx`)

| Path | Page | Guard and layout |
| --- | --- | --- |
| `/` | `HomePage` | `MainLayout` |
| `/events` | `ExploreEventsPage` | `MainLayout` |
| `/events/:eventId` | `EventDetailsPage` | `MainLayout` (booking needs sign-in) |
| `/for-you` | `ForYouPage` (Gather Match) | `MainLayout`; guests see an explanation and sign-in links |
| `/about`, `/contact`, `/terms`, `/privacy` | `InfoPage` (`page` prop) | `MainLayout` |
| `/bookings` | Redirect to `/my-bookings` (query kept) | `MainLayout` |
| `/login`, `/register` | `LoginPage`, `RegisterPage` | `GuestRoute` + `AuthLayout` (signed-out only) |
| `/my-bookings` | `MyBookingsPage` | `ProtectedRoute` |
| `/profile` | `ProfilePage` | `ProtectedRoute` |
| `/admin` | `AdminDashboardPage` | `AdminRoute` + lazy `AdminLayout` |
| `/admin/events` | `ManageEventsPage` | `AdminRoute` + lazy `AdminLayout` |
| `/admin/events/new` | `CreateEventPage` | `AdminRoute` + lazy `AdminLayout` |
| `/admin/events/:eventId/edit` | `EditEventPage` | `AdminRoute` + lazy `AdminLayout` |
| `*` | `NotFoundPage` | `MainLayout` |

The admin layout and pages are loaded on demand (`React.lazy`), so customers never download them. `ScrollToTop` resets the scroll position on navigation. The route guards are for the user interface only; the API enforces every rule itself.

### Layouts

- `MainLayout`: skip link, `Navbar`, `<main id="main">`, `Footer`.
- `AuthLayout`: a centred card for the login and registration forms.
- `AdminLayout`: a sticky header with the admin's name and `ProfileMenu`, a sidebar (`AdminNav`) on large screens and a drawer dialog on small ones.

<a id="components"></a>
### Components (`frontend/src/components/`)

| Folder | Files | Purpose |
| --- | --- | --- |
| `ui/` | 16 | Shared primitives: `Button` (variants, sizes, loading, renders a link when given `to`), `TextField`, `TextareaField`, `SelectField`, `PasswordField`, `FieldMessage`, `fieldUtils.js`, `Dialog` (native `<dialog>`), `Alert`, `Badge`, `FilterChip`, `ScrollRail`, `Skeleton`, `Spinner`, `EmptyState`, `ErrorState` |
| `layout/` | 10 | `Navbar` (tabs, search trigger, "For You"), `Footer`, `CityPicker`, `LocationSelector`, `ProfileMenu`, `Wordmark`, `Container`, `PageHeader`, `BackLink`, `ScrollToTop` |
| `events/` | 20 | Cards, grids, rails and skeletons; `EventImage` (responsive `srcset`); `FeaturedCarousel`; `BookingPanel`, `MobileBookingBar`, `QuantitySelector`, `BookingConfirmationDialog`, `AvailabilityMeter`; `EventFilters`, `QuickFilters`, `CategoryTiles`, `CityTiles`, `SectionHeader`, status badges, `bookingState.js` |
| `explore/` | 3 | Explore page controls: `CategoryNav`, `SortSelect`, `ActiveFilters` |
| `bookings/` | 5 + 1 test | `BookingCard`, `BookingDetailsDialog`, `CancelBookingDialog`, `BookingStatusBadge`, `bookingRules.js` (when Cancel is offered) |
| `admin/` | 8 + 1 test | `EventForm` with `eventFormModel.js` (validation and payload), `EventsTable` (table and phone cards), `AddSeatsDialog`, `DeleteEventDialog`, `AdminNav`, `StatCard`, `EventAdminStatus` |
| `match/` | 4 | Gather Match: `PreferencesForm`, `PreferenceSummary`, `MatchPromo` (homepage band), `MatchCollage` |
| `routing/` | 3 | `ProtectedRoute`, `AdminRoute` (shows "No access" to signed-in customers), `GuestRoute` (sends signed-in users back, or to `/for-you` after registering) |
| `search/` | 1 | `SearchDialog`: site-wide live search as an accessible combobox |

The import graph shows every component is used by at least one page, layout or other component.

### Pages (`frontend/src/pages/`)

| Page | What it does |
| --- | --- |
| `HomePage` | Featured carousel, category tiles, Gather Match promo, popular or featured events, upcoming events with quick filters, cities. One `GET /events` request, filtered by city in the browser |
| `ExploreEventsPage` | Search, category tabs, filters (date, price, city), sorting and "Load more", all kept in the URL |
| `EventDetailsPage` | Event information, live availability, booking panel (desktop) and booking bar (mobile), confirmation dialog |
| `ForYouPage` | Gather Match: preferences editor, sections of scored recommendations with reasons, "How match scores work" note, guest view |
| `LoginPage`, `RegisterPage` (+ `authValidation.js`) | Forms with client-side rules that mirror the API, focus on the first error, return to the page the user came from |
| `MyBookingsPage` | Status filters with counts, sorting, booking details, cancellation with confirmation |
| `ProfilePage` | Account details, shortcuts, Gather Match preferences |
| `InfoPage` | About, Contact, Terms and Privacy text |
| `NotFoundPage` | 404 |
| `admin/AdminDashboardPage` | Overview figures from the events list (tickets booked, next events, low availability) |
| `admin/ManageEventsPage` | Searchable, filterable, sortable, paged events table with edit, add seats and delete |
| `admin/CreateEventPage`, `admin/EditEventPage` | `EventForm` for creating and editing |

### API service layer and how the frontend talks to the backend

- **`services/api.js`** creates one Axios instance: `baseURL` from `VITE_API_URL` (default `http://localhost:4000/api`), JSON headers, a 10-second timeout and `withCredentials: true` so the browser sends the HttpOnly session cookie. A response interceptor fires a `gather:session-expired` window event on any 401 except login, register and logout. `unwrap` returns `response.data.data`. It also keeps a `gather.session` flag in `localStorage` (only a "probably signed in" hint, never the token) and removes a legacy `gather.token` key left by older versions.
- **Service modules** (pages never call Axios directly):

| Module | Calls |
| --- | --- |
| `authService.js` | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me` |
| `eventService.js` | `GET /events`, `GET /events/search`, `GET /events/cities`, `GET /events/:id`, `GET /events/recommendations`, `POST /events`, `PUT /events/:id`, `DELETE /events/:id`, `POST /events/:id/add-seats` |
| `bookingService.js` | `POST /events/:id/book`, `GET /bookings/me`, `POST /bookings/:id/cancel` |
| `preferenceService.js` | `GET`, `PUT`, `DELETE /users/me/preferences` |

- **Cross-origin set-up.** The browser calls the API directly; `vite.config.js` has no dev proxy. The backend therefore allows CORS with credentials for `CLIENT_URL` (`http://localhost:5173`), and Vite uses `strictPort` so it never moves to another port.
- **Errors.** `utils/errors.js` turns an Axios error into a message (`response.data.message`, then timeout and network messages) and into field errors (`errors[{ field, message }]`), which forms show under the right field.

### Authentication context and other providers

- **`AuthProvider`** holds `{ user, status }`. If the `gather.session` flag is set it calls `GET /auth/me` once on load (a shared promise, so React StrictMode's double mount sends one request). `login` and `register` set the user and the flag; `logout` calls the API, clears both and navigates home. The session-expired event signs the user out with a toast, and `storage` events keep other tabs in step. `useAuth` exposes `user`, `status`, `isAuthenticated`, `isAdmin`, `login`, `register` and `logout`.
- **`CityProvider`**: the selected city (saved in `localStorage` as `gather.city`) and the list of cities from `GET /events/cities`.
- **`ToastProvider`**: `showToast({ title, description, tone })` with auto-dismiss and an `aria-live` region.

### Hooks

| Hook | Purpose |
| --- | --- |
| `useAsync(load, deps)` | Runs a loader, ignores stale results, keeps the previous data while reloading; returns `data`, `error`, `isLoading`, `reload`, `setData` |
| `useAuth`, `useCity`, `useToast` | Read their context and throw if used outside the provider |
| `useLogout` | Logout with a toast and an `isLoggingOut` flag |
| `usePageMeta` | Sets the title, description, robots, canonical link, Open Graph and Twitter tags and JSON-LD for each page; private pages are `noindex` |

### Styling and assets

- **Tailwind CSS 4** through the `@tailwindcss/vite` plugin. There is no `tailwind.config.js`: Tailwind 4 is configured in CSS. `src/index.css` imports Tailwind and defines the theme with `@theme`: canvas `#fafaf9`, ink `#171717`, muted `#6e6e6e`, line `#e5e5e5`, subtle `#f5f5f4`, accent `#cf2f2f` (hover `#b52828`, soft `#fdf1f1`), the Inter font and two shadows. A base layer sets borders, focus outlines, selection colours and the dialog backdrop.
- **Images** are remote: each event's `imageUrl` (stored by admins) and fixed Unsplash URLs for category tiles in `utils/categories.js`. `utils/events.js` builds `srcset` widths for Unsplash images. `public/` holds only `favicon.svg`. There are no local image or font files.
- **Icons** come from `lucide-react`.

### Form handling, loading and error states

- Forms use `noValidate` and validate on the client first (`authValidation.js`, `eventFormModel.js`, `utils/gatherMatch.js`), then show API field errors on the matching field. Messages are linked with `aria-describedby` and `aria-invalid`, focus moves to the first invalid field, and a ref plus a loading button prevent double submission.
- Loading uses `Skeleton` placeholders shaped like the content and `Spinner` for session checks and lazy pages. A failed first load shows `ErrorState` with a retry button; a failed refresh keeps the old data and shows an `Alert`. `EmptyState` covers no results, no data, 404 and no access.

### SEO

`usePageMeta` and `utils/seo.js` build per-page metadata and JSON-LD only from real event fields. `robots.txt` is produced by a small Vite plugin in `vite.config.js` from `utils/robots.js` (served in development and emitted in the build), and points to the API's `GET /api/sitemap.xml`.

## 7. Database structure

SQLite through Prisma 7.10.1 (`provider = "sqlite"`; the URL comes from `prisma.config.js` and `config/databaseUrl.js`, default `file:./prisma/dev.db`). The client is generated by `prisma-client-js` on `npm install` (`postinstall`). Money is stored as whole paise (₹1 = 100 paise).

### Models and fields

**`User`** → table `users`

| Field | Type | Rules |
| --- | --- | --- |
| `id` | String | Primary key, `cuid()` |
| `name` | String | |
| `email` | String | **Unique** |
| `passwordHash` | String | bcrypt hash; omitted from queries by default |
| `role` | `Role` (`USER` \| `ADMIN`) | Default `USER` |
| `createdAt`, `updatedAt` | DateTime | Default now; `@updatedAt` |
| `bookings`, `preference` | Relations | One-to-many bookings; optional one-to-one preference |

**`Event`** → table `events`

| Field | Type | Rules |
| --- | --- | --- |
| `id` | String | Primary key, `cuid()` |
| `code` | String | **Unique** (upper-cased by the API, so effectively case-insensitive) |
| `name`, `description`, `category`, `organizer`, `venue`, `address`, `city` | String | Required |
| `date` | DateTime | Event start; **indexed** |
| `priceInPaise` | Int | Ticket price |
| `totalSeats`, `availableSeats` | Int | `0 ≤ availableSeats ≤ totalSeats`, kept by conditional updates in the services (there is no database CHECK constraint) |
| `imageUrl` | String? | Optional |
| `isFeatured` | Boolean | Default `false` |
| `createdAt`, `updatedAt` | DateTime | |
| | | Indexes on `date`, `category`, `city` |

**`Booking`** → table `bookings`

| Field | Type | Rules |
| --- | --- | --- |
| `id` | String | Primary key, `cuid()` |
| `userId` | String | **Foreign key → `users.id`**, `ON DELETE RESTRICT`, `ON UPDATE CASCADE`; indexed |
| `eventId` | String | **Foreign key → `events.id`**, `ON DELETE RESTRICT`, `ON UPDATE CASCADE`; indexed |
| `quantity` | Int | 1–10 (validated by the API) |
| `unitPriceInPaise`, `totalPriceInPaise` | Int | Price snapshot at booking time |
| `status` | `BookingStatus` (`CONFIRMED` \| `CANCELLED`) | Default `CONFIRMED` |
| `cancelledAt` | DateTime? | Set on cancellation |
| `createdAt`, `updatedAt` | DateTime | |

**`UserPreference`** → table `user_preferences` (Gather Match)

| Field | Type | Rules |
| --- | --- | --- |
| `id` | String | Primary key, `cuid()` |
| `userId` | String | **Unique**; **foreign key → `users.id`**, `ON DELETE CASCADE` |
| `interests` | Json | List of event category names (no database default) |
| `preferredCity` | String? | |
| `minBudgetInPaise`, `maxBudgetInPaise` | Int? | |
| `onlyWithinBudget` | Boolean | Default `false` |
| `createdAt`, `updatedAt` | DateTime | |

### Relationships between User, Event and Booking

- A **User** places many **Bookings**; an **Event** is booked through many **Bookings**. `Booking` is therefore the link between users and events (a many-to-many relationship with its own data: quantity, prices, status).
- Both booking foreign keys use **`ON DELETE RESTRICT`**: a user or an event that has bookings cannot be deleted, so booking history is never lost. Bookings themselves are never deleted; cancelling sets `status = CANCELLED` and `cancelledAt`.
- A booking copies the event's price when it is made, so later price changes never alter past bookings.
- A **User** may have one **UserPreference** (Gather Match). It is deleted with its user (`ON DELETE CASCADE`), and resetting preferences deletes the row.
- Seat counts live on the event. A booking decrements `availableSeats` only if enough are left, in the same transaction that creates the booking; a cancellation restores them exactly once.

### Unique constraints and indexes

| Table | Unique | Other indexes |
| --- | --- | --- |
| `users` | `email` | — |
| `events` | `code` | `date`, `category`, `city` |
| `bookings` | — | `userId`, `eventId` |
| `user_preferences` | `userId` | — |

### Migration history (`backend/prisma/migrations/`)

| Migration | What it does |
| --- | --- |
| `20261211061856_init` | Creates `users`, `events` and `bookings` with the RESTRICT foreign keys, the unique indexes on `users.email` and `events.code`, and the indexes on `events.date`, `events.category`, `bookings.userId` and `bookings.eventId` |
| `20261211063544_add_event_location_organizer_featured` | Rebuilds `events` (SQLite's way of altering a table) to add required `organizer`, `address` and `city` and `isFeatured` (default `false`), and adds the `city` index. Prisma's header warns that the new required columns have no default, so this migration only succeeds on an empty `events` table. That is always true on a fresh setup, where the migrations run before any data exists. It is already applied and must not be edited |
| `20261211155744_add_user_preferences` | Adds `user_preferences` with its cascading foreign key and unique `userId`. Purely additive |
| `migration_lock.toml` | Records the provider (`sqlite`) |

`npx prisma validate` reports the schema valid and `npm run db:status` reports the three migrations applied ("Database schema is up to date!").

## 8. Testing structure

### Backend (Vitest 4 + Supertest, real SQLite test database)

- **Command:** `cd backend && npm test` (`vitest run`); coverage with `npm run test:coverage`.
- **Configuration (`vitest.config.js`):** Node environment; `globalSetup` deletes `prisma/test.db`, applies the committed migrations to a fresh one with `prisma migrate deploy` and deletes it afterwards; `setupFiles` runs `resetDatabase.js` in every file, which first checks that the configured database really is `test.db` (stopping the run otherwise) and then empties the tables before each test. Test files run one at a time (`fileParallelism: false`) because they share one SQLite file. The config sets `NODE_ENV=test`, the test database URL, a test-only JWT secret and `CLIENT_URL`. Coverage uses the V8 provider over every file in `src/`.
- **Helpers:** `helpers/factories.js` (users, admins, events, tokens), `helpers/session.js` (reads `Set-Cookie`, builds session cookies), `helpers/readBooking.script.js` (run in a separate Node process by the persistence test).

### Frontend (Node's built-in test runner, and Vitest for components)

- **Logic tests:** `cd frontend && npm run test:unit` (`node --test`) finds every `*.test.js` file. They use `node:test` and `node:assert/strict` with no DOM or bundler, so they cover pure logic only.
- **Component tests (Prompt 16):** `npm run test:components` (`vitest run`, `vitest.config.js`) runs every `*.test.jsx` file in jsdom with React Testing Library. The API service modules are mocked with `vi.mock`; the components run inside the real context providers and a `MemoryRouter`. `vitest.setup.js` adds stand-ins for `<dialog>` and `ResizeObserver`.
- `npm test` runs both, logic tests first.

### Test files

Every file below is picked up by its configured command. "Tests" gives the count read from the code and the count from the latest 2026-12-12 run (after Prompt 16).

| Test file | Covers | Kind | Tests (counted / run today) | Run by the configured command? | Important scenarios |
| --- | --- | --- | --- | --- | --- |
| `backend/tests/app.test.js` | src/app.js (404 handler, JSON body parser, CORS, x-powered-by) | integration (Supertest against the Express app) | 5 / 5 passed | Yes: matches Vitest default test-file pattern; vitest.config.js sets no include/exclude | JSON 404 for unknown route; malformed JSON gives 400; body over 100kb gives 413; configured frontend origin allowed by CORS; x-powered-by hidden |
| `backend/tests/auth.test.js` | src/routes/auth.routes.js, auth.controller/service, auth.validator | integration (Supertest plus real SQLite test DB) | 20 / 20 passed | Yes: matches Vitest default test-file pattern; vitest.config.js sets no include/exclude | register creates USER without exposing password; stores bcrypt hash; email lower-cased; cannot self-register as ADMIN; duplicate email rejected; field-level validation errors; it.each 5 invalid inputs (missing name, bad email, missing password, under 8 chars, over 72 bytes); console never logs passwords or tokens; login valid/wrong password/unknown email same response/missing fields; GET /me with token, without, invalid, deleted user |
| `backend/tests/authorization.test.js` | src/middleware/auth.js, src/utils/token.js, admin role checks | integration (Supertest plus real test DB) | 12 / 12 passed | Yes: matches Vitest default test-file pattern; vitest.config.js sets no include/exclude | no token, malformed token, wrong-secret token, expired token rejected; alg none rejected; non-HS256 rejected; valid customer token accepted; admin can use admin endpoints; customer forbidden and nothing changes; role read from DB so demoted admin loses access; issued tokens carry only user id and timing claims, HS256 |
| `backend/tests/bookings.test.js` | src/services/booking.service.js, booking.controller/routes/validator | integration (Supertest plus real test DB, concurrent requests, spies on Prisma transaction) | 36 / 36 passed | Yes: matches Vitest default test-file pattern; vitest.config.js sets no include/exclude | book reserves seats and computes total; auth required; over-capacity, sold-out and past-event rejected; 1-10 whole tickets (loop over invalid quantities); unknown event 404; no overselling with concurrent buyers; booking stored for token user, ignores body userId; it.each 5 invalid quantities with messages; seats restored when booking save fails (rollback); concurrent 4-ticket bookings with 5 seats; cancellation guard against stale reads; GET /bookings/me newest first, owner only; cancel restores seats, double cancel refused, other user gets 404, past event refused, concurrent cancellations restore once; rollback when seat restore fails; price/quantity history kept after price change |
| `backend/tests/createAdmin.test.js` | backend/prisma/create-admin.js (db:create-admin script) | integration (spawns a Node child process against the test database) | 4 / 4 passed | Yes: matches Vitest default test-file pattern; vitest.config.js sets no include/exclude | creates ADMIN with bcrypt hash, password not printed; promotes existing user without changing password; refuses password over 72 bytes, creates nothing; refuses the .env.example placeholder password, creates nothing (Prompt 16) |
| `backend/tests/env.test.js` | src/config/env.js (JWT_SECRET placeholder check) | process-level (loads the module in a separate Node process) | 2 / 2 passed | Yes: matches Vitest default test-file pattern; vitest.config.js sets no include/exclude | the example JWT_SECRET from .env.example is refused with exit 1 and a clear message; a random secret loads (Prompt 16) |
| `backend/tests/errorHandler.test.js` | src/middleware/errorHandler.js, src/utils/prismaErrors.js | unit (Supertest against a minimal Express app, real Prisma error classes) | 10 / 10 passed | Yes: matches Vitest default test-file pattern; vitest.config.js sets no include/exclude | P2002, P2003, P2034 give 409; P2025 404; P1008, P1001 and an initialization error 503; unmapped code a logged 500; no Prisma text sent; 4xx not logged; ApiError still preferred (Prompt 16) |
| `backend/tests/events.test.js` | src/services/event.service.js, event.controller/routes/validator | integration (Supertest plus real test DB, spies on Prisma) | 60 / 60 passed | Yes: matches Vitest default test-file pattern; vitest.config.js sets no include/exclude | list upcoming soonest first, includePast; event excluded at exact start instant; search by text/category/city/date/price, combined, % and _ literal, inclusive bounds, invalid ranges; cities list; get by id and 404; admin create/update/delete/add-seats, auth and role checks; duplicate code, case-insensitive code uniqueness; validation of required fields, date, price, seats (loops over invalid values); update keeps unsent fields, rejects another event's code; delete blocked by bookings, allowed when all cancelled; delete/update race returns 404 not 500 (it.each 2); seat management limits incl. 100,000 cap; every admin endpoint refused for customers and anonymous callers |
| `backend/tests/gatherMatch.test.js` | src/utils/gatherMatch.js, src/config/gatherMatch.js | unit (pure functions, no HTTP or DB access; global setup still runs) | 36 / 36 passed | Yes: matches Vitest default test-file pattern; vitest.config.js sets no include/exclude | default weights add up to 100, invalid weights/tiers rejected; missing or empty tiers, growing shares, invalid limit and section sizes rejected (Prompt 16); hasPreferences; scoreEvent components (interest, city, budget, soonness tiers, availability, 100 max, ISO dates); recommendEvents: excludes past/sold-out, ranking, deterministic tie-breaks, budget-only, sections without duplicates, summary counts, input not mutated, limit cap |
| `backend/tests/health.test.js` | src/controllers/health.controller.js, services/health.service.js | integration (Supertest plus test DB, one spied failure) | 2 / 2 passed | Yes: matches Vitest default test-file pattern; vitest.config.js sets no include/exclude | healthy response with timestamp; 503 and logged cause when $queryRaw fails |
| `backend/tests/persistence.test.js` | prisma schema constraints, API flow, tests/helpers/readBooking.script.js | integration (real DB, spawns a separate Node process) | 5 / 5 passed | Yes: matches Vitest default test-file pattern; vitest.config.js sets no include/exclude | user, event and booking created through the API are readable from a new process with links; duplicate email P2002; duplicate event code P2002; cannot delete user/event with bookings P2003; booking requires existing user and event P2003 |
| `backend/tests/preferences.test.js` | src/services/preference.service.js, preference.controller/validator, user.routes.js | integration (Supertest plus real test DB) | 36 / 36 passed | Yes: matches Vitest default test-file pattern; vitest.config.js sets no include/exclude | it.each GET/PUT/DELETE require auth (3); cookie-session update from another origin refused, frontend origin accepted; empty defaults; stored invalid interests dropped, non-list read as none; save, persist, replace, clear, trim city, dedupe interests in order, budget range, equal min/max; it.each 6 invalid budgets; budget-only flag needs a budget; it.each 5 invalid interests/city/flag; response has only preference fields; ownership: no cross-user leakage, body userId ignored; DELETE resets, idempotent, only own profile |
| `backend/tests/recommendations.test.js` | src/services/recommendation.service.js, recommendation.controller, GET /api/events/recommendations | integration (Supertest plus real test DB) | 14 / 14 passed | Yes: matches Vitest default test-file pattern; vitest.config.js sets no include/exclude | auth required, route not mistaken for event id; ranks upcoming events with saved preferences; events returned as stored with no invented fields; new admin-created event appears at once; past and sold-out never recommended; budget-only drops out-of-budget; no preferences gives soonest-first; changes when preferences change; caller's own preferences only; scoring description in response; sections without duplicates; existing detail/search routes still work; booking updates seat count, sold-out stops recommending |
| `backend/tests/session.test.js` | src/utils/sessionCookie.js, src/middleware/auth.js and csrf.js, CORS config | integration (Supertest plus real test DB) | 18 / 18 passed | Yes: matches Vitest default test-file pattern; vitest.config.js sets no include/exclude | login/registration set HttpOnly SameSite=Lax cookie scoped to /api; cookie expiry matches token; no cookie on failed login/registration; cookie alone restores session and accesses protected routes; invalid cookie token rejected; logout clears cookie, works without session; CSRF origin/referer check on state-changing cookie requests; Bearer requests exempt, read-only requests exempt; CORS allows frontend origin with credentials, not others |
| `backend/tests/sessionCookie.test.js` | src/utils/sessionCookie.js | unit (pure functions, no HTTP or DB access) | 7 / 7 passed | Yes: matches Vitest default test-file pattern; vitest.config.js sets no include/exclude | Secure in production; Secure off in development; SameSite=None forces Secure; read cookie among others; undefined when absent; empty cookie ignored; name suffix not matched |
| `backend/tests/shutdown.test.js` | src/utils/shutdown.js | unit (stand-in server and Prisma, fake timers) | 6 / 6 passed | Yes: matches Vitest default test-file pattern; vitest.config.js sets no include/exclude | clean exit 0; waits for requests in flight; forced exit 1 at the time limit; timer cancelled after a clean exit; failed disconnect exits 1; second signal exits 1 at once (Prompt 16) |
| `backend/tests/sitemap.test.js` | src/controllers/sitemap.controller.js, src/utils/sitemap.js | integration (Supertest plus real test DB for the route; buildSitemap tests are unit-level) | 7 / 7 passed | Yes: matches Vitest default test-file pattern; vitest.config.js sets no include/exclude | XML with public pages on the frontend site; lists upcoming events with lastmod; excludes past events; never lists login/account/admin pages; cache-control public max-age 3600; buildSitemap escapes XML characters; omits lastmod when no date |
| `backend/tests/testDatabase.test.js` | tests/setup/testDatabase.js (assertTestDatabase guard) | unit (guard function and env check, no HTTP) | 5 / 5 passed | Yes: matches Vitest default test-file pattern; vitest.config.js sets no include/exclude | allows dedicated test DB; it.each 3 refusals: dev DB, dev DB absolute path, name merely ending in test.db; run is connected to the test DB |
| `frontend/src/components/admin/eventFormModel.test.js` | components/admin/eventFormModel.js | unit (pure functions, no browser, HTTP or DB) | 17 / 17 passed | Yes: frontend 'npm test' runs 'npm run test:unit', a bare 'node --test', which discovers *.test.js outside node_modules | date split; required fields; code format; impossible dates; future start rule, unchanged past start allowed on edit; price rules; seat rules; payload; changedFields; server error mapping; validateSeatsToAdd incl 100,000 cap |
| `frontend/src/components/bookings/bookingRules.test.js` | components/bookings/bookingRules.js | unit (pure functions, no browser, HTTP or DB) | 3 / 3 passed | Yes: frontend 'npm test' runs 'npm run test:unit', a bare 'node --test', which discovers *.test.js outside node_modules | can cancel confirmed upcoming; not when cancelled; not once started |
| `frontend/src/pages/authValidation.test.js` | pages/authValidation.js | unit (pure functions, no browser, HTTP or DB) | 4 / 4 passed | Yes: frontend 'npm test' runs 'npm run test:unit', a bare 'node --test', which discovers *.test.js outside node_modules | valid form; 72 plain chars ok; over 72 chars rejected; short password over 72 bytes rejected |
| `frontend/src/utils/adminEvents.test.js` | utils/adminEvents.js | unit (pure functions, no browser, HTTP or DB) | 21 / 21 passed | Yes: frontend 'npm test' runs 'npm run test:unit', a bare 'node --test', which discovers *.test.js outside node_modules | URL state parsing; status ended/sold out/on sale; filtering by text, category, date, status; status counts; sorting; pagination; summaries |
| `frontend/src/utils/authRedirect.test.js` | utils/authRedirect.js | unit (pure functions, no browser, HTTP or DB) | 10 / 10 passed | Yes: frontend 'npm test' runs 'npm run test:unit', a bare 'node --test', which discovers *.test.js outside node_modules | remember path and query; getReturnTo fallback; open-redirect protection (loop over 5 hostile values); no return to login/register; resume booking quantity |
| `frontend/src/utils/bookingFilters.test.js` | utils/bookingFilters.js | unit (pure functions, no browser, HTTP or DB) | 17 / 17 passed | Yes: frontend 'npm test' runs 'npm run test:unit', a bare 'node --test', which discovers *.test.js outside node_modules | URL state; filter all/upcoming/past/confirmed/cancelled; counts; sorting newest/oldest/upcoming, tie-break, no mutation; results summary; restored seats message |
| `frontend/src/utils/exploreFilters.test.js` | utils/exploreFilters.js | unit (pure functions, no browser, HTTP or DB) | 26 / 26 passed | Yes: frontend 'npm test' runs 'npm run test:unit', a bare 'node --test', which discovers *.test.js outside node_modules | URL state parsing and limits; toSearchParams mapping to API (rupees to paise, date presets); sorting recommended/date/price; filter labels; date drafts; validateDraft |
| `frontend/src/utils/format.test.js` | utils/format.js | unit (pure functions, no browser, HTTP or DB) | 2 / 2 passed | Yes: frontend 'npm test' runs 'npm run test:unit', a bare 'node --test', which discovers *.test.js outside node_modules | time uses non-breaking space; inside longer date labels |
| `frontend/src/utils/gatherMatch.test.js` | utils/gatherMatch.js (and categories.js) | unit (pure functions, no browser, HTTP or DB) | 26 / 26 passed | Yes: frontend 'npm test' runs 'npm run test:unit', a bare 'node --test', which discovers *.test.js outside node_modules | interest options match categories; toggle; form/payload conversion; validation of budgets and city; describeBudget; cityOptions; score display; buildMatchSections |
| `frontend/src/utils/images.test.js` | utils/events.js (imageSrcSet) | unit (pure functions, no browser, HTTP or DB) | 3 / 3 passed | Yes: frontend 'npm test' runs 'npm run test:unit', a bare 'node --test', which discovers *.test.js outside node_modules | multiple Unsplash widths; already largest width; no srcset for other hosts |
| `frontend/src/utils/robots.test.js` | utils/robots.js | unit (pure functions, no browser, HTTP or DB) | 5 / 5 passed | Yes: frontend 'npm test' runs 'npm run test:unit', a bare 'node --test', which discovers *.test.js outside node_modules | blocks private pages; leaves public pages open; absolute sitemap URL; relative API URL resolution; omits Sitemap when none |
| `frontend/src/utils/seo.test.js` | utils/seo.js | unit (pure functions, no browser, HTTP or DB) | 13 / 13 passed | Yes: frontend 'npm test' runs 'npm run test:unit', a bare 'node --test', which discovers *.test.js outside node_modules | titles; absolute URLs; event descriptions within 160 chars; event JSON-LD from record only; offers omitted after start; no invented ratings; site JSON-LD, escaping < |
| `frontend/src/pages/EventDetailsPage.test.jsx` | pages/EventDetailsPage.jsx (booking panel) | component (Vitest, jsdom, Testing Library; services mocked) | 6 / 6 passed | Yes: frontend 'npm test' runs 'npm run test:components', whose vitest.config.js includes src/**/*.test.jsx | book 2 tickets sends quantity 2, confirmation, event reloaded; signed out goes to /login keeping the quantity; coming back restores it without booking; 409 shows the API's reason and reloads; sold out; quantity limits (Prompt 16) |
| `frontend/src/components/match/PreferencesForm.test.jsx` | components/match/PreferencesForm.jsx | component (Vitest, jsdom, Testing Library; service mocked) | 9 / 9 passed | Yes: frontend 'npm test' runs 'npm run test:components', whose vitest.config.js includes src/**/*.test.jsx | save converts rupees to paise; saved values load (0 kept); client-side errors focus the field; strict-budget error; API field errors mapped; 503 alert; reset; reset only when saved; skip (Prompt 16) |
| `frontend/src/components/routing/routeGuards.test.jsx` | components/routing/ProtectedRoute, AdminRoute, GuestRoute | component (Vitest, jsdom, Testing Library, MemoryRouter) | 12 / 12 passed | Yes: frontend 'npm test' runs 'npm run test:components', whose vitest.config.js includes src/**/*.test.jsx | loading, signed-out and signed-in states for each guard; admin-only access; redirect to login with return state; guests sent back to the saved page; welcome after registration; external address refused (Prompt 16) |

**Totals:** backend 285 tests in 18 files; frontend 147 logic tests in 12 files and 27 component tests in 3 files. All 459 passed on 2026-12-12 after Prompt 16; none skipped. (At the inspection: backend 262 tests in 15 files, 233 `it()` calls plus 29 `it.each` cases, and frontend 148 tests in 12 files; 410 in all.)

### What the automated tests do not cover

- **Few React component tests.** Since Prompt 16, 27 component tests (jsdom) cover the booking flow on the event page, the Gather Match preferences form and the three route guards. Other pages, hooks and contexts have none; they were checked by hand in a browser (recorded in `docs/test-report.md` and `docs/ui-ux-audit.md`). jsdom does no layout, so visual and responsive behaviour is not tested automatically.
- **No tests for the frontend service modules** (`api.js` and the four services) or for `utils/dateRanges.js`, `priceRanges.js`, `errors.js`, `siteConfig.js` on their own.
- **No end-to-end test** of the frontend against the real API.
- `backend/src/server.js` is never loaded by the tests (0 % coverage). Since Prompt 16 its shutdown logic is in `utils/shutdown.js`, which is fully covered, and a real `SIGTERM` was checked by hand. `config/env.js` and `config/loadEnv.js` are only partly covered in the report: `env.test.js` runs the failure path in a separate process, which coverage does not count.
- **Concurrency** is tested with parallel in-process requests on SQLite only (SQLite serialises writes).
- **No frontend coverage measurement** (neither `node --test` nor the Vitest component run is configured for it).

## 9. Dependencies and configurations

### Backend (`backend/package.json`, `"type": "module"`, engines `node >=22.12`)

| Package | Kind | Declared | Installed | Used by |
| --- | --- | --- | --- | --- |
| `express` | dependency | ^5.3.0 | 5.3.0 | `src/app.js` and all route files |
| `cors` | dependency | ^2.8.6 | 2.8.6 | `src/app.js` |
| `@prisma/client` | dependency | 7.10.1 | 7.10.1 | `src/config/database.js`, `src/utils/prismaErrors.js` |
| `@prisma/adapter-better-sqlite3` | dependency | 7.10.1 | 7.10.1 | `src/config/database.js` (brings in `better-sqlite3` 12.11.1) |
| `bcrypt` | dependency | ^6.0.0 | 6.0.0 | `src/services/auth.service.js`, `prisma/create-admin.js`, tests |
| `jsonwebtoken` | dependency | ^9.0.3 | 9.0.3 | `src/utils/token.js`, tests |
| `zod` | dependency | ^4.6.7 | 4.6.7 | `src/config/env.js`, all validators, `errorHandler.js`, `create-admin.js` |
| `prisma` | devDependency | 7.10.1 | 7.10.1 | Prisma CLI (`db:*` scripts, `postinstall`), `prisma.config.js` |
| `vitest` | devDependency | ^4.1.12 | 4.1.12 | Test runner (`test` scripts), all test files |
| `@vitest/coverage-v8` | devDependency | 4.1.12 | 4.1.12 | Used implicitly by `vitest run --coverage` (provider `v8` in `vitest.config.js`) |
| `supertest` | devDependency | ^7.3.2 | 7.3.2 | 12 test files (11 integration files and `errorHandler.test.js`) |
| `oxlint` | devDependency | ^1.97.0 | 1.97.0 | `npm run lint`, `.oxlintrc.json`, CI (added in Prompt 16) |

`overrides: { "effect": "3.22.6" }` forces a patched version of a package that the Prisma CLI pulls in; `backend/README.md` explains it (a high-severity advisory in the version Prisma pins). `npm audit` reports 0 vulnerabilities in both apps (run 2026-12-12).

### Frontend (`frontend/package.json`, `"type": "module"`, engines `node >=22.12`)

| Package | Kind | Declared | Installed | Used by |
| --- | --- | --- | --- | --- |
| `react`, `react-dom` | dependency | ^19.3.1 | 19.3.1 | Whole app; `react-dom` only in `main.jsx` |
| `react-router` | dependency | ^8.5.4 | 8.5.4 | `App.jsx`, 36 other files |
| `axios` | dependency | ^1.22.0 | 1.22.0 | `src/services/api.js` only |
| `lucide-react` | dependency | ^1.90.0 | 1.90.0 | Icons in 47 files |
| `vite` | devDependency | ^8.4.0 | 8.4.2 | Dev server and build (`dev`, `build`, `preview`), `vite.config.js` |
| `@vitejs/plugin-react` | devDependency | ^6.3.0 | 6.3.1 | `vite.config.js`, `vitest.config.js` |
| `tailwindcss` | devDependency | ^4.3.5 | 4.3.5 | `@import 'tailwindcss'` in `src/index.css` |
| `@tailwindcss/vite` | devDependency | ^4.3.5 | 4.3.5 | `vite.config.js` |
| `oxlint` | devDependency | ^1.94.0 | 1.97.0 | `npm run lint`, `.oxlintrc.json` |
| `vitest` | devDependency | ^4.1.12 | 4.1.12 | `npm run test:components`, `vitest.config.js`, the `*.test.jsx` files (added in Prompt 16) |
| `jsdom` | devDependency | ^29.1.1 | 29.1.1 | DOM for the component tests (Prompt 16). Version 30 and later do not support Node 25, which this project is developed on |
| `@testing-library/react`, `@testing-library/dom` | devDependency | ^16.3.3, ^10.4.2 | 16.3.3, 10.4.2 | Rendering and queries in the component tests (Prompt 16) |
| `@types/react`, `@types/react-dom` | devDependency | ^19.3.0 | 19.3.3, 19.3.0 | **Potentially unused**: the project has no TypeScript and no `jsconfig.json`; they only help editors with autocompletion |

### Findings

| Topic | Finding |
| --- | --- |
| Potentially unused dependencies | `@types/react` and `@types/react-dom` (editor support only). Every other declared package is imported or used by a script or config |
| Deprecated packages | None among the direct dependencies. One transitive package, `prebuild-install` 7.1.3 (pulled in by `better-sqlite3` through `@prisma/adapter-better-sqlite3` and `prisma`), is marked "No longer maintained" in `backend/package-lock.json`. The frontend lockfile has no deprecated entries |
| Outdated packages | `npm outdated` lists only `@vitest/coverage-v8` (latest 5.1.2). It is pinned to 4.1.12 on purpose: it must match `vitest` 4, which the project uses because Vitest 5 does not support the installed Node 25. Everything else is at the latest version its range allows. After Prompt 16 the frontend also lists `lucide-react` 1.91.0, a minor release within its range |
| Version consistency | The three Prisma packages are pinned to the same exact version (7.10.1), and `vitest` and `@vitest/coverage-v8` are on 4.1.12, which they require. Both apps declare `node >=22.12`; the inspection ran on Node 25.2.1 and npm 11.6.2 |
| Lockfiles | `backend/package-lock.json` and `frontend/package-lock.json`, both `lockfileVersion` 3, tracked. `npm ls --depth=0` shows no missing or extraneous packages |
| Environment templates | `backend/.env.example`: `NODE_ENV`, `PORT`, `DATABASE_URL`, `JWT_SECRET` (placeholder), `JWT_EXPIRES_IN`, `CLIENT_URL`, `COOKIE_SAME_SITE`, `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`. `frontend/.env.example`: `VITE_API_URL`, and `VITE_SITE_URL` (commented out, optional). The real `.env` files are ignored and not tracked. Since Prompt 16 the API refuses the placeholder `JWT_SECRET`, and `db:create-admin` refuses the placeholder `ADMIN_PASSWORD` |
| `.gitignore` | Ignores `node_modules/`, `.env` and `.env.*` except `.env.example`, `*.db` and its journal, WAL and SHM files, `dist/`, `coverage/`, logs, `.DS_Store`, `.idea/` and `.vscode/*` (except `extensions.json`). Nothing it should exclude is tracked |
| Vite | `frontend/vite.config.js`: React and Tailwind plugins, a custom plugin that serves and emits `robots.txt`, dev server on port 5173 with `strictPort`. No proxy, no path aliases |
| Tailwind | Tailwind 4, configured in CSS (`@import 'tailwindcss'` and `@theme` in `src/index.css`). No `tailwind.config.js` and none is needed |
| Prisma | `backend/prisma.config.js` (schema path, migrations path, datasource URL) and `backend/prisma/schema.prisma` |
| Linting | The frontend uses **Oxlint**, not ESLint (`frontend/.oxlintrc.json`: `react` and `oxc` plugins, `rules-of-hooks` as an error, `only-export-components` as a warning). There is no ESLint config. Since Prompt 16 the **backend also uses Oxlint** (`backend/.oxlintrc.json`: default plugins plus `node`). Both apps report no findings with `--deny-warnings`. There is still no formatter |
| Testing | `backend/vitest.config.js` (see [section 8](#8-testing-structure)). The frontend's logic tests use `node --test` with its defaults; its component tests use `frontend/vitest.config.js` (jsdom, `*.test.jsx` only) and `vitest.setup.js` (Prompt 16) |
| Formatting and editor | No Prettier, `.editorconfig` or shared editor settings |
| CI | `.github/workflows/ci.yml` (Prompt 16): backend and frontend jobs on Node 22 and 24 that install, lint, validate the Prisma schema, test and build. It runs on GitHub after the next push |

## 10. Missing and unused files

### Unused files

**None.** Every source file is imported by another file or is an entry point. The only files that no other file imports are entry points and configuration (`server.js`, `main.jsx`, `vite.config.js`, `vitest.config.js`, `prisma.config.js`), scripts started by npm (`create-admin.js`, `seed-demo.js`), test-harness files named in `vitest.config.js`, a helper started as a child process by `persistence.test.js`, and the test files themselves.

### Unused code inside used files

| Location | Finding |
| --- | --- |
| `frontend/src/utils/gatherMatch.js` | **Removed in Prompt 16.** `hasPreferences` was exported and unit-tested but no production file used it. It and its test were removed. (The backend has its own `hasPreferences`, which is used) |
| `frontend/src/components/ui/Badge.jsx:4` | The `light` tone is defined but no component uses it (`lightAccent`, `dark`, `neutral`, `success` and `accent` are used). Left in place in Prompt 16: it is one of the shared badge's styles rather than a helper, and removing it would not change the app |
| `backend/src/validators/booking.validator.js:3`, `backend/src/utils/sessionCookie.js` (`SESSION_COOKIE`), `frontend/src/utils/adminEvents.js` (`ADMIN_PAGE_SIZE`) | Exported constants used only inside their own file. Harmless |

### Empty files

**None.** The smallest files (`favicon.svg`, `Container.jsx` at 3 lines, the three 3-line context objects, `apiResponse.js` at 4 lines) all have real content.

### Missing expected files

| Expected file | Status | Comment |
| --- | --- | --- |
| CI workflow (`.github/workflows/*.yml`) | **Added in Prompt 16** | `.github/workflows/ci.yml` runs the tests, lint, Prisma validation and build on every push and pull request |
| `LICENSE` | **Added in Prompt 16** | The Apache License 2.0, chosen by the author |
| Backend lint configuration | **Added in Prompt 16** | `backend/.oxlintrc.json`; both apps now run Oxlint |
| Screenshot of the Gather Match page (`/for-you`) | **Added in Prompt 16** | `screenshots/11-for-you.png` and `12-for-you-matches.png`, linked in the README |
| Root `package.json` | Absent by design | The two apps are independent npm projects; nothing needs a root workspace |
| `tailwind.config.js` | Absent by design | Tailwind 4 is configured in `src/index.css` |
| ESLint configuration | Absent by design | The frontend uses Oxlint (`.oxlintrc.json`) instead |

**Missing content (not missing files):** the AI conversation export in `prompts/` ends part-way through Prompt 12, so the later work (final documentation, GitHub publication, Gather Match, this report and the Prompt 16 improvements) is not in it. The README's "My AI Usage" section still has three parts for the author to write.

## 11. Implementation status

### By area

| Area | Files | COMPLETE | PARTIALLY IMPLEMENTED | EMPTY | UNUSED | NEEDS REVIEW |
| --- | --- | --- | --- | --- | --- | --- |
| Root (`README.md`, `.gitignore`, `LICENSE`, `.github/workflows/ci.yml`) | 4 | 3 | 1 | 0 | 0 | 0 |
| `backend/` (source, Prisma, tests, config, README) | 81 | 81 | 0 | 0 | 0 | 0 |
| `frontend/` (source, tests, config, README) | 147 | 147 | 0 | 0 | 0 | 0 |
| `docs/` (not this report) | 10 | 10 | 0 | 0 | 0 | 0 |
| `prompts/` | 5 | 3 | 2 | 0 | 0 | 0 |
| `screenshots/` | 12 | 12 | 0 | 0 | 0 | 0 |
| **Total** | **259** | **256** | **3** | **0** | **0** | **0** |

### Files not marked COMPLETE

| File | Status | Reason |
| --- | --- | --- |
| `README.md` | PARTIALLY IMPLEMENTED | Accurate everywhere except that "My AI Usage" still has three author placeholders: whether any other AI tool was used, what the author personally reviewed, and "What I learned". It also lists the AI session export as still to do |
| `prompts/01-gather-main-session.zip` | PARTIALLY IMPLEMENTED | Accurate redacted export, but it ends at 14:11 UTC, part-way through Prompt 12 |
| `prompts/01-gather-main-session-prompts.md` | PARTIALLY IMPLEMENTED | Index of that export; stops at the same point |


### Fixed after the inspection

| File | Was | Problem found | Fix (2026-12-12) |
| --- | --- | --- | --- |
| `frontend/src/pages/InfoPage.jsx` | NEEDS REVIEW | The Privacy page told users their sign-in token is kept in local storage; it is in an HttpOnly cookie, and only a `gather.session` flag and the chosen city are stored. It also did not mention Gather Match preferences | The "In your browser" text now describes the cookie and the two local-storage items; "What Gather stores" now mentions saved Gather Match preferences, that location is never requested, and that resetting deletes them |
| `backend/README.md` | NEEDS REVIEW | Not updated for Gather Match: the structure listed User, Event, Booking only, omitted the Gather Match files and `user.routes.js`, and listed 9 of the 15 test files; the API overview omitted the 4 Gather Match endpoints | Structure, test list, API overview and database notes updated; a short Gather Match section added |
| `frontend/src/utils/gatherMatch.js` | NEEDS REVIEW | `hasPreferences` was dead in production code | Removed with its test in Prompt 16 |
| `frontend/README.md` | NEEDS REVIEW | Said the homepage loads events twice; listed the removed `useDocumentTitle` hook; gave colours from before the contrast fixes | Homepage paragraph corrected (one request), the Gather Match band added to the homepage table, `usePageMeta` listed, colour table matches `index.css` |

### By feature

| Feature | Status | Evidence |
| --- | --- | --- |
| Registration, login, logout, current user | Implemented | `auth.*` files; `auth.test.js`, `session.test.js` |
| JWT in an HttpOnly cookie, Bearer for API clients, CSRF origin check | Implemented | `middleware/auth.js`, `utils/sessionCookie.js`, `middleware/csrf.js`; `session.test.js`, `sessionCookie.test.js`, `authorization.test.js` |
| Roles and admin-only routes | Implemented | `authorize('ADMIN')` on 4 routes; `authorization.test.js`, `events.test.js` |
| Event CRUD, listing, search, filters, cities | Implemented | `event.*` files; `events.test.js` (60 tests) |
| Booking with seat checks, concurrency safety, price snapshot | Implemented | `booking.service.js`; `bookings.test.js` (36 tests) |
| Cancellation (owner only, before the event, seats restored once) | Implemented | `booking.service.js`; `bookings.test.js` |
| Add seats (admin) | Implemented | `event.service.js`; `events.test.js` |
| Gather Match (preferences, recommendations, `/for-you`) | Implemented | 16 dedicated source files (9 backend including the migration, 7 frontend); 86 backend and 35 frontend tests (26 logic, 9 component) |
| Sitemap, robots.txt, per-page SEO | Implemented | `sitemap.*`, `utils/robots.js`, `usePageMeta`; tests |
| Frontend for every customer and admin flow | Implemented (checked by hand; component tests for booking, preferences and route guards since Prompt 16) | Pages and components listed above; `*.test.jsx` |
| Graceful shutdown, database-error fallbacks | Implemented (Prompt 16) | `utils/shutdown.js`, `utils/prismaErrors.js`; `shutdown.test.js`, `errorHandler.test.js` |
| Payments | Not implemented (by design, stated in the README) | — |
| Admin list of all bookings | Not implemented (stated) | No endpoint |
| Login rate limiting, password reset, email verification | Not implemented (stated) | Rate limiting exists only on an unmerged side branch, outside this repository's `main` |
| Server-side paging and sorting | Not implemented (stated) | Search returns all matches; the frontend pages them |
| Continuous integration | Implemented (Prompt 16) | `.github/workflows/ci.yml`; runs on GitHub after the next push |
| Deployment | Not implemented (stated) | — |

## 12. Assessment requirement mapping

| Requirement | Status | Evidence in the repository |
| --- | --- | --- |
| **Authentication** (register, login, JWT) | Implemented | `POST /api/auth/register`, `/login`, `/logout`, `GET /api/auth/me`; bcrypt hashing; HS256 JWT in an HttpOnly cookie or Bearer header; public sign-up cannot choose `ADMIN`. 20 + 12 + 18 + 7 tests |
| **Event management** (admin create, update, delete) | Implemented | `POST/PUT/DELETE /api/events…`, admin-only; unique codes; events with bookings cannot be deleted |
| **Event search** | Implemented | `GET /api/events/search` with text, category, city, date range and price range; Explore page with filters and sorting |
| **Ticket booking** | Implemented | `POST /api/events/:id/book`: 1–10 tickets, upcoming events only, never more than the seats left, one transaction |
| **Seat management** | Implemented | Conditional decrement on booking, exact restoration on cancellation, admin add-seats with a 100,000 ceiling; concurrency tests |
| **Booking cancellation** | Implemented | `POST /api/bookings/:id/cancel`: owner only (404 for others), before the event starts, seats restored once, booking kept as `CANCELLED` |
| **Admin functionality** | Implemented, with one stated gap | Admin dashboard, manage events, create, edit, add seats, delete; role re-read from the database on every request. No admin list of all bookings |
| **Persistent database** | Implemented | SQLite through Prisma, 3 committed migrations; `persistence.test.js` reads data back from a separate process |
| **Frontend integration** | Implemented | Every page uses the real API through `src/services/`; no mock data. Verified by hand in earlier phases. Since Prompt 16, component tests (API mocked) cover booking, preferences and the route guards |
| **Automated tests** | Implemented | 285 backend + 147 frontend logic + 27 frontend component tests, all passing on 2026-12-12 after Prompt 16; backend statement coverage 96.91 %. CI runs them on every push once pushed |
| **TDD evidence** | Partially verifiable | Red and green runs are recorded in `docs/test-report.md`, `docs/tdd-evidence.md` and `docs/gather-match.md`, and in the AI history. Commits hold tests and code together (one per phase), so the git history alone cannot show the red state; the docs say so. Prompt 16's backend changes have their red and green runs recorded too; its component tests were written after the code and are labelled that way |
| **Documentation** | Implemented | README, 10 docs, per-app READMEs. The two per-app READMEs were brought up to date after this inspection (section 11). All were updated again in Prompt 16; the README now has an environment-variable table, safe admin set-up and a License section |
| **AI usage disclosure** | Partially implemented | README "My AI Usage" is written except three parts that only the author can write. Its phase list covers Prompts 12–16 since Prompt 16 |
| **AI conversation history** | Partially implemented | `prompts/` has two redacted Claude Code exports. The main export ends part-way through Prompt 12; Prompts 13–16 are not yet exported (`prompts/README.md` lists the steps). No Prompt 03 or 06 appears in either session (the README asks the author to confirm whether other tools were used) |
| **Gather Match** (additional feature) | Implemented | `user_preferences` migration, 4 endpoints, engine and config, `/for-you`, profile settings, homepage entry, `docs/gather-match.md`; 86 backend and 35 frontend tests (26 logic, 9 component) of its own |
| **Not verifiable from the repository** | — | Whether the author personally reviewed the code (an author statement still to be written); which AI tools other than Claude Code were used; behaviour on a deployed environment (none exists); manual browser checks (recorded in docs, but this inspection did not repeat them) |

## 13. Technical observations

Each item was checked against the code.

**Correctness and robustness**

1. **Privacy text was wrong. Fixed after the inspection** (`frontend/src/pages/InfoPage.jsx`). It said the sign-in token is stored in local storage and removed at logout. Since the switch to cookie sessions, the token is only in an HttpOnly cookie; `services/api.js` stores a `gather.session` flag and actively deletes any old `gather.token`.
2. **An `Authorization` header blocks the cookie** (`backend/src/middleware/auth.js:8-17`). If a header is present but is not `Bearer <token>`, the request is treated as having no token, even with a valid session cookie. This is the documented rule ("a header wins if present"), but a browser extension or proxy that adds another `Authorization` scheme would sign the user out.
3. **Unmapped Prisma errors become 500s** (`backend/src/middleware/errorHandler.js`). Only the auth and event services convert `P2002`, `P2003` and `P2025`. Any other database error (for example a locked SQLite file) reaches the client as a generic 500, which is safe but not specific. **Fixed in Prompt 16:** `errorHandler` now maps the rest through `prismaErrorToHttp` (409, 404 or 503 with a generic message).
4. **`validateScoringConfig` checks weights and tiers only** (`backend/src/utils/gatherMatch.js:20-47`), not `limit` or `sectionSizes`. A mistaken edit there would not be caught at start-up. **Fixed in Prompt 16:** it now also checks the limit and the section sizes, and that tiers exist and shares never grow.
5. **`create-admin.js` needs `JWT_SECRET`.** It imports the shared Prisma client, which loads `config/env.js`, where `JWT_SECRET` is required, although the script never signs a token. Setup instructions already ask for `.env` first, so this only matters in unusual setups.
6. **Graceful shutdown has no timeout** (`backend/src/server.js:14-21`). Open keep-alive connections can delay the exit after `SIGTERM`. **Fixed in Prompt 16:** `utils/shutdown.js` drops the remaining connections and exits with code 1 after 10 seconds.
7. **`FeaturedCarousel` assumes events exist** (`frontend/src/components/events/FeaturedCarousel.jsx`). It indexes `events[index % count]`; `HomePage.jsx:160` renders it only when there are featured events, so this is safe today.
8. **`MatchPromo` reads category images at module load** (`frontend/src/components/match/MatchPromo.jsx:7-10`). Renaming one of the three categories it names would throw when the module is imported.

**Consistency and duplication**

9. **Two stale READMEs** (`backend/README.md`, `frontend/README.md`), detailed in section 11. **Fixed after the inspection.**
10. **Dated documents carry older numbers.** `docs/final-quality-audit.md` (180/119 tests, 17 endpoints) and `docs/ui-ux-audit.md:237` (180/180) are labelled with their date or commit and are accurate for it, but a reader skimming could take them as current. Current figures: 285 backend tests, 147 logic and 27 component tests on the frontend, 21 endpoints. **Addressed in Prompt 16:** both documents now open with a note that their figures are historical.
11. **Frontend limits mirror the backend by hand** (`frontend/src/components/admin/eventFormModel.js:5`, `frontend/src/utils/gatherMatch.js`). A change to a backend validator must be repeated on the frontend; the API remains the authority, so drift would only show as a server-side error message.
12. **`SearchDialog` re-implements `ui/Dialog`** (modal open and close, autofocus, scroll lock) and its own empty and error messages, instead of using the shared primitives.
13. **Some controls bypass the shared field components** (`LocationSelector`, `SortSelect`, the inputs in `EventFilters`, and the checkboxes in `EventForm` and `PreferencesForm`).
14. **`ui/ScrollRail.jsx` imports `events/SectionHeader.jsx`**, so a generic UI primitive depends on a feature folder.
15. **A lint comment refers to a rule that is not enabled** (`frontend/src/hooks/useAsync.js:26`, `eslint-disable-next-line react-hooks/exhaustive-deps`); Oxlint's configuration enables only two rules.

**Security and data handling**

16. **No secrets are tracked.** Only `.env.example` templates are in Git; the test-only JWT secret in `vitest.config.js` is a deliberate, clearly named test value. Screenshots 07 and 08 show a throwaway admin email (deleted account), which the submission checklist discloses.
17. **Logout does not revoke tokens on the server**, and register and login also return the JWT in the response body for API clients. Both are stated limitations in the README.
18. **No login rate limiting** (stated; the work exists only on an unmerged branch).

**Project hygiene**

19. **No CI, no backend linter, no formatter, no licence.** **Mostly fixed in Prompt 16:** a CI workflow, Oxlint for the backend and the Apache License 2.0 were added. There is still no formatter.
20. **All 13 commits** carry the AI co-author trailer; history is linear on `main`. (The 14th, which added this report, has it too.)

**Found during Prompt 16**

21. **Example secrets were accepted** (fixed in Prompt 16). An unedited copy of `backend/.env.example` started the API with the published `JWT_SECRET` placeholder, and `db:create-admin` accepted the example admin password. Both are now refused (`config/env.js`, `prisma/create-admin.js`), with tests (`env.test.js`, `createAdmin.test.js`). The author's own `.env` was checked first: it does not use either placeholder (checked as true or false; values not printed).
22. **Test files could add CSS to the build** (fixed in Prompt 16). Tailwind 4 scans every project file for class names, so a word such as `container` in a test file added 0.28 kB of CSS. `src/index.css` now excludes test files with `@source not`; the CSS and JavaScript are byte-identical to a build of `0da04e4`.

## 14. Recommendations

In order of importance for the assessment:

1. **Still to do: finish the AI history and disclosure.** Export the AI session again so `prompts/` covers the rest of Prompt 12 and Prompts 13–16, redact it the same way as before, and write the three "My AI Usage" parts in the README (other tools used, what you personally reviewed, what you learned). These are assessment requirements, and only you can complete them.
2. **Done (2026-12-12).** Correct the Privacy page (`InfoPage.jsx`) to say the sign-in token is kept in an HttpOnly cookie and only a "signed in" flag and the chosen city are stored in the browser.
3. **Done (2026-12-12).** Update `backend/README.md` and `frontend/README.md` for Gather Match, the single homepage request, `usePageMeta`, and the current colour values.
4. **Done (Prompt 16).** Add a CI workflow that runs `npm ci`, the backend tests, the frontend tests, lint and build on every push. The commands already exist and pass.
5. **Done (Prompt 16).** Add a screenshot of `/for-you` and link it in the README's screenshot table.
6. **Partly done (Prompt 16).** Remove or use the frontend `hasPreferences` (removed) and the unused `light` badge tone (kept; see [section 10](#10-missing-and-unused-files)).
7. **Mostly done (Prompt 16).** Add a `LICENSE` (Apache License 2.0 added), and consider a backend linter (Oxlint added) and a formatter (not added).
8. **Mostly done (Prompt 16).** Small hardening: have `validateScoringConfig` also check `limit` and `sectionSizes` (done); add a shutdown timeout in `server.js` (done); map remaining Prisma errors centrally (done); let `create-admin.js` run without `JWT_SECRET` (not done: setup asks for `.env` first, and it must now hold a real secret).
9. **Done (Prompt 16).** Consider component tests (for example with a DOM environment) for the booking panel, the preferences form and the route guards, the parts where a UI regression would matter most.
10. **Done (Prompt 16).** Mark dated figures as historical in `docs/final-quality-audit.md` and `docs/ui-ux-audit.md`, for example with a one-line note pointing to the current figures in `docs/test-report.md`.

## 15. Limits of this inspection

- **Lockfiles** were not read line by line; they were described from their headers, `npm ls --depth=0`, `npm outdated` and a search for deprecation notices.
- **The two `.zip` exports** were listed with `unzip -l`, not extracted or read in full; their contents were checked against `prompts/README.md`.
- **Screenshots** were checked for dimensions and captions; two were opened.
- **`.env` files** were checked for variable names only. **`dev.db`** was only counted (row totals), not read.
- **Manual browser behaviour** was not re-tested for this report; it relies on the dated records in `docs/`.
- File descriptions were produced by reading each file and then spot-checked; every finding in sections 10–13 was verified against the code before inclusion.
- **The Prompt 16 update** re-described only the files Prompt 16 added or changed, which were all read in full, and re-counted the totals. The other rows are still from the original inspection.

## 16. Prompt 16: final improvements

Prompt 16 (2026-12-12) worked from this report's recommendations on top of commit `0da04e4`. **All of it is in the working tree and not committed yet.** No commit, push or history change was made.

### Changes made

**Backend**

- **Gather Match configuration check** (`src/utils/gatherMatch.js`). `validateScoringConfig` now also rejects a missing or empty list of upcoming tiers, tier shares that grow for later events, and section sizes or a limit that are not whole numbers of 1 or more. `buildSections` takes its section names from the same list.
- **Central handling of the remaining Prisma errors** (`src/utils/prismaErrors.js`, `src/middleware/errorHandler.js`). Errors no service translated now answer with a generic message: 409 for a duplicate, a foreign-key conflict or a write conflict, 404 for a missing record, 503 when the database is busy or unreachable. Prisma's own message is never sent. Anything else stays a logged 500.
- **Shutdown time limit** (`src/utils/shutdown.js`, `src/server.js`). After `SIGINT` or `SIGTERM`, requests in flight get 10 seconds. After that the remaining connections are dropped and the process exits with code 1. A second signal exits at once.
- **Example secrets refused** (`src/config/env.js`, `prisma/create-admin.js`). The placeholder `JWT_SECRET` and `ADMIN_PASSWORD` from `.env.example` are rejected with a clear message. This was found while documenting admin creation.
- **Backend linting**: `npm run lint` (Oxlint, `backend/.oxlintrc.json`).

**Frontend**

- Removed `hasPreferences` (unused in production) and its test from `src/utils/gatherMatch.js`.
- Added 27 component tests with Vitest, jsdom and React Testing Library: the booking flow (`EventDetailsPage.test.jsx`), Gather Match preferences (`PreferencesForm.test.jsx`) and the route guards (`routeGuards.test.jsx`). They were written after the components, so they are verification tests, not TDD.
- `npm test` now runs `test:unit` (the 147 `node --test` logic tests) and then `test:components`.
- `src/index.css` keeps test files out of Tailwind's class scan, so the build output is unchanged.

**Repository**

- `.github/workflows/ci.yml`: install, lint (`--deny-warnings`), Prisma validation, tests and build, for both apps on Node 22 and 24, on every push and pull request. It uses only existing package scripts and needs no secrets.
- `LICENSE`: the Apache License 2.0, unmodified, as chosen by the author.
- `screenshots/11-for-you.png` and `12-for-you-matches.png`: the Gather Match page, captured from the running app.

**Documentation**

- `README.md`: status and test counts, setup from a fresh clone (real clone URL, environment-variable table, migrations, safe admin creation), lint and component-test commands, CI, every endpoint in the API table, screenshots 11–12, licence, and My AI Usage for Prompts 12–16. The author's three placeholders are kept.
- `prompts/README.md`: a "Not yet exported" section with exact steps for exporting the rest of the main session.
- `docs/test-report.md`: new final run and a Phase 16 record. `testing-strategy.md`, `tdd-evidence.md`, `submission-checklist.md`, `architecture.md`, `gather-match.md`, `api-documentation.md`, `backend/README.md`, `frontend/README.md`: updated to match. `final-quality-audit.md`, `ui-ux-audit.md`: a note that their figures are historical.
- This report.

### New files (14)

| File | Purpose |
| --- | --- |
| `.github/workflows/ci.yml` | CI workflow |
| `LICENSE` | Apache License 2.0 |
| `backend/.oxlintrc.json` | Backend lint configuration |
| `backend/src/utils/shutdown.js` | Graceful shutdown with a time limit |
| `backend/tests/env.test.js` | Example `JWT_SECRET` refused (2 tests) |
| `backend/tests/errorHandler.test.js` | Database-error fallbacks (10 tests) |
| `backend/tests/shutdown.test.js` | Graceful shutdown (6 tests) |
| `frontend/vitest.config.js` | Component test configuration |
| `frontend/vitest.setup.js` | Component test setup (clean-up, `<dialog>` and `ResizeObserver` stand-ins) |
| `frontend/src/pages/EventDetailsPage.test.jsx` | Booking flow (6 tests) |
| `frontend/src/components/match/PreferencesForm.test.jsx` | Preferences form (9 tests) |
| `frontend/src/components/routing/routeGuards.test.jsx` | Route guards (12 tests) |
| `screenshots/11-for-you.png` | Gather Match page, preferences |
| `screenshots/12-for-you-matches.png` | Gather Match page, Best Matches |

### Modified files (29)

| Area | Files |
| --- | --- |
| Backend code | `src/config/env.js`, `src/middleware/errorHandler.js`, `src/server.js`, `src/utils/gatherMatch.js`, `src/utils/prismaErrors.js`, `prisma/create-admin.js` |
| Backend tests | `tests/createAdmin.test.js` (+1), `tests/gatherMatch.test.js` (+4) |
| Backend packages | `package.json` (`lint` script, `oxlint`), `package-lock.json` |
| Frontend code | `src/utils/gatherMatch.js` (`hasPreferences` removed), `src/index.css` (`@source not`) |
| Frontend tests | `src/utils/gatherMatch.test.js` (−1) |
| Frontend packages | `package.json` (test scripts; `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/dom`), `package-lock.json` |
| Documentation | `README.md`, `backend/README.md`, `frontend/README.md`, `prompts/README.md`, `docs/api-documentation.md`, `docs/architecture.md`, `docs/final-quality-audit.md`, `docs/gather-match.md`, `docs/submission-checklist.md`, `docs/tdd-evidence.md`, `docs/test-report.md`, `docs/testing-strategy.md`, `docs/ui-ux-audit.md`, `docs/project-file-report.md` |

### Checks run after Prompt 16

Every result below comes from a command run on 2026-12-12 on macOS with Node 25.2.1 and npm 11.6.2, unless a row says otherwise. Full outputs are in [test-report.md](test-report.md#phase-16-final-improvements).

| Check | At the inspection (`8cff377`) | After Prompt 16 (working tree) |
| --- | --- | --- |
| Backend tests | 262 passed, 15 files | **285 passed**, 18 files, 0 failed, 0 skipped, nothing on stderr |
| Backend coverage (statements / branches / functions / lines) | 96.19 / 93.67 / 96.24 / 96.44 % | **96.91 / 94.25 / 97.84 / 97.19 %** |
| Backend lint | No linter | **0 findings** (`--deny-warnings`) |
| Frontend logic tests | 148 passed | **147 passed** (one removed with `hasPreferences`) |
| Frontend component tests | None | **27 passed** |
| Frontend lint | 0 findings | **0 findings** (`--deny-warnings`, 139 files) |
| Frontend build | JS 485.81 kB, CSS 49.92 kB | **JS 486.15 kB (151.19 kB gzip), CSS 49.92 kB (9.64 kB gzip)**, byte-identical to a build of `0da04e4` |
| Prisma | Valid; 3 migrations up to date | **Valid; 3 migrations up to date; schema and migrations match** |
| `npm audit` | 0 and 0 | **0 and 0** |

Other checks:

- **Red runs first.** Before the backend code changed, the new tests failed against it:
  - Gather Match configuration: 4 failed.
  - Database errors: 7 failed. The other 3 guard existing behaviour and passed.
  - Shutdown: the module did not exist.
  - Example secrets: 2 failed.

  All passed after the code was written.
- **Mutation check of the component tests.** Seven deliberate breaks were tried: each guard, the quantity sent, the reload after a refused booking, sending an invalid form and dropping the API's field errors. A test failed every time. Each break was reverted, and `git status` confirmed no source change was left.
- **Real-server shutdown.** On a spare port, a clean `SIGTERM` exited 0 in 5 ms. With a stalled connection, the server exited 1 after 10,014 ms with the time-limit message.
- **CI steps from a fresh copy.** The 260 files in the working tree were copied to a scratch folder, and every CI step was run there on Node 24.12.0 and Node 25.2.1. All 16 steps exited 0. The only warning was the known deprecation of `prebuild-install` (a dependency of a dependency). Node 22 and GitHub's runners were not tried locally; that happens on the first push.
- **Setup from the README, on a new database.**
  - The placeholder `JWT_SECRET` was refused.
  - `db:deploy` applied 3 migrations.
  - The placeholder admin password was refused; a random one created the admin.
  - The demo seed added 19 events.
  - Health answered 200; the admin login returned 200 with role ADMIN; `SIGTERM` exited 0.
- **Screenshots.** A throwaway account (random password, never printed) was used and then deleted. The development database was checked before and after: 2 users, 19 events, 1 booking, 0 saved preferences, 7,029 available seats.
- **Git status.** On `main`, level with `origin/main` at `0da04e4`. 29 files modified and 14 new; the ignored `.env` files, `dev.db`, `dist/` and `coverage/` are not listed. No commit was made.
- **Secrets.** No `.env` value was printed or written to any file. The CI workflow uses no secrets.

### Remaining incomplete tasks

| Item | Status |
| --- | --- |
| AI conversation history | The main export stops part-way through Prompt 12. The rest of Prompt 12 and Prompts 13–16 are in the same session and are not exported yet |
| My AI Usage in the README | Three parts only the author can write: other AI tools used, what the author personally reviewed, what the author learned |
| Prompt 16 changes | Not committed or pushed |
| CI on GitHub | Not run yet; it starts with the next push |
| `create-admin.js` needs `JWT_SECRET` | Not changed (observation 5). The setup steps already create `.env` first |
| Formatter, deployment, end-to-end browser tests | Not added; stated as limitations |
| `light` badge tone | Unused style option, kept |

### Manual actions required from the author

1. **Review the changes** and decide whether to commit them (Claude will not commit or push without your approval).
2. **Export the main Claude Code session** after Prompt 16 ends. Redact it the same way as before and add it to `prompts/` as a new file next to the existing export, which stays unchanged. The steps are in [prompts/README.md](../prompts/README.md#not-yet-exported).
3. **Write the three ✍️ parts of "My AI Usage"** in the README.
4. **Push**, then open the repository's Actions tab and check that the first CI run passes on Node 22 and 24.
5. Optionally, change the copyright line in the README's License section if it should name someone else.

## 17. Prompt 20: motion and smooth scrolling

The inventory above describes the project as inspected and after Prompt 16; it is not rewritten here. Prompt 20 added smooth scrolling and restrained animation to the frontend, with no new dependency and no backend change. Design: [architecture.md](architecture.md#motion-and-scrolling). Tests and checks: [test-report.md](test-report.md#phase-20-motion-and-smooth-scrolling).

**New files (9):** `frontend/src/utils/motion.js` and `motion.test.js` (timing helpers and scroll rules, 18 tests); `hooks/useReveal.js` (shared `IntersectionObserver` for scroll reveals); `hooks/useCountUp.js` (admin figures); `components/ui/Reveal.jsx` and `Reveal.test.jsx` (5 tests); `components/ui/Dialog.test.jsx` (4 tests); `components/layout/PageTransition.jsx` (page fade); `components/layout/ScrollManager.test.jsx` (9 tests).

**Renamed (1):** `components/layout/ScrollToTop.jsx` is now `ScrollManager.jsx`. Besides opening a new page at the top, it restores the position on Back and Forward and scrolls to `#section` links. Where the inventory above says `ScrollToTop`, read `ScrollManager`.

**Modified (37 source files):** `index.css` (motion tokens, keyframes, smooth scrolling, dialog and reveal rules), `App.jsx`, the three layouts, the Home, Explore, Event details, For You and admin overview pages, and the components that animate: `Dialog`, `Button`, `FilterChip`, `Skeleton`, `EmptyState`, `FieldMessage`, `Alert`, `fieldUtils.js`, `ScrollRail`, `EventCard`, `EventGrid`, `EventImage`, `CategoryTiles`, `CityTiles`, `FeaturedCarousel`, `QuantitySelector`, `BookingPanel`, `MobileBookingBar`, `BookingConfirmationDialog`, `BookingCard`, `BookingStatusBadge`, `StatCard`, `EventsTable`, `Navbar`, `ProfileMenu`, `CityPicker` and `ToastProvider`. No route, API call, business rule or data model changed.

**Tests after Prompt 20:** backend 297 in 20 files (unchanged); frontend 165 logic tests in 13 files and 45 component tests in 6 files, all passing on 2026-12-12.
