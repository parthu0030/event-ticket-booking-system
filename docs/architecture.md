# Architecture

Gather is two applications in one repository:

- **`frontend/`**: a React single-page app built with Vite.
- **`backend/`**: an Express REST API that stores its data in SQLite through Prisma.

They talk only over HTTP JSON at `/api`. The browser holds no token in JavaScript: the session is an HttpOnly cookie that the API sets and reads.

## System overview

```mermaid
flowchart LR
    subgraph Browser
        SPA["React 19 SPA<br/>React Router · Axios · Tailwind CSS v4"]
    end
    subgraph API["Express 5 API (backend/)"]
        MW["CORS · JSON body limit · origin check"]
        R["Routes /api/*"]
        V["Zod validation"]
        A["authenticate · authorize(role)"]
        C["Controllers"]
        S["Services"]
        EH["Error handler"]
    end
    DB[("SQLite file<br/>prisma/dev.db")]

    SPA -- "HTTP JSON + HttpOnly session cookie" --> MW --> R
    R --> A --> V --> C --> S
    S -- "Prisma Client 7<br/>(better-sqlite3 adapter)" --> DB
    C -. "errors" .-> EH
    S -. "ApiError" .-> EH
```

| Part | Runs on | Started with |
| --- | --- | --- |
| Frontend dev server | http://localhost:5173 | `cd frontend && npm run dev` |
| API | http://localhost:4000/api | `cd backend && npm run dev` |
| Database | `backend/prisma/dev.db` (a file; tests use `backend/prisma/test.db`) | `cd backend && npm run db:deploy` |

**In production** the same code runs on three services: the built frontend on Vercel at https://gather-event-booking.vercel.app, which forwards `/api/*` to the API on Render, which stores data in a Turso database (hosted SQLite, through `@prisma/adapter-libsql` instead of better-sqlite3). The diagram, environment variables and operations are in [deployment-guide.md](deployment-guide.md).

## Backend

### Layers

| Layer | Folder | Responsibility | Must not |
| --- | --- | --- | --- |
| Entry point | `src/server.js` | Starts the HTTP server and shuts it down cleanly | Contain app logic |
| App | `src/app.js` | Express set-up: disables `X-Powered-By`, CORS for `CLIENT_URL` only (with credentials), 100 kb JSON limit, origin check on `/api`, then the 404 and error handlers | |
| Routes | `src/routes/` | Map method + path to middleware and a controller. Fixed paths (`/search`, `/cities`) come before `/:id` | Contain logic |
| Middleware | `src/middleware/` | `authenticate` (cookie or Bearer JWT, user re-loaded from the database), `authorize(...roles)`, `requireTrustedOrigin` (CSRF), `validate` (Zod into `req.validated`), `notFound`, `errorHandler` | Talk to services |
| Validators | `src/validators/` | Zod schemas for bodies and query strings: types, limits, trimming, unknown fields stripped | Read the database |
| Controllers | `src/controllers/` | Read the validated input and `req.user`, call one service, choose the status code, send `{ success, message, data }` | Use Prisma directly |
| Services | `src/services/` | Business rules and database access: transactions, conditional updates, ownership checks. Throw `ApiError(status, message)` | Know about `req` or `res` |
| Utils | `src/utils/` | `ApiError`, response helper, JWT sign and verify (HS256), session cookie options, Prisma error checks, sitemap XML | |
| Config | `src/config/` | Loads and validates the environment once (it refuses to start without a `JWT_SECRET` of at least 32 characters, or with the placeholder from `.env.example`); creates the shared Prisma client, which never returns `passwordHash` unless asked | |

Express 5 passes errors from `async` handlers to the error middleware, so there is no `try/catch` boilerplate in controllers. Services translate the Prisma errors they expect (duplicate code, foreign key, record gone) into `ApiError`s with specific messages. `errorHandler` turns `ApiError`, Zod validation errors and malformed JSON into JSON responses. Database errors that no service translated get a safe fallback from `utils/prismaErrors.js`: 409 for a duplicate, a foreign-key conflict or a write conflict, 404 for a missing record, 503 when the database is busy or cannot be reached. Prisma's own message, which can name tables and values, is never sent. Everything else is a 500. It logs 5xx errors with their cause on the server and returns only a generic message.

`server.js` shuts down gracefully on `SIGINT` or `SIGTERM` (`utils/shutdown.js`). The server stops accepting connections and closes idle ones, requests in flight may finish, and then Prisma disconnects. If that has not happened within 10 seconds, the remaining connections are dropped and the process exits with code 1. A second signal exits at once.

### Request lifecycle

```mermaid
sequenceDiagram
    participant B as Browser
    participant X as Express app
    participant M as Middleware
    participant C as Controller
    participant S as Service
    participant D as SQLite (Prisma)

    B->>X: POST /api/events/:id/book {quantity}
    X->>M: CORS, JSON parse, requireTrustedOrigin
    M->>M: authenticate: verify JWT, load user from DB
    M->>M: validate: Zod bookTicketsSchema
    M->>C: req.user, req.validated
    C->>S: bookTickets({ userId: req.user.id, eventId, quantity })
    S->>D: transaction (see booking workflow)
    D-->>S: booking
    S-->>C: booking with event details
    C-->>B: 201 { success: true, data: booking }
    Note over X,B: Any thrown ApiError or Prisma error goes to errorHandler → JSON error response
```

