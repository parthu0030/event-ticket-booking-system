import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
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
