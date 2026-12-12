# Gather API (backend)

REST API for the Gather event ticket booking system, built with Express 5, Prisma 7 and SQLite.

> **Status:** implemented and tested. Authentication with `USER` (customer) and `ADMIN` roles and HttpOnly cookie sessions, events (listing, search, filters, admin CRUD, add seats) and bookings (book, history, cancel) are complete, as is Gather Match (saved preferences and rule-based recommendations, [docs/gather-match.md](../docs/gather-match.md)). 297 Vitest tests, most of them through Supertest, pass (2026-12-12), and Oxlint reports no findings. It runs live on Render with a Turso database ([docs/deployment-guide.md](../docs/deployment-guide.md)). Every endpoint is documented in [docs/api-documentation.md](../docs/api-documentation.md).

## Requirements

- Node.js 22.12 or newer (Node 24 LTS recommended; verified on Node 25.2.1)

## Setup

```bash
npm install            # installs dependencies and runs `prisma generate`
cp .env.example .env   # set JWT_SECRET to a long random value
npm run db:deploy      # creates prisma/dev.db and applies migrations
npm run dev            # http://localhost:4000
```

Health check: `GET http://localhost:4000/api/health`

### Creating an admin account

Public registration always creates a `USER`, and the API offers no way to change a role. To get an administrator, set `ADMIN_NAME`, `ADMIN_EMAIL` and a strong `ADMIN_PASSWORD` of your own in `.env` and run:

```bash
npm run db:create-admin
```

- If no account uses `ADMIN_EMAIL`, a new `ADMIN` account is created with that password (bcrypt-hashed). The password is never printed.
- If the account already exists, its role becomes `ADMIN` and its password is **not** changed.
- The placeholder password from `.env.example` is refused, so an unedited copy of the template cannot create an admin with a published password.
- Delete the `ADMIN_PASSWORD` line from `.env` once the admin exists. The script is only needed again to create or promote another admin.

Sign in through the web app with that email to reach `/admin`. The `ADMIN_*` values are read only by this script, never by the API.

### Optional demo data

```bash
npm run db:seed:demo
```

