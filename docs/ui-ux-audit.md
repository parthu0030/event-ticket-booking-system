# UI/UX, responsiveness, SEO and performance audit

Checked on 2026-12-11 against the running API and the development database. Every number below comes from a measurement or a command run during the audit. Nothing is estimated unless it says so.

> **Historical record.** Bundle sizes, test counts and other figures below describe the project at the time of this audit. Later work, such as Gather Match (Prompt 14), changed some of them. The current results are in [test-report.md](test-report.md#final-run-for-submission).

## Contents

- [How the audit was done](#how-the-audit-was-done)
- [Pages reviewed](#pages-reviewed)
- [Responsive issues and fixes](#responsive-issues-and-fixes)
- [Accessibility improvements](#accessibility-improvements)
- [SEO improvements](#seo-improvements)
- [Performance improvements](#performance-improvements)
- [Security checks](#security-checks)
- [Build and test results](#build-and-test-results)
- [Remaining limitations](#remaining-limitations)

## How the audit was done

No browser-testing dependency was added. The checks ran in the Chromium-based browser pane of the Claude desktop app, with viewport emulation at **1920, 1440, 1024, 768, 390 and 360 px**. Small scripts run in the page measured:

- horizontal overflow (`scrollWidth` against `clientWidth` for the page and every element)
- the size of every link, button and form control (WCAG 2.2 target size, minimum 24 × 24 px)
- text contrast, from the computed text and background colours (Tailwind v4 colours are `oklch`, so they were converted through a canvas before the WCAG formula was applied)
- the number of `h1` elements and skipped heading levels
- page titles, `meta` tags, canonical links and JSON-LD
- API requests made by each page (`performance.getEntriesByType('resource')`)
- keyboard focus order and focus visibility (a `focusin` listener recorded each stop's outline)

Flows that change data were checked by hand in the page: booking, cancelling, signing out. Throwaway accounts were used and deleted afterwards (see [Clean-up](#clean-up)).

## Pages reviewed

| Page | Route | Signed in as |
| --- | --- | --- |
| Home | `/` | Signed out and signed in |
| Explore events | `/events`, with and without filters | Signed out and signed in |
| Event details | `/events/:id`, plus an unknown ID | Signed out and signed in |
| Log in, Create account | `/login`, `/register` | Signed out |
| My bookings | `/my-bookings` | Customer |
| Profile | `/profile` | Customer |
| About, Contact, Terms, Privacy | `/about`, `/contact`, `/terms`, `/privacy` (one shared page component) | Either |
| Not found | any unknown path | Either |
| Admin overview | `/admin` | Admin |
| Manage events | `/admin/events` | Admin |
| Create event, Edit event | `/admin/events/new`, `/admin/events/:id/edit` | Admin |

## Responsive issues and fixes

The first pass found **no horizontal page overflow** at any of the six widths. The problems were elsewhere:

| # | Problem found | Where and when | Fix | Result after the fix |
| --- | --- | --- | --- | --- |
| 1 | The fixed mobile booking bar covered the last row of the footer: the copyright line and the legal links could not be read or tapped | Event details below 1024 px | The bar measures its own height with a `ResizeObserver` and publishes it as `--mobile-booking-bar-height`. `body` uses it as bottom padding, and the variable is removed when the page unmounts or the bar hides. This replaced a fixed `pb-32` guess | At 390 px: bar top 681 px, legal links bottom 665 px; body padding 99 px; padding back to 0 on other pages and at 1024 px |
| 2 | The admin events table was 1014 px wide inside a 766 px container, so it scrolled sideways | Manage events, 768–1279 px | The table shows from 1280 px (`xl`). Below that, events are cards: one column on phones, two from 768 px, with the action buttons pinned to the bottom of each card | 1024 px: two 376 px cards per row, no table. 1440 px: table 1182 px in a 1182 px container |
| 3 | "11:00 AM" broke between "11:00" and "AM" | Narrow event cards | `formatTime` joins the time and AM/PM with a non-breaking space (test first, see [TDD record](#tdd-record)) | No wrapped times at 360 px |
| 4 | The "All categories" filter was cut off | Manage events, 360 px | The filter grid is one column below 400 px and two columns from 400 px | Label fully visible at 360 px |
| 5 | Moving keyboard focus into the featured carousel scrolled its section by 79.5 px, showing a dark band from the blurred, scaled background | Home, all widths | The section uses `overflow: clip` instead of `overflow: hidden`, which cannot be scrolled by focus | `scrollTop` stays 0 while tabbing through the carousel |
| 6 | The mobile booking bar showed only "Book · ₹X", so the total for the chosen quantity was not visible next to the button | Event details below 1024 px | The bar shows "₹X per ticket" and "Total ₹Y" (or "Free") above a "Book tickets" / "Log in to book" button. The no-payment note from the desktop ticket panel also shows on mobile | 3 tickets of a ₹149 event: "₹149 per ticket", "Total ₹447"; the confirmation dialog showed ₹447 |

### Touch targets

WCAG 2.2 (2.5.8) asks for targets of at least 24 × 24 px, or enough spacing around them. Measured before → after on phones:

| Control | Before | After |
| --- | --- | --- |
| Back links ("Back to events" and similar) | 20 px tall | 40 px (same visual position, larger hit area) |
| Footer legal links | 20 px | 36 px |
| Footer column links | 20 px | 32 px |
| "Clear all" in the Explore filter sidebar | 20 px | 36 px (the one beside the active-filter chips was already 32 px) |
| City picker button | 32 px | 40 px |
| Small quantity steppers (mobile booking bar) | 36 px | 40 px |
| Small buttons (`size="sm"`) | 36 px | 40 px on phones, 36 px from 640 px |
| Admin "Featured" checkbox | 13–16 px | 20 px; its label is also clickable |
| Dialog close and toast dismiss buttons | Icon-sized | Padded hit area with a visible focus ring |

After the fixes, only two kinds of target are under 24 px in either direction:

- The admin checkbox is 20 × 20 px. Its whole label is clickable, so the real target is wider.
- Booking-card title links are 22 px tall. They have enough space around them for the spacing exception.

## Accessibility improvements

**Colour contrast.** The design tokens failed WCAG AA (4.5:1 for body text) in a few combinations. The tokens were darkened slightly without changing the palette:

| Pair | Before | After |
| --- | --- | --- |
| Muted text (`#737373` → `#6e6e6e`) on the subtle background | 4.35 | 4.67 |
| Muted text on the page background | 4.54 | 4.88 |
| Accent (`#d93636` → `#cf2f2f`) on the page background | 4.44 | 4.90 |
| Accent on the soft accent background | 4.20 | 4.64 |
| White on the accent (primary buttons) | 4.63 | 5.12 |
| Navbar search label, search placeholders, the admin "Not available" value (Tailwind `neutral-400`) | 2.58 (measured) | Muted token or `neutral-500`, 4.5 or more |

A full rescan after the change found **no text under 4.5:1** on any reviewed page at any width.

**Headings and titles**

- The 404 page had no `h1`. `EmptyState` now takes a `headingLevel`, and the 404 and "Event not found" states render it as `h1`.
- My bookings went from `h1` straight to `h3`. Booking cards now use `h2`.
- Every reviewed page now has exactly one `h1` and no skipped levels.
- The About page title read "About Gather · Gather". It is now "About · Gather".

**Keyboard and focus**

- A global `:focus-visible` outline (2 px, ink colour, 2 px offset) applies to anything that has no focus style of its own.
- The home page has 30 tab stops. Each one showed a visible outline, in a logical order.

**Motion.** The featured carousel moves on its own, so it now:

- has a Pause/Play button (WCAG 2.2.2)
- does not autoplay at all when the user's system asks for reduced motion
- uses `aria-live="polite"` only while autoplay is off, so screen readers are not interrupted every few seconds

**Images.** The placeholder shown when an event has no photo is hidden from screen readers when it is decorative (empty `alt`). It keeps `role="img"` and a label when it stands for the event.

**No JavaScript.** `index.html` has a `<noscript>` message instead of a blank page.

## SEO improvements

### Per-page metadata

A new hook, `usePageMeta` in `frontend/src/hooks/usePageMeta.js`, replaced `useDocumentTitle`. On each route it sets:

- `<title>` and `meta description`
- a canonical link
- Open Graph tags: site name, type, title, description, URL, image
- Twitter card tags
- a single JSON-LD block

Private pages get `noindex` and no canonical link. Moving from a private page to a public one removes the `noindex` tag again.

| Page | Title | Indexing |
| --- | --- | --- |
| Home | Gather — Discover events and book tickets | Indexed; WebSite (with a search action for `/events?q=`) and Organization JSON-LD |
| Explore | "Explore events", "Music events", "Events in Mumbai" or "Comedy events in Pune", from the active filters | Indexed. The canonical URL keeps only the category, so every combination of search, date, price and sort counts as one page |
| Event details | The event's name; the description is its date, venue, city and the start of its description (160 characters at most) | Indexed; Event JSON-LD and the event photo as `og:image` |
| About, Contact, Terms, Privacy | Page name | Indexed |
| Log in, Create account, My bookings, Profile, every admin page, 404, unknown event | Page name | `noindex`, no canonical link |

Checked in the browser while signed out:

- `/login`, `/register` and `/my-bookings` (which shows the log-in form) all carry `noindex` and have no canonical link.
- `/` and `/events` have a canonical link and no `robots` tag.

### Structured data only from real event data

`eventJsonLd` in `frontend/src/utils/seo.js` builds a schema.org `Event` from the API record alone:

- **Always:** name, description, start date, venue and address (street and city), URL.
- **Only if the record has one:** image and organizer.
- **Only while the event is upcoming:** an `Offer` with the real price in INR and `InStock` or `SoldOut` from the live seat count.

It never sets ratings, reviews, an end date, performers or a country, because the API has no such fields. A test checks this. `<` is escaped in the JSON, so text from an event cannot close the script tag.

Checked on a real event: the JSON-LD organizer, price (899 INR) and availability matched `GET /api/events/:id` exactly.

### robots.txt

The frontend serves `/robots.txt`, generated by a small Vite plugin in `frontend/vite.config.js`. The plugin answers it in development and writes `dist/robots.txt` in a build. It reuses `robotsTxt()` from `frontend/src/utils/robots.js`, which has 5 tests.

```
User-agent: *
Disallow: /login
Disallow: /register
Disallow: /my-bookings
Disallow: /bookings
Disallow: /profile
Disallow: /admin
Sitemap: http://localhost:4000/api/sitemap.xml
```

The `Sitemap` line is built from `VITE_API_URL`. A relative API URL is resolved against `VITE_SITE_URL`, and the line is left out if no absolute URL can be formed.

### sitemap.xml

`GET /api/sitemap.xml` is a new public endpoint (`backend/src/controllers/sitemap.controller.js`, with 7 tests). It lists:

- the six public pages: `/`, `/events`, `/about`, `/contact`, `/terms`, `/privacy`
- every **upcoming** event, with `<lastmod>` set to the event's `updatedAt`

It never lists past events, sign-in, account, booking or admin pages, or any `/api/` URL. URLs point at the frontend (`CLIENT_URL`), and the response can be cached for one hour.

Checked against the development database: 24 URLs, made up of the 6 public pages and the 18 upcoming events `GET /api/events` returned. No private paths.

### Limits of client-side rendering

Gather is a single-page app, and no server-side rendering or prerendering was added. Changing that would mean a new framework or build step, which the brief rules out without approval.

- **Google and Bing** run JavaScript. They see the titles, descriptions, canonical links and JSON-LD above, but only after rendering, which can delay indexing.
- **Crawlers and link-preview bots that do not run JavaScript** see only the defaults in `index.html`: Slack, WhatsApp, X/Twitter, Facebook, LinkedIn and some smaller search engines. A shared event link previews as "Gather — Discover events and book tickets", without the event's name or photo.
- If this matters, prerender the event pages, or have the server fill in the meta tags in `index.html` for `/events/:id`. Both need a server-side change and approval.
- There is no default `og:image`, because the project has no brand image and none was invented.

## Performance improvements

| Change | Why | Measured result |
| --- | --- | --- |
| Admin pages load on demand (`React.lazy` + `Suspense`) | Customers never need the admin dashboard, forms or tables | Main JS 496.55 kB → 464.20 kB (gzip 151.84 → 145.01 kB). The admin code, about 44 kB, is in 11 separate chunks that load only on `/admin` |
| Responsive images: `srcset` (320–1800 w) and `sizes` on event cards and the event hero | Every card downloaded a fixed 900 px image | Explore cards at 390 px (2x screen): 800 w. Home cards at 1440 px (2x screen): 640 w. On 1x screens the browser can choose smaller files |
| `fetchpriority="high"` on the event hero; `preconnect` to `images.unsplash.com` | The hero is the largest element on the event page | Present in the rendered page |
| The carousel preloads only the next slide's image | It used to preload every featured image as soon as the page opened | Code change; not measured separately |
| No `/events/search` request on the home page without filters | The "Upcoming" section asked for the same events the page had just loaded | On a fresh load, only `/events` and `/events/cities` (plus `/auth/me` when signed in) |

Per the brief, no memoization was added (`React.memo`, `useMemo`, `useCallback`). Lists hold fewer than 20 events, no interaction felt slow, and there was no measured problem for memoization to fix.

The other large dependencies were kept. A source map of the main bundle shows, in unminified source:

- React DOM: 620 kB
- React Router: 365 kB
- Axios: 197 kB
- the app itself: 232 kB

Replacing Axios with `fetch` would shrink the bundle, but it would touch every service and the session-expiry handling. That is a refactor, not a fix.

In development, React StrictMode mounts each component twice, so most requests appear twice in the network log. This does not happen in a production build.

## Security checks

- No `dangerouslySetInnerHTML`, `innerHTML` or `eval` in the frontend.
- No `console` calls outside tests.
- No secret-like strings in the source.
- The only environment variables read in the browser are `VITE_API_URL` and `VITE_SITE_URL`. The built bundle contains none of the backend's variable names.
- `localStorage` holds only the chosen city and a "may be signed in" hint. The old token key is deleted on load.
- Links that open a new tab use `rel="noreferrer"`.
- `AdminRoute` only decides what to show. The API checks the role from the database on every admin request; that is covered by `backend/tests/authorization.test.js` and `events.test.js`.
- The browser console showed only the network errors the checks caused on purpose: 401 from `/auth/me` while signed out, and 404 for an unknown event. There were no script errors or React warnings.

## Build and test results

All runs on 2026-12-11, Node.js 25.2.1.

| Check | Result |
| --- | --- |
| Frontend `npm test` | **119/119 passed**, 0 failed (11 files, 38 suites). Before this audit: 96 |
| Frontend `npm run lint` (Oxlint) | Exit code 0 |
| Frontend `npm run build` | Exit code 0. Main JS 464.20 kB (145.01 kB gzip), CSS 47.89 kB (9.34 kB gzip), admin chunks about 44 kB, `dist/robots.txt` 0.17 kB |
| Backend `npm test` | **180/180 passed**, 0 skipped (12 files, 8.79 s). Before this audit: 173 |
| Backend lint | Not available: the backend has no lint script |

### TDD record

The tests were written first and run red before the code existed.

| Step | Result |
| --- | --- |
| Time formatting and page metadata red | 3 failed (`format.test.js`); `seo.test.js` could not load `seo.js` |
| Time formatting and page metadata green | 15 passed (one test was corrected to use the app's existing date format instead of a hand-written one) |
| Sitemap red | `sitemap.test.js` could not load `utils/sitemap.js`. With the builder in place and no route yet: 3 failed, 4 passed. Two of the 4 check that pages are *absent*, so they pass trivially against a 404 |
| Sitemap green | 7 passed |
| robots.txt red | `robots.test.js` could not load `robots.js` |
| robots.txt green | 5 passed |
| Responsive images red | `images.test.js` failed: `imageSrcSet` was not exported |
| Responsive images green | 2 passed |
| Responsive images, already-sized URL | A third test (a stored URL that already asks for the largest width) was added and fixed. Its red run was not saved, so it is not counted as evidence here. It passes now |
| 800 w candidate red | 1 failed, 2 passed (`800w` missing from the candidates) |
| 800 w candidate green | 3 passed; whole frontend suite 119 passed |

### Clean-up

The checks used three throwaway accounts: `p11-ui@example.com`, created through the register page and made admin for the admin checks; `p11-admin@example.com`; and `p11-customer@example.com`. Their 3 bookings were deleted, and the 2 seats held by the one confirmed booking were given back. Afterwards the development database had 1 user, 19 events and 0 bookings, and every event had all its seats available.

## Remaining limitations

- **Client-side rendering:** see [the SEO section](#limits-of-client-side-rendering). Link previews show the site defaults, not the event.
- **`VITE_SITE_URL` must be set in production.** Without it, canonical and `og:url` links use the address the page was opened on, which is wrong behind a proxy or on a preview domain.
- **The sitemap is served by the API**, on a different host from the site. The `robots.txt` reference makes this valid under the sitemaps.org cross-host rules, but some tools expect `/sitemap.xml` on the site itself; a reverse proxy can map that path to the API.
- **Browsers:** tested only in a Chromium-based browser with viewport emulation. Not in Safari, Firefox or on real phones.
- **Screen readers:** no test with a real screen reader (VoiceOver, NVDA). The accessibility tree, names, roles and live regions were checked instead.
- **No Lighthouse or Core Web Vitals scores.** No such tool is installed and none was added. The performance figures above are bundle sizes, chosen image widths and request counts.
- **Two small targets:** the admin checkbox (20 px, label clickable) and booking-card title links (22 px tall, spacing exception).
