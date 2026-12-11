# Gather: Event Ticket Booking System

Gather is a full-stack event ticket booking system built for the Incubyte technical assessment. Users browse upcoming events and book tickets. Admins manage events and seat capacity.

> **Project status: Phase 1 (foundation) complete.**
> The project structure, database schema, API foundation (health check, error handling, response format), frontend routing and design system are in place and verified.
> Authentication, the events API and booking logic are **not implemented yet**. The frontend pages are placeholders until those APIs exist.

| Area | Status |
| --- | --- |
| Project structure, tooling and scripts | Done |
| Prisma schema and initial SQLite migration (`User`, `Event`, `Booking`) | Done |
| API health endpoint, centralized error handling, CORS | Done (tested) |
| Frontend routing, layouts and design system | Done (placeholder pages) |
| Authentication (register, login, JWT, roles, protected routes) | Not started |
| Event management (CRUD, search, filters, seats, unique codes) | Not started |
| Ticket booking (book, history, cancel, seat restoration) | Not started |

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite 8, JavaScript, Tailwind CSS 4, React Router 8, Axios, Lucide React |
| Backend | Node.js, Express 5, JavaScript (ES Modules), Zod 4, JWT, bcrypt |
| Database | SQLite through Prisma ORM 7 (`@prisma/adapter-better-sqlite3`) |
| Testing | Vitest 4, Supertest |

## Repository structure

```
event-ticket-booking-system/
├── backend/        Express API, Prisma schema and migrations, tests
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
cp .env.example .env        # then set JWT_SECRET to a long random value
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

## Scripts

| Location | Command | Purpose |
| --- | --- | --- |
| `backend/` | `npm run dev` | Start the API and restart on file changes (`node --watch`) |
| `backend/` | `npm start` | Start the API |
| `backend/` | `npm test` | Run the Vitest + Supertest suite against a separate test database |
| `backend/` | `npm run db:deploy` | Apply committed migrations |
| `backend/` | `npm run db:migrate` | Create and apply a new migration after a schema change |
| `backend/` | `npm run db:status` | Show migration status |
| `backend/` | `npm run db:studio` | Open Prisma Studio |
| `frontend/` | `npm run dev` | Start the Vite dev server |
| `frontend/` | `npm run build` | Create a production build in `frontend/dist` |
| `frontend/` | `npm run preview` | Serve the production build locally |
| `frontend/` | `npm run lint` | Lint the frontend with Oxlint |

## Environment variables

Real `.env` files are git-ignored. Only the `.env.example` templates are committed.

| File | Variable | Description |
| --- | --- | --- |
| `backend/.env` | `NODE_ENV` | `development`, `test` or `production` |
| `backend/.env` | `PORT` | API port (default `4000`) |
| `backend/.env` | `DATABASE_URL` | SQLite file URL, relative to `backend/` (default `file:./prisma/dev.db`) |
| `backend/.env` | `JWT_SECRET` | **Required.** Secret for signing JWTs, at least 32 characters |
| `backend/.env` | `JWT_EXPIRES_IN` | Token lifetime, e.g. `1d` |
| `backend/.env` | `CLIENT_URL` | Frontend origin allowed by CORS (default `http://localhost:5173`) |
| `frontend/.env` | `VITE_API_URL` | Base URL of the API (default `http://localhost:4000/api`) |

## Documentation

- [API documentation](docs/API_DOCUMENTATION.md)
- [Database design](docs/DATABASE_DESIGN.md)
- [Test report](docs/TEST_REPORT.md)
- [AI prompts and conversation exports](prompts/README.md)

## Development approach

- **Test-driven development.** Each backend feature starts with a failing Vitest + Supertest test (red), followed by the minimum implementation (green) and a refactor. Results are recorded in [docs/TEST_REPORT.md](docs/TEST_REPORT.md).
- **Layered backend.** Routes → controllers (thin HTTP layer) → services (business logic) → Prisma. Requests are validated with Zod, and errors flow to one centralized handler.
- **Data integrity.** Money is stored as integer paise. Booking and cancellation will run inside database transactions.

## AI usage

This project was built with AI assistance. The complete, unmodified conversation exports are stored in [prompts/](prompts/README.md).
