import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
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

describe('booking rules and stored records', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('stores a CONFIRMED booking for the signed-in user, whatever userId the request sends', async () => {
    const { token, user } = await createUser();
    const { user: someoneElse } = await createUser();
    const event = await createEvent({ priceInPaise: 120000, totalSeats: 10 });
    const before = Date.now();

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set(authHeader(token))
      .send({ quantity: 1, userId: someoneElse.id, totalPriceInPaise: 1 });

    expect(response.status).toBe(201);
    const stored = await prisma.booking.findUnique({ where: { id: response.body.data.id } });
    expect(stored).toMatchObject({
      userId: user.id,
      eventId: event.id,
      quantity: 1,
      unitPriceInPaise: 120000,
      totalPriceInPaise: 120000,
      status: 'CONFIRMED',
      cancelledAt: null,
    });
    expect(stored.createdAt.getTime()).toBeGreaterThanOrEqual(before);
    expect(stored.createdAt.getTime()).toBeLessThanOrEqual(Date.now());
    expect(await prisma.booking.count({ where: { userId: someoneElse.id } })).toBe(0);
    expect(await seatsLeft(event.id)).toBe(9);
  });

  it('lets a customer book exactly the seats that are left, then reports the event sold out', async () => {
    const { token } = await createUser();
    const { token: lateToken } = await createUser();
    const event = await createEvent({ totalSeats: 4 });

    const lastSeats = await book(token, event.id, 4);
    const tooLate = await book(lateToken, event.id, 1);

    expect(lastSeats.status).toBe(201);
    expect(tooLate.status).toBe(409);
    expect(tooLate.body.message).toBe('This event is sold out');
    expect(await seatsLeft(event.id)).toBe(0);
    await expectSeatsAccountedFor(event.id);
  });

  it.each([
    [0, 'Book at least 1 ticket'],
    [-2, 'Book at least 1 ticket'],
    [1.5, 'Quantity must be a whole number'],
    [11, 'You can book up to 10 tickets at a time'],
    ['2', 'Quantity must be a number'],
  ])('rejects a quantity of %j with "%s" and books nothing', async (quantity, message) => {
    const { token } = await createUser();
    const event = await createEvent({ totalSeats: 20 });

    const response = await book(token, event.id, quantity);

    expect(response.status).toBe(400);
    expect(response.body.errors).toContainEqual({ field: 'quantity', message });
    expect(await prisma.booking.count()).toBe(0);
    expect(await seatsLeft(event.id)).toBe(20);
  });

  it('gives the seats back if saving the booking fails', async () => {
    const { token } = await createUser();
    const event = await createEvent({ totalSeats: 20 });
    replaceInTransaction('booking', 'create', () => async () => {
      throw new Error('Simulated failure while saving the booking');
    });
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const response = await book(token, event.id, 3);

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ success: false, message: 'Internal server error' });
    vi.restoreAllMocks();
    expect(await seatsLeft(event.id)).toBe(20);
    expect(await prisma.booking.count()).toBe(0);
  });
});

describe('concurrent bookings', () => {
  it('lets only one of two 4-ticket bookings through when 5 seats are left', async () => {
    const event = await createEvent({ totalSeats: 5 });
    const [first, second] = await Promise.all([createUser(), createUser()]);

    const responses = await Promise.all([
      book(first.token, event.id, 4),
      book(second.token, event.id, 4),
    ]);

    expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
    const refused = responses.find((response) => response.status === 409);
    expect(refused.body.message).toBe('Only 1 seat is available');
    expect(await seatsLeft(event.id)).toBe(1);
    const bookings = await prisma.booking.findMany({ where: { eventId: event.id } });
    expect(bookings).toHaveLength(1);
    expect(bookings[0]).toMatchObject({ quantity: 4, status: 'CONFIRMED' });
    await expectSeatsAccountedFor(event.id);
  });

  it('keeps every seat accounted for when bookings and a cancellation arrive together', async () => {
    const event = await createEvent({ totalSeats: 10 });
    const [holder, ...buyers] = await Promise.all(Array.from({ length: 4 }, () => createUser()));
    const { body } = await book(holder.token, event.id, 3);

    const responses = await Promise.all([
      cancel(holder.token, body.data.id),
      book(buyers[0].token, event.id, 4),
      book(buyers[1].token, event.id, 5),
      book(buyers[2].token, event.id, 2),
    ]);

    expect(responses[0].status).toBe(200);
    for (const response of responses.slice(1)) {
      expect([201, 409]).toContain(response.status);
    }
    const booked = responses.slice(1).filter((response) => response.status === 201);
    expect(await prisma.booking.count({ where: { status: 'CONFIRMED' } })).toBe(booked.length);
    await expectSeatsAccountedFor(event.id);
  });
});

