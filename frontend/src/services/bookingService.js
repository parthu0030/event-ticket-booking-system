import { api, unwrap } from './api.js';

export const bookTickets = (eventId, quantity) =>
  api.post(`/events/${eventId}/book`, { quantity }).then(unwrap);

export const listMyBookings = () => api.get('/bookings/me').then(unwrap);
export const cancelBooking = (bookingId) => api.post(`/bookings/${bookingId}/cancel`).then(unwrap);