## Frontend

| Folder | Contents |
| --- | --- |
| `src/pages/` | One component per route: Home, Explore events, Event details, For You (Gather Match), Log in, Register, My bookings, Profile, the info pages and 404. `pages/admin/` holds Overview, Manage events, Create event and Edit event |
| `src/layouts/` | `MainLayout` (navbar and footer), `AuthLayout`, `AdminLayout` (sidebar) |
| `src/components/` | Grouped by feature: `events`, `explore`, `bookings`, `admin`, `search`, `layout`, `routing` (`ProtectedRoute`, `GuestRoute`, `AdminRoute`) and `ui` (Button, Dialog, form fields, states) |
| `src/context/` | `AuthProvider` (current user, login, register, logout), `CityProvider` (chosen city, kept in localStorage), `ToastProvider` |
| `src/services/` | The single Axios instance (`api.js`: base URL, `withCredentials`, 60 s timeout, session-expiry handling) and one module per API area: `authService`, `eventService` (public and admin calls), `bookingService` |
| `src/hooks/` | `useAsync` (loading, error and data state for API calls), `usePageMeta` (title, description, canonical, Open Graph, JSON-LD), `useAuth`, `useCity`, `useToast`, `useLogout`, `useReveal` and `useCountUp` (motion) |
| `src/utils/` | Pure logic with unit tests: Explore and My bookings filters, admin list figures, formatting, SEO, `robots.txt`, image sizes, motion timing and scroll rules (`motion.js`) |

Design rules:

- **The API is the only source of data.** Pages load everything through `src/services/`; nothing is hard-coded.
- **Logic lives in pure modules** (`utils/`, `*Model.js`, `*Rules.js`) so it can be unit tested without a browser.
- **Route guards decide what to show, never what is allowed.**
  - `ProtectedRoute` sends signed-out visitors to `/login` and back afterwards.
  - `AdminRoute` shows "no access" to customers.
  - The API checks the session and the role on every request regardless.
- **Admin pages are code-split** (`React.lazy`), so customers never download them.
- Money arrives in paise and is formatted only for display.

### Motion and scrolling

Added in Prompt 20 without any new dependency: CSS for the animations, one shared `IntersectionObserver` for scroll reveals, and the browser's Web Animations API where an animation must finish before something else happens.

| Part | Where | What it does |
| --- | --- | --- |
| Motion tokens | `src/index.css` (`@theme static`) | Easing curves (`ease-out-expo`, `ease-out-quart`, `ease-out-back`), durations (fast 160 ms, base 240 ms, slow 480 ms), the default transition, and the `animate-*` utilities with their keyframes. Entrance animations use `animation-fill-mode: backwards`, so they never hold a transform or opacity once they end |
| Reduced motion | `src/index.css` | `--motion` is 1 normally and 0 when the system asks for reduced motion. Keyframes multiply every movement by it, so they become plain fades. Scroll reveals, the hero's slow drift, the count-up and smooth scrolling are turned off |
| Smooth scrolling | `src/index.css` | `scroll-behavior: smooth` (only without reduced motion) and `scroll-padding-top`, so a section reached by a link is not hidden under the sticky header |
| `ScrollManager` | `src/components/layout/ScrollManager.jsx`, rules in `utils/motion.js` (`scrollActionFor`) | A new page opens at the top straight away. Back and Forward restore the earlier position: positions are kept per history entry in `sessionStorage`, and the restore waits until no `aria-busy` loading placeholder is left and the page is tall enough (at most 4 s, and never once the reader scrolls). A `#section` link scrolls to its section. A query-only change (Explore filters) keeps the position |
| `PageTransition` | `src/components/layout/PageTransition.jsx`, in `MainLayout` and `AdminLayout` | A 320 ms fade when the path changes (160 ms with reduced motion). Opacity only: a transform would break the `position: fixed` booking bar on phones |
| Scroll reveal | `src/hooks/useReveal.js`, `src/components/ui/Reveal.jsx` | Cards and sections below the fold fade up as they enter the screen, staggered in reading order (60 ms apart, at most 300 ms). Without `IntersectionObserver`, or with reduced motion, they are shown at once |
| Dialog exit | `src/components/ui/Dialog.jsx` | The dialog and its backdrop animate out before `dialog.close()`, keeping the last content on screen meanwhile. The page stays scroll-locked until the dialog has closed |
| Count-up | `src/hooks/useCountUp.js`, `src/components/admin/StatCard.jsx` | Admin overview figures count up from 0. Screen readers get only the exact figure |

Everything else is CSS on the components: hover lift and image zoom on event cards, the quantity tick and price update on the event page, the booking confirmation, menu and toast entrances, skeleton shimmer, and the hero's text and image entrance.

