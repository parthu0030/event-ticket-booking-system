import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../src/app.js';
import { prisma } from '../src/config/database.js';
import {
  authHeader,
  createAdmin,
  createEvent,
  createUser,
  daysFromNow,
  eventInput,
} from './helpers/factories.js';

const names = (response) => response.body.data.map((event) => event.name);

describe('GET /api/events', () => {
  it('lists upcoming events soonest first and hides past events', async () => {
    await createEvent({ name: 'Later', date: daysFromNow(20).toISOString() });
    await createEvent({ name: 'Sooner', date: daysFromNow(2).toISOString() });
    await createEvent({ name: 'Finished', date: daysFromNow(-3).toISOString() });

    const response = await request(app).get('/api/events');

    expect(response.status).toBe(200);
    expect(names(response)).toEqual(['Sooner', 'Later']);
  });

  it('includes past events when includePast=true', async () => {
    await createEvent({ name: 'Upcoming', date: daysFromNow(5).toISOString() });
    await createEvent({ name: 'Finished', date: daysFromNow(-3).toISOString() });

    const response = await request(app).get('/api/events?includePast=true');

    expect(names(response)).toEqual(['Finished', 'Upcoming']);
  });

  // Booking, cancellation and event creation all treat an event as past once its start
  // time is reached, so the listings must not offer it at that same instant.
  describe('at the exact moment an event starts', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it('stops listing it, matching the rule that closes its bookings', async () => {
      const startsAt = daysFromNow(2);
      const event = await createEvent({ name: 'Starting Now', date: startsAt.toISOString() });
      vi.useFakeTimers({ toFake: ['Date'] });
      vi.setSystemTime(startsAt);
      const { token } = await createUser(); // signed at the frozen time so it has not expired

      const listed = await request(app).get('/api/events');
      const searched = await request(app).get('/api/events/search?q=starting');
      const booking = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set(authHeader(token))
        .send({ quantity: 1 });

      expect(booking.status).toBe(400);
      expect(booking.body.message).toBe('Bookings are closed for past events');
      expect(names(listed)).toEqual([]);
      expect(names(searched)).toEqual([]);
    });
  });
});