describe('cancellation guard against stale reads', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // SQLite runs these transactions one at a time, so two real requests can never both see
  // CONFIRMED. This replays the race a database with concurrent transactions would allow:
  // the booking was read as CONFIRMED, but another request cancelled it before the update.
  it('does not restore the seats twice when the booking was cancelled after it was read', async () => {
    const { token } = await createUser();
    const event = await createEvent({ totalSeats: 20 });
    const { body } = await book(token, event.id, 4);
    await cancel(token, body.data.id);
    replaceInTransaction('booking', 'findFirst', (findFirst) => async (args) => ({
      ...(await findFirst(args)),
      status: 'CONFIRMED',
    }));

    const response = await cancel(token, body.data.id);

    expect(response.status).toBe(409);
    expect(response.body.message).toBe('This booking is already cancelled');
    vi.restoreAllMocks();
    expect(await seatsLeft(event.id)).toBe(20);
    await expectSeatsAccountedFor(event.id);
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

  it("does not let a user cancel someone else's booking, or learn that it exists", async () => {
    const { token: ownerToken } = await createUser();
    const { token: otherToken } = await createUser();
    const event = await createEvent({ totalSeats: 20 });
    const { body } = await book(ownerToken, event.id, 4);

    const response = await cancel(otherToken, body.data.id);
    const missing = await cancel(otherToken, 'does-not-exist');

    // The same answer as for a booking that does not exist, with no booking details.
    expect(response.status).toBe(404);
    expect(response.body).toEqual({ success: false, message: 'Booking not found' });
    expect(response.body).toEqual(missing.body);
    expect(await seatsLeft(event.id)).toBe(16);
    expect((await prisma.booking.findUnique({ where: { id: body.data.id } })).status).toBe('CONFIRMED');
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

describe('booking retrieval', () => {
  it('returns an empty list for a customer with no bookings', async () => {
    const { token } = await createUser();
    const { token: otherToken } = await createUser();
    const event = await createEvent();
    await book(otherToken, event.id, 2);

    const response = await request(app).get('/api/bookings/me').set(authHeader(token));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true, message: 'Bookings retrieved', data: [] });
  });

  it("includes each event's current seat availability", async () => {
    const { token } = await createUser();
    const event = await createEvent({ totalSeats: 30 });
    await book(token, event.id, 3);

    const response = await request(app).get('/api/bookings/me').set(authHeader(token));

    expect(response.body.data[0].event).toMatchObject({ availableSeats: 27, totalSeats: 30 });
  });
});

describe('cancellation rules and seat restoration', () => {
  it("answers 404 for another user's already-cancelled booking too", async () => {
    const { token: ownerToken } = await createUser();
    const { token: otherToken } = await createUser();
    const event = await createEvent({ totalSeats: 20 });
    const { body } = await book(ownerToken, event.id, 2);
    await cancel(ownerToken, body.data.id);

    const response = await cancel(otherToken, body.data.id);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ success: false, message: 'Booking not found' });
    expect(await seatsLeft(event.id)).toBe(20);
  });

  it("reports the event's restored availability in the cancellation response", async () => {
    const { token } = await createUser();
    const event = await createEvent({ totalSeats: 20 });
    const { body } = await book(token, event.id, 4);

    const response = await cancel(token, body.data.id);

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Booking cancelled');
    expect(response.body.data.event).toMatchObject({ id: event.id, availableSeats: 20, totalSeats: 20 });
  });

  it('restores exactly the cancelled booking’s seats and leaves other bookings untouched', async () => {
    const { token } = await createUser();
    const { token: otherToken } = await createUser();
    const event = await createEvent({ totalSeats: 50 });
    const { body: mine } = await book(token, event.id, 3);
    const { body: theirs } = await book(otherToken, event.id, 5);
    expect(await seatsLeft(event.id)).toBe(42);

    await cancel(token, mine.data.id);

    expect(await seatsLeft(event.id)).toBe(45);
    const other = await prisma.booking.findUnique({ where: { id: theirs.data.id } });
    expect(other).toMatchObject({ status: 'CONFIRMED', quantity: 5, cancelledAt: null });
  });

  it('keeps a booking confirmed when its event has already started', async () => {
    const { token, user } = await createUser();
    const event = await createEvent({ date: new Date(Date.now() - 60_000).toISOString(), totalSeats: 10, availableSeats: 7 });
    const booking = await prisma.booking.create({
      data: { userId: user.id, eventId: event.id, quantity: 3, unitPriceInPaise: 1000, totalPriceInPaise: 3000 },
    });

    const response = await cancel(token, booking.id);

    expect(response.status).toBe(400);
    expect(await prisma.booking.findUnique({ where: { id: booking.id } })).toMatchObject({
      status: 'CONFIRMED',
      cancelledAt: null,
    });
    expect(await seatsLeft(event.id)).toBe(7);
  });

  it('restores the seats once when five cancellations of one booking arrive together', async () => {
    const { token } = await createUser();
    const event = await createEvent({ totalSeats: 20 });
    const { body } = await book(token, event.id, 6);

    const responses = await Promise.all(Array.from({ length: 5 }, () => cancel(token, body.data.id)));

    expect(responses.map((response) => response.status).sort()).toEqual([200, 409, 409, 409, 409]);
    expect(await seatsLeft(event.id)).toBe(20);
  });

  describe('when restoring the seats fails', () => {
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('rolls the whole cancellation back', async () => {
      const { token } = await createUser();
      const event = await createEvent({ totalSeats: 20 });
      const { body } = await book(token, event.id, 4);

      // Run the real transaction, but make the seat update inside it fail.
      replaceInTransaction('event', 'update', () => async () => {
        throw new Error('Simulated failure while restoring seats');
      });
      vi.spyOn(console, 'error').mockImplementation(() => {});

      const response = await cancel(token, body.data.id);

      expect(response.status).toBe(500);
      expect(response.body).toEqual({ success: false, message: 'Internal server error' });
      vi.restoreAllMocks();
      expect(await prisma.booking.findUnique({ where: { id: body.data.id } })).toMatchObject({
        status: 'CONFIRMED',
        cancelledAt: null,
      });
      expect(await seatsLeft(event.id)).toBe(16);
    });
  });
});

describe('booking history', () => {
  it('keeps the original price, quantity and booking time after a price change and a cancellation', async () => {
    const { token } = await createUser();
    const event = await createEvent({ priceInPaise: 49900, totalSeats: 20 });
    const { body } = await book(token, event.id, 3);
    const original = await prisma.booking.findUnique({ where: { id: body.data.id } });

    await prisma.event.update({ where: { id: event.id }, data: { priceInPaise: 99900 } });
    await cancel(token, body.data.id);

    const response = await request(app).get('/api/bookings/me').set(authHeader(token));
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0]).toMatchObject({
      id: original.id,
      status: 'CANCELLED',
      quantity: 3,
      unitPriceInPaise: 49900,
      totalPriceInPaise: 149700,
      createdAt: original.createdAt.toISOString(),
      event: { id: event.id, name: event.name },
    });
    expect(response.body.data[0].event).not.toHaveProperty('priceInPaise');
  });
});

