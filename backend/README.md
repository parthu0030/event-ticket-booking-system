# Gather API (backend)

REST API for the Gather event ticket booking system, built with Express 5, Prisma 7 and SQLite.

> **Status:** foundation only. The health endpoint, centralized error handling, CORS, environment validation and the database schema are implemented and tested. Authentication, events and bookings come next.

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

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start with `node --watch` (restarts on file changes) |
| `npm start` | Start without watching |
| `npm test` | Run all tests once |
| `npm run test:watch` | Run tests in watch mode |
| `npm run db:generate` | Regenerate the Prisma client (also runs on `npm install`) |
| `npm run db:deploy` | Apply committed migrations |
| `npm run db:migrate` | Create and apply a new migration in development |
| `npm run db:status` | Show which migrations have been applied |
| `npm run db:studio` | Browse the database in Prisma Studio |

## Environment variables

`src/config/env.js` validates these at startup with Zod. The API refuses to start if they are invalid.

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `NODE_ENV` | No | `development` | `development`, `test` or `production` |
| `PORT` | No | `4000` | Port the API listens on |
| `DATABASE_URL` | No | `file:./prisma/dev.db` | SQLite file URL, resolved relative to `backend/` |
| `JWT_SECRET` | **Yes** | none | Secret for signing JWTs, minimum 32 characters |
| `JWT_EXPIRES_IN` | No | `1d` | Token lifetime (jsonwebtoken format) |
| `CLIENT_URL` | No | `http://localhost:5173` | Frontend origin allowed by CORS |

Variables already set in the shell (or by Vitest) take precedence over `.env`, which is loaded with Node's built-in `process.loadEnvFile`. No `dotenv` dependency is needed.

## Project structure

```
backend/
├── prisma/
│   ├── schema.prisma          Data model: User, Event, Booking
│   └── migrations/            Committed SQL migrations
├── src/
│   ├── config/
│   │   ├── loadEnv.js         Loads backend/.env (if present)
│   │   ├── env.js             Validated, frozen environment config
│   │   ├── databaseUrl.js     Resolves the SQLite path relative to backend/
│   │   └── database.js        Shared PrismaClient (better-sqlite3 adapter)
│   ├── controllers/           Thin HTTP layer: read the request, call a service, send a response
│   ├── services/              Business logic and database access
│   ├── routes/                Express routers, mounted under /api
│   ├── middleware/            notFound and the centralized errorHandler
│   ├── validators/            Zod request schemas (added with each feature)
│   ├── utils/                 ApiError and the success-response helper
│   ├── app.js                 Express app (exported for Supertest)
│   └── server.js              Starts the HTTP server, handles graceful shutdown
├── tests/
│   ├── setup/                 Test database URL and Vitest global setup
│   ├── app.test.js            API conventions: 404, malformed JSON, body limit, CORS, headers
│   └── health.test.js         Health endpoint
├── prisma.config.js           Prisma CLI configuration (schema, migrations, datasource)
├── vitest.config.js
└── .env.example
```

### Request flow

```
route → controller → service → Prisma → SQLite
                 ↘ errors (ApiError, parse errors, …) → errorHandler → JSON error response
```

Express 5 forwards errors from async handlers to the error middleware automatically, so controllers need no `try/catch` or `asyncHandler` wrapper.

## Response format

Success:

```json
{ "success": true, "message": "Service is healthy", "data": { } }
```

Error:

```json
{ "success": false, "message": "Route not found: GET /api/unknown" }
```

Server errors (5xx) are logged with their cause on the server. The client only receives a generic message. See [docs/API_DOCUMENTATION.md](../docs/API_DOCUMENTATION.md).

## Database

- **Prisma 7** with the `prisma-client-js` generator and the `@prisma/adapter-better-sqlite3` driver adapter.
- `prisma.config.js` holds the schema path, migrations path and datasource URL (Prisma 7 no longer reads the URL from `schema.prisma`).
- The SQLite path is resolved relative to `backend/`, so the API, tests and Prisma CLI always use the same file wherever they are started from.
- The client opens the database with `fileMustExist: true`. A missing or unmigrated database fails loudly instead of silently creating an empty file.
- better-sqlite3 enables SQLite foreign-key enforcement by default, so the `ON DELETE RESTRICT` rules are enforced.

See [docs/DATABASE_DESIGN.md](../docs/DATABASE_DESIGN.md) for the schema.

## Testing

- Vitest + Supertest exercise the Express app in-process, with no running server needed.
- Tests use their own database (`prisma/test.db`). The Vitest global setup deletes it and applies all migrations before each run, so development data is never touched.
- Test files run sequentially because they share one SQLite file.

```bash
npm test
```

## Dependency notes

- `prisma`, `@prisma/client` and `@prisma/adapter-better-sqlite3` are pinned to the same exact version (7.10.1). At the time of setup, npm's `latest` tag for `prisma` pointed to an 8.0 release candidate, which is intentionally not used.
- `package.json` overrides `effect` to `3.22.6`. The Prisma CLI (a dev dependency) pins `effect@3.20.0`, which has a high-severity ReDoS advisory (GHSA-7589-6fvf-x4pw). With the override, `npm audit` reports 0 vulnerabilities, and the Prisma CLI was re-verified (`validate`, `migrate`, `generate`).