describe('GET /api/events/search', () => {
  beforeEach(async () => {
    await createEvent({
      name: 'Indie Night',
      category: 'Music',
      venue: 'Blue Room',
      city: 'Mumbai',
      priceInPaise: 49900,
      date: daysFromNow(3).toISOString(),
    });
    await createEvent({
      name: 'Laugh Riot',
      category: 'Comedy',
      venue: 'Canvas Club',
      city: 'Bengaluru',
      priceInPaise: 79900,
      date: daysFromNow(8).toISOString(),
    });
    await createEvent({
      name: 'Founders Summit',
      category: 'Technology',
      venue: 'Harbour Convention Centre',
      city: 'Mumbai',
      priceInPaise: 250000,
      date: daysFromNow(15).toISOString(),
    });
    await createEvent({
      name: 'Old Indie Show',
      category: 'Music',
      city: 'Mumbai',
      date: daysFromNow(-1).toISOString(),
    });
  });

  it('matches the search text against name, venue and category, ignoring case', async () => {
    expect(names(await request(app).get('/api/events/search?q=indie'))).toEqual(['Indie Night']);
    expect(names(await request(app).get('/api/events/search?q=CANVAS'))).toEqual(['Laugh Riot']);
    expect(names(await request(app).get('/api/events/search?q=technology'))).toEqual([
      'Founders Summit',
    ]);
  });

  it('filters by category', async () => {
    const response = await request(app).get('/api/events/search').query({ category: 'Comedy' });

    expect(response.status).toBe(200);
    expect(names(response)).toEqual(['Laugh Riot']);
  });

  it('filters by city', async () => {
    const response = await request(app).get('/api/events/search?city=Mumbai');

    expect(names(response)).toEqual(['Indie Night', 'Founders Summit']);
  });

  it('filters by date range', async () => {
    const response = await request(app)
      .get('/api/events/search')
      .query({ from: daysFromNow(5).toISOString(), to: daysFromNow(10).toISOString() });

    expect(names(response)).toEqual(['Laugh Riot']);
  });

  it('filters by price range in paise', async () => {
    const response = await request(app)
      .get('/api/events/search')
      .query({ minPriceInPaise: 50000, maxPriceInPaise: 100000 });

    expect(names(response)).toEqual(['Laugh Riot']);
  });

  it('combines filters', async () => {
    const response = await request(app)
      .get('/api/events/search')
      .query({ city: 'Mumbai', maxPriceInPaise: 100000 });

    expect(names(response)).toEqual(['Indie Night']);
  });

  it('never returns past events', async () => {
    const response = await request(app).get('/api/events/search?q=old');

    expect(response.body.data).toEqual([]);
  });

  it('rejects an unknown category and an inverted date range', async () => {
    const badCategory = await request(app).get('/api/events/search?category=Opera');
    const badRange = await request(app)
      .get('/api/events/search')
      .query({ from: daysFromNow(10).toISOString(), to: daysFromNow(5).toISOString() });

    expect(badCategory.status).toBe(400);
    expect(badRange.status).toBe(400);
  });

  it('also matches the search text against the city', async () => {
    expect(names(await request(app).get('/api/events/search?q=bengaluru'))).toEqual(['Laugh Riot']);
  });

  // SQL LIKE treats % and _ as wildcards; a search box must not.
  it('treats % and _ in the search text as ordinary characters', async () => {
    await createEvent({ name: '50% Off Comedy', category: 'Comedy', date: daysFromNow(4).toISOString() });

    expect(names(await request(app).get('/api/events/search').query({ q: '%' }))).toEqual([
      '50% Off Comedy',
    ]);
    expect(names(await request(app).get('/api/events/search').query({ q: '_' }))).toEqual([]);
  });

  it('includes events priced exactly at the minimum and maximum', async () => {
    const response = await request(app)
      .get('/api/events/search')
      .query({ minPriceInPaise: 49900, maxPriceInPaise: 79900 });

    expect(names(response)).toEqual(['Indie Night', 'Laugh Riot']);
  });

  it('includes an event that starts exactly at the start or end of the date range', async () => {
    const date = daysFromNow(30).toISOString();
    await createEvent({ name: 'Boundary Gig', date });

    const response = await request(app).get('/api/events/search').query({ from: date, to: date });

    expect(names(response)).toEqual(['Boundary Gig']);
  });

  it('rejects an inverted price range', async () => {
    const response = await request(app)
      .get('/api/events/search')
      .query({ minPriceInPaise: 100000, maxPriceInPaise: 50000 });

    expect(response.status).toBe(400);
  });
});

describe('GET /api/events/cities', () => {
  it('lists each city with upcoming events once, alphabetically', async () => {
    await createEvent({ city: 'Mumbai' });
    await createEvent({ city: 'Bengaluru' });
    await createEvent({ city: 'Mumbai' });
    await createEvent({ city: 'Pune', date: daysFromNow(-2).toISOString() });

    const response = await request(app).get('/api/events/cities');

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual(['Bengaluru', 'Mumbai']);
  });
});

