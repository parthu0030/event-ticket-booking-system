import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  countAdminStatuses,
  eventStatus,
  filterAdminEvents,
  paginate,
  readAdminEventsState,
  sortAdminEvents,
  summarizeEvents,
} from './adminEvents.js';

// Dates are built from local-time strings, so the tests pass in any time zone.
const local = (value) => new Date(value).toISOString();
const NOW = new Date('2026-12-11T12:00:00');
const params = (query) => new URLSearchParams(query);

function event(id, overrides = {}) {
  return {
    id,
    name: `Event ${id}`,
    code: `CODE-${id}`,
    category: 'Music',
    date: local('2026-12-20T19:00:00'),
    priceInPaise: 50000,
    totalSeats: 100,
    availableSeats: 100,
    ...overrides,
  };
}

const neon = event('neon', { name: 'Neon Tides', code: 'NEON-TIDES', date: local('2026-12-17T20:00:00'), priceInPaise: 89900, totalSeats: 300, availableSeats: 297 });
const openMic = event('mic', { name: 'Open Mic Mayhem', code: 'OPEN-MIC', category: 'Comedy', date: local('2026-12-15T20:30:00'), priceInPaise: 39900, totalSeats: 150, availableSeats: 0 });
const jazz = event('jazz', { name: 'Winter Jazz', code: 'WINTER-JAZZ', date: local('2026-12-06T19:00:00'), priceInPaise: 120000, totalSeats: 80, availableSeats: 20 });
const meetup = event('meetup', { name: 'Product Meetup', code: 'PM-2026', category: 'Technology', date: local('2027-01-14T18:00:00'), priceInPaise: 0, totalSeats: 80, availableSeats: 80 });
const ALL = [neon, openMic, jazz, meetup];
const ids = (list) => list.map((item) => item.id);
const NO_FILTERS = { q: '', category: '', from: '', to: '', status: 'all' };

describe('readAdminEventsState', () => {
  it('starts with no filters, the earliest events first, on page 1', () => {
    assert.deepEqual(readAdminEventsState(params('')), { ...NO_FILTERS, sort: 'date-asc', page: 1 });
  });

  it('keeps valid values from the URL', () => {
    assert.deepEqual(
      readAdminEventsState(params('q=%20neon%20&category=Comedy&from=2026-12-01&to=2026-12-31&status=sold-out&sort=price-desc&page=3')),
      { q: 'neon', category: 'Comedy', from: '2026-12-01', to: '2026-12-31', status: 'sold-out', sort: 'price-desc', page: 3 },
    );
  });

  it('drops values it does not recognise', () => {
    assert.deepEqual(
      readAdminEventsState(params('category=Opera&from=31-12-2026&to=yesterday&status=archived&sort=random&page=-2')),
      { ...NO_FILTERS, sort: 'date-asc', page: 1 },
    );
  });

  it('drops an end date that is before the start date', () => {
    const state = readAdminEventsState(params('from=2026-12-20&to=2026-12-01'));
    assert.equal(state.from, '2026-12-20');
    assert.equal(state.to, '');
  });
});

describe('eventStatus', () => {
  it('reports ended, sold out or on sale', () => {
    assert.equal(eventStatus(jazz, NOW), 'ended');
    assert.equal(eventStatus(openMic, NOW), 'sold-out');
    assert.equal(eventStatus(neon, NOW), 'on-sale');
  });

  it('treats an event that has started as ended, even with seats left', () => {
    assert.equal(eventStatus(event('now', { date: NOW.toISOString() }), NOW), 'ended');
  });
});

