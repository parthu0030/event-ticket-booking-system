# API documentation

Base URL: `http://localhost:4000/api` in development; `https://gather-event-booking.vercel.app/api` on the live site ([deployment-guide.md](deployment-guide.md))

Every example response below was captured from the real API on 2026-12-11 (the session cookie and logout examples in a second capture after the authentication update). The capture ran the Express app in-process against the test database (`backend/prisma/test.db`), which is recreated on every `npm test`. It was not run against development data. The example records ("Asha Rao", "Docs Example Evening") were created for the capture and deleted afterwards. JWTs are shown as `"<jwt>"`.

**Checked against the code for submission (2026-12-11):** all 17 endpoints in the [summary](#endpoint-summary) exist in `backend/src/routes/`, with the access shown. Every one of the 32 status-and-message pairs quoted in this document was found in `backend/src`. The behaviour is covered by the 180 backend tests ([test-report.md](test-report.md#final-run-for-submission)).

**Gather Match (added in Prompt 14, 2026-12-11):** four more endpoints, [described below](#gather-match), bring the total to 21. Their examples were captured the same way, from the real Express app run in-process, but against a throwaway SQLite file that was deleted afterwards. The records shown ("Asha Rao", "Docs Example Jazz Night", "Docs Example Hack Day") were created for that capture. All backend tests, now 262, pass. The algorithm behind the scores is explained in [gather-match.md](gather-match.md).

**Final improvements (Prompt 16, 2026-12-12):** no endpoint was added or changed. The error handler gained the database fallbacks in [Common error responses](#common-error-responses). All 285 backend tests pass.

**Deployment (Prompts 18 and 19, 2026-12-12):** no endpoint was added or changed. The API now also runs live, on a Turso database. Turso reports duplicate records and protected deletes in a different form from a local SQLite file; they are still answered 409 exactly as documented here, which was checked on the live site ([test-report.md](test-report.md#phase-18-production-deployment)). All 297 backend tests pass.

## Contents

- [Conventions](#conventions)
- [Authentication and roles](#authentication-and-roles)
- [Endpoint summary](#endpoint-summary)
- [Health](#health)
- [Sitemap](#sitemap)
- [Auth](#auth)
- [Events (public)](#events-public)
- [Events (admin)](#events-admin)
- [Bookings](#bookings)
- [Gather Match](#gather-match)
- [Data shapes](#data-shapes)

## Conventions

- Requests and responses use JSON (`Content-Type: application/json`).
- Request bodies are limited to **100 kb**.
- CORS allows only the origin configured in `CLIENT_URL` (default `http://localhost:5173`), with credentials, so the browser can send the session cookie.
- The `X-Powered-By` header is disabled.
- **Money is always an integer number of paise** (1 INR = 100 paise). `79900` means ₹799.00.
- Dates are ISO 8601 strings in UTC, for example `2027-01-10T14:30:00.000Z`.
- IDs are `cuid` strings.
- String inputs are trimmed. Emails are lower-cased. Event codes are upper-cased.
- Unknown body fields are ignored (stripped by Zod). In particular, `role` cannot be set through registration.

### Success response

```json
{
  "success": true,
  "message": "Human-readable summary",
  "data": {}
}
```

### Error response

```json
{
  "success": false,
  "message": "Human-readable reason"
}
```

Validation errors (400) add an `errors` array, with one entry per problem. `field` is omitted for errors that do not belong to one field.

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "name", "message": "Name must be at least 2 characters" },
    { "field": "email", "message": "Enter a valid email address" },
    { "field": "password", "message": "Password must be at least 8 characters" }
  ]
}
```

For 5xx errors the message is generic. The underlying cause is logged on the server and never sent to the client.

### Common error responses

| Status | When | Example `message` |
| --- | --- | --- |
| 400 | The request body is not valid JSON | `Malformed JSON request body` |
| 400 | The body or query string fails validation | `Validation failed` (with `errors`) |
| 401 | No token, or the token is invalid, expired or belongs to a deleted user | `Authentication required`, `Invalid or expired token` |
| 403 | The user's role is not allowed to perform the action | `You do not have permission to perform this action` |
| 403 | A request that changes data carries the session cookie but does not come from `CLIENT_URL` | `Request origin not allowed` |
| 404 | No route matches the method and path | `Route not found: GET /api/unknown` |
| 413 | The request body is larger than 100 kb | `request entity too large` |
| 409 | A database conflict no service handled: a duplicate unique value, a foreign-key conflict | `A record with the same unique details already exists`, `This change conflicts with related records` |
| 409 | A database write conflict (retry) | `The request clashed with another change. Please try again.` |
| 404 | The record to change no longer exists, and no service handled it | `The requested record was not found` |
| 500 | Unexpected server error | `Internal server error` |
| 503 | The database is busy or cannot be reached (any endpoint) | `The database is temporarily unavailable. Please try again.` |
| 503 | The database cannot be reached (health check) | `Database is unavailable` |

The 409, 404 and 503 database rows are a safety net (`backend/src/utils/prismaErrors.js`, covered by `tests/errorHandler.test.js`). Endpoints that expect these errors answer with their own, more specific message, listed under each endpoint below. Prisma's own error text, which can name tables, columns and values, is never sent.

## Authentication and roles

Protected endpoints accept a JWT in either of two ways. If both are sent, the `Authorization` header is used.

| Client | How the token is sent |
| --- | --- |
| The Gather web app (browsers) | The `gather_session` cookie, which the API sets on register and login |
| API clients (curl, Postman, tests) | `Authorization: Bearer <jwt>`, using the `token` from the register or login response |

**Session cookie.** `gather_session` is `HttpOnly` (page scripts, including injected ones, cannot read it), `SameSite=Lax` by default (`COOKIE_SAME_SITE`), `Path=/api`, and `Secure` in production. It expires together with the token. `POST /auth/logout` clears it. The web app never stores the token itself.

**Cross-site request protection.** A request that changes data (`POST`, `PUT`, `PATCH`, `DELETE`) and carries the session cookie must come from the frontend: its `Origin` header, or failing that its `Referer`, has to match `CLIENT_URL`. Otherwise the API answers `403 Request origin not allowed` and does nothing. The SameSite policy already stops most cross-site requests; this check is a second layer. Requests with a Bearer token are not checked, because a browser never adds that header by itself.

**Tokens.** Tokens are signed with `JWT_SECRET` using HS256 (tokens using any other algorithm are rejected) and expire after `JWT_EXPIRES_IN` (default `1d`). They carry only the user id (`sub`) and the standard `iat` and `exp` claims.

- On every request the user is loaded from the database, so a deleted account stops working at once and a role change applies at once. The role is never read from the token.
- There are two roles. `USER` is the customer role: everyone who registers publicly gets it, and a `role` field in the request is ignored. `ADMIN` is created with `npm run db:create-admin` (see [backend/README.md](../backend/README.md#creating-an-admin-account)). Admin endpoints check the role on the server; hiding admin links in the web app is not the protection.
- Logging out clears the cookie. Tokens are stateless, so a token copied before logout keeps working until it expires. See [Known limitations](../README.md#known-limitations).

## Endpoint summary

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | Public | API and database status |
| GET | `/sitemap.xml` | Public | XML sitemap of the frontend's public pages and upcoming events |
| POST | `/auth/register` | Public | Create a `USER` (customer) account and sign it in |
| POST | `/auth/login` | Public | Sign in |
| POST | `/auth/logout` | Public | Clear the session cookie |
| GET | `/auth/me` | Signed in | Current user (used to restore a session) |
| GET | `/events` | Public | Upcoming events (optionally include past ones) |
| GET | `/events/search` | Public | Search and filter upcoming events |
| GET | `/events/cities` | Public | Cities that have upcoming events |
| GET | `/events/:id` | Public | One event (past events included) |
| POST | `/events` | Admin | Create an event |
| PUT | `/events/:id` | Admin | Update event details |
| DELETE | `/events/:id` | Admin | Delete an event without bookings |
| POST | `/events/:id/add-seats` | Admin | Increase an event's capacity |
| POST | `/events/:id/book` | Signed in | Book tickets |
| GET | `/bookings/me` | Signed in | The current user's bookings |
| POST | `/bookings/:id/cancel` | Signed in (owner) | Cancel a booking and restore its seats |
| GET | `/users/me/preferences` | Signed in (own only) | Gather Match preferences, or empty defaults |
| PUT | `/users/me/preferences` | Signed in (own only) | Save (replace) Gather Match preferences |
| DELETE | `/users/me/preferences` | Signed in (own only) | Reset Gather Match preferences |
| GET | `/events/recommendations` | Signed in | Upcoming events ranked for the caller, with scores and reasons |

## Health

### `GET /api/health`

Reports whether the API is running and can query the database. No authentication.

**200 OK**

```json
{
  "success": true,
  "message": "Service is healthy",
  "data": {
    "status": "ok",
    "database": "connected",
    "timestamp": "2026-12-11T07:21:19.633Z"
  }
}
```

**503 Service Unavailable** (database query failed, covered by `tests/health.test.js`):

```json
{ "success": false, "message": "Database is unavailable" }
```

## Sitemap

### `GET /api/sitemap.xml`

An [XML sitemap](https://www.sitemaps.org/protocol.html) for search engines. No authentication. The frontend's `robots.txt` points to it. It is built from the database on every request, so new, edited and past events are reflected at once.

- URLs point at the frontend (`CLIENT_URL`), not at the API.
- It lists the public pages `/`, `/events`, `/about`, `/contact`, `/terms` and `/privacy`, then every **upcoming** event as `/events/:id`, with `<lastmod>` set to the event's `updatedAt`.
- It never lists past events, the log-in, registration, booking, profile or admin pages, or any `/api/` URL.
- Unlike the JSON endpoints it does not use the `{ success, data }` envelope.

**200 OK**: `Content-Type: application/xml; charset=utf-8`, `Cache-Control: public, max-age=3600`

```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>http://localhost:5173/</loc></url>
<url><loc>http://localhost:5173/events</loc></url>
<url><loc>http://localhost:5173/about</loc></url>
<url><loc>http://localhost:5173/contact</loc></url>
<url><loc>http://localhost:5173/terms</loc></url>
<url><loc>http://localhost:5173/privacy</loc></url>
<url><loc>http://localhost:5173/events/cmximciuq000cp9rtz8hfii3d</loc><lastmod>2026-12-11T06:42:43.048Z</lastmod></url>
<!-- … one <url> per upcoming event (18 in the development database) … -->
</urlset>
```

Covered by `tests/sitemap.test.js`.

## Auth

### `POST /api/auth/register`

Creates a `USER` (customer) account and signs it in: the response sets the session cookie and also returns the token for API clients.

| Field | Type | Rules |
| --- | --- | --- |
| `name` | string | Required, 2–80 characters after trimming |
| `email` | string | Required, valid email, stored lower-case, must be unique |
| `password` | string | Required, 8–72 characters and at most 72 bytes in UTF-8. bcrypt ignores anything after byte 72, so a longer password is refused: `Password is too long: accented letters and symbols count as more than one character` (for example, 40 × `€` is 40 characters but 120 bytes) |

Any other field, including `role`, is ignored.

Request:

```json
{ "name": "Asha Rao", "email": "Asha@Example.com", "password": "correct-horse-9" }
```

**201 Created**

```
Set-Cookie: gather_session=<jwt>; Path=/api; Expires=Sat, 12 Dec 2026 09:06:22 GMT; HttpOnly; SameSite=Lax
```

```json
{
  "success": true,
  "message": "Account created",
  "data": {
    "user": {
      "id": "cmxinqd7v00005brtk2gfuz68",
      "name": "Asha Rao",
      "email": "asha@example.com",
      "role": "USER",
      "createdAt": "2026-12-11T07:21:19.723Z",
      "updatedAt": "2026-12-11T07:21:19.723Z"
    },
    "token": "<jwt>"
  }
}
```

The password hash is never returned by any endpoint.

| Status | `message` |
| --- | --- |
| 400 | `Validation failed` (field errors, see [Error response](#error-response)) |
| 409 | `An account with this email already exists` |

### `POST /api/auth/login`

| Field | Type | Rules |
| --- | --- | --- |
| `email` | string | Required, valid email |
| `password` | string | Required |

**200 OK**: sets the same `gather_session` cookie as registration and returns the same `data` shape (`user` and `token`), with message `Logged in`. A failed login sets no cookie.

| Status | `message` |
| --- | --- |
| 400 | `Validation failed` |
| 401 | `Invalid email or password` (the same for an unknown email and a wrong password, and the bcrypt comparison runs in both cases so timing does not reveal which) |

### `GET /api/auth/me`

Returns the signed-in user. Requires the session cookie or a Bearer token. The web app calls it on load to restore an earlier session.

**200 OK**

```json
{
  "success": true,
  "message": "Current user",
  "data": {
    "id": "cmxinqd7v00005brtk2gfuz68",
    "name": "Asha Rao",
    "email": "asha@example.com",
    "role": "USER",
    "createdAt": "2026-12-11T07:21:19.723Z",
    "updatedAt": "2026-12-11T07:21:19.723Z"
  }
}
```

| Status | `message` |
| --- | --- |
| 401 | `Authentication required` (no session cookie and no `Bearer` token) |
| 401 | `Invalid or expired token` (bad signature, other algorithm, expired, or the user no longer exists) |

### `POST /api/auth/logout`

Clears the session cookie. It needs no valid session, so an expired or invalid cookie can always be cleared, and it always succeeds. When the request carries the cookie it must come from `CLIENT_URL` (see [Cross-site request protection](#authentication-and-roles)).

**200 OK**

```
Set-Cookie: gather_session=; Path=/api; Expires=Thu, 01 Jan 1970 00:00:00 GMT; HttpOnly; SameSite=Lax
```

```json
{ "success": true, "message": "Logged out", "data": null }
```

| Status | `message` |
| --- | --- |
| 403 | `Request origin not allowed` (the cookie was sent from another origin) |

## Events (public)

### `GET /api/events`

Lists events, soonest first. By default only upcoming events are returned: an event counts as past from the moment it starts, the same rule booking and cancellation use.

| Query | Values | Default |
| --- | --- | --- |
| `includePast` | `true` or `false` | `false` |

**200 OK**: `data` is an array of [Event](#event) objects, message `Events retrieved`.

### `GET /api/events/search`

Searches **upcoming** events, soonest first. Every parameter is optional, empty values are ignored and all given filters are combined (AND).

| Query | Type | Matches |
| --- | --- | --- |
| `q` | string, up to 100 characters | Text contained in the name, venue, category or city (case-insensitive for ASCII letters). Every character is literal: `%` and `_` match only themselves |
| `category` | one of the [categories](#categories) | Exact category |
| `city` | string, up to 60 characters | Exact city |
| `from` | date or date-time | Events starting at or after this moment (inclusive) |
| `to` | date or date-time | Events starting at or before this moment (inclusive). Must not be before `from` |
| `minPriceInPaise` | integer ≥ 0 | Price at least this amount (inclusive) |
| `maxPriceInPaise` | integer ≥ 0 | Price at most this amount (inclusive). Must not be below `minPriceInPaise` |

Example:

```
GET /api/events/search?q=example&category=Music&city=Pune&maxPriceInPaise=100000
```

**200 OK**

```json
{
  "success": true,
  "message": "Events retrieved",
  "data": [
    {
      "id": "cmxinqdg000035brtjlbzpy54",
      "code": "DOCS-EXAMPLE-01",
      "name": "Docs Example Evening",
      "description": "An example event created only to capture API responses for the documentation.",
      "category": "Music",
      "organizer": "Example Organizer",
      "venue": "Example Hall",
      "address": "1 Example Road, Example Nagar",
      "city": "Pune",
      "date": "2027-01-10T14:30:00.000Z",
      "priceInPaise": 79900,
      "totalSeats": 120,
      "availableSeats": 120,
      "imageUrl": null,
      "isFeatured": false,
      "createdAt": "2026-12-11T07:21:20.016Z",
      "updatedAt": "2026-12-11T07:21:20.016Z"
    }
  ]
}
```

**400 Bad Request** for an unknown category, an invalid date or number, an inverted date range (`from must be before to`) or an inverted price range (`minPriceInPaise must not exceed maxPriceInPaise`). The range checks run only once every individual parameter is valid. For example, `?category=Opera&from=2027-02-01&to=2027-01-01` reports only the category:

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "category", "message": "Unknown category" }]
}
```

### `GET /api/events/cities`

Lists each city that has at least one upcoming event, once, alphabetically. The frontend uses it for the location selector.

**200 OK**

```json
{ "success": true, "message": "Cities retrieved", "data": ["Mumbai", "Pune"] }
```

### `GET /api/events/:id`

Returns one [Event](#event), including past events, so links to an event keep working after it has taken place.

| Status | `message` |
| --- | --- |
| 200 | `Event retrieved` |
| 404 | `Event not found` |

## Events (admin)

All four endpoints need a token for a user with the `ADMIN` role.

| Status | `message` |
| --- | --- |
| 401 | `Authentication required` or `Invalid or expired token` |
| 403 | `You do not have permission to perform this action` (signed in as a `USER`) |

### Event fields

| Field | Type | Rules |
| --- | --- | --- |
| `code` | string | Required. 3–30 characters: letters, numbers and hyphens, starting with a letter or number. Upper-cased. Unique |
| `name` | string | Required, 3–120 characters |
| `description` | string | Required, 10–5000 characters |
| `category` | string | Required, one of the [categories](#categories) |
| `organizer` | string | Required, 2–120 characters |
| `venue` | string | Required, 2–120 characters |
| `address` | string | Required, 5–250 characters |
| `city` | string | Required, 2–60 characters |
| `date` | date-time | Required, must be in the future |
| `priceInPaise` | integer | Required, 0 (free) to 10,000,000 (₹1,00,000) |
| `totalSeats` | integer | Required on create only, 1–100,000 |
| `imageUrl` | string or null | Optional `http(s)` URL, at most 2048 characters. `""` is stored as `null` |
| `isFeatured` | boolean | Optional, default `false`. Featured events lead the homepage carousel |

### `POST /api/events`

Creates an event. `availableSeats` starts equal to `totalSeats`.

Request:

```json
{
  "code": "DOCS-EXAMPLE-01",
  "name": "Docs Example Evening",
  "description": "An example event created only to capture API responses for the documentation.",
  "category": "Music",
  "organizer": "Example Organizer",
  "venue": "Example Hall",
  "address": "1 Example Road, Example Nagar",
  "city": "Pune",
  "date": "2027-01-10T14:30:00.000Z",
  "priceInPaise": 79900,
  "totalSeats": 120,
  "imageUrl": null,
  "isFeatured": false
}
```

**201 Created**: `data` is the new [Event](#event) (`"availableSeats": 120`), message `Event created`.

| Status | `message` |
| --- | --- |
| 400 | `Validation failed`. For example: `Event code must be 3-30 characters using letters, numbers and hyphens`, `Event date must be in the future`, `Price cannot be negative`, `An event needs at least 1 seat` |
| 409 | `An event with this code already exists` |

### `PUT /api/events/:id`

Updates any subset of the [event fields](#event-fields) except `totalSeats`. Send only the fields that change.

Seat counts cannot be changed here. They change only through bookings, cancellations and add-seats, so `availableSeats` always stays consistent with confirmed bookings. `totalSeats` and `availableSeats` in the body are ignored.

Request:

```json
{ "name": "Docs Example Evening (Late Show)", "priceInPaise": 89900 }
```

**200 OK**: the updated [Event](#event), message `Event updated`. A price change does not affect existing bookings, which keep the price they were booked at.

| Status | `message` |
| --- | --- |
| 400 | `Validation failed`. An empty body gives `Provide at least one field to update` |
| 404 | `Event not found`, including when another request deletes the event at the same moment |
| 409 | `An event with this code already exists` |

### `DELETE /api/events/:id`

Deletes an event that has **no bookings** (confirmed or cancelled). Events with bookings are kept so booking history is never lost. This is enforced by the database's `ON DELETE RESTRICT` foreign key.

**200 OK**

```json
{ "success": true, "message": "Event deleted", "data": null }
```

| Status | `message` |
| --- | --- |
| 404 | `Event not found`, including when another request deletes the event at the same moment |
| 409 | `This event has bookings and cannot be deleted` |

### `POST /api/events/:id/add-seats`

Adds seats to both `totalSeats` and `availableSeats`. The new total may not exceed 100,000, the same limit as `totalSeats` on create. The check and the increment are one conditional update (`totalSeats <= 100000 − seats`), so two concurrent requests cannot push an event past the limit.

| Field | Type | Rules |
| --- | --- | --- |
| `seats` | integer | Required, 1–100,000 (a JSON number; `"50"`, `2.5`, `0` and negative values are rejected) |

Request:

```json
{ "seats": 30 }
```

**200 OK**: the updated [Event](#event), message `Seats added`. In the capture, 120/120 seats became 150/150.

| Status | `message` |
| --- | --- |
| 400 | `Validation failed`, for example `Add at least 1 seat` or `Seats must be a whole number` |
| 400 | `Total seats cannot exceed 100000 (this event has 99990)` when the addition would pass the limit (the exact body is asserted in `tests/events.test.js`) |
| 404 | `Event not found` |

## Bookings

All booking endpoints need a signed-in user (the session cookie or a Bearer token). The user always comes from that session, never from the request body or URL. Booking and cancellation each run inside one database transaction.

### `POST /api/events/:id/book`

Books tickets for the signed-in user.

| Field | Type | Rules |
| --- | --- | --- |
| `quantity` | integer | Required, 1–10 |

How it works:

1. The event must exist and must not have started.
2. Seats are taken with one conditional update: `availableSeats` is decremented only where `availableSeats >= quantity`. Concurrent requests therefore can never oversell (covered by a test that fires parallel bookings for the last seats).
3. The booking stores the current price as `unitPriceInPaise`, and `totalPriceInPaise = unitPriceInPaise × quantity`.

There is no payment step: a booking is confirmed immediately.

Request:

```json
{ "quantity": 2 }
```

**201 Created**

```json
{
  "success": true,
  "message": "Booking confirmed",
  "data": {
    "id": "cmxisgxl10003c3rtzet6afz5",
    "userId": "cmxisgxic0001c3rtssvub8oh",
    "eventId": "cmxisgxf90000c3rtcv63mkux",
    "quantity": 2,
    "unitPriceInPaise": 89900,
    "totalPriceInPaise": 179800,
    "status": "CONFIRMED",
    "cancelledAt": null,
    "createdAt": "2026-12-11T09:33:57.637Z",
    "updatedAt": "2026-12-11T09:33:57.637Z",
    "event": {
      "id": "cmxisgxf90000c3rtcv63mkux",
      "code": "DOCS-EXAMPLE-01",
      "name": "Docs Example Evening (Late Show)",
      "category": "Music",
      "date": "2027-01-10T14:30:00.000Z",
      "venue": "Example Hall",
      "address": "1 Example Road, Example Nagar",
      "city": "Pune",
      "imageUrl": null,
      "availableSeats": 148,
      "totalSeats": 150
    }
  }
}
```

| Status | `message` |
| --- | --- |
| 400 | `Validation failed`, for example `Book at least 1 ticket`, `Quantity must be a whole number`, `You can book up to 10 tickets at a time` |
| 400 | `Bookings are closed for past events` |
| 401 | `Authentication required` |
| 404 | `Event not found` |
| 409 | `This event is sold out`, `Only 1 seat is available` or `Only N seats are available` |

### `GET /api/bookings/me`

Lists the signed-in user's bookings (confirmed and cancelled), newest first. Each booking includes a summary of its event, in the same shape as the booking response above, including the event's current `availableSeats` and `totalSeats`. Other users' bookings are never included, and cancelled bookings are kept rather than deleted, with the quantity and prices they were booked at.

**200 OK**: `data` is an array of [Booking](#booking) objects, message `Bookings retrieved`. A user with no bookings gets `"data": []`.

| Status | `message` |
| --- | --- |
| 401 | `Authentication required` |

### `POST /api/bookings/:id/cancel`

Cancels one of the signed-in user's bookings and returns its seats to the event. No request body.

Rules, checked inside one transaction:

1. The booking is looked up by ID **and** the signed-in user, so another user's booking answers `404 Booking not found`, exactly like an ID that does not exist. The response never reveals that someone else's booking exists, or its status.
2. It must still be `CONFIRMED` (409).
3. Its event must not have started (400).
4. The status change is a conditional update (`WHERE id = … AND userId = … AND status = 'CONFIRMED'`), so two simultaneous cancellations of the same booking restore the seats only once (covered by a test that sends five at once: one 200, four 409).
5. The event's `availableSeats` goes up by exactly the booking's `quantity`. If that update fails, the whole transaction rolls back and the booking stays `CONFIRMED` (covered by a test that makes the seat update fail).

The booking is never deleted: its `quantity`, `unitPriceInPaise`, `totalPriceInPaise` and `createdAt` stay as they were booked, even if the event's price has changed since.

**200 OK**: the booking with `"status": "CANCELLED"` and `cancelledAt` set, message `Booking cancelled`. `event.availableSeats` is the availability after the seats were restored: in this capture 148 of 150 after booking, and 150 of 150 after cancelling.

```json
{
  "success": true,
  "message": "Booking cancelled",
  "data": {
    "id": "cmxisgxl10003c3rtzet6afz5",
    "userId": "cmxisgxic0001c3rtssvub8oh",
    "eventId": "cmxisgxf90000c3rtcv63mkux",
    "quantity": 2,
    "unitPriceInPaise": 89900,
    "totalPriceInPaise": 179800,
    "status": "CANCELLED",
    "cancelledAt": "2026-12-11T09:33:57.649Z",
    "createdAt": "2026-12-11T09:33:57.637Z",
    "updatedAt": "2026-12-11T09:33:57.649Z",
    "event": {
      "id": "cmxisgxf90000c3rtcv63mkux",
      "code": "DOCS-EXAMPLE-01",
      "name": "Docs Example Evening (Late Show)",
      "category": "Music",
      "date": "2027-01-10T14:30:00.000Z",
      "venue": "Example Hall",
      "address": "1 Example Road, Example Nagar",
      "city": "Pune",
      "imageUrl": null,
      "availableSeats": 150,
      "totalSeats": 150
    }
  }
}
```

| Status | `message` |
| --- | --- |
| 400 | `Bookings for past events cannot be cancelled` |
| 401 | `Authentication required` |
| 403 | `Request origin not allowed` (cookie sent from another origin) |
| 404 | `Booking not found` (no such booking, or it belongs to another user) |
| 409 | `This booking is already cancelled` |

## Gather Match

Personalised recommendations for the signed-in user. All four endpoints use the session (cookie or Bearer token) to decide whose data they handle: there is no user id in the path, and a `userId` in a body is ignored. Cookie requests that change data go through the same origin check as every other endpoint. How the scores are calculated is in [gather-match.md](gather-match.md#scoring-formula).

### Preferences object

| Field | Type | Notes |
| --- | --- | --- |
| `interests` | string[] | Event [categories](#categories), in the order chosen; duplicates are removed |
| `preferredCity` | string or null | 2–60 characters, trimmed; `null` means any city |
| `minBudgetInPaise`, `maxBudgetInPaise` | integer or null | 0 to 10000000 (₹1,00,000); `null` means no bound; the minimum may not exceed the maximum |
| `onlyWithinBudget` | boolean | `true` leaves out events outside the budget; needs at least one bound |
| `saved` | boolean | Read only. `false` when the user has no profile (never saved, or reset) |
| `updatedAt` | date-time or null | Read only |

### `GET /api/users/me/preferences`

Returns the caller's preferences. A user who has not saved any gets the defaults below, not an error.

**200 OK**

```json
{
  "success": true,
  "message": "Preferences retrieved",
  "data": {
    "interests": [],
    "preferredCity": null,
    "minBudgetInPaise": null,
    "maxBudgetInPaise": null,
    "onlyWithinBudget": false,
    "saved": false,
    "updatedAt": null
  }
}
```

| Status | `message` |
| --- | --- |
| 401 | `Authentication required` |

### `PUT /api/users/me/preferences`

Replaces the caller's preferences (creating the profile the first time). Every field is optional; a field left out is stored as not set, so send the whole profile.

```json
{
  "interests": ["Music", "Technology"],
  "preferredCity": "Mumbai",
  "minBudgetInPaise": null,
  "maxBudgetInPaise": 150000,
  "onlyWithinBudget": false
}
```

**200 OK**

```json
{
  "success": true,
  "message": "Preferences saved",
  "data": {
    "interests": [
      "Music",
      "Technology"
    ],
    "preferredCity": "Mumbai",
    "minBudgetInPaise": null,
    "maxBudgetInPaise": 150000,
    "onlyWithinBudget": false,
    "saved": true,
    "updatedAt": "2026-12-11T16:13:03.010Z"
  }
}
```

**400 Bad Request** (minimum above maximum)

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "maxBudgetInPaise",
      "message": "Minimum budget must not be more than the maximum budget"
    }
  ]
}
```

| Status | `message` |
| --- | --- |
| 400 | `Validation failed`. Possible `errors`: `Minimum budget must not be more than the maximum budget`, `Set a budget before choosing to see only events within it`, `Interests must be from: …`, `Interests must be a list of categories`, `Maximum budget cannot be negative`, `Maximum budget must be a whole number of paise`, `Maximum budget cannot exceed ₹1,00,000` (the same for the minimum), `Preferred city must be text`, `Preferred city must be at least 2 characters`, `Preferred city must be at most 60 characters`, `onlyWithinBudget must be true or false` |
| 401 | `Authentication required` |
| 403 | `Request origin not allowed` (cookie sent from another origin) |

### `DELETE /api/users/me/preferences`

Resets Gather Match by deleting the caller's profile. Succeeds when there is nothing to delete.

**200 OK**

```json
{
  "success": true,
  "message": "Preferences reset",
  "data": {
    "interests": [],
    "preferredCity": null,
    "minBudgetInPaise": null,
    "maxBudgetInPaise": null,
    "onlyWithinBudget": false,
    "saved": false,
    "updatedAt": null
  }
}
```

### `GET /api/events/recommendations`

Upcoming events ranked for the caller from their saved preferences. Started and sold-out events are never included. With preferences, only events matching at least one of them are returned (and only events inside the budget when `onlyWithinBudget` is `true`). Without preferences, `personalized` is `false` and every bookable upcoming event is returned, soonest first, with empty sections.

- `recommendations` is ranked by `score` (highest first), then date, name and id.
- `event` is the stored event, unchanged ([Event](#event)).
- `breakdown` adds up to `score`.
- `sections` lists event ids for the For You page; an event appears in at most one section, and `total` counts all recommendations matching that section's preference.

**200 OK** (the second recommendation's event is shortened here)

```json
{
  "success": true,
  "message": "Recommendations retrieved",
  "data": {
    "personalized": true,
    "preferences": {
      "interests": [
        "Music",
        "Technology"
      ],
      "preferredCity": "Mumbai",
      "minBudgetInPaise": null,
      "maxBudgetInPaise": 150000,
      "onlyWithinBudget": false,
      "saved": true,
      "updatedAt": "2026-12-11T16:13:03.010Z"
    },
    "scoring": {
      "maxScore": 100,
      "weights": {
        "interest": 40,
        "city": 25,
        "budget": 20,
        "upcoming": 10,
        "availability": 5
      }
    },
    "recommendations": [
      {
        "event": {
          "id": "cmxj6q5xs0001dirtn6o4xgqd",
          "code": "DOCS-JAZZ",
          "name": "Docs Example Jazz Night",
          "description": "An example event created for the API documentation capture.",
          "category": "Music",
          "organizer": "Docs Example Organiser",
          "venue": "Example Hall",
          "address": "1 Example Road, Example Nagar",
          "city": "Mumbai",
          "date": "2026-12-16T14:30:00.000Z",
          "priceInPaise": 79900,
          "totalSeats": 120,
          "availableSeats": 120,
          "imageUrl": "https://example.com/docs-example.jpg",
          "isFeatured": false,
          "createdAt": "2026-12-11T16:13:02.992Z",
          "updatedAt": "2026-12-11T16:13:02.992Z"
        },
        "score": 100,
        "breakdown": {
          "interest": 40,
          "city": 25,
          "budget": 20,
          "upcoming": 10,
          "availability": 5
        },
        "matches": {
          "interest": true,
          "city": true,
          "budget": true
        },
        "reasons": [
          "Matches your interest in Music.",
          "Happening in your preferred city.",
          "Fits your budget.",
          "Happening in the next 7 days."
        ]
      },
      {
        "event": {
          "id": "cmxj6q5xt0002dirtqo1kegi1",
          "name": "Docs Example Hack Day",
          "…": "the full stored event, as above"
        },
        "score": 48,
        "breakdown": {
          "interest": 40,
          "city": 0,
          "budget": 0,
          "upcoming": 3,
          "availability": 5
        },
        "matches": {
          "interest": true,
          "city": false,
          "budget": false
        },
        "reasons": [
          "Matches your interest in Technology."
        ]
      }
    ],
    "sections": {
      "bestMatches": {
        "eventIds": [
          "cmxj6q5xs0001dirtn6o4xgqd",
          "cmxj6q5xt0002dirtqo1kegi1"
        ],
        "total": 2
      },
      "interests": {
        "eventIds": [],
        "total": 2
      },
      "budget": {
        "eventIds": [],
        "total": 1
      },
      "city": {
        "eventIds": [],
        "total": 1
      }
    }
  }
}
```

| Status | `message` |
| --- | --- |
| 401 | `Authentication required` |
| 401 | `Invalid or expired token` |

## Data shapes

### User

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | cuid |
| `name` | string | |
| `email` | string | Lower-case |
| `role` | `"USER"` or `"ADMIN"` | |
| `createdAt`, `updatedAt` | date-time | |

### Event

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | cuid |
| `code` | string | Unique, upper-case |
| `name`, `description`, `category`, `organizer`, `venue`, `address`, `city` | string | |
| `date` | date-time | Start date and time |
| `priceInPaise` | integer | Price of one ticket. `0` means free |
| `totalSeats` | integer | Capacity |
| `availableSeats` | integer | Seats not held by confirmed bookings |
| `imageUrl` | string or null | |
| `isFeatured` | boolean | |
| `createdAt`, `updatedAt` | date-time | |

### Booking

| Field | Type | Notes |
| --- | --- | --- |
| `id`, `userId`, `eventId` | string | cuid |
| `quantity` | integer | 1–10 |
| `unitPriceInPaise` | integer | Ticket price when booked |
| `totalPriceInPaise` | integer | `unitPriceInPaise × quantity` |
| `status` | `"CONFIRMED"` or `"CANCELLED"` | |
| `cancelledAt` | date-time or null | |
| `createdAt`, `updatedAt` | date-time | |
| `event` | object | `id`, `code`, `name`, `category`, `date`, `venue`, `address`, `city`, `imageUrl`, and the event's current `availableSeats` and `totalSeats` |

### Categories

`Music`, `Comedy`, `Sports`, `Workshops`, `Technology`, `Art & Culture`, `Food & Lifestyle`

The list is defined in `backend/src/validators/event.validator.js`, and the frontend keeps a matching list with icons in `frontend/src/utils/categories.js`.

## Examples with curl

```bash
# Register (keep the returned token)
curl -s -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Your Name","email":"you@example.com","password":"a-long-password"}'

# Search upcoming comedy events in Mumbai up to ₹1,000
curl -s "http://localhost:4000/api/events/search?category=Comedy&city=Mumbai&maxPriceInPaise=100000"

# Book two tickets
curl -s -X POST http://localhost:4000/api/events/<eventId>/book \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <token>" \
  -d '{"quantity":2}'
```