describe('GET /api/events/:id', () => {
  it('returns a single event', async () => {
    const event = await createEvent({ name: 'Indie Night' });

    const response = await request(app).get(`/api/events/${event.id}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ id: event.id, name: 'Indie Night' });
  });

  it('responds 404 for an unknown event', async () => {
    const response = await request(app).get('/api/events/does-not-exist');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ success: false, message: 'Event not found' });
  });
});

describe('POST /api/events', () => {
  it('lets an admin create an event with every seat available', async () => {
    const { token } = await createAdmin();

    const response = await request(app)
      .post('/api/events')
      .set(authHeader(token))
      .send(eventInput({ code: 'jazz-2026', totalSeats: 150 }));

    expect(response.status).toBe(201);
    expect(response.body.data).toMatchObject({
      code: 'JAZZ-2026',
      totalSeats: 150,
      availableSeats: 150,
      isFeatured: false,
    });
  });

  it('requires authentication', async () => {
    const response = await request(app).post('/api/events').send(eventInput());

    expect(response.status).toBe(401);
  });

  it('forbids regular users', async () => {
    const { token } = await createUser();

    const response = await request(app).post('/api/events').set(authHeader(token)).send(eventInput());

    expect(response.status).toBe(403);
    expect(await prisma.event.count()).toBe(0);
  });

  it('rejects a duplicate event code', async () => {
    const { token } = await createAdmin();
    await createEvent({ code: 'JAZZ-2026' });

    const response = await request(app)
      .post('/api/events')
      .set(authHeader(token))
      .send(eventInput({ code: 'jazz-2026' }));

    expect(response.status).toBe(409);
    expect(response.body.message).toBe('An event with this code already exists');
  });

  it('validates the event details', async () => {
    const { token } = await createAdmin();

    const response = await request(app)
      .post('/api/events')
      .set(authHeader(token))
      .send(
        eventInput({
          date: daysFromNow(-1).toISOString(),
          priceInPaise: -100,
          totalSeats: 0,
          category: 'Opera',
          imageUrl: 'javascript:alert(1)',
        }),
      );

    expect(response.status).toBe(400);
    const fields = response.body.errors.map((error) => error.field);
    expect(fields).toEqual(
      expect.arrayContaining(['date', 'priceInPaise', 'totalSeats', 'category', 'imageUrl']),
    );
  });
});

describe('PUT /api/events/:id', () => {
  it('lets an admin update event details', async () => {
    const { token } = await createAdmin();
    const event = await createEvent();

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set(authHeader(token))
      .send({ name: 'Renamed Event', priceInPaise: 99900, isFeatured: true });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({
      name: 'Renamed Event',
      priceInPaise: 99900,
      isFeatured: true,
    });
  });

  it('does not change seat counts (use add-seats instead)', async () => {
    const { token } = await createAdmin();
    const event = await createEvent({ totalSeats: 100 });

    await request(app)
      .put(`/api/events/${event.id}`)
      .set(authHeader(token))
      .send({ name: 'Renamed Event', totalSeats: 5, availableSeats: 5 });

    const stored = await prisma.event.findUnique({ where: { id: event.id } });
    expect(stored).toMatchObject({ totalSeats: 100, availableSeats: 100 });
  });

  it('rejects a code that belongs to another event', async () => {
    const { token } = await createAdmin();
    await createEvent({ code: 'TAKEN-1' });
    const event = await createEvent();

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set(authHeader(token))
      .send({ code: 'taken-1' });

    expect(response.status).toBe(409);
  });

  it('forbids regular users and responds 404 for unknown events', async () => {
    const { token: userToken } = await createUser();
    const { token: adminToken } = await createAdmin();
    const event = await createEvent();

    const forbidden = await request(app)
      .put(`/api/events/${event.id}`)
      .set(authHeader(userToken))
      .send({ name: 'Hacked' });
    const missing = await request(app)
      .put('/api/events/does-not-exist')
      .set(authHeader(adminToken))
      .send({ name: 'Anything' });

    expect(forbidden.status).toBe(403);
    expect(missing.status).toBe(404);
  });
});

describe('DELETE /api/events/:id', () => {
  it('lets an admin delete an event without bookings', async () => {
    const { token } = await createAdmin();
    const event = await createEvent();

    const response = await request(app).delete(`/api/events/${event.id}`).set(authHeader(token));

    expect(response.status).toBe(200);
    expect(await prisma.event.findUnique({ where: { id: event.id } })).toBeNull();
  });

  it('refuses to delete an event that has bookings, preserving booking history', async () => {
    const { token } = await createAdmin();
    const { user } = await createUser();
    const event = await createEvent();
    await prisma.booking.create({
      data: {
        userId: user.id,
        eventId: event.id,
        quantity: 1,
        unitPriceInPaise: event.priceInPaise,
        totalPriceInPaise: event.priceInPaise,
      },
    });

    const response = await request(app).delete(`/api/events/${event.id}`).set(authHeader(token));

    expect(response.status).toBe(409);
    expect(response.body.message).toBe('This event has bookings and cannot be deleted');
    expect(await prisma.event.count()).toBe(1);
  });

  it('forbids regular users', async () => {
    const { token } = await createUser();
    const event = await createEvent();

    const response = await request(app).delete(`/api/events/${event.id}`).set(authHeader(token));

    expect(response.status).toBe(403);
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('adds seats to both the total and the available count', async () => {
    const { token } = await createAdmin();
    const event = await createEvent({ totalSeats: 100, availableSeats: 40 });

    const response = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set(authHeader(token))
      .send({ seats: 25 });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ totalSeats: 125, availableSeats: 65 });
  });

  it('requires a positive whole number of seats', async () => {
    const { token } = await createAdmin();
    const event = await createEvent();

    for (const seats of [0, -5, 2.5, 'ten']) {
      const response = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set(authHeader(token))
        .send({ seats });
      expect(response.status).toBe(400);
    }
  });

  it('forbids regular users and responds 404 for unknown events', async () => {
    const { token: userToken } = await createUser();
    const { token: adminToken } = await createAdmin();
    const event = await createEvent();

    const forbidden = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set(authHeader(userToken))
      .send({ seats: 10 });
    const missing = await request(app)
      .post('/api/events/does-not-exist/add-seats')
      .set(authHeader(adminToken))
      .send({ seats: 10 });

    expect(forbidden.status).toBe(403);
    expect(missing.status).toBe(404);
  });
});

// ---------------------------------------------------------------------------
// Admin event management (Prompt 09)
// ---------------------------------------------------------------------------

const REQUIRED_EVENT_FIELDS = [
  'code',
  'name',
  'description',
  'category',
  'organizer',
  'venue',
  'address',
  'city',
  'date',
  'priceInPaise',
  'totalSeats',
];

const errorFields = (response) => response.body.errors.map((error) => error.field);
const errorFor = (response, field) => response.body.errors.find((error) => error.field === field)?.message;

// The four admin endpoints, each called against `event` with a valid body.
const adminCalls = (event) => [
  ['create', (req) => req.post('/api/events').send(eventInput())],
  ['update', (req) => req.put(`/api/events/${event.id}`).send({ name: 'Changed by someone' })],
  ['add seats', (req) => req.post(`/api/events/${event.id}/add-seats`).send({ seats: 50 })],
  ['delete', (req) => req.delete(`/api/events/${event.id}`)],
];

async function snapshot() {
  return prisma.event.findMany({ orderBy: { id: 'asc' } });
}

describe('admin access to event management', () => {
  it('lets an admin create, update, add seats to and delete events', async () => {
    const { token } = await createAdmin();
    const event = await createEvent({ totalSeats: 100 });
    const statuses = [];

    for (const [, call] of adminCalls(event)) {
      const response = await call(request(app)).set(authHeader(token));
      statuses.push(response.status);
    }

    expect(statuses).toEqual([201, 200, 200, 200]);
  });

  it('refuses customers on every admin endpoint and changes nothing', async () => {
    const { token } = await createUser();
    const event = await createEvent();
    const before = await snapshot();

    for (const [label, call] of adminCalls(event)) {
      const response = await call(request(app)).set(authHeader(token));
      expect(response.status, label).toBe(403);
      expect(response.body, label).toEqual({
        success: false,
        message: 'You do not have permission to perform this action',
      });
    }

    expect(await snapshot()).toEqual(before);
  });

  it('refuses requests without a session or with an invalid token, and changes nothing', async () => {
    const event = await createEvent();
    const before = await snapshot();

    for (const [label, call] of adminCalls(event)) {
      const anonymous = await call(request(app));
      const invalid = await call(request(app)).set('Authorization', 'Bearer not-a-real-token');
      expect(anonymous.status, label).toBe(401);
      expect(invalid.status, label).toBe(401);
    }

    expect(await snapshot()).toEqual(before);
  });
});

describe('event creation rules', () => {
  it('lists every missing required field and creates nothing', async () => {
    const { token } = await createAdmin();

    const response = await request(app).post('/api/events').set(authHeader(token)).send({});

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Validation failed');
    expect(errorFields(response)).toEqual(expect.arrayContaining(REQUIRED_EVENT_FIELDS));
    expect(await prisma.event.count()).toBe(0);
  });

  it('rejects a date that is not a real date', async () => {
    const { token } = await createAdmin();

    for (const date of ['not-a-date', '']) {
      const response = await request(app).post('/api/events').set(authHeader(token)).send(eventInput({ date }));
      expect(response.status, date).toBe(400);
      expect(errorFor(response, 'date'), date).toBe('Enter a valid date and time');
    }
    expect(await prisma.event.count()).toBe(0);
  });

  it('rejects a date in the past', async () => {
    const { token } = await createAdmin();

    const response = await request(app)
      .post('/api/events')
      .set(authHeader(token))
      .send(eventInput({ date: daysFromNow(-1).toISOString() }));

    expect(response.status).toBe(400);
    expect(errorFor(response, 'date')).toBe('Event date must be in the future');
  });

  it('rejects a negative or fractional ticket price', async () => {
    const { token } = await createAdmin();

    const negative = await request(app).post('/api/events').set(authHeader(token)).send(eventInput({ priceInPaise: -1 }));
    const fractional = await request(app).post('/api/events').set(authHeader(token)).send(eventInput({ priceInPaise: 10.5 }));

    expect(negative.status).toBe(400);
    expect(errorFor(negative, 'priceInPaise')).toBe('Price cannot be negative');
    expect(fractional.status).toBe(400);
    expect(errorFor(fractional, 'priceInPaise')).toBe('Price must be a whole number of paise');
    expect(await prisma.event.count()).toBe(0);
  });

  it('accepts a free event', async () => {
    const { token } = await createAdmin();

    const response = await request(app).post('/api/events').set(authHeader(token)).send(eventInput({ priceInPaise: 0 }));

    expect(response.status).toBe(201);
    expect(response.body.data.priceInPaise).toBe(0);
  });

  it('rejects a seat count that is not a whole number above zero', async () => {
    const { token } = await createAdmin();

    for (const totalSeats of [0, -10, 12.5, '100', null]) {
      const response = await request(app)
        .post('/api/events')
        .set(authHeader(token))
        .send(eventInput({ totalSeats }));
      expect(response.status, String(totalSeats)).toBe(400);
      expect(errorFields(response), String(totalSeats)).toContain('totalSeats');
    }
    expect(await prisma.event.count()).toBe(0);
  });

  it('treats event codes as unique whatever their case, and keeps the first event', async () => {
    const { token } = await createAdmin();
    await request(app).post('/api/events').set(authHeader(token)).send(eventInput({ code: 'NEON-2027', name: 'First' }));

    const duplicate = await request(app)
      .post('/api/events')
      .set(authHeader(token))
      .send(eventInput({ code: 'neon-2027', name: 'Second' }));

    expect(duplicate.status).toBe(409);
    expect(duplicate.body).toEqual({ success: false, message: 'An event with this code already exists' });
    const stored = await prisma.event.findMany();
    expect(stored.map((event) => event.name)).toEqual(['First']);
  });
});

describe('event update rules', () => {
  it('keeps every field that is not sent', async () => {
    const { token } = await createAdmin();
    const event = await createEvent();

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set(authHeader(token))
      .send({ venue: 'The New Hall' });

    expect(response.status).toBe(200);
    const stored = await prisma.event.findUnique({ where: { id: event.id } });
    const { updatedAt: _before, ...original } = event;
    const { updatedAt: _after, ...updated } = stored;
    expect(updated).toEqual({ ...original, venue: 'The New Hall' });
  });

  it('rejects invalid values and changes nothing', async () => {
    const { token } = await createAdmin();
    const event = await createEvent();
    const invalidBodies = [
      {},
      { name: '' },
      { description: '   ' },
      { priceInPaise: -1 },
      { date: daysFromNow(-1).toISOString() },
      { date: 'not-a-date' },
      { category: 'Opera' },
      { imageUrl: 'ftp://example.com/photo.jpg' },
      { code: 'x' },
    ];

    for (const body of invalidBodies) {
      const response = await request(app).put(`/api/events/${event.id}`).set(authHeader(token)).send(body);
      expect(response.status, JSON.stringify(body)).toBe(400);
    }

    expect(await prisma.event.findUnique({ where: { id: event.id } })).toEqual(event);
  });

  it("accepts the event's own code, in any case", async () => {
    const { token } = await createAdmin();
    const event = await createEvent({ code: 'OWN-CODE-1' });

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set(authHeader(token))
      .send({ code: 'own-code-1', name: 'Same Code, New Name' });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ code: 'OWN-CODE-1', name: 'Same Code, New Name' });
  });

  it("refuses another event's code and leaves both events unchanged", async () => {
    const { token } = await createAdmin();
    const taken = await createEvent({ code: 'TAKEN-2' });
    const event = await createEvent();

    const response = await request(app)
      .put(`/api/events/${event.id}`)
      .set(authHeader(token))
      .send({ code: 'TAKEN-2', name: 'Should Not Save' });

    expect(response.status).toBe(409);
    expect(response.body.message).toBe('An event with this code already exists');
    expect(await prisma.event.findUnique({ where: { id: event.id } })).toEqual(event);
    expect(await prisma.event.findUnique({ where: { id: taken.id } })).toEqual(taken);
  });
});

describe('when an event is deleted while an admin request is in flight', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // Replays the race deterministically: the event was already deleted, but a lookup made
  // before the write still returns it, as if the delete committed just after it. (Adding
  // seats writes first and looks the event up afterwards, so it has no such window.)
  async function eventDeletedAfterLookup() {
    const event = await createEvent();
    await prisma.event.delete({ where: { id: event.id } });
    vi.spyOn(prisma.event, 'findUnique').mockResolvedValueOnce(event);
    return event;
  }

  it.each([
    ['an update', (id, token) => request(app).put(`/api/events/${id}`).set(authHeader(token)).send({ name: 'Renamed' })],
    ['a delete', (id, token) => request(app).delete(`/api/events/${id}`).set(authHeader(token))],
  ])('answers %s with 404, not a server error', async (_case, send) => {
    const { token } = await createAdmin();
    const event = await eventDeletedAfterLookup();
    vi.spyOn(console, 'error').mockImplementation(() => {});

    const response = await send(event.id, token);

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ success: false, message: 'Event not found' });
  });
});

describe('event deletion rules', () => {
  it('responds 404 for an unknown event', async () => {
    const { token } = await createAdmin();

    const response = await request(app).delete('/api/events/does-not-exist').set(authHeader(token));

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ success: false, message: 'Event not found' });
  });

  it('keeps an event whose bookings are all cancelled, so their history survives', async () => {
    const { token } = await createAdmin();
    const { user } = await createUser();
    const event = await createEvent();
    const booking = await prisma.booking.create({
      data: {
        userId: user.id,
        eventId: event.id,
        quantity: 2,
        unitPriceInPaise: event.priceInPaise,
        totalPriceInPaise: event.priceInPaise * 2,
        status: 'CANCELLED',
        cancelledAt: new Date(),
      },
    });

    const response = await request(app).delete(`/api/events/${event.id}`).set(authHeader(token));

    expect(response.status).toBe(409);
    expect(response.body.message).toBe('This event has bookings and cannot be deleted');
    expect(await prisma.event.findUnique({ where: { id: event.id } })).not.toBeNull();
    expect(await prisma.booking.findUnique({ where: { id: booking.id } })).toEqual(booking);
  });
});

describe('seat management rules', () => {
  async function addSeats(token, eventId, body) {
    return request(app).post(`/api/events/${eventId}/add-seats`).set(authHeader(token)).send(body);
  }

  it('adds 50 seats to the capacity and to the seats available, keeping booked seats booked', async () => {
    const { token } = await createAdmin();
    const event = await createEvent({ totalSeats: 100, availableSeats: 60 });

    const response = await addSeats(token, event.id, { seats: 50 });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Seats added');
    expect(response.body.data).toMatchObject({ totalSeats: 150, availableSeats: 110 });
    expect(await prisma.event.findUnique({ where: { id: event.id } })).toMatchObject({
      totalSeats: 150,
      availableSeats: 110,
    });
  });

  it('rejects adding zero seats', async () => {
    const { token } = await createAdmin();
    const event = await createEvent({ totalSeats: 100 });

    const response = await addSeats(token, event.id, { seats: 0 });

    expect(response.status).toBe(400);
    expect(errorFor(response, 'seats')).toBe('Add at least 1 seat');
  });

  it('rejects adding a negative number of seats', async () => {
    const { token } = await createAdmin();
    const event = await createEvent({ totalSeats: 100 });

    const response = await addSeats(token, event.id, { seats: -5 });

    expect(response.status).toBe(400);
    expect(errorFor(response, 'seats')).toBe('Add at least 1 seat');
  });

  it('rejects adding a fractional number of seats', async () => {
    const { token } = await createAdmin();
    const event = await createEvent({ totalSeats: 100 });

    const response = await addSeats(token, event.id, { seats: 2.5 });

    expect(response.status).toBe(400);
    expect(errorFor(response, 'seats')).toBe('Seats must be a whole number');
  });

  it('rejects a missing or non-numeric seat count', async () => {
    const { token } = await createAdmin();
    const event = await createEvent({ totalSeats: 100 });

    for (const body of [{}, { seats: '50' }, { seats: null }]) {
      const response = await addSeats(token, event.id, body);
      expect(response.status, JSON.stringify(body)).toBe(400);
    }
  });

  it('leaves the seat counts unchanged after every rejected request', async () => {
    const { token } = await createAdmin();
    const event = await createEvent({ totalSeats: 100, availableSeats: 70 });

    for (const seats of [0, -5, 2.5, '50', undefined]) {
      await addSeats(token, event.id, { seats });
    }

    expect(await prisma.event.findUnique({ where: { id: event.id } })).toEqual(event);
  });

  it('responds 404 when adding seats to an unknown event', async () => {
    const { token } = await createAdmin();

    const response = await addSeats(token, 'does-not-exist', { seats: 50 });

    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Event not found');
  });

  it('refuses to raise capacity above the 100,000-seat limit that creation enforces', async () => {
    const { token } = await createAdmin();
    const event = await createEvent({ totalSeats: 99_990, availableSeats: 99_000 });

    const tooMany = await addSeats(token, event.id, { seats: 11 });
    const upToTheLimit = await addSeats(token, event.id, { seats: 10 });

    expect(tooMany.status).toBe(400);
    expect(tooMany.body.message).toBe('Total seats cannot exceed 100000 (this event has 99990)');
    expect(upToTheLimit.status).toBe(200);
    expect(upToTheLimit.body.data).toMatchObject({ totalSeats: 100_000, availableSeats: 99_010 });
  });
});