Upserts 19 fictional events whose codes start with `DEMO-` (4 are featured, and `DEMO-WINTER-JAZZ` is 5 days in the past). Dates are relative to the day the script runs. Re-running it refreshes the details and dates but never changes seat counts, so existing bookings stay consistent. It never runs automatically, and tests do not use it. Photos are hot-linked from [Unsplash](https://unsplash.com/license).

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start with `node --watch` (restarts on file changes) |
| `npm start` | Start without watching |
| `npm test` | Run all tests once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run test:coverage` | Run all tests once with a V8 coverage report (`coverage/`, git-ignored) |
| `npm run lint` | Lint with Oxlint (`.oxlintrc.json`). CI adds `--deny-warnings`, so any finding fails the run |
| `npm run db:generate` | Regenerate the Prisma client (also runs on `npm install`) |
| `npm run db:deploy` | Apply committed migrations |
| `npm run db:migrate` | Create and apply a new migration in development |
| `npm run db:status` | Show which migrations have been applied |
| `npm run db:studio` | Browse the database in Prisma Studio |
| `npm run db:create-admin` | Create or promote the admin account from `ADMIN_*` (see above) |
| `npm run db:seed:demo` | Optional: upsert the fictional `DEMO-` events |

## Environment variables

`src/config/env.js` validates these at startup with Zod. The API refuses to start if they are invalid, including when `JWT_SECRET` is still the placeholder from `.env.example`.

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `NODE_ENV` | No | `development` | `development`, `test` or `production` |
| `PORT` | No | `4000` | Port the API listens on |
| `DATABASE_URL` | No | `file:./prisma/dev.db` | SQLite file URL, resolved relative to `backend/`, or the `libsql://` address of a Turso database |
| `TURSO_AUTH_TOKEN` | With Turso | none | Access token of the Turso database. Required when `DATABASE_URL` starts with `libsql://`; ignored for a SQLite file |
| `JWT_SECRET` | **Yes** | none | Secret for signing JWTs: at least 32 characters, and not the `.env.example` placeholder |
| `JWT_EXPIRES_IN` | No | `1d` | Token lifetime (jsonwebtoken format) |
| `CLIENT_URL` | No | `http://localhost:5173` | Frontend origin allowed by CORS (with credentials). Cookie-authenticated requests that change data must come from it |
| `COOKIE_SAME_SITE` | No | `lax` | SameSite policy of the session cookie: `lax`, `strict` or `none`. `none` is only for a frontend on a different site and makes the cookie HTTPS-only |
| `ADMIN_NAME` | Script only | `Gather Admin` | Name for a new admin (`db:create-admin`) |
| `ADMIN_EMAIL` | Script only | none | Email of the admin to create or promote |
| `ADMIN_PASSWORD` | Script only | none | Password for a new admin. Same rules as registration (8–72 characters and at most 72 bytes in UTF-8), and not the `.env.example` placeholder |

Variables already set in the shell (or by Vitest) take precedence over `.env`, which is loaded with Node's built-in `process.loadEnvFile`. No `dotenv` dependency is needed.

## Project structure

```
backend/
├── prisma/
│   ├── schema.prisma          Data model: User, Event, Booking, UserPreference
│   ├── migrations/            3 committed SQL migrations
│   ├── create-admin.js        npm run db:create-admin
│   └── seed-demo.js           npm run db:seed:demo (optional demo data)
├── src/
│   ├── config/
│   │   ├── loadEnv.js         Loads backend/.env (if present)
│   │   ├── env.js             Validated, frozen environment config
│   │   ├── databaseUrl.js     Resolves the SQLite path relative to backend/; leaves remote (Turso) addresses unchanged
│   │   ├── databaseAdapter.js Chooses the driver: better-sqlite3 for a SQLite file, libSQL for Turso
│   │   ├── database.js        Shared PrismaClient (password hash omitted by default)
│   │   └── gatherMatch.js     Gather Match scoring weights, upcoming tiers, section sizes and limit
│   ├── controllers/           Thin HTTP layer: auth, event, booking, health, sitemap, preference, recommendation
│   ├── services/              Business logic and database access (booking and cancellation transactions, Gather Match preferences and recommendations)
│   ├── routes/                Express routers, mounted under /api: auth, events, bookings, users, health
│   ├── middleware/
│   │   ├── auth.js            authenticate (session cookie or Bearer JWT) and authorize(...roles)
│   │   ├── csrf.js            requireTrustedOrigin: cookie requests that change data must come from CLIENT_URL
│   │   ├── validate.js        Zod validation into req.validated
│   │   ├── notFound.js
│   │   └── errorHandler.js    Centralized JSON error responses, with safe fallbacks for database errors
│   ├── validators/            Zod schemas: auth, event (fields, search query), booking, Gather Match preferences
│   ├── utils/                 ApiError, success-response helper, JWT helpers (HS256), session cookie helpers, Prisma error checks and fallback responses (prismaErrors.js), XML sitemap builder, Gather Match engine (gatherMatch.js), graceful shutdown with a 10-second limit (shutdown.js)
│   ├── app.js                 Express app (exported for Supertest)
│   └── server.js              Starts the HTTP server, handles graceful shutdown
├── tests/
│   ├── setup/                 Test database URL, global setup, per-test reset
│   ├── helpers/factories.js   Creates users, admins, events and tokens for tests
│   ├── helpers/session.js     Reads Set-Cookie headers and builds session cookies for tests
│   ├── helpers/readBooking.script.js  Run by persistence.test.js in a separate Node process
│   ├── app.test.js            API conventions: 404, malformed JSON, body limit, CORS, headers
│   ├── health.test.js         Health endpoint
│   ├── auth.test.js           Register, login, current user, no passwords or tokens in logs
│   ├── authorization.test.js  Missing, malformed, forged, expired and unsigned tokens; customer vs admin access; token claims
│   ├── session.test.js        Session cookie, logout, cross-site request protection, CORS credentials
│   ├── sessionCookie.test.js  Cookie options (Secure, SameSite) and cookie parsing
│   ├── events.test.js         Listing, search, cities, admin access, create, update, delete and add-seats rules
│   ├── bookings.test.js       Booking, history, ownership, cancellation, seat restoration, rollback, concurrency
│   ├── persistence.test.js    Data read back by a separate process; database constraints
│   ├── createAdmin.test.js    The db:create-admin script, run as a separate process
│   ├── env.test.js            Environment configuration loaded in a separate process (example secret refused, Turso token required)
│   ├── databaseConnection.test.js  Driver chosen for a SQLite file or a Turso address
│   ├── errorHandler.test.js   Database errors no service handled: 409, 404, 503 or 500, no Prisma text
│   ├── shutdown.test.js       Graceful shutdown: clean exit, time limit, failed disconnect, second signal
│   ├── testDatabase.test.js   The guard that keeps tests on test.db
│   ├── sitemap.test.js        XML sitemap: public pages and upcoming events only
│   ├── gatherMatch.test.js    Gather Match engine: scoring, ranking, exclusions, sections, config validation
│   ├── preferences.test.js    GET, PUT and DELETE /api/users/me/preferences: validation, persistence, ownership
│   └── recommendations.test.js  GET /api/events/recommendations on stored events and preferences
├── prisma.config.js           Prisma CLI configuration (schema, migrations, datasource)
├── vitest.config.js
├── .env.example
└── .oxlintrc.json             Oxlint rules (npm run lint)
```

### Request flow

```
route → controller → service → Prisma → SQLite
                 ↘ errors (ApiError, parse errors, …) → errorHandler → JSON error response
```

Express 5 forwards errors from async handlers to the error middleware automatically, so controllers need no `try/catch` or `asyncHandler` wrapper.

## API overview

| Method | Path | Access |
| --- | --- | --- |
| GET | `/api/health` | Public |
| GET | `/api/sitemap.xml` | Public (XML sitemap of the frontend's public pages and upcoming events) |
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | Public |
| GET | `/api/auth/me` | Signed in |
| GET | `/api/events`, `/api/events/search`, `/api/events/cities`, `/api/events/:id` | Public |
| GET | `/api/events/recommendations` | Signed in (Gather Match, ranked for the caller) |
| POST | `/api/events` | Admin |
| PUT, DELETE | `/api/events/:id` | Admin |
| POST | `/api/events/:id/add-seats` | Admin |
| POST | `/api/events/:id/book` | Signed in |
| GET | `/api/bookings/me` | Signed in |
| POST | `/api/bookings/:id/cancel` | Signed in (own bookings only) |
| GET, PUT, DELETE | `/api/users/me/preferences` | Signed in (own Gather Match preferences only) |

Request bodies, rules, status codes and real example responses are in [docs/api-documentation.md](../docs/api-documentation.md).

### Authentication

- Register and login set the `gather_session` cookie: `HttpOnly`, `SameSite=Lax` (`COOKIE_SAME_SITE`), `Path=/api`, `Secure` in production, expiring with the token. They also return the token for API clients, which send it as `Authorization: Bearer <token>`.
- `authenticate` reads the Bearer header if present, otherwise the cookie. It verifies the JWT (HS256 only, signature and expiry) and loads the user from the database on every request.
- `authorize('ADMIN')` guards every admin endpoint, whatever the frontend shows.
- `requireTrustedOrigin` (in `src/middleware/csrf.js`) rejects a `POST`/`PUT`/`PATCH`/`DELETE` that carries the session cookie unless its `Origin` (or `Referer`) matches `CLIENT_URL`.
- `POST /api/auth/logout` clears the cookie. It needs no valid session.
- Tokens carry only `sub`, `iat` and `exp`. Passwords are bcrypt hashes, omitted from every query unless explicitly requested, and never logged.

### Booking integrity

- `bookTickets` and `cancelBooking` each run in one interactive Prisma transaction.
- Seats are taken with a conditional `updateMany` (`availableSeats >= quantity`), so parallel bookings cannot oversell.
- Cancellation looks the booking up by ID and the signed-in user, so another user's booking answers 404 like a missing one, and flips the status only `WHERE id, userId AND status = 'CONFIRMED'`, so a duplicate request cannot restore seats twice.
- The seats restored are exactly the booking's `quantity`. If restoring them fails, the transaction rolls back and the booking stays `CONFIRMED`.
- Bookings are never deleted. A cancelled booking keeps its quantity, prices and creation time, whatever happens to the event's price later.
- These behaviours are covered in `tests/bookings.test.js`, including parallel bookings, five simultaneous cancellations and a forced failure while restoring seats.

### Gather Match

- Preferences (interests, preferred city, budget, "only within my budget") are stored in `user_preferences`, at most one row per user. The preference routes use the signed-in user only; there is no route that takes a user id.
- `GET /api/events/recommendations` loads upcoming events with seats left, scores them with the pure engine in `src/utils/gatherMatch.js` (interest 40, city 25, budget 20, upcoming 10, availability 5, configured in `src/config/gatherMatch.js`) and returns them ranked, with reasons and sections. It is rule-based: no machine learning and no external service.
- Details: [docs/gather-match.md](../docs/gather-match.md).

## Response format

Success:

```json
{ "success": true, "message": "Service is healthy", "data": { } }
```

Error:

```json
{ "success": false, "message": "Route not found: GET /api/unknown" }
```

Validation errors (400) also include `errors: [{ field, message }]`.

Server errors (5xx) are logged with their cause on the server. The client only receives a generic message. Database errors that no service translated answer 409, 404 or 503 with a generic message, never Prisma's own text. See [docs/api-documentation.md](../docs/api-documentation.md).

## Database

- **Prisma 7** with the `prisma-client-js` generator. `src/config/databaseAdapter.js` picks the driver adapter from `DATABASE_URL`: `@prisma/adapter-better-sqlite3` for a SQLite file (development and tests), `@prisma/adapter-libsql` for a Turso database (`libsql://`, production). Turso runs SQLite, so the schema, migrations and queries are the same.
- `prisma.config.js` holds the schema path, migrations path and datasource URL (Prisma 7 no longer reads the URL from `schema.prisma`).
- The SQLite path is resolved relative to `backend/`, so the API, tests and Prisma CLI always use the same file wherever they are started from.
- The client opens the database with `fileMustExist: true`. A missing or unmigrated database fails loudly instead of silently creating an empty file.
- better-sqlite3 enables SQLite foreign-key enforcement by default, so the `ON DELETE RESTRICT` rules on bookings and the `ON DELETE CASCADE` rule on `user_preferences` are enforced.

See [docs/database-design.md](../docs/database-design.md) for the schema.

## Testing

- Vitest + Supertest exercise the Express app in-process, with no running server needed.
- Tests use their own database (`prisma/test.db`). The Vitest global setup deletes it and applies all migrations before each run, and deletes it again afterwards, so no test data is left on disk and development data is never touched.
- `tests/setup/resetDatabase.js` first checks that the configured database is `prisma/test.db` and stops the whole run otherwise. Then each test starts from empty tables. Records are created with the helpers in `tests/helpers/factories.js`.
- Test files run sequentially because they share one SQLite file.
- 297 tests in 20 files, all passing (2026-12-12), with 96.81 % statement coverage. The final results are in [docs/test-report.md](../docs/test-report.md#final-run-for-submission). The red-green history is in [docs/test-report.md](../docs/test-report.md), and the Prompt 10 audit in [docs/tdd-evidence.md](../docs/tdd-evidence.md).

```bash
npm test
npm run test:coverage   # same run, plus line, branch and function coverage
npm run lint
```

## Dependency notes

- `prisma`, `@prisma/client`, `@prisma/adapter-better-sqlite3` and `@prisma/adapter-libsql` are pinned to the same exact version (7.10.1). At the time of setup, npm's `latest` tag for `prisma` pointed to an 8.0 release candidate, which is intentionally not used.
- `package.json` overrides `effect` to `3.22.6`. The Prisma CLI (a dev dependency) pins `effect@3.20.0`, which has a high-severity ReDoS advisory (GHSA-7589-6fvf-x4pw). With the override, `npm audit` reports 0 vulnerabilities, and the Prisma CLI was re-verified (`validate`, `migrate`, `generate`).
