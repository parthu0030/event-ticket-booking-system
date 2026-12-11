// State for the My bookings page. The URL holds the filter and sort, so the view survives a
// reload and the back button works. GET /api/bookings/me returns every booking the signed-in
// user has made, so filtering, counting and sorting happen here on that one response.
import { pluralize } from './format.js';

const hasStarted = (booking, now) => new Date(booking.event.date) <= now;
const isConfirmed = (booking) => booking.status === 'CONFIRMED';

export const BOOKING_FILTERS = [
  { value: 'all', label: 'All', noun: '', matches: () => true },
  {
    value: 'upcoming',
    label: 'Upcoming events',
    noun: 'upcoming',
    matches: (booking, now) => isConfirmed(booking) && !hasStarted(booking, now),
    empty: 'Tickets you hold for events that have not started yet appear here.',
  },
  {
    value: 'past',
    label: 'Past events',
    noun: 'past',
    matches: (booking, now) => isConfirmed(booking) && hasStarted(booking, now),
    empty: 'Bookings for events that have taken place appear here.',
  },
  {
    value: 'confirmed',
    label: 'Confirmed',
    noun: 'confirmed',
    matches: isConfirmed,
    empty: 'You have no confirmed bookings.',
  },
  {
    value: 'cancelled',
    label: 'Cancelled',
    noun: 'cancelled',
    matches: (booking) => booking.status === 'CANCELLED',
    empty: 'You have not cancelled any bookings.',
  },
];
export const DEFAULT_FILTER = 'all';

export const BOOKING_SORT_OPTIONS = [
  { value: 'newest', label: 'Newest bookings first' },
  { value: 'oldest', label: 'Oldest bookings first' },
  { value: 'upcoming', label: 'Upcoming events first' },
];
export const DEFAULT_BOOKING_SORT = 'newest';

const findFilter = (value) => BOOKING_FILTERS.find((filter) => filter.value === value);

// Reads the page state from the URL, ignoring values the page does not know.
export function readBookingsState(searchParams) {
  const filter = searchParams.get('filter') ?? '';
  const sort = searchParams.get('sort') ?? '';
  return {
    filter: findFilter(filter) ? filter : DEFAULT_FILTER,
    sort: BOOKING_SORT_OPTIONS.some((option) => option.value === sort) ? sort : DEFAULT_BOOKING_SORT,
  };
}

export function filterBookings(bookings, filter, now = new Date()) {
  const { matches } = findFilter(filter) ?? findFilter(DEFAULT_FILTER);
  return bookings.filter((booking) => matches(booking, now));
}

// How many bookings each filter would show, counted from the bookings the API returned.
export function countBookings(bookings, now = new Date()) {
  return Object.fromEntries(
    BOOKING_FILTERS.map(({ value, matches }) => [value, bookings.filter((booking) => matches(booking, now)).length]),
  );
}

const time = (value) => new Date(value).getTime();
const byId = (a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
const newestFirst = (a, b) => time(b.createdAt) - time(a.createdAt) || byId(b, a);

export function sortBookings(bookings, sort, now = new Date()) {
  const comparators = {
    newest: newestFirst,
    oldest: (a, b) => time(a.createdAt) - time(b.createdAt) || byId(a, b),
    // Events still to come, soonest first; then events that have started, most recent first.
    upcoming: (a, b) => {
      const aStarted = hasStarted(a, now);
      const bStarted = hasStarted(b, now);
      if (aStarted !== bStarted) return aStarted ? 1 : -1;
      const byEventDate = aStarted ? time(b.event.date) - time(a.event.date) : time(a.event.date) - time(b.event.date);
      return byEventDate || newestFirst(a, b);
    },
  };
  return [...bookings].sort(comparators[sort] ?? comparators[DEFAULT_BOOKING_SORT]);
}

export function resultsSummary(filter, count) {
  const noun = findFilter(filter)?.noun;
  return pluralize(count, noun ? `${noun} booking` : 'booking', noun ? `${noun} bookings` : 'bookings');
}

// Built from the cancellation response, which carries the event's availability after the
// seats were restored.
export function restoredSeatsMessage({ quantity, event }) {
  const released = `${pluralize(quantity, 'seat')} for ${event.name} ${quantity === 1 ? 'is' : 'are'} back on sale.`;
  const available = `${event.availableSeats} of ${pluralize(event.totalSeats, 'seat')} ${
    event.availableSeats === 1 ? 'is' : 'are'
  } now available.`;
  return `${released} ${available}`;
}
