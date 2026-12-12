# Gather web app (frontend)

React + Vite client for the Gather event ticket booking system.

> **Status:** implemented and connected to the real API. Every page loads its data from the backend: there is no hard-coded or mock event data in the app. Oxlint reports no warnings, the production build passes, and the main flows were checked in the browser (see [docs/test-report.md](../docs/test-report.md#phase-4-frontend-verification)). 165 unit tests (`npm run test:unit`, all passing on 2026-12-12) cover the pure logic: the Explore and My bookings filters and sorting, the cancellation rule, the post-login redirect, the registration rules, the admin event list and form, page metadata, `robots.txt`, image sizes, the Gather Match preference form and sections ([docs/gather-match.md](../docs/gather-match.md)), and the motion timing and scroll rules. 45 component tests (`npm run test:components`) render the booking flow, the Gather Match preferences form, the route guards, the dialog's closing animation, scroll restoration and scroll reveals in jsdom, with the API services mocked. Other pages and components were checked by hand; see [docs/ui-ux-audit.md](../docs/ui-ux-audit.md).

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
| `npm test` | Both test suites below, one after the other |
| `npm run test:unit` | Unit tests (`*.test.js`) for the Explore and My bookings filter and sort logic, the cancellation rule, the post-login redirect, the registration and admin form rules, page metadata and structured data, `robots.txt`, responsive image candidates and the Gather Match form model (Node's built-in test runner) |
| `npm run test:components` | Component tests (`*.test.jsx`) for the booking flow on the event page, the Gather Match preferences form and the route guards (Vitest with jsdom and React Testing Library, `vitest.config.js`; the API services are mocked) |

## Environment variables

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_URL` | `http://localhost:4000/api` | Base URL of the Gather API. On Vercel it is `/api`, which `vercel.json` forwards to the hosted API |
| `VITE_SITE_URL` | The page's own address | Public address of the site, for canonical links, Open Graph URLs and the `Sitemap` line in `robots.txt`. Set it in production |

Vite exposes `VITE_*` variables to the browser, so never put secrets in this file.

## Routes

| Path | Page | Access |
| --- | --- | --- |
| `/` | Home: featured carousel, categories, popular (or featured) events, upcoming events with quick filters, cities (see [Homepage and discovery](#homepage-and-discovery)) | Public |
| `/events` | Explore: search, category tabs, filters, sorting and Load more, kept in the URL (`?q=&category=&date=&from=&to=&minPrice=&maxPrice=&sort=&page=`). See [Explore events](#explore-events) | Public |
| `/events/:eventId` | Event details and booking | Public (booking needs sign-in) |
| `/for-you` | Gather Match: personalised recommendations with match scores and reasons, and the preferences form. Signed-out visitors see how it works and links to log in or register. See [docs/gather-match.md](../docs/gather-match.md) | Public (recommendations need sign-in) |
| `/login`, `/register` | Sign in, create an account | Signed-out only |
| `/my-bookings` | My bookings: filters, sorting, details and cancellation, kept in the URL (`?filter=&sort=`). See [My bookings](#my-bookings). The old `/bookings` address redirects here | Signed in |
| `/profile` | Account details, shortcuts and Gather Match preferences | Signed in |
| `/admin` | Overview: event figures, tickets booked, next events, low availability. See [Admin dashboard](#admin-dashboard) | Admin |
| `/admin/events` | Manage events: search, category, date and status filters, sorting and pages, kept in the URL (`?q=&category=&from=&to=&status=&sort=&page=`); view, edit, add seats, delete | Admin |
| `/admin/events/new` | Create event | Admin |
| `/admin/events/:eventId/edit` | Edit event | Admin |
| `/about`, `/contact`, `/terms`, `/privacy` | Information pages | Public |
| `*` | Not found | Public |

Route guards (`src/components/routing`):

- `ProtectedRoute` sends signed-out visitors to `/login` and returns them to the page they wanted afterwards.
- `AdminRoute` sends signed-out visitors to `/login` (and back afterwards) and shows a "no access" page, inside the normal site layout, to signed-in customers (the `USER` role). The API enforces the same rule independently with 401 and 403 responses and reads the role from the database, so hiding the admin links is not what protects them.
- `GuestRoute` sends signed-in users away from the login and register pages. It is also the one place that moves a user on after logging in or registering, using `utils/authRedirect.js`: back to the page they came from (only paths inside the app are accepted), with that page's state, or home.

## Authentication

- **Session.** The API sets an HttpOnly `gather_session` cookie on register and login; Axios sends it with `withCredentials`. No script on the page can read the token, and the app never stores it. `localStorage` only holds `gather.session = "1"`, a flag meaning "this browser signed in before", so visitors who never did are not sent to `GET /auth/me` on every load.
- **Restoring a session.** With the flag set, `AuthProvider` starts in a `loading` status and calls `GET /auth/me` once. Until it answers, the navbar shows a placeholder, guarded pages show a spinner, and "Book tickets" stays disabled, so a signed-in user never sees the signed-out interface flash.
- **Session ending.** Any 401 outside login and register ends the session in that tab: a "Your session has ended" toast, then guarded pages redirect to login and come back afterwards. Logging in or out in one tab updates the other open tabs through the `storage` event.
- **Logout.** Calls `POST /auth/logout` to clear the cookie, then clears the user and goes home in one transition, so a guarded page never flashes a login redirect. If the request fails, the user stays signed in (the cookie would still work) and a toast says so.
- **Login and registration.**
  - Validation mirrors the API: name 2–80 characters, a valid email, password 8–72 characters, matching confirmation. Focus moves to the first invalid field.
  - The submit button shows a loading label and a ref blocks double submits.
  - A duplicate email shows on the email field. A failed login shows the API's single message for unknown emails and wrong passwords, so it never reveals whether an account exists.
  - There is no role field, and no "Remember me", because every session already lasts `JWT_EXPIRES_IN`, so the API has no shorter one to choose.
- **Booking after login.** "Log in to book" sends the visitor to `/login` with the event and the chosen quantity in router state. After logging in or registering they return to the event with that quantity selected and a note to confirm. Nothing is booked until they select **Book tickets** again. If a session ends during a booking (401), they are sent to log in the same way.

## API integration

| Service (`src/services`) | Endpoints |
| --- | --- |
| `api.js` | Shared Axios instance: base URL from `VITE_API_URL`, sends the session cookie (`withCredentials`), 60 s timeout (Render says its free API host can take 50 seconds or more to wake up). A 401 outside login and register ends the session |
| `authService.js` | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`. Returns only the user; the token in the response body is ignored |
| `eventService.js` | `GET /events`, `GET /events/search`, `GET /events/cities`, `GET /events/:id`, `GET /events/recommendations`, and the admin `POST /events`, `PUT /events/:id`, `DELETE /events/:id`, `POST /events/:id/add-seats` |
| `bookingService.js` | `POST /events/:id/book`, `GET /bookings/me`, `POST /bookings/:id/cancel` |
| `preferenceService.js` | `GET`, `PUT` and `DELETE /users/me/preferences` (Gather Match) |

Services return the response's `data`. Pages never call Axios directly.

How the app talks to the API:

- **Sign-in state.** `AuthProvider` restores the session on load with `GET /auth/me`, using the HttpOnly cookie (see [Authentication](#authentication)).
- **City.** `CityProvider` holds the selected city (also kept in `localStorage`) and the list of cities from the API.
- **Booking.** The UI mirrors the API's rules:
  - 1–10 tickets, never more than the seats left.
  - No booking for past or sold-out events.
  - Cancellation only for confirmed bookings of events that have not started.

  The API stays the authority. When a booking is refused (400 or 409, for example because someone else took the last seats), the page reloads the event and shows the API's message. When a cancellation is refused, My bookings shows the API's message and reloads the list.
- **No invented confirmations.** Confirmation dialogs show the booking returned by the API, including its real ID.

## Homepage and discovery

Every number and list on the homepage comes from the API. The page makes one `GET /events` request for upcoming events in every city. "Explore by location" uses all of them; every other section is narrowed to the selected city in the browser. The quick filters under "Upcoming events" call `GET /events/search`.

| Section | Data and behaviour |
| --- | --- |
| Featured carousel | Events with `isFeatured`, soonest first. If none are featured, it shows the next 4 upcoming events, labelled "Coming up" instead of "Featured". Each slide shows the image, category, date and time, venue and city, price and a "View event details" button. It has previous and next buttons and dots. It auto-advances, pauses on hover and focus, and stays still under `prefers-reduced-motion` |
| Browse by category | The 7 categories, each with a fixed cover photo and its live count of upcoming events. A tile opens `/events?category=…`. Scrolls sideways on small screens |
| Gather Match band | "Find events made for your interests." with an "Open Gather Match" button to `/for-you` and three category photos (`components/match/MatchPromo.jsx`) |
| Popular right now / Featured events | See the rule below |
| Upcoming events | Soonest first (8 cards), with quick date and category chips that call `GET /events/search`. "View all" opens Explore with the same filters |
| Explore by location | One tile per city that has upcoming events, with its real count and top categories. A tile selects that city and opens Explore. The selected city is marked |

**The "popular" rule.** The API has no popularity field. The app ranks events by tickets actually sold (`totalSeats - availableSeats`, which only counts confirmed bookings). The rail is titled "Popular right now" only when at least 4 upcoming events have bookings (`MIN_RANKED_EVENTS` in `pages/HomePage.jsx`). Until then it shows the admin-featured events under the title "Featured events", so the page never claims a ranking it doesn't have.

**Search** (`components/search/SearchDialog.jsx`). The header's search box (and the search icon on small screens) opens a dialog. Shortcuts: `/`, or Ctrl/⌘ + K.

- Results arrive as you type (from 2 characters, after a 250 ms pause) from `GET /events/search?q=&city=`. The API matches name, venue, category and city, and only returns upcoming events.
- The input is an ARIA combobox: ↑/↓ move through the results, Enter opens one (or the full results in Explore when none is highlighted), and Esc closes.
- Results are scoped to the selected city. A "Search all cities" button clears the city.
- States: category shortcuts before typing, skeleton rows while loading, an empty state with links to all cities and all events, and an error state with "Try again".
- On phones the dialog fills the screen.

**City picker** (`components/layout/CityPicker.jsx`). A popover listbox with "All cities" and the cities from `GET /events/cities`. It supports arrow keys, Home, End and Esc, and closes on an outside click. The choice is kept in `localStorage` and filters the homepage and Explore. The app never asks for the device's location.

## Explore events

`/events` (`pages/ExploreEventsPage.jsx`) searches upcoming events with `GET /api/events/search`.

| Part | Behaviour |
| --- | --- |
| Header | Title, a search box, the selected city and the number of matching events. The search box updates the results 300 ms after typing stops, or straight away on Enter |
| Categories | Tabs for All and the 7 categories. The active tab has a red underline, and a tab updates the results straight away. The row scrolls sideways on small screens |
| Filters | Location, date and ticket price, plus category. Date offers Today, Tomorrow, This weekend, Next 7 days, Next 30 days, a single date or a date range. Price has minimum and maximum fields, with shortcuts. Changes stay a draft until **Apply filters**. A draft with an end date before the start date, or a minimum above the maximum, shows an error and cannot be applied. **Clear all** resets every filter |
| Active filters | One removable chip per filter in use, plus "Clear all". On small screens the Filters button shows how many filters are active |
| Sorting | Recommended; Date: earliest first; Price: low to high; Price: high to low |
| Results | Cards with photo, category, date and time, venue and city, price, and seats left (or "Sold out"). They load 12 at a time, with **Load more** |
| States | Skeleton cards while loading and the image placeholder. Separate empty states for a search with no results, filters with no results, and no upcoming events at all. An error state with "Try again" |

Layout by screen size:

- From 1024 px, the filters are a sticky sidebar.
- Below 1024 px, they open in a bottom-sheet drawer. Closing the drawer without applying discards the changes.
- Cards are one per row on phones, two from 640 px and three from 1280 px.

**How the page uses the API.**

- It sends only the API's own parameters: `q`, `category`, `city`, `from`, `to`, `minPriceInPaise` and `maxPriceInPaise`. Prices are entered in whole rupees and converted to paise. A chosen date becomes the start and end of that local day.
- The API has no sorting or paging parameters. It returns every matching upcoming event, soonest first. The page sorts that list in the browser and shows it 12 at a time, so changing the sort or loading more sends no request.
- **Recommended** puts events an admin marked as featured first, then sorts by date, soonest first. The page shows this rule next to the sort control. No popularity or personal data is behind it.
- Each change of search text, filters or city sends one request. In development, React's StrictMode runs effects twice, so the first load shows two identical requests in the network panel; production builds send one.
- The URL holds the filters, search text, sort and number of loaded pages, so results can be shared and the back button restores them. The city is the app-wide choice from the navbar (kept in `localStorage`), so changing it here also changes it on the homepage.

`utils/exploreFilters.js` reads the URL and drops values the API would reject: an unknown category, a malformed date, a negative price, or an end date before the start date. Its logic is covered by `src/utils/exploreFilters.test.js`.

## My bookings

`pages/MyBookingsPage.jsx` makes one `GET /bookings/me` request. Filtering, counting and sorting all work on that response, in `utils/bookingFilters.js` (covered by `utils/bookingFilters.test.js`). Requests that start while one is in flight share it, so React StrictMode's double mount in development does not send a second one.

| Filter | Shows |
| --- | --- |
| All | Every booking |
| Upcoming events | Confirmed bookings for events that have not started |
| Past events | Confirmed bookings for events that have started |
| Confirmed | Every confirmed booking |
| Cancelled | Every cancelled booking |

The counts on the filter chips are counted from the same response. Sorting: newest bookings first (the default), oldest bookings first, or upcoming events first (events still to come, soonest first, then past events, most recent first). The filter and sort live in the URL, so a reload or the back button keeps them.

- **Cards** show the event image, category, name, date and time, venue and city, tickets, total, booking date, booking ID and a Confirmed or Cancelled badge. Cancelled bookings are greyed out.
- **Details** (`BookingDetailsDialog`) add the venue address, price per ticket, the booking and cancellation times, and a status message: confirmed, already taken place, or cancelled. Prices come from the booking, never from the event's current price.
- **Cancelling** (`CancelBookingDialog`) needs a confirmation that explains the seats go back on sale and the booking stays in the history. Focus starts on "Keep booking". A ref blocks a second request while one is in flight, and Escape cannot close the dialog mid-request. Only the API's 200 response updates the booking and shows the success toast, which reports the restored availability from that response ("300 of 300 seats are now available"). If the API refuses (already cancelled, event started, not found), the dialog shows its message with only a Close button and the list reloads. Network or server errors keep a "Try again" button. After a successful cancellation, focus moves to that booking's "View details" button, or to the results line if the filter no longer shows it.
- **States:** skeleton while loading, an error with "Try again" if the first load fails, a "couldn't refresh" alert that keeps the list if a later load fails, an empty state for no bookings, and one per filter with "Show all bookings".

## Admin dashboard

The admin pages use `AdminLayout`, a separate shell from the public site: a header with the Gather Admin mark, the admin's name and email and the account menu, and a sidebar (`AdminNav`) with Overview, Manage events, Create event, Back to website and Log out. Below 1024 px the sidebar becomes a drawer opened from the menu button. There is no Bookings item, because the API has no admin bookings endpoint.

- **Overview** (`pages/admin/AdminDashboardPage.jsx`) loads `GET /events?includePast=true` once and computes its figures with `summarizeEvents` in `utils/adminEvents.js`: total, upcoming and past events, seats available (upcoming events only, since past ones can't be booked) and tickets booked. Tickets booked is exact: `availableSeats` starts equal to `totalSeats`, only bookings and cancellations change the difference, and adding seats raises both. The number of bookings cannot be derived from events, so its card says it is not available instead of showing an estimate.
- **Manage events** (`pages/admin/ManageEventsPage.jsx`) filters, counts, sorts and pages that one response in the browser (10 per page). The state lives in the URL, so a filtered view survives a reload and "Edit" returns to it. Search matches the name or code; the date range covers whole local days; the status chips count the events that match the other filters. From 768 px the events are a table whose actions column stays pinned on the right; below that they are cards with labelled buttons.
- **Create and edit** share `EventForm`. The date and start time are separate fields, combined into one local date-time for the API. Validation in `eventFormModel.js` mirrors the API's rules, and the API re-checks everything. Editing sends only the fields that changed, and an unchanged past start is allowed so older events can still be corrected. A 409 from the API (code already used) is shown on the code field. After creating, the list opens filtered to the new event's code.
- **Add seats** (`AddSeatsDialog`) accepts a whole number of at least 1 that keeps the total within 100,000 (`validateSeatsToAdd`), previews the result, and reports the new availability in a toast.
- **Delete** (`DeleteEventDialog`) shows the event's name, code, date and venue and starts with focus on "Keep event". If tickets are booked (seen in the seat counts) it explains that the event can't be deleted and offers only Close. An event whose bookings were all cancelled looks unbooked here, so the API's 409 answer switches the dialog to the same explanation.
- Both dialogs ignore Escape and backdrop clicks while a request is running, and a ref blocks a second request before the button is disabled.

## Project structure

```
frontend/
├── public/                     Static files (favicon)
├── src/
│   ├── components/
│   │   ├── ui/                 Button, Badge, Dialog, Alert, form fields, FilterChip, ScrollRail, Skeleton, Spinner, EmptyState, ErrorState,
│   │   │                       Reveal (scroll reveal); Dialog.test.jsx, Reveal.test.jsx
│   │   ├── layout/             Navbar (tabs, search trigger), CityPicker, LocationSelector (Explore's city field), Footer,
│   │   │                       Container, PageHeader, ProfileMenu, Wordmark, ScrollManager (+ ScrollManager.test.jsx), PageTransition
│   │   ├── search/             SearchDialog (live search with keyboard navigation)
│   │   ├── explore/            CategoryNav, SortSelect, ActiveFilters (Explore page)
│   │   ├── events/             EventCard, EventGrid, EventRail, FeaturedCarousel, CategoryTiles, CityTiles, QuickFilters, EventFilters (filter panel),
│   │   │                       BookingPanel, MobileBookingBar, QuantitySelector, AvailabilityMeter, BookingConfirmationDialog
│   │   ├── bookings/           BookingCard, BookingDetailsDialog, CancelBookingDialog, BookingStatusBadge
│   │   ├── admin/              AdminNav, EventForm (+ eventFormModel.js), EventsTable (table and phone cards), StatCard, AddSeatsDialog, DeleteEventDialog
│   │   ├── match/              Gather Match: PreferencesForm (+ PreferencesForm.test.jsx), PreferenceSummary, MatchCollage, MatchPromo (homepage band)
│   │   └── routing/            ProtectedRoute, AdminRoute, GuestRoute (+ routeGuards.test.jsx)
│   ├── context/                AuthProvider, CityProvider, ToastProvider
│   ├── hooks/                  useAuth, useCity, useToast, useAsync, usePageMeta (title, meta tags, JSON-LD), useLogout, useReveal, useCountUp
│   ├── layouts/                MainLayout, AuthLayout, AdminLayout
│   ├── pages/                  Route-level pages (admin pages in pages/admin); EventDetailsPage.test.jsx covers the booking flow
│   ├── services/               API access (see above)
│   ├── utils/                  Formatting (₹ from paise, dates), categories, date and price ranges, event status helpers, post-login redirect, My bookings filters, admin events list (adminEvents.js), Gather Match form and sections (gatherMatch.js), motion timing and scroll rules (motion.js)
│   ├── App.jsx                 Route definitions
│   ├── main.jsx                Entry point and providers
│   └── index.css               Tailwind import (test files excluded from class scanning), design tokens, motion tokens and keyframes
├── index.html
├── vite.config.js
├── vitest.config.js            Component tests: jsdom, *.test.jsx only
├── vitest.setup.js             Unmounts after each test; stand-ins for <dialog> and ResizeObserver, which jsdom lacks
├── .oxlintrc.json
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
| Secondary text | `#6E6E6E` | `text-muted` |
| Border | `#E5E5E5` | `border-line` (also the default border colour) |
| Subtle surface | `#F5F5F4` | `bg-subtle` |
| Accent | `#CF2F2F` (hover `#B52828`, soft `#FDF1F1`) | `text-accent`, `bg-accent`, `bg-accent-soft` |
| Shadows | Card and raised | `shadow-card`, `shadow-raised` |
| Font | Inter (Google Fonts), system sans-serif fallback | `font-sans` |

Tokens are defined once in `src/index.css` with Tailwind 4's `@theme`. The secondary text and accent colours were darkened during the accessibility review so that small text in them reaches 4.5:1 contrast on every surface ([docs/ui-ux-audit.md](../docs/ui-ux-audit.md)). Design rules:

- The accent is used sparingly: event dates, status badges and focus or error states.
- Primary actions are black.
- No gradients (apart from the loading shimmer), no glass effects and few shadows.

Accessibility and responsiveness:

- Pages work from 375 px wide upwards with no horizontal scrolling, and the homepage, header, search and city picker were also checked at 360 px. The admin events table shows as cards below 768 px.
- Small controls (carousel dots, "View all" links) have enlarged tap areas.
- There is a skip link, visible focus rings and labelled form fields.
- Dialogs use the native `<dialog>` element.
- Every animation respects `prefers-reduced-motion` (see [Motion and scrolling](#motion-and-scrolling)).

## Motion and scrolling

Motion is meant to be felt rather than noticed: short, eased, and built from opacity and transforms only. There is no animation library; how it fits together is described in [docs/architecture.md](../docs/architecture.md#motion-and-scrolling).

| Where | What moves |
| --- | --- |
| Whole site | Smooth scrolling to `#sections`; a new page opens at the top; Back and Forward return to the earlier position; a short fade between pages; menus, toasts and dialogs animate in and out |
| Homepage | The featured slide's text rises line by line, its image settles in, the blurred backdrop drifts slowly (desktop only); rails, city tiles and the Gather Match band fade up as they scroll into view |
| Explore | Event cards fade up in a stagger, lift on hover and zoom their image; the filter panel rises in; the phone filter sheet slides up; loading cards shimmer |
| Event details | Header, image, content and booking card enter in sequence; the quantity and total tick up or down; the confirmation's check mark pops in |
| Log in and Register | The card rises in, and the form rises in again when switching between them; field errors slide in |
| My bookings | Booking cards fade up; a cancelled badge fades in |
| Admin | Overview sections rise in and the figures count up; table rows highlight on hover; phone cards fade up |
| Gather Match | The editor and summary rise in; recommendation cards fade up |

Tokens and keyframes live in `src/index.css`; the timing helpers and scroll rules in `src/utils/motion.js` are unit tested. With reduced motion, nothing slides, zooms, drifts or counts up, smooth scrolling is off, and only short fades remain.

## Images

Event images are the `imageUrl` values stored by admins. The optional demo events use photos hot-linked from [Unsplash](https://unsplash.com/license). If an event has no image, or the image fails to load, a neutral placeholder with the category icon is shown instead.

The category tiles use one fixed Unsplash photo per category (set in `src/utils/categories.js`), so a tile never depends on which events exist. These are also hot-linked, so they need internet access; if one fails to load, the tile falls back to the same placeholder.
