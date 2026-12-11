import { api, unwrap } from './api.js';

export const bookTickets = (eventId, quantity) =>
  api.post(`/events/${eventId}/book`, { quantity }).then(unwrap);

// Callers that ask while a request is already in flight (React StrictMode mounts effects
// twice in development) share it instead of sending a second GET.
let pendingList = null;
export function listMyBookings() {
  pendingList ??= api
    .get('/bookings/me')
    .then(unwrap)
    .finally(() => {
      pendingList = null;
    });
  return pendingList;
}

export const cancelBooking = (bookingId) => api.post(`/bookings/${bookingId}/cancel`).then(unwrap);
