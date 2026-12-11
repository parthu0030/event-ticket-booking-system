import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { prisma } from '../src/config/database.js';
import { authHeader, createEvent, createUser, daysFromNow } from './helpers/factories.js';

function book(token, eventId, quantity) {
  return request(app)
    .post(`/api/events/${eventId}/book`)
    .set(authHeader(token))
    .send({ quantity });
}

function cancel(token, bookingId) {
  return request(app).post(`/api/bookings/${bookingId}/cancel`).set(authHeader(token));
}

const seatsLeft = async (eventId) =>
  (await prisma.event.findUnique({ where: { id: eventId } })).availableSeats;

describe('POST /api/events/:id/book', () => {
  it('books tickets, reserves the seats and calculates the total', async () => {
    const { token, user } = await createUser();
    const event = await createEvent({ priceInPaise: 49900, totalSeats: 50 });

    const response = await book(token, event.id, 3);

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      userId: user.id,
      eventId: event.id,
      quantity: 3,
      unitPriceInPaise: 49900,
      totalPriceInPaise: 149700,
      status: 'CONFIRMED',
      cancelledAt: null,
      event: { id: event.id, name: event.name },
    });
    expect(await seatsLeft(event.id)).toBe(47);
  });

  it('requires authentication', async () => {
    const event = await createEvent();

    const response = await request(app).post(`/api/events/${event.id}/book`).send({ quantity: 1 });

    expect(response.status).toBe(401);
  });

  it('rejects more tickets than there are seats available', async () => {
    const { token } = await createUser();
    const event = await createEvent({ totalSeats: 10, availableSeats: 2 });

    const response = await book(token, event.id, 3);

    expect(response.status).toBe(409);
    expect(response.body.message).toBe('Only 2 seats are available');
    expect(await seatsLeft(event.id)).toBe(2);
    expect(await prisma.booking.count()).toBe(0);
  });

  it('rejects bookings for a sold-out event', async () => {
    const { token } = await createUser();
    const event = await createEvent({ totalSeats: 10, availableSeats: 0 });

    const response = await book(token, event.id, 1);

    expect(response.status).toBe(409);
    expect(response.body.message).toBe('This event is sold out');
  });

  it('rejects bookings for events that have already taken place', async () => {
    const { token } = await createUser();
    const event = await createEvent({ date: daysFromNow(-1).toISOString() });

    const response = await book(token, event.id, 1);

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Bookings are closed for past events');
    expect(await seatsLeft(event.id)).toBe(event.availableSeats);
  });

  it('accepts between 1 and 10 whole tickets per booking', async () => {
    const { token } = await createUser();
    const event = await createEvent();

    for (const quantity of [0, -1, 1.5, 11, 'two', undefined]) {
      const response = await book(token, event.id, quantity);
      expect(response.status).toBe(400);
    }
    expect(await seatsLeft(event.id)).toBe(event.availableSeats);
  });

  it('responds 404 for an unknown event', async () => {
    const { token } = await createUser();

    const response = await book(token, 'does-not-exist', 1);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Event not found');
  });

  it('never oversells when many people book the last seats at once', async () => {
    const event = await createEvent({ totalSeats: 5 });
    const buyers = await Promise.all(Array.from({ length: 8 }, () => createUser()));

    const responses = await Promise.all(buyers.map(({ token }) => book(token, event.id, 1)));

    const statuses = responses.map((response) => response.status).sort();
    expect(statuses).toEqual([201, 201, 201, 201, 201, 409, 409, 409]);
    expect(await seatsLeft(event.id)).toBe(0);
    expect(await prisma.booking.count()).toBe(5);
  });
});

describe('GET /api/bookings/me', () => {
  it("returns only the signed-in user's bookings, newest first, with event details", async () => {
    const { token } = await createUser();
    const { token: otherToken } = await createUser();
    const first = await createEvent({ name: 'First Event' });
    const second = await createEvent({ name: 'Second Event' });
    await book(token, first.id, 1);
    await book(token, second.id, 2);
    await book(otherToken, first.id, 4);

    const response = await request(app).get('/api/bookings/me').set(authHeader(token));

    expect(response.status).toBe(200);
    expect(response.body.data.map((booking) => booking.event.name)).toEqual([
      'Second Event',
      'First Event',
    ]);
    expect(response.body.data[0].event).toMatchObject({
      venue: second.venue,
      city: second.city,
      date: second.date.toISOString(),
    });
  });

  it('requires authentication', async () => {
    const response = await request(app).get('/api/bookings/me');

    expect(response.status).toBe(401);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  it('cancels a booking and restores its seats', async () => {
    const { token } = await createUser();
    const event = await createEvent({ totalSeats: 20 });
    const { body } = await book(token, event.id, 4);

    const response = await cancel(token, body.data.id);

    expect(response.status).toBe(200);
    expect(response.body.data.status).toBe('CANCELLED');
    expect(Date.parse(response.body.data.cancelledAt)).not.toBeNaN();
    expect(await seatsLeft(event.id)).toBe(20);
  });

  it('refuses to cancel the same booking twice and restores seats only once', async () => {
    const { token } = await createUser();
    const event = await createEvent({ totalSeats: 20 });
    const { body } = await book(token, event.id, 4);
    await cancel(token, body.data.id);

    const response = await cancel(token, body.data.id);

    expect(response.status).toBe(409);
    expect(response.body.message).toBe('This booking is already cancelled');
    expect(await seatsLeft(event.id)).toBe(20);
  });

  it("does not let a user cancel someone else's booking", async () => {
    const { token: ownerToken } = await createUser();
    const { token: otherToken } = await createUser();
    const event = await createEvent({ totalSeats: 20 });
    const { body } = await book(ownerToken, event.id, 4);

    const response = await cancel(otherToken, body.data.id);

    expect(response.status).toBe(403);
    expect(response.body.message).toBe('You can only cancel your own bookings');
    expect(await seatsLeft(event.id)).toBe(16);
  });

  it('refuses to cancel bookings for events that have already taken place', async () => {
    const { token, user } = await createUser();
    const event = await createEvent({ date: daysFromNow(-1).toISOString(), totalSeats: 20, availableSeats: 18 });
    const booking = await prisma.booking.create({
      data: {
        userId: user.id,
        eventId: event.id,
        quantity: 2,
        unitPriceInPaise: event.priceInPaise,
        totalPriceInPaise: event.priceInPaise * 2,
      },
    });

    const response = await cancel(token, booking.id);

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Bookings for past events cannot be cancelled');
    expect(await seatsLeft(event.id)).toBe(18);
  });

  it('restores seats only once when the same cancellation arrives twice at once', async () => {
    const { token } = await createUser();
    const event = await createEvent({ totalSeats: 20 });
    const { body } = await book(token, event.id, 5);

    const responses = await Promise.all([cancel(token, body.data.id), cancel(token, body.data.id)]);

    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    expect(await seatsLeft(event.id)).toBe(20);
  });

  it('responds 404 for an unknown booking and 401 without a token', async () => {
    const { token } = await createUser();

    const missing = await cancel(token, 'does-not-exist');
    const anonymous = await request(app).post('/api/bookings/does-not-exist/cancel');

    expect(missing.status).toBe(404);
    expect(anonymous.status).toBe(401);
  });
});
