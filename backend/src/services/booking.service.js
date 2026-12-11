import { prisma } from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';

// Event details returned with every booking.
const withEvent = {
  event: {
    select: {
      id: true,
      code: true,
      name: true,
      category: true,
      date: true,
      venue: true,
      address: true,
      city: true,
      imageUrl: true,
    },
  },
};

function notEnoughSeatsMessage(availableSeats) {
  if (availableSeats === 0) return 'This event is sold out';
  return availableSeats === 1 ? 'Only 1 seat is available' : `Only ${availableSeats} seats are available`;
}

export function bookTickets({ userId, eventId, quantity }) {
  return prisma.$transaction(async (tx) => {
    const event = await tx.event.findUnique({ where: { id: eventId } });

    if (!event) {
      throw new ApiError(404, 'Event not found');
    }
    if (event.date <= new Date()) {
      throw new ApiError(400, 'Bookings are closed for past events');
    }

    // Conditional decrement: the seats are taken only if enough are still free,
    // so concurrent bookings can never push availableSeats below zero.
    const { count } = await tx.event.updateMany({
      where: { id: eventId, availableSeats: { gte: quantity } },
      data: { availableSeats: { decrement: quantity } },
    });

    if (count === 0) {
      throw new ApiError(409, notEnoughSeatsMessage(event.availableSeats));
    }

    return tx.booking.create({
      data: {
        userId,
        eventId,
        quantity,
        unitPriceInPaise: event.priceInPaise,
        totalPriceInPaise: event.priceInPaise * quantity,
      },
      include: withEvent,
    });
  });
}

export function listUserBookings(userId) {
  return prisma.booking.findMany({
    where: { userId },
    include: withEvent,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  });
}

export function cancelBooking({ bookingId, userId }) {
  return prisma.$transaction(async (tx) => {
    const booking = await tx.booking.findUnique({
      where: { id: bookingId },
      include: { event: { select: { date: true } } },
    });

    if (!booking) {
      throw new ApiError(404, 'Booking not found');
    }
    if (booking.userId !== userId) {
      throw new ApiError(403, 'You can only cancel your own bookings');
    }
    if (booking.status === 'CANCELLED') {
      throw new ApiError(409, 'This booking is already cancelled');
    }
    if (booking.event.date <= new Date()) {
      throw new ApiError(400, 'Bookings for past events cannot be cancelled');
    }

    // Only a CONFIRMED booking can move to CANCELLED, so a duplicate request
    // that slips past the check above still cannot restore the seats twice.
    const { count } = await tx.booking.updateMany({
      where: { id: bookingId, status: 'CONFIRMED' },
      data: { status: 'CANCELLED', cancelledAt: new Date() },
    });

    if (count === 0) {
      throw new ApiError(409, 'This booking is already cancelled');
    }

    await tx.event.update({
      where: { id: booking.eventId },
      data: { availableSeats: { increment: booking.quantity } },
    });

    return tx.booking.findUnique({ where: { id: bookingId }, include: withEvent });
  });
}
