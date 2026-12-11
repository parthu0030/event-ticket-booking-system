import { isPastEvent, isSoldOut, MAX_TICKETS_PER_BOOKING } from '../../utils/events.js';

// Shared by the desktop booking panel and the mobile booking bar.
export function getBookingState(event) {
  if (isPastEvent(event)) return { canBook: false, reason: 'This event has already taken place.', label: 'Bookings closed' };
  if (isSoldOut(event)) return { canBook: false, reason: 'All seats for this event have been booked.', label: 'Sold out' };
  return { canBook: true, maxQuantity: Math.min(MAX_TICKETS_PER_BOOKING, event.availableSeats) };
}
