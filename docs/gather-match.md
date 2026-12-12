# Gather Match

**Find events that match your vibe.**

Gather Match is Gather's personalised event discovery. A signed-in user can tell Gather what they love (interests), where they want to go (a preferred city) and what they want to spend (a budget). Gather then ranks upcoming events for them and says why each one made the list.

It is a **transparent, rule-based recommendation engine**. It is not machine learning and not generative AI, and it calls no external service. Every point in a score comes from a stored event field (category, city, price, date, seats) compared with the preferences the user saved. The same inputs always give the same ranking.

## Contents

- [User journey](#user-journey)
- [Interests and event categories](#interests-and-event-categories)
- [Preference data model](#preference-data-model)
- [Recommendation algorithm](#recommendation-algorithm)
- [Scoring formula](#scoring-formula)
- [Configuration](#configuration)
- [API endpoints](#api-endpoints)
- [Frontend](#frontend)
- [Privacy considerations](#privacy-considerations)
- [Test coverage](#test-coverage)
- [Known limitations](#known-limitations)
- [Files](#files)

## User journey

1. **Discover it.** "For You" sits in the main navigation, beside Explore events. The homepage also has a "Find events made for your interests." band that links to `/for-you`.
2. **Signed-out visitors** see what Gather Match is and how it works. They are invited to log in or create an account and are brought back to `/for-you` afterwards. Gather Match needs no data from them.
3. **Onboarding is optional.** After registering, a new user with no page to return to lands on `/for-you`, where a "Welcome to Gather. What are you into?" form is open. **Skip for now** closes it, and Gather works exactly as before. A user who registered while booking an event still goes back to that event, as before.
4. **No preferences yet.** The page shows "Coming up next": real upcoming events with seats left, soonest first, without scores. A **Personalise Gather** button opens the form.
5. **Set preferences.** Choose any number of interests, a preferred city from the list of cities that have events (no location access is ever requested), a minimum and/or maximum budget, and optionally "Only show events within my budget". Every part is optional.
6. **See matches.** After saving, the recommendations reload in place, with no page reload. They appear in up to four sections: Best Matches, Based on Your Interests, Within Your Budget and Happening in Your City. Each card shows the event photo, name, category, date, venue, price, seats left, its match score and up to two reasons. Each card links to the existing event details page, where booking works as before.
7. **Change or reset any time.** Use **Edit preferences** on `/for-you`, or the "Gather Match preferences" section on the Profile page. **Reset preferences** deletes the profile, and the page goes back to "Coming up next".

## Interests and event categories

Interests are **Gather's event categories**: Music, Comedy, Sports, Workshops, Technology, Art & Culture and Food & Lifestyle. Every event has exactly one category, set by an admin and validated by the API. So every interest a user can pick can match a real event, and "Matches your interest in Music." is always literally true.

The brief suggested twelve interests. Seven correspond directly to an existing category: Music and Concerts, Technology and Startups, Sports and Fitness, Food and Culinary, Art and Culture, Workshops and Learning, and Entertainment (Comedy). Five have no category in Gather's event model: Photography and Visual Arts, Business and Networking, Travel and Outdoor Activities, Fashion and Lifestyle, and Education and Career. Offering them would let users choose interests that can never match. Mapping them onto other categories (for example Photography onto Art & Culture) would produce explanations that are not true for the event shown. They are listed under [known limitations](#known-limitations).

The brief's "preferred event categories" are these interests. "Preferred event types" is not offered: events have no type or format field (such as online or in-person), so there is nothing real to match it against.

## Preference data model

Preferences live in their own table, one optional row per user. No row means the user has not personalised Gather, or has reset it.

```mermaid
erDiagram
    users ||--o| user_preferences : "has (optional)"
    users {
        TEXT id PK
        TEXT email UK
    }
    user_preferences {
        TEXT id PK
        TEXT userId UK "FK users.id, ON DELETE CASCADE"
        JSONB interests "array of category names"
        TEXT preferredCity "nullable"
        INTEGER minBudgetInPaise "nullable"
        INTEGER maxBudgetInPaise "nullable"
        BOOLEAN onlyWithinBudget "default false"
        DATETIME createdAt
        DATETIME updatedAt
    }
```

| Field | Type | Rules |
| --- | --- | --- |
| `userId` | `TEXT`, unique | The owner. Always the signed-in user, never a value from the request. Unique, so a user has at most one profile. |
| `interests` | `JSONB` (array of strings) | Event category names, in the order chosen. Validated against `EVENT_CATEGORIES`; duplicates are dropped. SQLite has no list columns, and the list is only ever read and replaced as a whole, so JSON fits better than a join table. |
| `preferredCity` | `TEXT`, nullable | 2–60 characters after trimming; blank means "any city". Matched against `events.city` ignoring case and surrounding spaces. |
| `minBudgetInPaise`, `maxBudgetInPaise` | `INTEGER`, nullable | Whole paise from 0 to 1,00,00,000 (₹1,00,000, the same cap as ticket prices), like `events.priceInPaise`. `null` means no bound on that side. The minimum may not exceed the maximum. |
| `onlyWithinBudget` | `BOOLEAN`, default `false` | `true` leaves out events outside the budget; `false` keeps them with a lower score. Needs at least one budget bound. |

**Delete rule.** `ON DELETE CASCADE`: preferences are personal settings, not history, so they go with the account. Bookings keep their `RESTRICT` rule.

**Migration.** `backend/prisma/migrations/20261211155744_add_user_preferences/migration.sql` only creates the `user_preferences` table and its unique index. It does not alter `users`, `events` or `bookings`.

It was created with `prisma migrate dev --create-only`, reviewed, and first applied to a copy of the development database. That test caught a problem: Prisma had written the JSON column default `[]` as `DEFAULT []`, which SQLite stores as an empty string, not valid JSON. The default was removed from the schema, because the service always writes `interests`, and the migration was generated again. It was then applied to the development database with `prisma migrate deploy`, which never resets data. Before and after: 2 users, 19 events, 1 booking.

## Recommendation algorithm

The engine is a pure function: `recommendEvents(events, preferences, { now, config })` in `backend/src/utils/gatherMatch.js`. It has no database, clock or randomness of its own, which makes it deterministic and easy to test. `GET /api/events/recommendations` loads the user's saved preferences and the bookable events (date after now, at least one seat), then calls it.

```mermaid
flowchart LR
    A[Upcoming events from the database] --> B{Started or sold out?}
    B -- yes --> X[Never recommended]
    B -- no --> C[Score each event out of 100]
    C --> D{Profile set and no preference matched?}
    D -- yes --> X
    D -- no --> E{Only within budget, and outside it?}
    E -- yes --> X
    E -- no --> F[Rank: score, then date, then name, then id]
    F --> G[Split into sections, each event once]
```

1. **Eligibility.** An event is a candidate only if it has not started (`date > now`) and has seats left (`availableSeats > 0`). Past, started and sold-out events are never recommended. An event that appears twice in the input is considered once.
2. **Score.** Each candidate gets the points in the [scoring formula](#scoring-formula), plus a `breakdown`, the `matches` (interest, city, budget) and plain-language `reasons`.
3. **Relevance filter.** If the user has set any preference, events that match **none** of their interest, city or budget are dropped: a good date and free seats alone do not make a recommendation. With "Only show events within my budget", events outside the budget are dropped too.
4. **No preferences (or no profile).** Nothing is dropped beyond step 1. Every bookable upcoming event is returned, ranked by the timing and availability points, so soonest first. `personalized` is `false`, all sections are empty, and the page shows these events without scores.
5. **Ranking.** Highest score first. Ties go to the sooner event, then the name, then the id, compared by code unit, so the order never depends on the machine's locale. At most `limit` (50) are returned.
6. **Sections.** The ranked list is split for the For You page, and **each event appears in at most one section**:
   - **Best Matches**: the top 4.
   - **Based on Your Interests**: further events whose category is an interest (up to 8).
   - **Within Your Budget**: further events inside the budget (up to 8).
   - **Happening in Your City**: further events in the preferred city (up to 8).

   Each section also reports `total`, the number of recommendations matching that preference before de-duplication. This lets the page tell "nothing matches" (show an honest empty state) from "all already shown above" (hide the section). Sections appear only for preferences the user has set.

Nothing else feeds the ranking. Gather has no ratings, reviews, view counts or engagement data, and Gather Match does not invent any. It does not use booking history or browsing either.

## Scoring formula

```text
score = interest + city + budget + upcoming + availability      (0–100)

interest      40  if the event's category is one of the user's interests, else 0
city          25  if the event's city equals the preferred city (case and spaces ignored), else 0
budget        20  if the price is inside the budget (bounds included; a missing bound is open), else 0
upcoming      10 × share, where share is
                    1.0  if the event starts within 7 days
                    0.6  within 14 days
                    0.3  within 30 days
                    0    later
availability   5  if at least one seat is left, else 0
```

A preference that is not set earns nothing and gives no reason. A user with only interests set can therefore score at most 55 (40 + 10 + 5). The score always reads "out of 100" and is never inflated to look like a percentage of what was asked.

**Reasons** follow the same order as the weights, and appear only for components that scored:

| Component | Reason shown |
| --- | --- |
| interest | `Matches your interest in <category>.` |
| city | `Happening in your preferred city.` |
| budget | `Fits your budget.` |
| upcoming (first tier only) | `Happening in the next 7 days.` |

Cards show the first two reasons. The API returns all of them, with the full `breakdown`.

**Worked example (development data, checked in the browser on 2026-12-11).** Preferences: Music and Technology, Mumbai, at most ₹1,500. "Unplugged Sundays" is Music, in New Delhi, costs ₹599, and was about 9 days away, with seats left. It scored 40 (interest) + 0 (city) + 20 (budget) + 6 (10 × 0.6, within 14 days) + 5 (seats) = **71/100**, shown with "Matches your interest in Music." and "Fits your budget.".

**What the score is not.** It measures how well an event fits the preferences the user saved. It is not a prediction of how much they will enjoy it, and the page says so under "How match scores work".

## Configuration

All numbers are in `backend/src/config/gatherMatch.js` (`DEFAULT_SCORING`):

| Setting | Default | Meaning |
| --- | --- | --- |
| `weights` | interest 40, city 25, budget 20, upcoming 10, availability 5 | Points per component |
| `upcomingTiers` | `[{withinDays: 7, share: 1}, {14, 0.6}, {30, 0.3}]` | Share of the `upcoming` weight by how soon the event starts; the first tier that fits wins |
| `sectionSizes` | best 4, interests 8, budget 8, city 8 | Events per section |
| `limit` | 50 | Most recommendations per request |

`validateScoringConfig()` runs when the server starts. It rejects:

- weights that are not whole numbers of 0 or more, or that do not add up to 100;
- a missing or empty list of upcoming tiers;
- tiers that are not in increasing order of days, shares outside 0–1, and shares that grow for later events (a sooner event never earns less);
- section sizes and a limit that are not whole numbers of 1 or more.

A mistuned config therefore stops the server instead of skewing scores or breaking the For You page. The engine also accepts a config per call, which the unit tests use to prove the weights really drive the scores.

## API endpoints

All four endpoints need a signed-in user (the session cookie, or `Authorization: Bearer <jwt>`). They use the existing `authenticate` middleware. Cookie requests that change data must come from the Gather frontend, through the existing `requireTrustedOrigin` CSRF check. There is no `/users/:id/...` route: "me" is the only user these endpoints can address. Full examples, captured from the real API against a throwaway database, are in [api-documentation.md](api-documentation.md#gather-match).

| Method | Path | Purpose | Success |
| --- | --- | --- | --- |
| GET | `/api/users/me/preferences` | The caller's preferences, or empty defaults with `saved: false` | 200 `Preferences retrieved` |
| PUT | `/api/users/me/preferences` | Replace the caller's preferences (fields left out are cleared) | 200 `Preferences saved` |
| DELETE | `/api/users/me/preferences` | Reset: delete the profile (also fine when there is none) | 200 `Preferences reset` |
| GET | `/api/events/recommendations` | Ranked recommendations, sections and the scoring weights used | 200 `Recommendations retrieved` |

The preferences object is always `{ interests, preferredCity, minBudgetInPaise, maxBudgetInPaise, onlyWithinBudget, saved, updatedAt }`. It contains no user id, email or other account details.

Validation errors (400, `Validation failed`) name the field:

| Input | `field` | Message |
| --- | --- | --- |
| Minimum above maximum | `maxBudgetInPaise` | `Minimum budget must not be more than the maximum budget` |
| Negative, fractional, text or over ₹1,00,000 | `minBudgetInPaise` / `maxBudgetInPaise` | e.g. `Maximum budget cannot be negative` |
| `onlyWithinBudget: true` with no budget | `onlyWithinBudget` | `Set a budget before choosing to see only events within it` |
| Unknown interest | `interests.<n>` | `Interests must be from: Music, Comedy, …` |
| City of 1 or over 60 characters, or not text | `preferredCity` | e.g. `Preferred city must be at most 60 characters` |

`GET /api/events/recommendations` returns:

```text
data.personalized     true once any interest, city or budget bound is saved
data.preferences      the preferences used
data.scoring          { maxScore: 100, weights }  (the live config, so the page can explain the numbers)
data.recommendations  [{ event, score, breakdown, matches, reasons }]  ranked; `event` is the stored row
data.sections         { bestMatches, interests, budget, city }, each { eventIds, total }
```

## Frontend

| Part | Where |
| --- | --- |
| Route `/for-you` (public; signed-out visitors see the introduction) | `frontend/src/pages/ForYouPage.jsx`, registered in `App.jsx` |
| "For You" navigation tab | `components/layout/Navbar.jsx` |
| Homepage band "Find events made for your interests." | `components/match/MatchPromo.jsx`, in `pages/HomePage.jsx` |
| Preferences form (interests, city, budget, strict budget, save, reset, skip) | `components/match/PreferencesForm.jsx`, used on `/for-you` and the Profile page |
| Saved preferences as chips | `components/match/PreferenceSummary.jsx` |
| Match score and reasons on event cards | the optional `match` prop of `components/events/EventCard.jsx` |
| Form model, validation, sections | `utils/gatherMatch.js` (tested in `utils/gatherMatch.test.js`) |
| Onboarding redirect after registering | `components/routing/GuestRoute.jsx` and `getReturnTo(state, fallback)` in `utils/authRedirect.js` |
| API calls | `services/preferenceService.js`, `getRecommendations()` in `services/eventService.js` |

The client never computes a score. It shows the API's numbers as `score/maxScore` (for example "71/100 match"), with a screen-reader label "Match score 71 out of 100". The design reuses Gather's tokens: warm off-white canvas, near-black type, the red accent for the eyebrow, scores' tick marks and point values, and existing cards, chips, fields and rails. Sections are a grid (Best Matches) and swipeable rails (the rest). Saving or resetting updates the page in place. The preferences form uses labelled fields, a `fieldset` with a `legend` for the interest chips (`aria-pressed`), errors linked with `aria-describedby`, and focus moved to the first invalid field.

## Privacy considerations

- **Only what the user chooses.** Interests, an optional city picked from a list, and an optional budget. No GPS or browser location is requested. No browsing history, booking history or other behaviour is used.
- **Own data only.** Every endpoint reads the user from the session. A `userId` in a request body is ignored, and there is no route that takes another user's id. The tests check that one user can neither read nor change another's preferences.
- **Not exposed elsewhere.** Preferences are not part of `/api/auth/me`, event responses or any public endpoint. The recommendation response contains public event data and the caller's own preferences only, never another user's details.
- **Easy to remove.** **Reset preferences** deletes the row. Deleting an account removes its preferences (`ON DELETE CASCADE`).
- **Not logged.** Preference values are not logged. The error handler logs only server-side failures, as before.

## Test coverage

### Test-first record (Red → Green)

The tests below were written before any Gather Match code existed and were run against the unchanged application. Outputs were saved at each step.

| Step | Command | Result |
| --- | --- | --- |
| Red (backend) | `npx vitest run tests/gatherMatch.test.js tests/preferences.test.js tests/recommendations.test.js` | `gatherMatch.test.js` could not load: `Cannot find module '../src/config/gatherMatch.js'`. Of the 48 API tests, **46 failed**: `expected 404 to be 200`, `expected 404 to be 401`, `Cannot read properties of undefined (reading 'recommendations')`, and similar. **2 passed** because they guard existing behaviour: "keeps GET /api/events/:id and search working alongside the new route" and "has no route that takes another user's id". They are counted as verification tests, not red evidence. |
| Migration | `prisma migrate dev --create-only`, tested on a copy of the database, then `prisma migrate deploy` | See [Preference data model](#preference-data-model) |
| Green (backend) | the same three files | **79 passed** (31 + 48) at the first implementation |
| Green (full backend) | `npm run test:coverage` | **259 passed**, 0 failed, nothing on stderr |
| Red (frontend) | `npm test` | `gatherMatch.test.js` could not load (`ERR_MODULE_NOT_FOUND`). The new "uses the fallback destination when nothing was remembered" test failed. "Prefers the remembered page over the fallback" passed: existing behaviour, kept as a guard. |
| Green (frontend) | `npm test` | **148 passed**, 0 failed |

After green, coverage showed three untested defensive branches. Three **verification tests** were added for them: a tier share outside 0–1 is rejected; stored interests that are no longer categories are dropped; a stored value that is not a list reads as no interests. They were written after the code, so they are not red evidence. Final counts: backend **262**, frontend **148**.

### What the tests cover

| Area | File | Tests |
| --- | --- | --- |
| Engine (unit): config validation and custom weights; each component's points; budget bounds (inclusive, one-sided, unset); upcoming tiers; reaching exactly 100; past, starting-now and sold-out exclusion; ranking and deterministic tie-breaks; strict versus soft budget; the relevance filter; no profile, null profile and incomplete profiles; duplicate input; sections never repeating an event; section totals; no mutation of input; the limit | `backend/tests/gatherMatch.test.js` | 36 |
| Preferences API: 401 without a session; CSRF on cookie updates; defaults without a profile; saving and persisting interests, city and budget; updating and removing interests; PUT clearing fields left out; trimming the city; de-duplicating interests; budget-only profiles; equal bounds; invalid budgets (min > max, negative, fractional, text, too large); strict mode without a budget; unknown interests, non-list interests, bad cities, non-boolean flag; no account fields in responses; isolation between users (read, write with a forged `userId`, no `/users/:id` route); reset and idempotent reset; stored values that no longer fit the rules | `backend/tests/preferences.test.js` | 36 |
| Recommendations API (integration): 401, not mistaken for an event id; ranking with persisted preferences on real database rows; events returned exactly as stored; an event created through the admin API appears at once; past and sold-out exclusion; strict budget; unpersonalised fallback; results change as soon as preferences change; each user's own preferences; the scoring description; sections without repeats; **existing** `/events/:id`, search and listing still work; **booking** a recommended event works and updates its seats; an event leaves the recommendations when its last seats are booked | `backend/tests/recommendations.test.js` | 14 |
| Frontend logic: interests = categories; toggling; form ↔ API conversion (rupees ↔ paise, `0` kept as a real bound); validation mirroring the API; budget descriptions; city options keeping a saved city; score labels; section building (order, titles, empty states, hiding duplicates, unknown ids skipped) | `frontend/src/utils/gatherMatch.test.js` | 26 |
| Component: saving, loading, validation errors on the right field, the API's field errors, other failures, reset and skip in the preferences form | `frontend/src/components/match/PreferencesForm.test.jsx` | 9 |
| Onboarding redirect fallback | `frontend/src/utils/authRedirect.test.js` | 2 new (10 in the file) |

The counts in this table are current (2026-12-12). Prompt 16 added four configuration checks to the engine tests and the preferences form's component tests. It also removed the frontend's test for `hasPreferences`, a helper nothing used.

Coverage of the full backend suite at the end of Prompt 14: statements **96.19 %**, branches **93.67 %**, functions **96.24 %**, lines **96.44 %**, with 100 % line coverage for every new backend file. The latest figures are in [test-report.md](test-report.md#final-run-for-submission).

### Checks against the running application (2026-12-11)

- **API functional script**: 35 checks against the running API and the development database's real events, with throwaway accounts that were deleted afterwards. The first run had 34 passes and 1 failure. Check 22 ("no invented metrics") was a false positive in the check itself: its pattern `/rating/` matched the word "celebrating" in an event description. The check was narrowed to JSON keys and the whole script was run again: **35/35 passed**.
  - Check 14 recomputes every score independently from the formula above and compares it with the API.
  - Other checks confirm that every recommended event is an unchanged database row, and that booking and cancelling a recommended event still work.
  - The database ended at its baseline (2 users, 19 events, 1 booking, 0 preferences), with every event's seat count unchanged.
- **Browser** (in-app browser, desktop, 768 px and 375 px), checked with a throwaway account that was deleted afterwards:
  - **Onboarding and form:** registering lands on the welcome form; validation errors appear on the right field, with focus moved to it.
  - **Saving and resetting:** saving updates the page without a reload (checked with a marker on `window`, one PUT and one GET); the scores and reasons match the formula; resetting returns to "Coming up next".
  - **Profile and navigation:** preferences saved on the Profile page drive `/for-you`; cards open the existing event page with its booking panel.
  - **Layout and console:** no horizontal overflow at any width; no console errors or React warnings; every API request answered 2xx.

## Known limitations

- **Five suggested interests are not offered** (Photography and Visual Arts, Business and Networking, Travel and Outdoor Activities, Fashion and Lifestyle, Education and Career). Gather's events have no matching category, and inventing matches would make the explanations untrue. Adding them means adding event categories (a validator and frontend change) and admins assigning them.
- **No "preferred event type".** Events have no type or format field to match.
- **Sections fill in display order** (interests, then budget, then city). An event in the user's city that also fits the budget therefore appears under "Within Your Budget", not "Happening in Your City".
- **One category per event**, so an event can match at most one interest.
- **City matching is exact** (ignoring case and spaces). "Bangalore" would not match "Bengaluru".
- **No learning.** Rankings do not adapt to what the user books or views. This is deliberate (transparent, deterministic, no tracking), but it means the user must update preferences themselves.
- **Ranking happens per request, in memory.** At most a few hundred upcoming events this is negligible. A much larger catalogue would need filtering in the query or caching.
- **The main JavaScript bundle grew** from 464.20 kB to 485.81 kB (151.09 kB gzipped) in Prompt 14, 14 kB under Vite's 500 kB warning. On 2026-12-12, after Prompt 16, it is 486.15 kB (151.19 kB gzipped), and after the motion work of Prompt 20 494.15 kB (154.08 kB gzipped), 5.85 kB under the warning. `/for-you` could be loaded on demand, like the admin pages, if it grows further.
- **Few automated UI tests.** The preferences form has component tests (jsdom, API mocked). The `/for-you` page itself was checked by hand in the browser, as described above, and is shown in screenshots 11–12.

## Files

**Backend (new):** `src/config/gatherMatch.js`, `src/utils/gatherMatch.js`, `src/validators/preference.validator.js`, `src/services/preference.service.js`, `src/services/recommendation.service.js`, `src/controllers/preference.controller.js`, `src/controllers/recommendation.controller.js`, `src/routes/user.routes.js`, `prisma/migrations/20261211155744_add_user_preferences/migration.sql`, `tests/gatherMatch.test.js`, `tests/preferences.test.js`, `tests/recommendations.test.js`.

**Backend (changed):** `prisma/schema.prisma` (the `UserPreference` model and the `User.preference` relation), `src/routes/index.js` (`/users`), `src/routes/event.routes.js` (`/recommendations` before `/:id`), `src/validators/event.validator.js` (exports `MAX_PRICE_IN_PAISE`), `tests/setup/resetDatabase.js` (clears preferences).

**Frontend (new):** `src/pages/ForYouPage.jsx`, `src/components/match/PreferencesForm.jsx`, `PreferenceSummary.jsx`, `MatchCollage.jsx`, `MatchPromo.jsx`, `src/services/preferenceService.js`, `src/utils/gatherMatch.js`, `src/utils/gatherMatch.test.js`.

**Frontend (changed):** `src/App.jsx` (route), `components/layout/Navbar.jsx` (For You tab), `pages/HomePage.jsx` (entry band), `pages/ProfilePage.jsx` (preferences section), `components/events/EventCard.jsx` (optional `match` prop), `components/routing/GuestRoute.jsx` and `utils/authRedirect.js` (onboarding fallback), `utils/authRedirect.test.js`, `services/eventService.js`.
