import * as bookingService from '../services/booking.service.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function bookTickets(req, res) {
  const booking = await bookingService.bookTickets({
    userId: req.user.id,
    eventId: req.params.id,
    quantity: req.validated.body.quantity,
  });
  sendSuccess(res, { statusCode: 201, message: 'Booking confirmed', data: booking });
}

export async function listMyBookings(req, res) {
  const bookings = await bookingService.listUserBookings(req.user.id);
  sendSuccess(res, { message: 'Bookings retrieved', data: bookings });
}

export async function cancelBooking(req, res) {
  const booking = await bookingService.cancelBooking({
    bookingId: req.params.id,
    userId: req.user.id,
  });
  sendSuccess(res, { message: 'Booking cancelled', data: booking });
}
