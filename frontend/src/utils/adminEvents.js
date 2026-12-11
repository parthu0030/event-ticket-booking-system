// State and figures for the admin pages. GET /api/events?includePast=true returns every
// event, and the admin list is small, so searching, filtering, sorting and paging happen
// here on that one response. The URL holds the state, so a filtered view survives a reload.
import { CATEGORY_NAMES } from './categories.js';

export const ADMIN_PAGE_SIZE = 10;
const MAX_QUERY_LENGTH = 100;

export const ADMIN_STATUS_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'on-sale', label: 'On sale' },
  { value: 'sold-out', label: 'Sold out' },
  { value: 'ended', label: 'Ended' },
];

export const ADMIN_SORT_OPTIONS = [
  { value: 'date-asc', label: 'Soonest first' },
  { value: 'date-desc', label: 'Latest first' },
  { value: 'name', label: 'Name, A–Z' },
  { value: 'price-asc', label: 'Lowest price' },
  { value: 'price-desc', label: 'Highest price' },
  { value: 'seats', label: 'Fewest seats left' },
];
export const DEFAULT_ADMIN_SORT = 'date-asc';

const DATE_INPUT = /^(\d{4})-(\d{2})-(\d{2})$/;

// Start of a local calendar day from a YYYY-MM-DD value, or null if that day does not exist.
export function startOfLocalDay(value) {
  const match = DATE_INPUT.exec(value ?? '');
  if (!match) return null;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

export function readAdminEventsState(searchParams) {
  const get = (key) => searchParams.get(key)?.trim() ?? '';

  const from = startOfLocalDay(get('from')) ? get('from') : '';
  let to = startOfLocalDay(get('to')) ? get('to') : '';
  if (from && to && to < from) to = '';

  const status = get('status');
  const sort = get('sort');
  const page = Number(get('page'));

  return {
    q: get('q').slice(0, MAX_QUERY_LENGTH),
    category: CATEGORY_NAMES.includes(get('category')) ? get('category') : '',
    from,
    to,
    status: ADMIN_STATUS_FILTERS.some((option) => option.value === status) ? status : 'all',
    sort: ADMIN_SORT_OPTIONS.some((option) => option.value === sort) ? sort : DEFAULT_ADMIN_SORT,
    page: Number.isInteger(page) && page >= 1 ? page : 1,
  };
}

// Mirrors the API: bookings close when an event starts.
export function eventStatus(event, now = new Date()) {
  if (new Date(event.date) <= now) return 'ended';
  if (event.availableSeats === 0) return 'sold-out';
  return 'on-sale';
}

function matchesFilters(event, { q, category, from, to }) {
  const needle = q.trim().toLowerCase();
  if (needle && !event.name.toLowerCase().includes(needle) && !event.code.toLowerCase().includes(needle)) return false;
  if (category && event.category !== category) return false;

  const date = new Date(event.date);
  const start = startOfLocalDay(from);
  if (start && date < start) return false;
  const end = startOfLocalDay(to);
  if (end) {
    end.setDate(end.getDate() + 1); // The whole of the "to" day is included.
    if (date >= end) return false;
  }
  return true;
}

export function filterAdminEvents(events, filters, now = new Date()) {
  return events.filter(
    (event) => matchesFilters(event, filters) && (filters.status === 'all' || eventStatus(event, now) === filters.status),
  );
}

// Counts for the status chips, among the events that match the search, category and dates.
export function countAdminStatuses(events, filters, now = new Date()) {
  const counts = Object.fromEntries(ADMIN_STATUS_FILTERS.map(({ value }) => [value, 0]));
  for (const event of events) {
    if (!matchesFilters(event, filters)) continue;
    counts.all += 1;
    counts[eventStatus(event, now)] += 1;
  }
  return counts;
}

const byDate = (a, b) => new Date(a.date) - new Date(b.date);
const COMPARATORS = {
  'date-asc': byDate,
  'date-desc': (a, b) => byDate(b, a),
  name: (a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }) || byDate(a, b),
  'price-asc': (a, b) => a.priceInPaise - b.priceInPaise || byDate(a, b),
  'price-desc': (a, b) => b.priceInPaise - a.priceInPaise || byDate(a, b),
  seats: (a, b) => a.availableSeats - b.availableSeats || byDate(a, b),
};

export function sortAdminEvents(events, sort) {
  return [...events].sort(COMPARATORS[sort] ?? COMPARATORS[DEFAULT_ADMIN_SORT]);
}

// One page of `items`. A page past the end shows the last page. `from` and `to` are
// 1-based positions for "Showing 11–20 of 23".
export function paginate(items, page, pageSize = ADMIN_PAGE_SIZE) {
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, page), pageCount);
  const start = (current - 1) * pageSize;
  const pageItems = items.slice(start, start + pageSize);
  return {
    items: pageItems,
    page: current,
    pageCount,
    from: total === 0 ? 0 : start + 1,
    to: start + pageItems.length,
    total,
  };
}

// Overview figures, all read from the event records.
// - seatsAvailable counts upcoming events only: past events cannot be booked.
// - ticketsBooked is exact: availableSeats starts equal to totalSeats and only bookings
//   (down) and cancellations (back up) change the difference; add-seats raises both.
export function summarizeEvents(events, now = new Date()) {
  const upcoming = events.filter((event) => new Date(event.date) > now);
  return {
    total: events.length,
    upcoming: upcoming.length,
    past: events.length - upcoming.length,
    seatsAvailable: upcoming.reduce((sum, event) => sum + event.availableSeats, 0),
    ticketsBooked: events.reduce((sum, event) => sum + (event.totalSeats - event.availableSeats), 0),
  };
}
