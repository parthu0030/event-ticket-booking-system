# Gather: Event Ticket Booking System

Gather is a full-stack event ticket booking system built for the **Incubyte TDD Kata assessment**. Visitors browse and search upcoming events. Signed-in customers book tickets and cancel their bookings. Administrators create, edit and delete events and manage seat capacity. Seat counts stay correct even when many people book at the same moment. **Gather Match** ranks upcoming events for each signed-in user from the interests, city and budget they choose, and explains every recommendation.

![Gather homepage](screenshots/01-home.png)

> **Status (verified locally on 2026-12-12):**
> - The REST API, SQLite database and React frontend are implemented and connected.
> - **Backend:** 297/297 tests pass (Vitest + Supertest), 96.81 % statement coverage; lint is clean.
> - **Frontend:** 165/165 logic tests and 45/45 component tests pass; lint and production build succeed.
> - A GitHub Actions workflow runs the same checks on every push and pull request. Its steps were run locally from a fresh copy of the repository on Node.js 24 and 25.
> - There is **no payment step**: a booking is confirmed as soon as the seats are reserved.
> - **Live at https://gather-event-booking.vercel.app** (deployed 2026-12-12 on Vercel, Render and Turso, all free plans). Registration, login, admin event management, booking, concurrent booking, cancellation and Gather Match were all checked on the live site, and the data survived a restart. Details: [docs/test-report.md](docs/test-report.md#phase-18-production-deployment). The motion and smooth-scrolling update was deployed and checked live the same day ([Phase 20](docs/test-report.md#phase-20-motion-and-smooth-scrolling)).

## Contents

