import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { prisma } from '../src/config/database.js';
import { authHeader, createAdmin, createEvent, createUser, daysFromNow, eventInput } from './helpers/factories.js';

const PATH = '/api/events/recommendations';

const savePreferences = (token, body) =>
  request(app).put('/api/users/me/preferences').set(authHeader(token)).send(body);
const recommendations = (token) => request(app).get(PATH).set(authHeader(token));
const names = (response) => response.body.data.recommendations.map((item) => item.event.name);

describe('GET /api/events/recommendations', () => {
  it('requires a signed-in user (and is not mistaken for an event id)', async () => {
    const response = await request(app).get(PATH);

    expect(response.status).toBe(401);
    expect(response.body.message).toBe('Authentication required');
  });

  it('ranks real upcoming events with the preferences saved in the database', async () => {
    const { token } = await createUser();
    await createEvent({ name: 'Mumbai Jazz', category: 'Music', city: 'Mumbai', priceInPaise: 40_000 });
    await createEvent({ name: 'Pune Jazz', category: 'Music', city: 'Pune', priceInPaise: 40_000 });
    await createEvent({ name: 'Mumbai Cricket', category: 'Sports', city: 'Mumbai', priceInPaise: 900_000 });
    await createEvent({ name: 'Pune Cricket', category: 'Sports', city: 'Pune', priceInPaise: 900_000 });
    await savePreferences(token, { interests: ['Music'], preferredCity: 'Mumbai', maxBudgetInPaise: 50_000 });

    const response = await recommendations(token);

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Recommendations retrieved');
    expect(response.body.data.personalized).toBe(true);
    expect(names(response)).toEqual(['Mumbai Jazz', 'Pune Jazz', 'Mumbai Cricket']);
    const [best] = response.body.data.recommendations;
    expect(best.breakdown).toMatchObject({ interest: 40, city: 25, budget: 20, availability: 5 });
    expect(best.score).toBe(Object.values(best.breakdown).reduce((sum, points) => sum + points, 0));
    expect(best.reasons.slice(0, 3)).toEqual([
      'Matches your interest in Music.',
      'Happening in your preferred city.',
      'Fits your budget.',
    ]);
  });

  it('returns the events exactly as they are stored, with no invented fields', async () => {
    const { token } = await createUser();
    const stored = await createEvent({ category: 'Comedy' });
    await savePreferences(token, { interests: ['Comedy'] });

    const response = await recommendations(token);

    const [item] = response.body.data.recommendations;
    expect(Object.keys(item).sort()).toEqual(['breakdown', 'event', 'matches', 'reasons', 'score']);
    expect(item.event).toEqual(JSON.parse(JSON.stringify(stored)));
    expect(JSON.stringify(response.body)).not.toMatch(/rating|popularity|passwordHash|email/i);
  });

  it('includes an event created through the admin API straight away', async () => {
    const admin = await createAdmin();
    const { token } = await createUser();
    await savePreferences(token, { interests: ['Workshops'] });

    const created = await request(app)
      .post('/api/events')
      .set(authHeader(admin.token))
      .send(eventInput({ name: 'Pottery Basics', category: 'Workshops' }));
    const response = await recommendations(token);

    expect(created.status).toBe(201);
    expect(response.body.data.recommendations.map((item) => item.event.id)).toEqual([created.body.data.id]);
  });

  it('never recommends past or sold-out events', async () => {
    const { token } = await createUser();
    await createEvent({ name: 'Last Week', date: daysFromNow(-7).toISOString() });
    await createEvent({ name: 'Sold Out', totalSeats: 50, availableSeats: 0 });
    await createEvent({ name: 'Open', totalSeats: 50, availableSeats: 12 });
    await savePreferences(token, { interests: ['Music'] });

    const response = await recommendations(token);

    expect(names(response)).toEqual(['Open']);
  });

  it('drops out-of-budget events when the user chose budget matches only', async () => {
    const { token } = await createUser();
    await createEvent({ name: 'Affordable', priceInPaise: 30_000 });
    await createEvent({ name: 'Premium', priceInPaise: 500_000 });
    await savePreferences(token, { interests: ['Music'], maxBudgetInPaise: 50_000, onlyWithinBudget: true });

    const response = await recommendations(token);

    expect(names(response)).toEqual(['Affordable']);
  });

  it('gives a user without preferences upcoming events, soonest first, unpersonalised', async () => {
    const { token } = await createUser();
    await createEvent({ name: 'Later', date: daysFromNow(12).toISOString() });
    await createEvent({ name: 'Sooner', date: daysFromNow(2).toISOString() });

    const response = await recommendations(token);

    expect(response.status).toBe(200);
    expect(response.body.data.personalized).toBe(false);
    expect(names(response)).toEqual(['Sooner', 'Later']);
    expect(response.body.data.sections.bestMatches.eventIds).toEqual([]);
  });

  it('changes as soon as the preferences change', async () => {
    const { token } = await createUser();
    await createEvent({ name: 'Concert', category: 'Music' });
    await createEvent({ name: 'Hackathon', category: 'Technology' });
    await savePreferences(token, { interests: ['Music'] });
    const before = await recommendations(token);

    await savePreferences(token, { interests: ['Technology'] });
    const after = await recommendations(token);

    expect(names(before)).toEqual(['Concert']);
    expect(names(after)).toEqual(['Hackathon']);
  });

  it('uses only the caller’s own preferences', async () => {
    const alice = await createUser();
    const bob = await createUser();
    await createEvent({ name: 'Concert', category: 'Music' });
    await createEvent({ name: 'Hackathon', category: 'Technology' });
    await savePreferences(alice.token, { interests: ['Music'] });
    await savePreferences(bob.token, { interests: ['Technology'] });

    expect(names(await recommendations(alice.token))).toEqual(['Concert']);
    expect(names(await recommendations(bob.token))).toEqual(['Hackathon']);
  });

  it('describes the scoring it used, so the client can explain the numbers', async () => {
    const { token } = await createUser();

    const response = await recommendations(token);

    expect(response.body.data.scoring).toEqual({
      maxScore: 100,
      weights: { interest: 40, city: 25, budget: 20, upcoming: 10, availability: 5 },
    });
  });

  it('groups recommendations into sections without repeating an event', async () => {
    const { token } = await createUser();
    for (let index = 0; index < 6; index += 1) {
      await createEvent({ name: `Mumbai Gig ${index}`, date: daysFromNow(3 + index).toISOString() });
    }
    await createEvent({ name: 'Pune Cheap Run', category: 'Sports', city: 'Pune', priceInPaise: 10_000 });
    await savePreferences(token, { interests: ['Music'], preferredCity: 'Mumbai', maxBudgetInPaise: 50_000 });

    const { sections, recommendations: items } = (await recommendations(token)).body.data;

    expect(Object.keys(sections)).toEqual(['bestMatches', 'interests', 'budget', 'city']);
    expect(sections.bestMatches.eventIds).toHaveLength(4);
    const shown = Object.values(sections).flatMap((section) => section.eventIds);
    expect(new Set(shown).size).toBe(shown.length);
    const cheapRun = items.find((item) => item.event.name === 'Pune Cheap Run');
    expect(sections.budget.eventIds).toContain(cheapRun.event.id);
  });
});