describe('filterAdminEvents', () => {
  it('returns every event without filters', () => {
    assert.deepEqual(ids(filterAdminEvents(ALL, NO_FILTERS, NOW)), ['neon', 'mic', 'jazz', 'meetup']);
  });

  it('searches the name and the code, ignoring case', () => {
    assert.deepEqual(ids(filterAdminEvents(ALL, { ...NO_FILTERS, q: 'tides' }, NOW)), ['neon']);
    assert.deepEqual(ids(filterAdminEvents(ALL, { ...NO_FILTERS, q: 'pm-20' }, NOW)), ['meetup']);
  });

  it('filters by category', () => {
    assert.deepEqual(ids(filterAdminEvents(ALL, { ...NO_FILTERS, category: 'Comedy' }, NOW)), ['mic']);
  });

  it('filters by date, including the whole of the start and end days', () => {
    const range = { ...NO_FILTERS, from: '2026-12-15', to: '2026-12-17' };
    assert.deepEqual(ids(filterAdminEvents(ALL, range, NOW)), ['neon', 'mic']);
    assert.deepEqual(ids(filterAdminEvents(ALL, { ...NO_FILTERS, from: '2027-01-01' }, NOW)), ['meetup']);
    assert.deepEqual(ids(filterAdminEvents(ALL, { ...NO_FILTERS, to: '2026-12-10' }, NOW)), ['jazz']);
  });

  it('filters by status', () => {
    assert.deepEqual(ids(filterAdminEvents(ALL, { ...NO_FILTERS, status: 'on-sale' }, NOW)), ['neon', 'meetup']);
    assert.deepEqual(ids(filterAdminEvents(ALL, { ...NO_FILTERS, status: 'ended' }, NOW)), ['jazz']);
  });

  it('combines filters', () => {
    const filters = { ...NO_FILTERS, category: 'Music', status: 'on-sale', q: 'neon' };
    assert.deepEqual(ids(filterAdminEvents(ALL, filters, NOW)), ['neon']);
  });
});

describe('countAdminStatuses', () => {
  it('counts each status among the events matching the other filters', () => {
    assert.deepEqual(countAdminStatuses(ALL, NO_FILTERS, NOW), { all: 4, 'on-sale': 2, 'sold-out': 1, ended: 1 });
    assert.deepEqual(countAdminStatuses(ALL, { ...NO_FILTERS, category: 'Music', status: 'ended' }, NOW), {
      all: 2,
      'on-sale': 1,
      'sold-out': 0,
      ended: 1,
    });
  });
});

describe('sortAdminEvents', () => {
  it('sorts by date in either direction', () => {
    assert.deepEqual(ids(sortAdminEvents(ALL, 'date-asc')), ['jazz', 'mic', 'neon', 'meetup']);
    assert.deepEqual(ids(sortAdminEvents(ALL, 'date-desc')), ['meetup', 'neon', 'mic', 'jazz']);
  });

  it('sorts by name, price and seats left', () => {
    assert.deepEqual(ids(sortAdminEvents(ALL, 'name')), ['neon', 'mic', 'meetup', 'jazz']);
    assert.deepEqual(ids(sortAdminEvents(ALL, 'price-asc')), ['meetup', 'mic', 'neon', 'jazz']);
    assert.deepEqual(ids(sortAdminEvents(ALL, 'price-desc')), ['jazz', 'neon', 'mic', 'meetup']);
    assert.deepEqual(ids(sortAdminEvents(ALL, 'seats')), ['mic', 'jazz', 'meetup', 'neon']);
  });

  it('breaks ties by date and does not change the list it was given', () => {
    const later = event('later', { name: 'Same', date: local('2026-12-30T10:00:00') });
    const sooner = event('sooner', { name: 'Same', date: local('2026-12-22T10:00:00') });
    const list = [later, sooner];
    assert.deepEqual(ids(sortAdminEvents(list, 'name')), ['sooner', 'later']);
    assert.deepEqual(ids(list), ['later', 'sooner']);
  });
});

describe('paginate', () => {
  const items = Array.from({ length: 23 }, (_, index) => index + 1);

  it('returns one page and where it sits in the list', () => {
    assert.deepEqual(paginate(items, 2, 10), { items: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20], page: 2, pageCount: 3, from: 11, to: 20, total: 23 });
    assert.deepEqual(paginate(items, 3, 10).items, [21, 22, 23]);
  });

  it('moves a page number past the end back to the last page', () => {
    assert.equal(paginate(items, 9, 10).page, 3);
  });

  it('describes an empty list as one empty page', () => {
    assert.deepEqual(paginate([], 1, 10), { items: [], page: 1, pageCount: 1, from: 0, to: 0, total: 0 });
  });
});

describe('summarizeEvents', () => {
  it('counts events and seats from the event records', () => {
    assert.deepEqual(summarizeEvents(ALL, NOW), {
      total: 4,
      upcoming: 3,
      past: 1,
      // Upcoming events only: 297 + 0 + 80. Past events cannot be booked.
      seatsAvailable: 377,
      // Every event: (300 - 297) + (150 - 0) + (80 - 20) + (80 - 80).
      ticketsBooked: 213,
    });
  });

  it('reports zeros when there are no events', () => {
    assert.deepEqual(summarizeEvents([], NOW), { total: 0, upcoming: 0, past: 0, seatsAvailable: 0, ticketsBooked: 0 });
  });
});