- [Live demo](#live-demo)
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
- [License](#license)

## Live demo

| | Address |
| --- | --- |
| **Website** | https://gather-event-booking.vercel.app |
| **API** (through the website) | https://gather-event-booking.vercel.app/api |
| **Health check** | https://gather-event-booking.vercel.app/api/health |

- **Hosting:** the website on Vercel, the API on Render, and the data in a Turso database (hosted SQLite). The website forwards `/api` to the API, so the browser sees one site and the session cookie stays first-party. Setup, operations and recovery: [docs/deployment-guide.md](docs/deployment-guide.md).
- **Events:** the 19 fictional demo events (`npm run db:seed:demo`). Anyone can create a customer account and book tickets; nothing is charged. Admin accounts cannot be created through the website, and no admin login is published.
- **First request may be slow.** The free API instance sleeps after 15 minutes without traffic, and Render warns that waking it "can delay requests by 50 seconds or more"; the website waits up to 60 seconds for it.
- **Deploys:** a push to `main` updates the website, and the API follows once CI has passed.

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
| Motion and smooth scrolling | ✅ Done, tested | Smooth in-page scrolling, a new page opens at the top, Back and Forward restore the earlier position. Restrained entrance, hover, dialog, menu, toast and count-up animations built with CSS and the Web Animations API (no animation library). With the system's "reduce motion" setting, nothing slides, zooms or counts up; only short fades remain. See [Motion and scrolling](docs/architecture.md#motion-and-scrolling) |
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

  Events matching none of the user's preferences are left out. Ties are broken by date, then name. The weights, the upcoming tiers, the section sizes and the result limit live in one config file (`backend/src/config/gatherMatch.js`), which the server validates when it starts.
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
| **Database** | SQLite through Prisma ORM 7, plus Prisma Migrate: a local file (`@prisma/adapter-better-sqlite3`) in development and tests, Turso (hosted SQLite, `@prisma/adapter-libsql`) in production |
| **Authentication** | `jsonwebtoken` (HS256 JWT), `bcrypt` password hashing, HttpOnly session cookie |
| **Testing** | Vitest 4, Supertest 7, `@vitest/coverage-v8` (backend); Node's built-in `node:test` runner for logic, and Vitest 4 with jsdom and React Testing Library for components (frontend) |
| **Development tools** | npm, Oxlint (backend and frontend lint), Prisma CLI and Prisma Studio, `node --watch`, Git, GitHub Actions (CI and a daily keep-alive) |
| **Hosting** | Vercel (website), Render (API, Node.js 24), Turso (database), all on free plans |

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
  - Route guards (`ProtectedRoute`, `AdminRoute`, `GuestRoute`) only decide what to show. The API enforces every rule.
  - Business logic, such as filters and form models, lives in pure modules with unit tests.
- **Backend.**
  - **Routes** map URLs to middleware and controllers.
  - **Middleware** authenticates (it verifies the JWT, then loads the user from the database), authorises by role, validates input with Zod, and checks the request origin for cookie requests that change data.
  - **Controllers** are a thin HTTP layer: they read the validated input, call one service and choose the status code.
  - **Services** hold the business rules and all database access, including transactions and conditional updates. They throw `ApiError`, and one central error handler turns errors into JSON responses. Database errors that no service translated get a safe fallback (409, 404 or 503) and never expose Prisma's own message.
  - **Server.** `server.js` shuts down gracefully on SIGINT or SIGTERM: requests in flight may finish, then the database is disconnected. If that takes more than 10 seconds, the process exits with code 1 instead of hanging.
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

- **In production.** The same code runs on three services: Vercel serves the built React app and forwards `/api/*` to the Express API on Render, which stores data in Turso. Turso runs SQLite, so the schema, migrations and queries are unchanged; only the driver adapter differs, chosen from `DATABASE_URL`. Diagram and details: [docs/deployment-guide.md](docs/deployment-guide.md#architecture).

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
git clone https://github.com/parthu0030/event-ticket-booking-system.git
cd event-ticket-booking-system
```

**2. Install backend dependencies** (this also generates the Prisma client)

```bash
cd backend
npm install
```

**3. Configure backend environment variables.** Copy the template, then replace the `JWT_SECRET` placeholder in `.env` with a random value of at least 32 characters (the second command prints one). The API refuses to start without a secret, with one shorter than 32 characters, or with the placeholder from `.env.example`.

```bash
cp .env.example .env
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

| Variable | Default | Purpose |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development`, `test` or `production`. In production the session cookie is also marked `Secure` |
| `PORT` | `4000` | Port the API listens on |
| `DATABASE_URL` | `file:./prisma/dev.db` | The database: a SQLite file relative to `backend/`, or the `libsql://` address of a Turso database in production |
| `TURSO_AUTH_TOKEN` | none | Access token for a Turso database. Required when `DATABASE_URL` starts with `libsql://`; not used for a SQLite file. Never commit it |
| `JWT_SECRET` | none: **required** | Signs session tokens. Use a long random value, keep it private, and use a different one in each environment |
| `JWT_EXPIRES_IN` | `1d` | How long a session lasts (`1h`, `1d`, `7d`, …) |
| `CLIENT_URL` | `http://localhost:5173` | The frontend's address. CORS allows only this origin, and cookie requests that change data must come from it |
| `COOKIE_SAME_SITE` | `lax` | SameSite policy of the session cookie: `lax`, `strict` or `none`. Use `none` only when the frontend and the API are on different sites; the cookie is then sent over HTTPS only |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | `Gather Admin`, none, none | Read only by `npm run db:create-admin` (step 6) |

The values in `.env.example` are placeholders, not credentials. Never commit `.env`; it is git-ignored.

**4 and 5. Set up the database and run the migrations.** This creates `prisma/dev.db` and applies the three committed migrations:

```bash
npm run db:deploy
npm run db:status        # optional: "Database schema is up to date!"
```

To change the schema during development, edit `prisma/schema.prisma` and run `npm run db:migrate`, which creates and applies a new migration. Never edit a migration that has already been applied.

**6. Create an admin account.** Public registration always creates customer accounts, so the first admin is created from the command line:

1. In `backend/.env`, set `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD` of your own (8–72 characters). The script refuses the example password from `.env.example`.
2. Run the script. It stores only a bcrypt hash of the password and never prints it.

   ```bash
   npm run db:create-admin
   ```

3. Delete the `ADMIN_PASSWORD` line from `backend/.env` afterwards. The script is only needed again to create or promote another admin.

If the email already exists, that account is promoted to `ADMIN` and its password is not changed. The script loads the same configuration as the API, so it also needs the `JWT_SECRET` from step 3.

*Optional:* `npm run db:seed:demo` adds 19 fictional events whose codes start with `DEMO-`, with dates relative to today, so the interface has something to show. Running it again updates the same 19 events instead of adding copies. It never runs automatically, and the tests never use it.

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
npm run lint
```

**12. Run the frontend tests and lint**

```bash
cd frontend
npm test                 # logic tests (node:test), then component tests (Vitest + jsdom)
npm run test:unit        # logic tests only
npm run test:components  # component tests only
npm run lint
```

**13. Create a production build** of the frontend, in `frontend/dist/`:

```bash
cd frontend
npm run build
npm run preview          # optional: serve the build locally
```

The backend has no build step (it is plain Node.js). Start it with `npm start`, with `NODE_ENV=production` and `CLIENT_URL` set to the frontend's address.

**Deployment.** The live site is deployed from this repository: [`frontend/vercel.json`](frontend/vercel.json) for Vercel and [`render.yaml`](render.yaml) for Render, with the database on Turso. How it was set up, the environment variable names, how to apply migrations to Turso, and how to operate and recover it: [docs/deployment-guide.md](docs/deployment-guide.md).

**Continuous integration.** [`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every push and pull request, on Node.js 22 and 24. For the backend it runs `npm ci`, lint, `prisma validate` and the tests; for the frontend, `npm ci`, the tests, lint and the production build. Lint runs with `--deny-warnings` there, so any finding fails the run. No secrets are needed. Render deploys a new commit only after this workflow has passed. A second workflow, [`.github/workflows/keep-alive.yml`](.github/workflows/keep-alive.yml), reads from the live API once a day so the free Turso database is not archived for inactivity.

## API documentation

Base URL: `http://localhost:4000/api` locally, `https://gather-event-booking.vercel.app/api` live.

- Every response is `{ success, message, data }`, or `{ success: false, message, errors? }` on failure.
- Money is in paise.
- **Auth** means a valid session cookie or `Authorization: Bearer <jwt>`. Without it the API answers 401.
- A cookie request that changes data must come from `CLIENT_URL`, or it gets 403 `Request origin not allowed`.
- A database error that no service handled gets a generic answer: 409 for a duplicate or conflicting record or a write conflict, 404 for a record that no longer exists, 503 when the database is busy or cannot be reached. Prisma's own message is never sent.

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
| POST | `/api/auth/logout` | No | — | — | 200 `Logged out`; clears the session cookie | 403 origin (when the cookie is sent from another origin) |
| GET | `/api/auth/me` | Yes | Any signed-in user | — | 200 the current user | 401 |
| GET | `/api/events/cities` | No | — | — | 200 the cities with upcoming events, alphabetically | — |
| GET | `/api/events/:id` | No | — | — | 200 one event (past events included) | 404 `Event not found` |
| GET | `/api/health` | No | — | — | 200 API and database status | 503 `Database is unavailable` |
| GET | `/api/sitemap.xml` | No | — | — | 200 XML sitemap of the public pages and upcoming events | — |

Every endpoint, with real request and response examples: [docs/api-documentation.md](docs/api-documentation.md).

## Screenshots

Captured from the running application with headless Google Chrome, at 1440 × 900 (desktop) and 390 × 844 (mobile). The events are the opt-in demo data (`npm run db:seed:demo`).

- **Screenshots 01–10 (2026-12-11).** The signed-in screenshots use a throwaway account that was registered through the API, made 3 real bookings (one then cancelled) and was promoted to admin. The account and its bookings were deleted afterwards.
- **Screenshots 11–12 (2026-12-12).** A throwaway account, registered through the API from the browser, saved real Gather Match preferences: Music and Comedy, Mumbai, ₹0–₹1,000. The scores and reasons shown are the API's actual output for those preferences. The account and its preferences were deleted afterwards, and the database's row counts were checked to be back to what they were before.
- **Screenshots 13–16 (2026-12-12).** The **live site** at https://gather-event-booking.vercel.app, captured with headless Google Chrome and no sign-in, so only public pages are shown.

| | |
| --- | --- |
| **Homepage**<br/>![Homepage](screenshots/01-home.png) | **Explore events**<br/>![Explore events](screenshots/02-explore-events.png) |
| **Event details**<br/>![Event details](screenshots/03-event-details.png) | **Log in**<br/>![Log in](screenshots/04-login.png) |
| **Create an account**<br/>![Registration](screenshots/05-register.png) | **My bookings**<br/>![My bookings](screenshots/06-my-bookings.png) |
| **Admin dashboard**<br/>![Admin dashboard](screenshots/07-admin-dashboard.png) | **Event management**<br/>![Manage events](screenshots/08-admin-manage-events.png) |
| **Mobile homepage**<br/><img src="screenshots/09-home-mobile.png" alt="Mobile homepage" width="300"> | **Mobile event details with the booking bar**<br/><img src="screenshots/10-event-details-mobile.png" alt="Mobile event details" width="300"> |
| **Gather Match: saved preferences**<br/>![Gather Match page with saved preferences](screenshots/11-for-you.png) | **Gather Match: best matches, with scores and reasons**<br/>![Gather Match best matches](screenshots/12-for-you-matches.png) |
| **Live site: homepage**<br/>![Live homepage](screenshots/13-live-home.png) | **Live site: explore events**<br/>![Live explore events](screenshots/14-live-explore.png) |
| **Live site: event details**<br/>![Live event details](screenshots/15-live-event-details.png) | **Live site: mobile homepage**<br/><img src="screenshots/16-live-home-mobile.png" alt="Live mobile homepage" width="300"> |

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
│   │   ├── config/                environment validation, Prisma client and driver choice (SQLite file or Turso), Gather Match scoring
│   │   ├── routes/                auth, events, bookings, users, health, sitemap
│   │   ├── middleware/            authenticate, authorize, validate, origin check, errors
│   │   ├── validators/            Zod schemas
│   │   ├── controllers/           thin HTTP layer
│   │   ├── services/              business rules, transactions
│   │   ├── utils/                 ApiError, JWT, session cookie, Prisma errors, sitemap, Gather Match engine, shutdown
│   │   ├── app.js                 Express app (used by the tests)
│   │   └── server.js              starts the HTTP server
│   ├── tests/                     20 Vitest files (most with Supertest), setup, helpers
│   ├── .env.example
│   ├── .oxlintrc.json             lint rules
│   ├── package.json
│   ├── prisma.config.js
│   └── vitest.config.js
├── frontend/
│   ├── src/
│   │   ├── pages/                 Home, Explore, Event details (+ test), For You, Login, Register, My bookings, Profile, info pages, 404
│   │   │   └── admin/             Overview, Manage events, Create event, Edit event
│   │   ├── components/            admin, bookings, events, explore, layout, match, routing, search, ui (+ *.test.jsx)
│   │   ├── layouts/               Main, Auth, Admin
│   │   ├── context/               Auth, City, Toast providers
│   │   ├── hooks/                 useAsync, usePageMeta, useAuth, useReveal, useCountUp, …
│   │   ├── services/              Axios instance and API modules
│   │   ├── utils/                 pure logic, including motion and scroll rules (+ *.test.js)
│   │   ├── App.jsx                routes (admin pages lazy-loaded)
│   │   └── index.css              Tailwind theme tokens, motion tokens and keyframes
│   ├── index.html
│   ├── .env.example
│   ├── package.json
│   ├── vercel.json                Vercel: /api forwarding, app routes, security headers
│   ├── vite.config.js             also generates robots.txt
│   ├── vitest.config.js           component tests (jsdom)
│   └── vitest.setup.js            stand-ins for browser APIs jsdom lacks
├── .github/workflows/
│   ├── ci.yml                     GitHub Actions: lint, tests, build
│   └── keep-alive.yml             daily read from the live API
├── docs/                          architecture, API, database, Gather Match, deployment, testing, TDD, audits, file report, submission checklist
├── prompts/                       AI conversation history
├── screenshots/                   real screenshots of the running app
├── .gitignore
├── LICENSE                        Apache License 2.0
├── README.md
└── render.yaml                    Render Blueprint for the API
```

## Testing

| Suite | Framework | Command | Result (2026-12-12) |
| --- | --- | --- | --- |
| Backend API and engine | Vitest 4 + Supertest, real SQLite test database | `cd backend && npm test` | **297 passed, 0 failed, 0 skipped**, 20 files |
| Backend coverage | `@vitest/coverage-v8` | `cd backend && npm run test:coverage` | Statements 96.81 %, branches 94.01 %, functions 97.91 %, lines 97.07 % |
| Frontend logic (unit) | `node:test` | `cd frontend && npm run test:unit` | **165 passed, 0 failed, 0 skipped**, 13 files |
| Frontend components | Vitest 4, jsdom, React Testing Library | `cd frontend && npm run test:components` | **45 passed, 0 failed, 0 skipped**, 6 files |
| Lint | Oxlint | `npm run lint` in `backend/` and in `frontend/` | No findings in either app, also with `--deny-warnings` |
| Frontend build | Vite | `cd frontend && npm run build` | Exit 0 |
| Dependency audit | `npm audit` | in `backend/` and in `frontend/` | 0 vulnerabilities in either app |
| Live site | Browser and `curl`, against the deployed services | [docs/test-report.md](docs/test-report.md#phase-18-production-deployment) | Every planned check passed, including concurrent bookings and data surviving a restart |

`npm test` in `frontend/` runs both frontend suites. The same commands run in CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)).

- **Integration tests** send real HTTP requests to the Express app in-process and check both the response and what was stored in the database. `test.db` is rebuilt from the migrations for each run and emptied before every test. A guard stops the run if any other database is configured.
- **Unit tests** cover the frontend's pure logic: filters, sorting, form models, redirects, page metadata.
- **Component tests** render real components in jsdom with the API services mocked: the booking flow on the event page, managing Gather Match preferences, and the three route guards. They were written after the components, not test-first. Each was checked by breaking the component on purpose (seven separate changes) and seeing a test fail every time. Pages were also checked by hand in a browser against the running API. There are no end-to-end browser tests.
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
  - Gather Match: preference validation and ownership, every scoring signal, ranking order, past and sold-out events excluded, no repeats across sections, configuration validation
  - database errors that no service handled, mapped to safe responses
  - graceful shutdown, with a time limit
  - refusing the example `JWT_SECRET` and admin password from `.env.example`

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
- **No login rate limiting.** Repeated failed logins are not throttled, including on the live site. Rate limiting or lockout in front of `POST /api/auth/login` is the most important addition before real use. A separate AI session wrote rate limiting on its own branch, `claude/auth-rate-limit`, but that work is uncommitted and not merged, so it is not part of this submission ([prompts/README.md](prompts/README.md#the-rate-limiting-side-session)).
- **Stateless logout.** Logging out clears the cookie, but tokens are not revoked on the server. A token copied before logout keeps working until it expires (1 day by default).
- **Tokens in response bodies.** Register and login also return the JWT in the JSON body, for API clients. The web app ignores it and relies on the cookie.
- **No password reset or email verification** (there is no email service).
- **No admin view of bookings.** There is no admin bookings endpoint.
- **No server-side paging or sorting.** Search returns every matching upcoming event, and the Explore page sorts and pages in the browser. A large catalogue would need `limit`/`offset`.
- **SQLite only** (a local file, or Turso in production). Concurrency safety comes from conditional updates and SQLite's serialised writes. It is tested under that model, and on the live site with two simultaneous bookings for the last seats; there has been no load testing.
- **Client-side rendering only.** Search engines that run JavaScript see per-page metadata. Link-preview bots see only the defaults ([docs/ui-ux-audit.md](docs/ui-ux-audit.md#limits-of-client-side-rendering)).
- **Gather Match is rule-based and limited to existing event data.** Five interests suggested in the brief (such as Photography or Travel) are not offered because no event category matches them, and there is no "event type" preference because events have no type field. City matching is exact, so "Bangalore" does not match "Bengaluru". Rankings do not learn from bookings or views. Details: [docs/gather-match.md](docs/gather-match.md#known-limitations).
- **Limited automated UI tests.** Component tests cover booking, preferences, the route guards, dialogs, scroll restoration and scroll reveals. The other pages are checked by hand, and there are no end-to-end browser tests.
- **Motion checked in Chromium only.** Scrolling and animations were checked in Chrome-based browsers (the Claude browser pane and headless Chrome), at phone, tablet and desktop widths. Safari and Firefox were not tested.
- **Free hosting plans.** The API sleeps after 15 minutes without traffic, so the first request afterwards is slow (Render says 50 seconds or more; not measured here, because the one attempt found the instance awake). Turso archives a free database after 10 days of inactivity; the daily keep-alive workflow should prevent that, but Turso does not define what counts as activity, so an archived database may still need `turso group unarchive default`. Free Turso keeps only 24 hours of point-in-time history. Details: [docs/deployment-guide.md](docs/deployment-guide.md#free-plan-limits).
- **Preview deployments use production data.** Vercel builds a preview of every branch, and previews forward `/api` to the same production API. Signed-in changes from a preview should be refused, because its address is not `CLIENT_URL`, but this has not been tried.
- **Schema changes are applied to Turso by hand** with the Turso shell, so Prisma's migration history is not kept there. The deployment guide records which migrations have been applied.

## Documentation

| Document | Contents |
| --- | --- |
| [docs/architecture.md](docs/architecture.md) | Layers, request lifecycle, auth flow and booking workflow, with diagrams |
| [docs/api-documentation.md](docs/api-documentation.md) | Every endpoint, with rules, status codes and real example responses |
| [docs/database-design.md](docs/database-design.md) | ER diagram, tables, constraints, integrity rules, migrations |
| [docs/gather-match.md](docs/gather-match.md) | Gather Match: user journey, preference model, recommendation algorithm, scoring formula, APIs, privacy, tests, limitations |
| [docs/deployment-guide.md](docs/deployment-guide.md) | Live addresses, hosting architecture, environment variables, setup from scratch, migrations on Turso, operations, backups |
| [docs/testing-strategy.md](docs/testing-strategy.md) | Test levels, test database isolation, conventions, what is not automated |
| [docs/test-report.md](docs/test-report.md) | Final results, the key-rule test map, and the red-green history of every phase |
| [docs/tdd-evidence.md](docs/tdd-evidence.md) | How TDD was applied, coverage by feature, and what the repository can and cannot prove |
| [docs/ui-ux-audit.md](docs/ui-ux-audit.md) | Responsive, accessibility, SEO and performance review |
| [docs/submission-checklist.md](docs/submission-checklist.md) | Each assessment requirement and how it was verified |
| [docs/final-quality-audit.md](docs/final-quality-audit.md) | Final audit: every check run, every issue found, and what was done about it |
| [docs/project-file-report.md](docs/project-file-report.md) | Every file in the repository: purpose, status, dependencies and issues, with the follow-up work |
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
  11. The final documentation and submission review (Prompt 12).
  12. A final quality audit (Prompt 13).
  13. Gather Match, personalised event recommendations (Prompt 14).
  14. A file-by-file inventory and technical report of the repository (Prompt 15).
  15. Final improvements for submission (Prompt 16): the fixes the report recommended, component tests, CI, documentation and a licence.
- Claude Code planned each phase, wrote the tests and then the code, ran the test suites, linter and builds, checked the app in a browser against the running API, and wrote the documentation.
- I asked for a commit at the end of each phase. Every commit carries a `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` trailer.

**What was AI-assisted**

- Most of the code, tests, documentation and screenshot capture in this repository were written by Claude Code following my prompts. I do not claim to have written it independently.
- The conversations are in [`prompts/`](prompts/README.md), with every prompt, response, command and test output:
  - the main Claude Code session, from the first prompt to the start of Prompt 12. It was exported while Prompt 12 was still running. **The rest of Prompt 12 and Prompts 13–16 took place later in the same session and are not in the export yet** ([prompts/README.md](prompts/README.md#not-yet-exported) says how to add them);
  - a side session that wrote rate limiting, which was not merged.
- The exports are redacted only for test passwords, my email address, account IDs and lines about my other, unrelated local projects. [prompts/README.md](prompts/README.md#redactions) lists and counts every redaction.

> ✍️ **To do by me before submission:** export the main session again now that Prompt 16 is finished, redact it the same way and add it to `prompts/` (steps in [prompts/README.md](prompts/README.md#not-yet-exported)).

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
- **A final quality audit (Prompt 13) and a file-by-file inventory (Prompt 15)** re-checked the whole repository. Prompt 16 then addressed the inventory's recommendations, with each backend change written test-first: dead code removed, stricter Gather Match configuration checks, central handling of database errors, a shutdown time limit, and refusal of the example secrets from `.env.example`.
- **Component tests (Prompt 16)** were written after the components. To show they can fail, each component was broken on purpose (seven separate changes), and a test failed every time.

> ✍️ **To complete by me before submission:** describe what I personally reviewed: which files or features I read and questioned, what I ran myself, and any decisions where I changed or rejected what the AI proposed.

**Decisions and verification I performed**

- I set the scope and the rules in every prompt, including:
  - the security rules (HttpOnly cookies, no admin self-registration, ownership checked on the server);
  - honesty rules (no fake data, results, screenshots or conversation history).
- I decided when each phase was complete and asked for it to be committed.
- I chose the project's licence, the Apache License 2.0.
- I asked for the TDD audit and the final submission review to check the project against the assessment.

**What I learned**

> ✍️ **To complete by me before submission:** a few sentences in my own words, for example about writing tests before code, conditional updates for concurrency, cookie-based sessions, or working with an AI assistant.

## License

Gather is licensed under the [Apache License 2.0](LICENSE). Copyright 2026 Parth Panchal.