// Runs every booking transaction for real, but swaps one query inside it for a stand-in,
// e.g. to make a write fail mid-way or to replay a read that happened before another commit.
// `replacement` receives the real query and returns the function to use instead.
function replaceInTransaction(model, method, replacement) {
  const realTransaction = prisma.$transaction.bind(prisma);
  vi.spyOn(prisma, '$transaction').mockImplementation((work, options) =>
    realTransaction((tx) => work(withReplacedQuery(tx, model, method, replacement)), options),
  );
}

function withReplacedQuery(tx, model, method, replacement) {
  return new Proxy(tx, {
    get(target, property) {
      const value = Reflect.get(target, property);
      if (property !== model) return value;
      return new Proxy(value, {
        get(delegate, name) {
          const member = Reflect.get(delegate, name);
          if (name === method) return replacement(member.bind(delegate));
          return typeof member === 'function' ? member.bind(delegate) : member;
        },
      });
    },
  });
}

// Every seat is either still available or held by a CONFIRMED booking; none is lost or
// counted twice. Only meaningful for events created with every seat available.
async function expectSeatsAccountedFor(eventId) {
  const event = await prisma.event.findUnique({ where: { id: eventId } });
  const held = await prisma.booking.aggregate({
    where: { eventId, status: 'CONFIRMED' },
    _sum: { quantity: true },
  });
  expect(event.availableSeats).toBeGreaterThanOrEqual(0);
  expect(event.availableSeats + (held._sum.quantity ?? 0)).toBe(event.totalSeats);
}
