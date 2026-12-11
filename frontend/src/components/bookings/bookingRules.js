// Mirrors the API's cancellation rules so the button only shows when it can succeed.
export function canCancelBooking(booking) {
  return booking.status === 'CONFIRMED' && new Date(booking.event.date) > new Date();
}
