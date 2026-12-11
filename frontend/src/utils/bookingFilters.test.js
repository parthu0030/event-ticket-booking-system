import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  countBookings,
  filterBookings,
  readBookingsState,
  restoredSeatsMessage,
  resultsSummary,
  sortBookings,
} from './bookingFilters.js';

const NOW = new Date('2026-12-11T12:00:00.000Z');
const params = (query) => new URLSearchParams(query);

// Bookings shaped like GET /api/bookings/me returns them (only the fields these helpers read).
function booking(id, { status = 'CONFIRMED', eventDate, createdAt, quantity = 1 } = {}) {
  return { id, status, quantity, createdAt, event: { id: `event-${id}`, name: `Event ${id}`, date: eventDate } };
}

const upcomingConfirmed = booking('a', { eventDate: '2026-12-20T14:00:00.000Z', createdAt: '2026-12-01T10:00:00.000Z' });
const upcomingCancelled = booking('b', {
  status: 'CANCELLED',
  eventDate: '2026-12-15T14:00:00.000Z',
  createdAt: '2026-12-05T10:00:00.000Z',
});
const pastConfirmed = booking('c', { eventDate: '2026-12-10T14:00:00.000Z', createdAt: '2026-11-20T10:00:00.000Z' });
const pastCancelled = booking('d', {
  status: 'CANCELLED',
  eventDate: '2026-11-30T14:00:00.000Z',
  createdAt: '2026-11-25T10:00:00.000Z',
});
const startingNow = booking('e', { eventDate: NOW.toISOString(), createdAt: '2026-12-08T10:00:00.000Z' });
const ALL = [upcomingConfirmed, upcomingCancelled, pastConfirmed, pastCancelled, startingNow];
const ids = (list) => list.map((item) => item.id);

describe('readBookingsState', () => {
  it('shows every booking, newest first, for an empty URL', () => {
    assert.deepEqual(readBookingsState(params('')), { filter: 'all', sort: 'newest' });
  });

  it('keeps a known filter and sort', () => {
    assert.deepEqual(readBookingsState(params('filter=cancelled&sort=upcoming')), { filter: 'cancelled', sort: 'upcoming' });
  });

  it('falls back to the defaults for values it does not know', () => {
    assert.deepEqual(readBookingsState(params('filter=refunded&sort=price')), { filter: 'all', sort: 'newest' });
  });
});

describe('filterBookings', () => {
  it('returns every booking for "all"', () => {
    assert.deepEqual(ids(filterBookings(ALL, 'all', NOW)), ['a', 'b', 'c', 'd', 'e']);
  });

  it('treats confirmed bookings for events that have not started as upcoming', () => {
    assert.deepEqual(ids(filterBookings(ALL, 'upcoming', NOW)), ['a']);
  });

  it('treats confirmed bookings for events that have started as past, including one starting now', () => {
    assert.deepEqual(ids(filterBookings(ALL, 'past', NOW)), ['c', 'e']);
  });

  it('filters by status for "confirmed" and "cancelled"', () => {
    assert.deepEqual(ids(filterBookings(ALL, 'confirmed', NOW)), ['a', 'c', 'e']);
    assert.deepEqual(ids(filterBookings(ALL, 'cancelled', NOW)), ['b', 'd']);
  });
});

describe('countBookings', () => {
  it('counts the bookings each filter would show', () => {
    assert.deepEqual(countBookings(ALL, NOW), { all: 5, upcoming: 1, past: 2, confirmed: 3, cancelled: 2 });
  });

  it('counts zero everywhere when there are no bookings', () => {
    assert.deepEqual(countBookings([], NOW), { all: 0, upcoming: 0, past: 0, confirmed: 0, cancelled: 0 });
  });
});

describe('sortBookings', () => {
  it('puts the most recently made bookings first for "newest"', () => {
    assert.deepEqual(ids(sortBookings(ALL, 'newest', NOW)), ['e', 'b', 'a', 'd', 'c']);
  });

  it('puts the earliest bookings first for "oldest"', () => {
    assert.deepEqual(ids(sortBookings(ALL, 'oldest', NOW)), ['c', 'd', 'a', 'b', 'e']);
  });

  it('lists events still to come soonest first, then past events most recent first, for "upcoming"', () => {
    assert.deepEqual(ids(sortBookings(ALL, 'upcoming', NOW)), ['b', 'a', 'e', 'c', 'd']);
  });

  it('breaks ties between bookings made at the same moment by booking ID', () => {
    const first = booking('x1', { eventDate: '2026-12-20T14:00:00.000Z', createdAt: '2026-12-01T10:00:00.000Z' });
    const second = booking('x2', { eventDate: '2026-12-20T14:00:00.000Z', createdAt: '2026-12-01T10:00:00.000Z' });
    assert.deepEqual(ids(sortBookings([first, second], 'newest', NOW)), ['x2', 'x1']);
    assert.deepEqual(ids(sortBookings([second, first], 'oldest', NOW)), ['x1', 'x2']);
  });

  it('does not reorder the list it was given', () => {
    const original = [...ALL];
    sortBookings(ALL, 'oldest', NOW);
    assert.deepEqual(ALL, original);
  });
});

describe('resultsSummary', () => {
  it('describes how many bookings the filter shows', () => {
    assert.equal(resultsSummary('all', 5), '5 bookings');
    assert.equal(resultsSummary('upcoming', 1), '1 upcoming booking');
    assert.equal(resultsSummary('past', 2), '2 past bookings');
    assert.equal(resultsSummary('confirmed', 0), '0 confirmed bookings');
    assert.equal(resultsSummary('cancelled', 1), '1 cancelled booking');
  });
});

describe('restoredSeatsMessage', () => {
  it('reports the seats the cancellation released and the availability the API returned', () => {
    const cancelled = {
      quantity: 3,
      event: { name: 'Neon Tides', availableSeats: 120, totalSeats: 300 },
    };
    assert.equal(restoredSeatsMessage(cancelled), '3 seats for Neon Tides are back on sale. 120 of 300 seats are now available.');
  });

  it('uses the singular for one seat', () => {
    const cancelled = { quantity: 1, event: { name: 'Open Mic', availableSeats: 1, totalSeats: 40 } };
    assert.equal(restoredSeatsMessage(cancelled), '1 seat for Open Mic is back on sale. 1 of 40 seats is now available.');
  });
});
