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
    USER ||--o| USER_PREFERENCE : "personalises with"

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
        string organizer
        string venue
        string address
        string city
        datetime date "event start date and time"
        int priceInPaise "ticket price, 1 INR = 100 paise"
        int totalSeats
        int availableSeats
        string imageUrl "optional"
        boolean isFeatured "default false"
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

    USER_PREFERENCE {
        string id PK "cuid"
        string userId FK, UK "one profile per user"
        json interests "event category names"
        string preferredCity "optional"
        int minBudgetInPaise "optional"
        int maxBudgetInPaise "optional"
        boolean onlyWithinBudget "default false"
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
| `organizer` | TEXT | Required |
| `venue` | TEXT | Required |
| `address` | TEXT | Required |
| `city` | TEXT | Required, indexed (`events_city_idx`) |
| `date` | DATETIME | Required, indexed (`events_date_idx`) |
| `priceInPaise` | INTEGER | Required |
| `totalSeats` | INTEGER | Required |
| `availableSeats` | INTEGER | Required |
| `imageUrl` | TEXT | Optional |
| `isFeatured` | BOOLEAN | Default `false` |
| `createdAt` | DATETIME | Default `CURRENT_TIMESTAMP` |
| `updatedAt` | DATETIME | Maintained by Prisma |

`category` is stored as text rather than a database enum. The allowed values are enforced by Zod in `backend/src/validators/event.validator.js`, so a new category needs no migration.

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

### `user_preferences`

Gather Match preferences (see [gather-match.md](gather-match.md#preference-data-model)). Optional: a user without a row has not personalised Gather.

| Column | Type | Constraints |
| --- | --- | --- |
| `id` | TEXT | Primary key, `cuid()` |
| `userId` | TEXT | **Foreign key** → `users.id`, `ON DELETE CASCADE`, **unique** |
| `interests` | JSONB | Required. An array of event category names, validated by the API |
| `preferredCity` | TEXT | Optional |
| `minBudgetInPaise` | INTEGER | Optional |
| `maxBudgetInPaise` | INTEGER | Optional |
| `onlyWithinBudget` | BOOLEAN | Default `false` |
| `createdAt` | DATETIME | Default `CURRENT_TIMESTAMP` |
| `updatedAt` | DATETIME | Maintained by Prisma |

## Relationships

- **User 1 — N Booking.** A user can hold many bookings. Every booking belongs to exactly one user.
- **Event 1 — N Booking.** An event can have many bookings. Every booking is for exactly one event.

- **User 1 — 0..1 UserPreference.** A user has at most one Gather Match profile (the unique `userId`), or none.

Both booking foreign keys use `ON DELETE RESTRICT`: a user or event that has bookings cannot be deleted, so booking history is never lost or orphaned. The preference foreign key uses `ON DELETE CASCADE` instead, because preferences are personal settings, not history: they are removed with the account. better-sqlite3 enables SQLite's foreign-key enforcement (`PRAGMA foreign_keys = 1`) by default, so the database itself enforces this rule.

## Design decisions

| Decision | Reason |
| --- | --- |
| Money stored as integer **paise** | Avoids floating-point rounding errors. `total = unit price × quantity` stays exact. Format for display only at the UI edge. |
| `unitPriceInPaise` snapshot on each booking | Changing an event's price later never alters what past customers paid. |
| `availableSeats` stored alongside `totalSeats` | Seat checks and updates become one conditional update inside a transaction, with no aggregate query needed. |
| `status` + `cancelledAt` instead of deleting bookings | Cancellations stay in the booking history. Checking `status` makes it possible to reject a second cancellation. |
| `cuid()` string IDs | Non-sequential, so IDs in URLs do not reveal record counts and cannot be guessed by incrementing. |
| Unique `email` and `code` | Enforced by the database, not only by application checks, so concurrent requests cannot create duplicates. |
| Indexes on `events.date`, `events.category`, `events.city`, `bookings.userId`, `bookings.eventId` | Support upcoming-event listing, category and city filters, booking history and per-event lookups. |
| `city` as its own column, separate from `address` | The location selector and city filter match on an exact value, and `GET /api/events/cities` lists distinct cities without parsing addresses. |
| `isFeatured` flag set by admins | The homepage carousel shows events an admin chose, rather than guessing from other data. |
| Passwords hidden by default | The Prisma client is created with a global `omit: { user: { passwordHash: true } }`. Login is the only query that asks for the hash, so it cannot leak through any other response. |
| Table names mapped to plural snake case (`@@map`) | Conventional SQL table names while keeping Prisma model names singular. |
| Preferences in their own optional table | Most users may never personalise Gather. A missing row is a clear "no profile" state, `users` stays unchanged, and resetting is a simple delete. |
| `interests` as a JSON array, without a column default | SQLite has no list columns, and the list is always read and replaced as a whole, so a join table would add writes without adding queries. The API validates every entry against the category list. The default was left out because Prisma wrote `[]` as `DEFAULT []`, which SQLite stores as an empty string; the service always writes the field. |

## Integrity rules enforced in the service layer

These rules are implemented in `backend/src/services/` and covered by the tests in `backend/tests/`.

**Booking** (`booking.service.js`, one interactive transaction):

1. Load the event. Unknown event → 404. Event date now or earlier → 400.
2. Take the seats with one conditional update:

   ```js
   tx.event.updateMany({
     where: { id: eventId, availableSeats: { gte: quantity } },
     data: { availableSeats: { decrement: quantity } },
   });
   ```

   If no row was updated there were not enough seats → 409. The check and the decrement are one statement, so parallel bookings cannot push `availableSeats` below zero.
3. Create the booking with `unitPriceInPaise` copied from the event and `totalPriceInPaise = unitPriceInPaise × quantity`.

If any step throws, the transaction rolls back and no seats are taken.

**Cancellation** (one interactive transaction):

1. The booking is looked up by its ID **and** the signed-in user. An unknown booking and someone else's booking both answer 404, so the response never reveals that another user's booking exists. Already `CANCELLED` → 409. Event already started → 400.
2. Move the booking to `CANCELLED` with a conditional update (`WHERE status = 'CONFIRMED'`), setting `cancelledAt`. If no row changed, a parallel request got there first → 409.
3. Increment the event's `availableSeats` by the booking's quantity.

**Events** (`event.service.js`):

- `availableSeats` starts equal to `totalSeats` on create.
- `PUT /events/:id` cannot change either seat count. Capacity grows only through add-seats, which increments `totalSeats` and `availableSeats` together.
- Deleting an event with bookings is refused by the foreign key (`P2003`), which the API reports as 409.
- A duplicate `code` is refused by the unique index (`P2002`), reported as 409.

**Validation:** quantities, prices and seat counts are checked as whole numbers within limits by Zod before they reach the database (see [api-documentation.md](api-documentation.md#event-fields)).

## Migrations

| Migration | Description |
| --- | --- |
| `20261211061856_init` | Creates `users`, `events` and `bookings` with their primary keys, unique constraints, foreign keys and indexes |
| `20261211063544_add_event_location_organizer_featured` | Adds `organizer`, `address`, `city` (all required) and `isFeatured` (default `false`) to `events`, and the `events_city_idx` index. SQLite cannot add required columns in place, so Prisma rebuilds the table. It was applied while `events` was empty, as its generated warning requires |
| `20261211155744_add_user_preferences` | Gather Match. Creates `user_preferences` and its unique `userId` index. Nothing else changes, so existing users, events and bookings are untouched. Generated with `--create-only`, tested on a copy of the development database, then applied with `migrate deploy` (2 users, 19 events and 1 booking before and after) |

Apply migrations with `npm run db:deploy` (or `npm run db:migrate` when developing a schema change) from `backend/`.
