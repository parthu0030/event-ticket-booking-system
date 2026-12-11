# Gather: Event Ticket Booking System

Gather is a full-stack event ticket booking system built for the Incubyte technical assessment. People browse and search upcoming events, book tickets and cancel bookings. Administrators create and manage events and their seat capacity.

> **Project status: backend and frontend implemented and verified locally.**
> The backend has 116 passing tests (Vitest + Supertest). The frontend has 54 passing unit tests for the Explore and My bookings filter and sort logic, the cancellation rule and the post-login redirect, builds and lints cleanly, and was checked end to end in the browser against the real API. See [docs/TEST_REPORT.md](docs/TEST_REPORT.md).
> There is no payment step: a booking is confirmed as soon as seats are reserved.

| Area | Status |
| --- | --- |
| Project structure, tooling and scripts | Done |
| Database schema and migrations (`User`, `Event`, `Booking`) | Done |
| Authentication: register, login, JWT, `USER`/`ADMIN` roles | Done (tested) |
| Events: listing, search and filters, cities, event details | Done (tested) |
| Admin dashboard: overview, manage events, create, edit, delete, add seats | Done (tested) |
| Booking and cancellation in database transactions | Done (tested, including concurrent requests) |
| Frontend: all pages connected to the API | Done (verified manually) |

## Features

**Everyone**

- Homepage with:
  - a featured-events carousel
  - category tiles with live counts
  - a "Popular right now" rail, ranked by tickets booked; until at least 4 events have bookings it shows the featured events instead
  - upcoming events with quick date and category filters
  - city tiles with real event counts
- Search dialog in the header with live results as you type, keyboard navigation, and the `/` and Ctrl/⌘ + K shortcuts.
- Explore page with:
  - search and category tabs
  - filters for city, date (presets, a single date or a range), minimum and maximum price, and category, with **Apply filters** and **Clear all**
  - removable filter chips
  - sorting (recommended, date, price)
  - **Load more**
  - loading, empty and error states
- Event details: date and time, venue and address, organizer, description, price, seat availability and booking rules.
- City picker in the header, built from the cities that have upcoming events. It never asks for the device's location.

**Accounts**

- Register (full name, email, password and confirmation) and log in, with field-level validation, loading states and clear errors. A failed login never says whether the email is registered.
- The session lives in an HttpOnly cookie, survives reloads and browser restarts until the token expires (1 day by default), and stays in step across open tabs. Log out from the account menu or the profile page.
- Pages that need an account send visitors to log in and bring them back afterwards. "Log in to book" keeps the chosen ticket quantity, and the booking is made only when the user confirms it again.

**Signed-in users**

- Book 1–10 tickets per booking, never more than the seats left. Past and sold-out events cannot be booked.
- My bookings (`/my-bookings`): every booking with its status, filtered by upcoming events, past events, confirmed or cancelled (with real counts) and sorted by newest, oldest or upcoming event. A details view shows the booking ID, event, venue and address, tickets, price per ticket, total and timestamps.
- Cancel a confirmed booking for an event that has not started, after a confirmation step. The seats go back on sale at once, and the booking stays in the history as cancelled with its original price and quantity. Customers can only see and cancel their own bookings.

**Administrators**

- A separate admin area at `/admin` with its own sidebar (a drawer on phones): Overview, Manage events, Create event, Back to website and Log out.
- Overview figures read from the event records: total, upcoming and past events, seats available and tickets booked. The API has no admin bookings endpoint, so the number of bookings is shown as not available rather than estimated.
- Manage events: a table (cards on phones) with image, name, code, category, date, venue, price, seats available and status, plus search by name or code, category and date filters, status chips, sorting and paging, all kept in the URL.
- Create and edit events, with a separate date and start time and field-level validation that mirrors the API. Editing sends only the fields that changed; a code already in use is reported on the code field.
- Add seats (whole numbers, total capacity up to 100,000). Delete an event after a confirmation that shows its details. Events that have bookings, even cancelled ones, cannot be deleted, so booking history is preserved.

Public registration always creates a `USER`, Gather's customer role. Administrators are created from the command line (see [Create an admin account](#3-create-an-admin-account)). Admin pages are hidden from customers, and every admin endpoint also checks the role on the server.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite 8, JavaScript, Tailwind CSS 4, React Router 8, Axios, Lucide React |
| Backend | Node.js, Express 5, JavaScript (ES Modules), Zod 4, JWT (jsonwebtoken), bcrypt |
| Database | SQLite through Prisma ORM 7 (`@prisma/adapter-better-sqlite3`) |
| Testing | Vitest 4, Supertest |