describe('Gather Match leaves existing discovery and booking working', () => {
  it('keeps GET /api/events/:id and search working alongside the new route', async () => {
    const { token } = await createUser();
    const stored = await createEvent({ name: 'Indie Night', category: 'Music' });
    await savePreferences(token, { interests: ['Music'] });

    const byId = await request(app).get(`/api/events/${stored.id}`);
    const search = await request(app).get('/api/events/search?q=indie&category=Music');
    const list = await request(app).get('/api/events');

    expect(byId.status).toBe(200);
    expect(byId.body.data.name).toBe('Indie Night');
    expect(search.body.data.map((event) => event.name)).toEqual(['Indie Night']);
    expect(list.body.data.map((event) => event.name)).toEqual(['Indie Night']);
  });

  it('lets a user book a recommended event and then reflects the new seat count', async () => {
    const { token } = await createUser();
    const stored = await createEvent({ name: 'Small Gig', totalSeats: 5 });
    await savePreferences(token, { interests: ['Music'] });

    const booking = await request(app)
      .post(`/api/events/${stored.id}/book`)
      .set(authHeader(token))
      .send({ quantity: 2 });
    const response = await recommendations(token);

    expect(booking.status).toBe(201);
    expect(response.body.data.recommendations[0].event.availableSeats).toBe(3);
    expect(await prisma.booking.count()).toBe(1);
  });

  it('stops recommending an event once its last seats are booked', async () => {
    const { token } = await createUser();
    const stored = await createEvent({ name: 'Tiny Gig', totalSeats: 2 });
    await savePreferences(token, { interests: ['Music'] });

    await request(app).post(`/api/events/${stored.id}/book`).set(authHeader(token)).send({ quantity: 2 });
    const response = await recommendations(token);

    expect(names(response)).toEqual([]);
  });
});
