# Gather: Event Ticket Booking System

Gather is a full-stack event ticket booking system built for the **Incubyte TDD Kata assessment**. Visitors browse and search upcoming events. Signed-in customers book tickets and cancel their bookings. Administrators create, edit and delete events and manage seat capacity. Seat counts stay correct even when many people book at the same moment. **Gather Match** ranks upcoming events for each signed-in user from the interests, city and budget they choose, and explains every recommendation.

![Gather homepage](screenshots/01-home.png)

> **Status (verified locally on 2026-12-11):**
> - The REST API, SQLite database and React frontend are implemented and connected.
> - **Backend:** 262/262 tests pass (Vitest + Supertest), 96.19 % statement coverage.
> - **Frontend:** 148/148 logic tests pass; lint and production build succeed.
> - There is **no payment step**: a booking is confirmed as soon as the seats are reserved.
> - The project runs locally and has not been deployed. Details: [docs/test-report.md](docs/test-report.md).

## Contents

- [Objectives](#objectives)
- [Features](#features)
- [Gather Match](#gather-match)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Database design](#database-design)
- [Installation and setup](#installation-and-setup)
- [API documentation](#api-documentation)
- [Screenshots](#screenshots)
- [Project structure](#project-structure)
- [Testing](#testing)
- [Known limitations](#known-limitations)
- [Documentation](#documentation)
- [My AI Usage](#my-ai-usage)

## Objectives

1. Provide the required REST API: registration and login with JWT, event management for admins, event search, ticket booking and cancellation.
2. Keep seat availability correct at all times: no overselling under concurrent requests, and seats restored exactly once on cancellation.
3. Build every backend rule test-first (Red → Green → Refactor), with the tests running against a real database.
4. Provide a responsive web frontend that uses only the real API.
5. Document the system honestly, including what is not built.

## Features

| Feature | Status | Notes |
| --- | --- | --- |
| User registration and login | ✅ Done, tested | Validation, bcrypt hashing, the same error for an unknown email and a wrong password. Public sign-up always creates a `USER` |
| JWT authentication | ✅ Done, tested | HS256 JWT in an HttpOnly, SameSite=Lax cookie (Secure in production). `Authorization: Bearer` is also accepted for API clients. Origin check against cross-site request forgery |
| Roles and admin authorisation | ✅ Done, tested | `USER` and `ADMIN`. The role is re-read from the database on every request. The first admin is created with `npm run db:create-admin` |
| Event discovery | ✅ Done | Homepage with a featured carousel, categories, popular events, upcoming events and cities |
| Event search and filtering | ✅ Done, tested | Text, category, city, date range and price range (`GET /api/events/search`). The Explore page adds sorting and Load more |
| Event details | ✅ Done | Date, venue, address, organizer, description, price, live seat availability |
| **Gather Match** (personalised discovery) | ✅ Done, tested | Optional interests, preferred city and budget. A rule-based engine ranks upcoming events with seats left and explains each match. `/for-you` page, profile settings, skippable onboarding. See [Gather Match](#gather-match) |
| Ticket booking | ✅ Done, tested | 1–10 tickets, upcoming events only, never more than the seats left. One transaction with a conditional seat decrement |
| Booking cancellation | ✅ Done, tested | Own `CONFIRMED` bookings of events that have not started. Seats restored exactly once; the booking is kept as `CANCELLED` |
| Seat availability management | ✅ Done, tested | Admins add seats (up to 100,000 in total). Seat counts change only through bookings, cancellations and add-seats |
| My bookings | ✅ Done | Status filters with counts, sorting, booking details, cancel with confirmation |
| Admin dashboard | ✅ Done | Overview figures, a Manage events table with search, filters, sorting and paging |
| Event creation, editing and deletion | ✅ Done, tested | Field validation that mirrors the API. Unique event codes (case-insensitive). Events with bookings cannot be deleted |
| Responsive frontend | ✅ Done, checked by hand | Checked at 1920, 1440, 1024, 768, 390 and 360 px, keyboard and contrast included ([docs/ui-ux-audit.md](docs/ui-ux-audit.md)) |
| Payments | ❌ Not built | Bookings are free reservations; the UI says so |
| Admin list of all bookings | ❌ Not built | There is no admin bookings endpoint, so the overview shows tickets booked (from seat counts) but not the number of bookings |
| Login rate limiting, password reset, email verification | ❌ Not built | See [Known limitations](#known-limitations) |

## Gather Match

Gather Match is personalised event discovery at `/for-you` ("Events that match your vibe."). It is a **transparent, rule-based recommendation engine**: it uses no machine learning, no generative AI and no external service. Every point in a score comes from a stored event field compared with the preferences the user saved, so the same inputs always give the same ranking.

- **Preferences are optional.** A user can choose interests (Gather's seven event categories), a preferred city (picked from a list; location access is never requested), a minimum and/or maximum budget, and "Only show events within my budget". New users are offered the form after registering and can skip it. Preferences can be changed or reset on `/for-you` or the Profile page.
- **Only real, bookable events.** Past events and sold-out events are never recommended. Nothing is invented: there are no ratings, popularity or engagement figures.
- **Score out of 100:**

  | Signal | Points | When |
  | --- | --- | --- |
  | Interest | 40 | The event's category is one of the user's interests |
  | City | 25 | The event is in the preferred city |
  | Budget | 20 | The price is inside the user's budget (bounds inclusive) |
  | Upcoming | 10 / 6 / 3 | The event starts within 7 / 14 / 30 days |
  | Availability | 5 | The event has seats left (always true for a recommendation) |

  Events matching none of the user's preferences are left out. Ties are broken by date, then name. The weights live in one validated config file (`backend/src/config/gatherMatch.js`).
- **Every recommendation says why**, for example "Matches your interest in Music." and "Fits your budget." The score is shown as "71/100 match". The page explains how it is calculated and says it is a simple, rule-based score, **not** a prediction of how much the user will enjoy an event.
- **Sections:** Best Matches, Based on Your Interests, Within Your Budget, Happening in Your City. An event appears in only one section, and a section with nothing to show says so.
- **API:** `GET`, `PUT` and `DELETE /api/users/me/preferences` and `GET /api/events/recommendations`. All require sign-in and only ever use the signed-in user's own preferences.

Full design, formula, worked example, privacy notes and limitations: [docs/gather-match.md](docs/gather-match.md).

## Technology stack

Only what the project actually uses (from the `package.json` files):

| Area | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite 8, React Router 8, Axios, Tailwind CSS 4 (`@tailwindcss/vite`), Lucide React icons. JavaScript (ES modules) |
| **Backend** | Node.js (22.12 or newer), Express 5, Zod 4 for validation, `cors`. JavaScript (ES modules) |
| **Database** | SQLite, a file database, through Prisma ORM 7 with the `@prisma/adapter-better-sqlite3` driver adapter, plus Prisma Migrate |
| **Authentication** | `jsonwebtoken` (HS256 JWT), `bcrypt` password hashing, HttpOnly session cookie |
| **Testing** | Vitest 4, Supertest 7, `@vitest/coverage-v8` (backend); Node's built-in `node:test` runner (frontend) |
| **Development tools** | npm, Oxlint (frontend lint), Prisma CLI and Prisma Studio, `node --watch`, Git |

## Architecture

```mermaid
flowchart LR
    B["Browser<br/>React SPA (Vite)"] -- "JSON over HTTP<br/>HttpOnly session cookie" --> API
    subgraph API["Express API /api"]
        direction TB
        RT["Routes"] --> MW["Middleware<br/>authenticate · authorize · validate (Zod) · origin check"]
        MW --> CT["Controllers<br/>(HTTP only)"]
        CT --> SV["Services<br/>(business rules, transactions)"]
    end
    SV -- "Prisma Client" --> DB[("SQLite<br/>dev.db")]
```

- **Frontend.**
  - Pages (`src/pages`) use feature components and load data only through `src/services` (one Axios instance with `withCredentials`).
  - Auth, city and toast state live in React contexts.
  - Route guards (`ProtectedRoute`, `AdminRoute`) only decide what to show. The API enforces every rule.
  - Business logic, such as filters and form models, lives in pure modules with unit tests.
- **Backend.**
  - **Routes** map URLs to middleware and controllers.
  - **Middleware** authenticates (it verifies the JWT, then loads the user from the database), authorises by role, validates input with Zod, and checks the request origin for cookie requests that change data.
  - **Controllers** are a thin HTTP layer: they read the validated input, call one service and choose the status code.
  - **Services** hold the business rules and all database access, including transactions and conditional updates. They throw `ApiError`, and one central error handler turns errors into JSON responses.
- **Authentication flow.**
  1. Register or log in.
  2. The API sets a `gather_session` HttpOnly cookie holding a JWT whose only claim is the user ID.
  3. The browser sends the cookie automatically.
  4. On every protected request the API verifies the JWT and re-reads the user and role from the database.
- **Booking workflow.** One transaction:
  1. Load the event. It must exist (404) and not have started (400).
  2. `UPDATE … SET availableSeats = availableSeats − q WHERE availableSeats ≥ q`. If no row is updated → 409, so seats can never go negative.
  3. Insert the booking with the price copied onto it.

  Cancellation is also one transaction:
  1. Look the booking up scoped to the owner, so another user's booking answers 404.
  2. Change `CONFIRMED` to `CANCELLED` with a conditional update.
  3. Add the seats back. A failure rolls everything back.

Full details, with sequence diagrams: [docs/architecture.md](docs/architecture.md).

## Database design

```mermaid
erDiagram
    USER ||--o{ BOOKING : places
    USER ||--o| USER_PREFERENCE : "may save"
    EVENT ||--o{ BOOKING : "is booked through"
    USER {
        string id PK
        string name
        string email UK
        string passwordHash
        enum role "USER | ADMIN"
    }
    EVENT {
        string id PK
        string code UK
        string name
        string category
        string city
        datetime date
        int priceInPaise
        int totalSeats
        int availableSeats
        boolean isFeatured
    }
    BOOKING {
        string id PK
        string userId FK
        string eventId FK
        int quantity
        int unitPriceInPaise
        int totalPriceInPaise
        enum status "CONFIRMED | CANCELLED"
        datetime cancelledAt
    }
    USER_PREFERENCE {
        string id PK
        string userId FK, UK "one profile per user"
        json interests "event categories"
        string preferredCity
        int minBudgetInPaise
        int maxBudgetInPaise
        boolean onlyWithinBudget
    }
```

| Rule | How it is enforced |
| --- | --- |
| Unique email and unique event code | Unique indexes. Codes are upper-cased on input, so the check ignores case |
| Booking status | `CONFIRMED` on creation. Cancelling sets `CANCELLED` and `cancelledAt`; bookings are never deleted |
| Seat availability | `0 ≤ availableSeats ≤ totalSeats`. Bookings decrement with a conditional update, cancellations increment exactly once, and add-seats raises both counts together. A normal event update cannot change seat counts |
| Price history | Each booking stores `unitPriceInPaise` and `totalPriceInPaise`, so later price changes never alter past bookings |
| No orphaned history | Foreign keys use `ON DELETE RESTRICT`: users and events with bookings cannot be deleted |
| Gather Match preferences | At most one row per user (unique `userId`). The row is optional and is deleted with its user (`ON DELETE CASCADE`); resetting preferences deletes it |
| Money | Integer paise (₹1 = 100 paise), so there are no floating-point errors |

Every field, index and migration is described in [docs/database-design.md](docs/database-design.md).

## Installation and setup

**Prerequisites:**
- Node.js **22.12 or newer**. The project was developed and verified on Node.js 25.2.1 with npm 11.6.2.
- npm.
- No database server: SQLite stores the data in a file in `backend/prisma/`.

Run the backend and the frontend in two terminals.

**1. Clone the repository**

```bash
git clone <repository-url> event-ticket-booking-system
cd event-ticket-booking-system
```

**2. Install backend dependencies** (this also generates the Prisma client)

```bash
cd backend
npm install
```

**3. Configure backend environment variables.** Copy the template and set `JWT_SECRET` to a random value of at least 32 characters. The API refuses to start without one.

```bash
cp .env.example .env
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

See [`backend/.env.example`](backend/.env.example) for every variable: `PORT`, `DATABASE_URL`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`, `COOKIE_SAME_SITE`, and the `ADMIN_*` values. Never commit `.env`; it is git-ignored.

**4 and 5. Set up the database and run the migrations.** This creates `prisma/dev.db` and applies both committed migrations:

```bash
npm run db:deploy
npm run db:status        # optional: "Database schema is up to date!"
```

**6. Create an admin account.** Set `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` (8–72 characters) in `backend/.env`, then run:

```bash
npm run db:create-admin
```

If the email already exists, that account is promoted to `ADMIN` and its password is not changed.

*Optional:* `npm run db:seed:demo` adds 19 fictional events whose codes start with `DEMO-`, with dates relative to today, so the interface has something to show. It never runs automatically, and the tests never use it.

**7. Start the backend.** The API runs on http://localhost:4000. Check http://localhost:4000/api/health.

```bash
npm run dev              # or: npm start
```

**8. Install frontend dependencies** (in a second terminal)

```bash
cd frontend
npm install
```

**9. Configure frontend environment variables**

```bash
cp .env.example .env
```

[`frontend/.env.example`](frontend/.env.example) sets `VITE_API_URL=http://localhost:4000/api`. `VITE_SITE_URL` is optional locally and should be set in production. Everything in this file reaches the browser, so never put secrets in it.

**10. Start the frontend.** Open http://localhost:5173.

```bash
npm run dev
```

**11. Run the backend tests.** They use a separate `prisma/test.db`, created and deleted by the test run, so your development data is never touched.

```bash
cd backend
npm test
npm run test:coverage    # optional, with a coverage report
```

**12. Run the frontend tests and lint**

```bash
cd frontend
npm test
npm run lint
```

**13. Create a production build** of the frontend, in `frontend/dist/`:

```bash
cd frontend
npm run build
npm run preview          # optional: serve the build locally
```

The backend has no build step (it is plain Node.js). Start it with `npm start`, with `NODE_ENV=production` and `CLIENT_URL` set to the frontend's address.

## API documentation

Base URL: `http://localhost:4000/api`.

- Every response is `{ success, message, data }`, or `{ success: false, message, errors? }` on failure.
- Money is in paise.
- **Auth** means a valid session cookie or `Authorization: Bearer <jwt>`. Without it the API answers 401.
- A cookie request that changes data must come from `CLIENT_URL`, or it gets 403 `Request origin not allowed`.

| Method | Endpoint | Auth | Role | Request body | Success | Important errors |
| --- | --- | --- | --- | --- | --- | --- |
| POST | `/api/auth/register` | No | — | `{ name, email, password }` (`role` is ignored) | 201 `{ user, token }` + session cookie | 400 validation; 409 `An account with this email already exists` |
| POST | `/api/auth/login` | No | — | `{ email, password }` | 200 `{ user, token }` + session cookie | 400 validation; 401 `Invalid email or password` |
| POST | `/api/events` | Yes | ADMIN | `{ code, name, description, category, organizer, venue, address, city, date, priceInPaise, totalSeats, imageUrl?, isFeatured? }` | 201 event (`availableSeats = totalSeats`) | 400 validation (including a past date); 403 not admin; 409 `An event with this code already exists` |
| GET | `/api/events` | No | — | Query `includePast=true` (optional) | 200 upcoming events, soonest first | 400 invalid query |
| GET | `/api/events/search` | No | — | Query `q`, `category`, `city`, `from`, `to`, `minPriceInPaise`, `maxPriceInPaise` (all optional) | 200 matching upcoming events | 400 unknown category, `from` after `to`, min above max |
| PUT | `/api/events/:id` | Yes | ADMIN | Any event field except the seat counts (at least one) | 200 updated event | 400; 403; 404 `Event not found`; 409 code taken |
| DELETE | `/api/events/:id` | Yes | ADMIN | — | 200 `Event deleted` | 403; 404; 409 `This event has bookings and cannot be deleted` |
| POST | `/api/events/:id/book` | Yes | Any signed-in user | `{ quantity }`, a whole number 1–10 | 201 `CONFIRMED` booking with totals and event | 400 invalid quantity or `Bookings are closed for past events`; 401; 404; 409 `Only N seats are available` / `This event is sold out` |
| POST | `/api/events/:id/add-seats` | Yes | ADMIN | `{ seats }`, a whole number ≥ 1 | 200 event with both counts raised | 400 (including over 100,000 in total); 403; 404 |
| GET | `/api/bookings/me` | Yes | Any signed-in user | — | 200 the user's own bookings, newest first | 401 |
| POST | `/api/bookings/:id/cancel` | Yes | Owner of the booking | — | 200 `CANCELLED` booking; seats restored | 400 `Bookings for past events cannot be cancelled`; 404 `Booking not found` (also for someone else's booking); 409 `This booking is already cancelled` |
| GET | `/api/users/me/preferences` | Yes | Any signed-in user | — | 200 the user's Gather Match preferences (`saved: false` and empty values if none) | 401 |
| PUT | `/api/users/me/preferences` | Yes | Any signed-in user | `{ interests?, preferredCity?, minBudgetInPaise?, maxBudgetInPaise?, onlyWithinBudget? }` | 200 saved preferences | 400 unknown interest, minimum above maximum, strict mode without a budget; 401; 403 origin |
| DELETE | `/api/users/me/preferences` | Yes | Any signed-in user | — | 200 `Preferences reset` | 401; 403 origin |
| GET | `/api/events/recommendations` | Yes | Any signed-in user | — | 200 `{ personalized, preferences, scoring, recommendations, sections }` | 401 |

Also available:
- `POST /api/auth/logout`
- `GET /api/auth/me`
- `GET /api/events/cities`
- `GET /api/events/:id`
- `GET /api/health`
- `GET /api/sitemap.xml`

Every endpoint, with real request and response examples: [docs/api-documentation.md](docs/api-documentation.md).

## Screenshots

Captured on 2026-12-11 from the running application with headless Google Chrome, at 1440 × 900 (desktop) and 390 × 844 (mobile). The events are the opt-in demo data (`npm run db:seed:demo`). The signed-in screenshots use a throwaway account that was registered through the API, made 3 real bookings (one then cancelled) and was promoted to admin. The account and its bookings were deleted afterwards.

| | |
| --- | --- |
| **Homepage**<br/>![Homepage](screenshots/01-home.png) | **Explore events**<br/>![Explore events](screenshots/02-explore-events.png) |
| **Event details**<br/>![Event details](screenshots/03-event-details.png) | **Log in**<br/>![Log in](screenshots/04-login.png) |
| **Create an account**<br/>![Registration](screenshots/05-register.png) | **My bookings**<br/>![My bookings](screenshots/06-my-bookings.png) |
| **Admin dashboard**<br/>![Admin dashboard](screenshots/07-admin-dashboard.png) | **Event management**<br/>![Manage events](screenshots/08-admin-manage-events.png) |
| **Mobile homepage**<br/><img src="screenshots/09-home-mobile.png" alt="Mobile homepage" width="300"> | **Mobile event details with the booking bar**<br/><img src="screenshots/10-event-details-mobile.png" alt="Mobile event details" width="300"> |

## Project structure

```
event-ticket-booking-system/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma          User, Event, Booking, UserPreference models
│   │   ├── migrations/            3 committed SQL migrations
│   │   ├── create-admin.js        npm run db:create-admin
│   │   └── seed-demo.js           npm run db:seed:demo (opt-in)
│   ├── src/
│   │   ├── config/                environment validation, Prisma client, Gather Match scoring
│   │   ├── routes/                auth, events, bookings, users, health, sitemap
│   │   ├── middleware/            authenticate, authorize, validate, origin check, errors
│   │   ├── validators/            Zod schemas
│   │   ├── controllers/           thin HTTP layer
│   │   ├── services/              business rules, transactions
│   │   ├── utils/                 ApiError, JWT, session cookie, Prisma errors, sitemap, Gather Match engine
│   │   ├── app.js                 Express app (used by the tests)
│   │   └── server.js              starts the HTTP server
│   ├── tests/                     15 Vitest + Supertest files, setup, helpers
│   ├── .env.example
│   ├── package.json
│   ├── prisma.config.js
│   └── vitest.config.js
├── frontend/
│   ├── src/
│   │   ├── pages/                 Home, Explore, Event details, For You, Login, Register, My bookings, Profile, info pages, 404
│   │   │   └── admin/             Overview, Manage events, Create event, Edit event
│   │   ├── components/            admin, bookings, events, explore, layout, match, routing, search, ui
│   │   ├── layouts/               Main, Auth, Admin
│   │   ├── context/               Auth, City, Toast providers
│   │   ├── hooks/                 useAsync, usePageMeta, useAuth, …
│   │   ├── services/              Axios instance and API modules
│   │   ├── utils/                 pure logic (+ *.test.js)
│   │   ├── App.jsx                routes (admin pages lazy-loaded)
│   │   └── index.css              Tailwind theme tokens
│   ├── index.html
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js             also generates robots.txt
├── docs/                          architecture, API, database, Gather Match, testing, TDD, UI/UX audit, submission checklist
├── prompts/                       AI conversation history
├── screenshots/                   real screenshots of the running app
├── .gitignore
└── README.md
```

## Testing

| Suite | Framework | Command | Result (2026-12-11) |
| --- | --- | --- | --- |
| Backend API and engine | Vitest 4 + Supertest, real SQLite test database | `cd backend && npm test` | **262 passed, 0 failed, 0 skipped**, 15 files |
| Backend coverage | `@vitest/coverage-v8` | `cd backend && npm run test:coverage` | Statements 96.19 %, branches 93.67 %, functions 96.24 %, lines 96.44 % |
| Frontend logic (unit) | `node:test` | `cd frontend && npm test` | **148 passed, 0 failed, 0 skipped**, 12 files |
| Frontend lint and build | Oxlint, Vite | `npm run lint`, `npm run build` | Both exit 0 |

- **Integration tests** send real HTTP requests to the Express app in-process and check both the response and what was stored in the database. `test.db` is rebuilt from the migrations for each run and emptied before every test. A guard stops the run if any other database is configured.
- **Unit tests** cover the frontend's pure logic: filters, sorting, form models, redirects, page metadata. Pages were checked by hand in a browser against the running API; there are no automated UI tests.
- **Key business rules covered:**
  - duplicate event codes
  - invalid ticket quantities
  - insufficient seats
  - booking past events
  - concurrent bookings for the last seats
  - customers calling admin endpoints
  - booking ownership
  - cancellation after the event starts
  - duplicate and concurrent cancellations
  - exact seat restoration
  - transaction rollback
  - persistence across processes
  - Gather Match: preference validation and ownership, every scoring signal, ranking order, past and sold-out events excluded, no repeats across sections

  Each rule is matched to its test names in [docs/test-report.md](docs/test-report.md#key-business-rules-and-the-tests-that-cover-them).
- **TDD workflow.** For each backend rule:
  1. Write a failing Supertest test and run it: **red**.
  2. Implement until the whole suite passes: **green**.
  3. Refactor with the suite green.

  The red runs are recorded in [docs/test-report.md](docs/test-report.md#red-green-history) and in the AI conversation history. The commits group tests and code by phase, so the git history alone does not show the red state. [docs/tdd-evidence.md](docs/tdd-evidence.md) explains this honestly, including where TDD was not strict.

More: [docs/testing-strategy.md](docs/testing-strategy.md).

## Known limitations

- **No payments.** Bookings are confirmed immediately and nothing is charged.
- **One ticket type per event** with a single price.
- **No login rate limiting.** Repeated failed logins are not throttled. A production deployment should add rate limiting or lockout in front of `POST /api/auth/login`. A separate AI session wrote rate limiting on its own branch, `claude/auth-rate-limit`, but that work is uncommitted and not merged, so it is not part of this submission ([prompts/README.md](prompts/README.md#the-rate-limiting-side-session)).
- **Stateless logout.** Logging out clears the cookie, but tokens are not revoked on the server. A token copied before logout keeps working until it expires (1 day by default).
- **Tokens in response bodies.** Register and login also return the JWT in the JSON body, for API clients. The web app ignores it and relies on the cookie.
- **No password reset or email verification** (there is no email service).
- **No admin view of bookings.** There is no admin bookings endpoint.
- **No server-side paging or sorting.** Search returns every matching upcoming event, and the Explore page sorts and pages in the browser. A large catalogue would need `limit`/`offset`.
- **SQLite only.** Concurrency safety comes from conditional updates and SQLite's serialised writes, and it is tested under that model only.
- **Client-side rendering only.** Search engines that run JavaScript see per-page metadata. Link-preview bots see only the defaults ([docs/ui-ux-audit.md](docs/ui-ux-audit.md#limits-of-client-side-rendering)).
- **Gather Match is rule-based and limited to existing event data.** Five interests suggested in the brief (such as Photography or Travel) are not offered because no event category matches them, and there is no "event type" preference because events have no type field. City matching is exact, so "Bangalore" does not match "Bengaluru". Rankings do not learn from bookings or views. Details: [docs/gather-match.md](docs/gather-match.md#known-limitations).
- **Not deployed.** Verified locally only. There is no hosting or CI configuration.

## Documentation

| Document | Contents |
| --- | --- |
| [docs/architecture.md](docs/architecture.md) | Layers, request lifecycle, auth flow and booking workflow, with diagrams |
| [docs/api-documentation.md](docs/api-documentation.md) | Every endpoint, with rules, status codes and real example responses |
| [docs/database-design.md](docs/database-design.md) | ER diagram, tables, constraints, integrity rules, migrations |
| [docs/gather-match.md](docs/gather-match.md) | Gather Match: user journey, preference model, recommendation algorithm, scoring formula, APIs, privacy, tests, limitations |
| [docs/testing-strategy.md](docs/testing-strategy.md) | Test levels, test database isolation, conventions, what is not automated |
| [docs/test-report.md](docs/test-report.md) | Final results, the key-rule test map, and the red-green history of every phase |
| [docs/tdd-evidence.md](docs/tdd-evidence.md) | How TDD was applied, coverage by feature, and what the repository can and cannot prove |
| [docs/ui-ux-audit.md](docs/ui-ux-audit.md) | Responsive, accessibility, SEO and performance review |
| [docs/submission-checklist.md](docs/submission-checklist.md) | Each assessment requirement and how it was verified |
| [docs/final-quality-audit.md](docs/final-quality-audit.md) | Final audit: every check run, every issue found, and what was done about it |
| [backend/README.md](backend/README.md), [frontend/README.md](frontend/README.md) | Per-app details |

## My AI Usage

**AI tools used**

- **Claude Code** (Anthropic), in the Claude desktop app, with the **Claude Opus 5.5** model. I used it for the whole project, from setup to the final documentation.

**How I used AI**

- I worked in phases. For each phase I wrote a detailed prompt with the requirements and the rules Claude had to follow, for example:
  - follow Red-Green-Refactor and write failing tests first;
  - never create fake data or fake test results;
  - never let public registration choose the ADMIN role;
  - never trust a user ID sent by the frontend;
  - never commit secrets;
  - do not add fake features such as payments or reviews.
- The phases were:
  1. Project setup.
  2. The auth, events and bookings APIs.
  3. The frontend.
  4. The homepage and search.
  5. The Explore page.
  6. HttpOnly cookie sessions.
  7. Booking management.
  8. The admin dashboard.
  9. A TDD verification and backend quality audit.
  10. A UI/UX, accessibility, SEO and performance audit.
  11. This final documentation and submission review.
- Claude Code planned each phase, wrote the tests and then the code, ran the test suites, linter and builds, checked the app in a browser against the running API, and wrote the documentation.
- I asked for a commit at the end of each phase. Every commit carries a `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` trailer.

**What was AI-assisted**

- Most of the code, tests, documentation and screenshot capture in this repository were written by Claude Code following my prompts. I do not claim to have written it independently.
- The conversations are in [`prompts/`](prompts/README.md), with every prompt, response, command and test output:
  - the main Claude Code session, from the first prompt to the start of Prompt 12 (it was exported while Prompt 12 was still running, so the rest of that work is not in it yet);
  - a side session that wrote rate limiting, which was not merged.
- The exports are redacted only for test passwords, my email address, account IDs and lines about my other, unrelated local projects. [prompts/README.md](prompts/README.md#redactions) lists and counts every redaction.

> ✍️ **To confirm by me before submission:** whether I used any other AI tool for this project, for example to draft the prompts. My prompts are numbered 02, 04, 05 and 07 to 12, and no prompt 03 or 06 appears in the Claude Code sessions. If another tool was used, name it above and add its conversation to `prompts/`.

**How the generated code was reviewed and validated**

- **Tests first.** Each backend rule was written as a failing test, then implemented, and the whole suite was re-run. Test results were only reported after the tests had actually run.
- **A test-first audit (Prompt 10)** re-checked the backend against the requirements. It found and fixed six bugs, test-first:
  - passwords longer than 72 bytes being accepted, in three places (the API, the admin script and the registration form);
  - `%` and `_` acting as wildcards in search;
  - an event being listed at the moment it started;
  - a 500 error instead of 404 for events deleted mid-request.
- **Browser checks against the running API** were done for every phase, with throwaway accounts that were deleted afterwards.
- **A UI/UX audit (Prompt 11)** measured layout, contrast and touch targets at six screen widths.

> ✍️ **To complete by me before submission:** describe what I personally reviewed: which files or features I read and questioned, what I ran myself, and any decisions where I changed or rejected what the AI proposed.

**Decisions and verification I performed**

- I set the scope and the rules in every prompt, including:
  - the security rules (HttpOnly cookies, no admin self-registration, ownership checked on the server);
  - honesty rules (no fake data, results, screenshots or conversation history).
- I decided when each phase was complete and asked for it to be committed.
- I asked for the TDD audit and the final submission review to check the project against the assessment.

**What I learned**

> ✍️ **To complete by me before submission:** a few sentences in my own words, for example about writing tests before code, conditional updates for concurrency, cookie-based sessions, or working with an AI assistant.
