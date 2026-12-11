# Database design

Gather uses **SQLite** through **Prisma ORM 7** with the `better-sqlite3` driver adapter. The data lives in a file (`backend/prisma/dev.db` in development and `backend/prisma/test.db` for tests), not in memory.

- Schema: [`backend/prisma/schema.prisma`](../backend/prisma/schema.prisma)
- Migrations: [`backend/prisma/migrations/`](../backend/prisma/migrations)
- Prisma CLI config: [`backend/prisma.config.js`](../backend/prisma.config.js)

## Entity relationship diagram

```mermaid
erDiagram
    USER ||--o{ BOOKING : places
    EVENT ||--o{ BOOKING : "is booked through"

    USER {
        string id PK "cuid"
        string name
        string email UK
        string passwordHash "bcrypt hash, never returned by the API"
        enum role "USER or ADMIN, default USER"
        datetime createdAt
        datetime updatedAt
    }

    EVENT {
        string id PK "cuid"
        string code UK "unique event code"
        string name
        string description
        string category
        string venue
        datetime date "event start date and time"
        int priceInPaise "ticket price, 1 INR = 100 paise"
        int totalSeats
        int availableSeats
        string imageUrl "optional"
        datetime createdAt
        datetime updatedAt
    }

    BOOKING {
        string id PK "cuid"
        string userId FK
        string eventId FK
        int quantity
        int unitPriceInPaise "price snapshot at booking time"
        int totalPriceInPaise
        enum status "CONFIRMED or CANCELLED, default CONFIRMED"
        datetime cancelledAt "set when cancelled"
        datetime createdAt
        datetime updatedAt
    }
```

## Tables

### `users`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | TEXT | Primary key, `cuid()` |
| `name` | TEXT | Required |
| `email` | TEXT | Required, **unique** (`users_email_key`) |
| `passwordHash` | TEXT | Required; bcrypt hash only |
| `role` | TEXT (enum `Role`) | `USER` or `ADMIN`, default `USER` |
| `createdAt` | DATETIME | Default `CURRENT_TIMESTAMP` |
| `updatedAt` | DATETIME | Maintained by Prisma (`@updatedAt`) |

### `events`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | TEXT | Primary key, `cuid()` |
| `code` | TEXT | Required, **unique** (`events_code_key`) |
| `name` | TEXT | Required |
| `description` | TEXT | Required |
| `category` | TEXT | Required, indexed (`events_category_idx`) |
| `venue` | TEXT | Required |
| `date` | DATETIME | Required, indexed (`events_date_idx`) |
| `priceInPaise` | INTEGER | Required |
| `totalSeats` | INTEGER | Required |
| `availableSeats` | INTEGER | Required |
| `imageUrl` | TEXT | Optional |
| `createdAt` | DATETIME | Default `CURRENT_TIMESTAMP` |
| `updatedAt` | DATETIME | Maintained by Prisma |

### `bookings`

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | TEXT | Primary key, `cuid()` |
| `userId` | TEXT | **Foreign key** → `users.id`, `ON DELETE RESTRICT`, indexed |
| `eventId` | TEXT | **Foreign key** → `events.id`, `ON DELETE RESTRICT`, indexed |
| `quantity` | INTEGER | Required |
| `unitPriceInPaise` | INTEGER | Required |
| `totalPriceInPaise` | INTEGER | Required |
| `status` | TEXT (enum `BookingStatus`) | `CONFIRMED` or `CANCELLED`, default `CONFIRMED` |
| `cancelledAt` | DATETIME | Optional |
| `createdAt` | DATETIME | Default `CURRENT_TIMESTAMP` |
| `updatedAt` | DATETIME | Maintained by Prisma |

## Relationships

- **User 1 — N Booking.** A user can hold many bookings. Every booking belongs to exactly one user.
- **Event 1 — N Booking.** An event can have many bookings. Every booking is for exactly one event.

Both foreign keys use `ON DELETE RESTRICT`: a user or event that has bookings cannot be deleted, so booking history is never lost or orphaned. better-sqlite3 enables SQLite's foreign-key enforcement (`PRAGMA foreign_keys = 1`) by default, so the database itself enforces this rule.

## Design decisions

| Decision | Reason |
| --- | --- |
| Money stored as integer **paise** | Avoids floating-point rounding errors. `total = unit price × quantity` stays exact. Format for display only at the UI edge. |
| `unitPriceInPaise` snapshot on each booking | Changing an event's price later never alters what past customers paid. |
| `availableSeats` stored alongside `totalSeats` | Seat checks and updates become one conditional update inside a transaction, with no aggregate query needed. |
| `status` + `cancelledAt` instead of deleting bookings | Cancellations stay in the booking history. Checking `status` makes it possible to reject a second cancellation. |
| `cuid()` string IDs | Non-sequential, so IDs in URLs do not reveal record counts and cannot be guessed by incrementing. |
| Unique `email` and `code` | Enforced by the database, not only by application checks, so concurrent requests cannot create duplicates. |
| Indexes on `events.date`, `events.category`, `bookings.userId`, `bookings.eventId` | Support upcoming-event listing, filtering, booking history and per-event lookups. |
| Table names mapped to plural snake case (`@@map`) | Conventional SQL table names while keeping Prisma model names singular. |

## Integrity rules enforced in the service layer (planned)

These rules belong to the booking and event features, which are not implemented yet. They are listed here so the schema's purpose is clear.

- Booking runs in a transaction: check the event is in the future, decrement `availableSeats` only if enough seats remain, then create the booking with the computed total.
- Cancellation runs in a transaction: only the booking's owner can cancel, only a `CONFIRMED` booking can be cancelled, and the seats are restored to the event.
- Quantities, prices and seat counts are validated as positive integers with Zod before they reach the database.

## Migrations

| Migration | Description |
| --- | --- |
| `20261211061856_init` | Creates `users`, `events` and `bookings` with their primary keys, unique constraints, foreign keys and indexes |

Apply migrations with `npm run db:deploy` (or `npm run db:migrate` when developing a schema change) from `backend/`.
