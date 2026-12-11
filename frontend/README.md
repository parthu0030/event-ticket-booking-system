# Gather web app (frontend)

React + Vite client for the Gather event ticket booking system.

> **Status:** implemented and connected to the real API. Every page loads its data from the backend: there is no hard-coded or mock event data in the app. Oxlint reports no warnings, the production build passes, and the main flows were checked in the browser (see [docs/TEST_REPORT.md](../docs/TEST_REPORT.md#phase-4-frontend-verification)). There is no automated frontend test suite.

## Requirements

- Node.js 22.12 or newer (Node 24 LTS recommended; verified on Node 25.2.1)
- The backend running on http://localhost:4000 (see [backend/README.md](../backend/README.md))

A new database has no events. Create them as an admin, or load the optional demo events with `npm run db:seed:demo` in `backend/`.

## Setup

```bash
npm install
cp .env.example .env
npm run dev        # http://localhost:5173
```

The dev server uses `strictPort`. If port 5173 is busy it stops with an error instead of moving to another port, because the API's CORS setting expects `http://localhost:5173`.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the production build |
| `npm run lint` | Lint with Oxlint |

## Environment variables

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:4000/api` | Base URL of the Gather API |

Vite exposes `VITE_*` variables to the browser, so never put secrets in this file.

## Routes

| Path | Page | Access |
| --- | --- | --- |
| `/` | Home: featured carousel, categories, popular events, all events with quick filters | Public |
| `/events` | Explore: search and filters, kept in the URL (`?q=&category=&date=&price=`) | Public |
| `/events/:eventId` | Event details and booking | Public (booking needs sign-in) |
| `/login`, `/register` | Sign in, create an account | Signed-out only |
| `/bookings` | My bookings: all, upcoming, past, cancelled; details and cancellation | Signed in |
| `/profile` | Account details and shortcuts | Signed in |
| `/admin` | Dashboard: live statistics, next events, low availability | Admin |
| `/admin/events` | Manage events: search, status filter, edit, add seats, delete | Admin |
| `/admin/events/new` | Create event | Admin |
| `/admin/events/:eventId/edit` | Edit event | Admin |
| `/about`, `/contact`, `/terms`, `/privacy` | Information pages | Public |
| `*` | Not found | Public |

Route guards (`src/components/routing`):

- `ProtectedRoute` sends signed-out visitors to `/login` and returns them to the page they wanted afterwards.
- `AdminRoute` shows a "no access" page to signed-in users without the `ADMIN` role. The API enforces the same rule independently with 403 responses.
- `GuestRoute` sends signed-in users away from the login and register pages.

## API integration

| Service (`src/services`) | Endpoints |
| --- | --- |
| `api.js` | Shared Axios instance: base URL from `VITE_API_URL`, `Authorization: Bearer` header, 10 s timeout. A 401 on an authenticated request clears the session |
| `authService.js` | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` |
| `eventService.js` | `GET /events`, `GET /events/search`, `GET /events/cities`, `GET /events/:id`, and the admin `POST /events`, `PUT /events/:id`, `DELETE /events/:id`, `POST /events/:id/add-seats` |
| `bookingService.js` | `POST /events/:id/book`, `GET /bookings/me`, `POST /bookings/:id/cancel` |

Services return the response's `data`. Pages never call Axios directly.

How the app talks to the API:

- **Sign-in state.** `AuthProvider` restores the session on load with `GET /auth/me` and stores the JWT in `localStorage`.
- **City.** `CityProvider` holds the selected city (also kept in `localStorage`) and the list of cities from the API.
- **Booking.** The UI mirrors the API's rules:
  - 1–10 tickets, never more than the seats left.
  - No booking for past or sold-out events.
  - Cancellation only for confirmed bookings of events that have not started.

  The API stays the authority. When a booking is refused (400 or 409, for example because someone else took the last seats), the page reloads the event and shows the API's message.
- **No invented confirmations.** Confirmation dialogs show the booking returned by the API, including its real ID.

## Project structure

```
frontend/
├── public/                     Static files (favicon)
├── src/
│   ├── components/
│   │   ├── ui/                 Button, Badge, Dialog, Alert, form fields, FilterChip, ScrollRail, Skeleton, Spinner, EmptyState, ErrorState
│   │   ├── layout/             Navbar (city selector, search, tabs), Footer, Container, PageHeader, ProfileMenu, Wordmark
│   │   ├── events/             EventCard, EventGrid, EventRail, FeaturedCarousel, CategoryTiles, QuickFilters, EventFilters,
│   │   │                       BookingPanel, MobileBookingBar, QuantitySelector, AvailabilityMeter, BookingConfirmationDialog
│   │   ├── bookings/           BookingCard, BookingDetailsDialog, CancelBookingDialog, BookingStatusBadge
│   │   ├── admin/              EventForm (+ eventFormModel.js), EventsTable, StatCard, AddSeatsDialog, DeleteEventDialog
│   │   └── routing/            ProtectedRoute, AdminRoute, GuestRoute
│   ├── context/                AuthProvider, CityProvider, ToastProvider
│   ├── hooks/                  useAuth, useCity, useToast, useAsync, useDocumentTitle
│   ├── layouts/                MainLayout, AuthLayout, AdminLayout
│   ├── pages/                  Route-level pages (admin pages in pages/admin)
│   ├── services/               API access (see above)
│   ├── utils/                  Formatting (₹ from paise, dates), categories, date and price ranges, event status helpers
│   ├── App.jsx                 Route definitions
│   ├── main.jsx                Entry point and providers
│   └── index.css               Tailwind import and design tokens
├── index.html
├── vite.config.js
└── .env.example
```

## Design system

The layout patterns follow familiar event-booking apps (BookMyShow for the flow, District for the visual style):

- a two-row header with a city selector, search and a tab row
- a featured carousel with a blurred backdrop
- tall category tiles and portrait event cards
- chip filters
- a details page with a sticky booking card

Gather keeps its own wordmark, colours and typography, and uses none of their branding, logos or assets.

| Token | Value | Tailwind utilities |
| --- | --- | --- |
| Background | `#FAFAF9` | `bg-canvas` |
| Text, primary buttons | `#171717` | `text-ink`, `bg-ink` |
| Secondary text | `#737373` | `text-muted` |
| Border | `#E5E5E5` | `border-line` (also the default border colour) |
| Subtle surface | `#F5F5F4` | `bg-subtle` |
| Accent | `#D93636` (hover `#BD2B2B`, soft `#FDF1F1`) | `text-accent`, `bg-accent`, `bg-accent-soft` |
| Shadows | Card and raised | `shadow-card`, `shadow-raised` |
| Font | Inter (Google Fonts), system sans-serif fallback | `font-sans` |

Tokens are defined once in `src/index.css` with Tailwind 4's `@theme`. Design rules:

- The accent is used sparingly: event dates, status badges and focus or error states.
- Primary actions are black.
- No gradients, no glass effects and few shadows.

Accessibility and responsiveness:

- Pages work from 375 px wide upwards with no horizontal scrolling. The admin table scrolls inside its own card on small screens.
- There is a skip link, visible focus rings and labelled form fields.
- Dialogs use the native `<dialog>` element.
- The carousel respects `prefers-reduced-motion`.

## Images

Event images are the `imageUrl` values stored by admins. The optional demo events use photos hot-linked from [Unsplash](https://unsplash.com/license). If an event has no image, or the image fails to load, a neutral placeholder with the category icon is shown instead.
