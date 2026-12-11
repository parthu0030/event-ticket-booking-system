// Mirrors the API's cancellation rules so the button only shows when it can succeed.
// The API still decides: it rechecks ownership, status and the start time.
export function canCancelBooking(booking, now = new Date()) {
  return booking.status === 'CONFIRMED' && new Date(booking.event.date) > now;
}