## Authentication flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as Frontend
    participant A as API
    participant D as Database

    U->>F: Submit login form
    F->>A: POST /api/auth/login {email, password}
    A->>D: Find user by email (with passwordHash)
    A->>A: bcrypt.compare
    A-->>F: 200 {user, token} + Set-Cookie gather_session=JWT<br/>HttpOnly · SameSite=Lax · Path=/api · Secure in production
    F->>F: Keep the user in AuthProvider and set a "may be signed in" hint in localStorage (no token)
    Note over F,A: Later requests send the cookie automatically (withCredentials)
    F->>A: GET /api/auth/me (on page load, if the hint is set)
    A->>A: Verify the JWT (HS256, expiry)
    A->>D: Load the user: deleted users and role changes apply at once
    A-->>F: 200 {user} or 401
    U->>F: Log out
    F->>A: POST /api/auth/logout
    A-->>F: 200 + cookie cleared
```

- **Registration** works the same way. It always creates a `USER`; a `role` in the body is stripped by Zod.
- **The first admin** is created from the command line with `npm run db:create-admin`, using `ADMIN_*` values from `backend/.env`.
- **The JWT holds only the user ID** (`sub`) and the standard timing claims. The role is never trusted from the token.
- **Cross-site request forgery:** a request that changes data and carries the cookie must have an `Origin` (or `Referer`) equal to `CLIENT_URL`. Otherwise it gets 403.
- **API clients** (curl, Postman, the tests) may send `Authorization: Bearer <token>` instead of the cookie. A browser never adds that header on its own, so it needs no origin check.

## Booking workflow

```mermaid
sequenceDiagram
    participant C as Customer
    participant F as Frontend
    participant S as booking.service
    participant D as SQLite

    C->>F: Choose quantity (1–10), confirm
    F->>S: POST /api/events/:id/book {quantity}
    S->>D: BEGIN transaction
    S->>D: Find event
    alt unknown event
        S-->>F: 404 Event not found
    else event date ≤ now
        S-->>F: 400 Bookings are closed for past events
    end
    S->>D: UPDATE events SET availableSeats = availableSeats − q<br/>WHERE id = :id AND availableSeats ≥ q
    alt 0 rows updated
        S-->>F: 409 Only N seats are available / This event is sold out
    end
    S->>D: INSERT booking (userId from session, unit price snapshot, total, CONFIRMED)
    S->>D: COMMIT
    S-->>F: 201 booking
    F-->>C: Confirmation with tickets, total and booking ID
```

**Cancellation** (`POST /api/bookings/:id/cancel`) is also one transaction:

1. Find the booking by ID **and** the signed-in user. Another user's booking answers 404, exactly like an unknown ID.
2. Already `CANCELLED` → 409. Event already started → 400.
3. Move it to `CANCELLED` with `WHERE status = 'CONFIRMED'`. If no row changes, a parallel request won → 409.
4. Add the booking's quantity back to `availableSeats`. If that fails, the status change rolls back too.

Why it is safe under concurrency:

- The seat check and the decrement are one conditional `UPDATE`, so two requests can never both take the last seats.
- The status change is conditional too, so duplicate cancellations restore the seats only once.
- Both are covered by tests that send several requests at once ([test-report.md](test-report.md#key-business-rules-and-the-tests-that-cover-them)).

## Database

Four tables. `users`, `events` and `bookings` are linked by foreign keys with `ON DELETE RESTRICT`. `user_preferences` holds each user's optional Gather Match preferences (at most one row per user, deleted with its user). Money is stored as integer paise. How recommendations are calculated is in [gather-match.md](gather-match.md). The full schema, the ER diagram and the integrity rules are in [database-design.md](database-design.md).

## Configuration

| File | Purpose |
| --- | --- |
| `backend/.env` (from `backend/.env.example`) | `PORT`, `DATABASE_URL`, `TURSO_AUTH_TOKEN` (only for a Turso database), `JWT_SECRET` (required, at least 32 characters), `JWT_EXPIRES_IN`, `CLIENT_URL`, `COOKIE_SAME_SITE`, and the `ADMIN_*` values used only by `db:create-admin` |
| `frontend/.env` (from `frontend/.env.example`) | `VITE_API_URL` and the optional `VITE_SITE_URL`. Everything here reaches the browser, so it never holds secrets |
| `render.yaml` | The production API on Render: build and start commands, health check, and which variables are set in Render's dashboard |
| `frontend/vercel.json` | The production website on Vercel: `/api/*` forwarded to Render, every other path served by the app, security headers |

## What is not built

- **Payments:** a booking is confirmed without payment, and the UI says so.
- **Admin booking list:** there is no admin endpoint for bookings, so the admin overview shows booked tickets (total seats minus available seats) but not a count of bookings.
- **Rate limiting** on login and registration is not in this repository.
- **Server-side rendering:** the frontend is rendered in the browser only ([ui-ux-audit.md](ui-ux-audit.md#limits-of-client-side-rendering)). It is deployed as static files ([deployment-guide.md](deployment-guide.md)).
