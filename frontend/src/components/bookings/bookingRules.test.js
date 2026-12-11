import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { canCancelBooking } from './bookingRules.js';

const NOW = new Date('2026-12-11T12:00:00.000Z');
const booking = (status, eventDate) => ({ status, event: { date: eventDate } });

// Mirrors the API's rules in backend/src/services/booking.service.js (cancelBooking).
describe('canCancelBooking', () => {
  it('allows cancelling a confirmed booking for an event that has not started', () => {
    assert.equal(canCancelBooking(booking('CONFIRMED', '2026-12-11T12:00:01.000Z'), NOW), true);
  });

  it('does not allow cancelling a booking that is already cancelled', () => {
    assert.equal(canCancelBooking(booking('CANCELLED', '2026-12-20T12:00:00.000Z'), NOW), false);
  });

  it('does not allow cancelling once the event has started', () => {
    assert.equal(canCancelBooking(booking('CONFIRMED', NOW.toISOString()), NOW), false);
    assert.equal(canCancelBooking(booking('CONFIRMED', '2026-12-01T12:00:00.000Z'), NOW), false);
  });
});