## Repository structure

```
event-ticket-booking-system/
├── backend/        Express API, Prisma schema and migrations, scripts, tests
├── frontend/       React + Vite web client
├── docs/           API, database and test documentation
├── prompts/        Complete, unmodified AI conversation exports
├── screenshots/    Application screenshots
├── README.md
└── .gitignore
```

See [backend/README.md](backend/README.md) and [frontend/README.md](frontend/README.md) for the detailed structure of each app.

## Prerequisites

- **Node.js 22.12 or newer.** Node 24 LTS is recommended. The project was developed and verified on Node 25.2.1 with npm 11.6.2.
- npm (bundled with Node.js)

No database server is needed: SQLite stores data in a file inside `backend/prisma/`.

## Getting started

Run the backend and the frontend in two terminals.

### 1. Backend (API on http://localhost:4000)

```bash
cd backend
npm install                 # also generates the Prisma client
cp .env.example .env        # then set JWT_SECRET (and the ADMIN_* values)
npm run db:deploy           # creates prisma/dev.db and applies migrations
npm run dev                 # starts the API with file watching
```

Generate a JWT secret with:

```bash
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Check that it is running: http://localhost:4000/api/health

### 2. Frontend (web app on http://localhost:5173)

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

### 3. Create an admin account

Set `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env`, then run:

```bash
cd backend
npm run db:create-admin
```

If an account with that email already exists, it is promoted to `ADMIN` and its password is left unchanged. Otherwise a new admin account is created.

### 4. Optional: load demo events

A new database has no events. To explore the interface with sample content, load the demo data:

```bash
cd backend
npm run db:seed:demo
```

This adds 19 **fictional** events (every code starts with `DEMO-`), with dates relative to the day you run it. One of them is in the past, so the "event has ended" states can be seen. It never runs automatically, and re-running it refreshes the details and dates without touching seat counts or bookings. Demo photos are loaded from [Unsplash](https://unsplash.com/license).

## Scripts

| Location | Command | Purpose |
| --- | --- | --- |
| `backend/` | `npm run dev` | Start the API and restart on file changes (`node --watch`) |
| `backend/` | `npm start` | Start the API |
| `backend/` | `npm test` | Run the Vitest + Supertest suite against a separate test database |
| `backend/` | `npm run test:watch` | Run the tests in watch mode |
| `backend/` | `npm run test:coverage` | Run the tests with a coverage report |
| `backend/` | `npm run db:deploy` | Apply committed migrations |
| `backend/` | `npm run db:migrate` | Create and apply a new migration after a schema change |
| `backend/` | `npm run db:status` | Show migration status |
| `backend/` | `npm run db:studio` | Open Prisma Studio |
| `backend/` | `npm run db:create-admin` | Create an admin account, or promote an existing one, from the `ADMIN_*` variables |
| `backend/` | `npm run db:seed:demo` | Optional: add or refresh the fictional `DEMO-` events |
| `frontend/` | `npm run dev` | Start the Vite dev server |
| `frontend/` | `npm run build` | Create a production build in `frontend/dist` |
| `frontend/` | `npm run preview` | Serve the production build locally |
| `frontend/` | `npm run lint` | Lint the frontend with Oxlint |
| `frontend/` | `npm test` | Run the unit tests for the Explore, My bookings and admin logic, the registration rules, the cancellation rule and the post-login redirect |

## Environment variables

Real `.env` files are git-ignored. Only the `.env.example` templates are committed.

| File | Variable | Description |
| --- | --- | --- |
| `backend/.env` | `NODE_ENV` | `development`, `test` or `production` |
| `backend/.env` | `PORT` | API port (default `4000`) |
| `backend/.env` | `DATABASE_URL` | SQLite file URL, relative to `backend/` (default `file:./prisma/dev.db`) |
| `backend/.env` | `JWT_SECRET` | **Required.** Secret for signing JWTs, at least 32 characters |
| `backend/.env` | `JWT_EXPIRES_IN` | Token lifetime, e.g. `1d` |
| `backend/.env` | `CLIENT_URL` | Frontend origin allowed by CORS (default `http://localhost:5173`). Cookie-authenticated requests that change data must come from it |
| `backend/.env` | `COOKIE_SAME_SITE` | SameSite policy of the session cookie: `lax` (default), `strict` or `none`. Use `none` only when the frontend and API are on different sites; the cookie is then HTTPS-only |
| `backend/.env` | `ADMIN_NAME` | Used only by `npm run db:create-admin` (default `Gather Admin`) |
| `backend/.env` | `ADMIN_EMAIL` | Used only by `npm run db:create-admin` |
| `backend/.env` | `ADMIN_PASSWORD` | Used only by `npm run db:create-admin`. Same rules as registration: 8–72 characters and at most 72 bytes |
| `frontend/.env` | `VITE_API_URL` | Base URL of the API (default `http://localhost:4000/api`) |
| `frontend/.env` | `VITE_SITE_URL` | Public address of the site, used for canonical links, Open Graph URLs and the `robots.txt` sitemap line. Optional in development (the page's own address is used); set it in production |

## Documentation

- [API documentation](docs/API_DOCUMENTATION.md): every endpoint, with real request and response examples
- [Database design](docs/DATABASE_DESIGN.md): schema, relationships, integrity rules and migrations
- [Test report](docs/TEST_REPORT.md): red-green records and manual verification
- [UI/UX audit](docs/ui-ux-audit.md): responsive, accessibility, SEO and performance review with measured results
- [AI prompts and conversation exports](prompts/README.md)

## Development approach

- **Test-driven development.** Each backend feature started with failing Vitest + Supertest tests (red), then the implementation (green), then refactoring. The red and green runs are recorded in [docs/TEST_REPORT.md](docs/TEST_REPORT.md), including the two tests that passed before their feature existed and how that was handled. The Explore and My bookings filter and sort logic was also written test-first, with Node's built-in test runner.
- **Layered backend.** Routes → controllers (thin HTTP layer) → services (business logic) → Prisma. Requests are validated with Zod, and errors flow to one centralized handler.
- **Data integrity.**
  - Money is stored as integer paise.
  - Booking and cancellation each run in one database transaction, using conditional updates so parallel requests can never oversell seats or restore them twice.
  - Each booking keeps the price it was made at.
  - Events with bookings cannot be deleted.
- **Authentication security.**
  - Passwords are hashed with bcrypt and never returned or logged. Unknown emails and wrong passwords get the same response and take the same time.
  - JWTs carry only the user id, are signed with HS256 (other algorithms are rejected) and expire. Every request reloads the user, so role changes and deleted accounts apply at once.
  - The web app's token lives in an HttpOnly, SameSite=Lax cookie (Secure in production). Requests that change data with that cookie must come from `CLIENT_URL`, which blocks cross-site request forgery.
  - Customers cannot reach admin endpoints: the server checks the role, whatever the interface shows.
- **Frontend.**
  - API calls live in `src/services`, separate from the UI.
  - Auth state lives in a React context with protected and admin-only routes. The JWT is kept in an HttpOnly cookie, never in `localStorage`.
  - Every page has loading, error and empty states.

## Design

The interface takes the browsing patterns people know from event-booking apps (BookMyShow and District were the references): a header with a city selector and search, a featured carousel, tall category tiles, portrait event cards, chip filters, and a details page with a sticky booking card.

Gather uses its own identity and none of those products' branding, logos or assets:

- an off-white canvas (`#FAFAF9`) with near-black text
- Inter as the typeface
- thin grey borders
- one red accent (`#D93636`), used sparingly for dates, status and focus

There are no gradients or glass effects. Elements that would need data Gather does not have were left out, such as photo galleries, artist line-ups and multiple ticket tiers.

## Known limitations

- **One ticket type per event.** Each event has a single price.
- **No payments.** Bookings are confirmed immediately and nothing is charged.
- **Stateless logout.** Logging out clears the HttpOnly session cookie, but tokens are not revoked on the server. A token copied before logout (for example by an API client) keeps working until it expires (`JWT_EXPIRES_IN`, 1 day by default). Revocation would need a token denylist or a per-user session version.
- **No login rate limiting.** Repeated failed logins are not throttled. A production deployment should add rate limiting or lockout in front of `POST /api/auth/login`.
- **No password reset or email verification.** There is no email service, so neither is offered.
- **Tokens in response bodies.** Register and login also return the token in the JSON body for API clients (curl, Postman). The web app ignores it and relies on the cookie.
- **No admin view of bookings.** The API has no admin bookings endpoint, so the admin overview shows tickets booked (exact, from seat counts) but not the number of bookings, and there is no bookings page for admins.
- **Social links.** The footer's social links are hidden until real URLs are added in `frontend/src/utils/siteConfig.js`.
- **No server-side paging or sorting.** The search API returns every matching upcoming event, and the Explore page sorts and pages them in the browser. That is fine for the current catalogue. A large catalogue would need `limit`/`offset` and a sort parameter on the API.

## AI usage

This project was built with AI assistance (Claude Code). The complete, unmodified conversation exports are stored in [prompts/](prompts/README.md).
