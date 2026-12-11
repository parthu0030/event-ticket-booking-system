import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { prisma } from '../src/config/database.js';
import { authHeader, createUser } from './helpers/factories.js';
import { FRONTEND_ORIGIN, sessionCookieFor } from './helpers/session.js';

const PATH = '/api/users/me/preferences';

const EMPTY_PREFERENCES = {
  interests: [],
  preferredCity: null,
  minBudgetInPaise: null,
  maxBudgetInPaise: null,
  onlyWithinBudget: false,
  saved: false,
  updatedAt: null,
};

const save = (token, body) => request(app).put(PATH).set(authHeader(token)).send(body);
const read = (token) => request(app).get(PATH).set(authHeader(token));

describe('Gather Match preferences: authentication', () => {
  it.each([
    ['GET', () => request(app).get(PATH)],
    ['PUT', () => request(app).put(PATH).send({ interests: ['Music'] })],
    ['DELETE', () => request(app).delete(PATH)],
  ])('%s requires a signed-in user', async (_method, send) => {
    const response = await send();

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ success: false, message: 'Authentication required' });
  });

  it('refuses a cookie-session update sent from another site', async () => {
    const { token } = await createUser();

    const response = await request(app)
      .put(PATH)
      .set('Cookie', sessionCookieFor(token))
      .set('Origin', 'https://evil.example')
      .send({ interests: ['Music'] });

    expect(response.status).toBe(403);
    expect(await prisma.userPreference.count()).toBe(0);
  });

  it('accepts a cookie-session update from the Gather frontend', async () => {
    const { token } = await createUser();

    const response = await request(app)
      .put(PATH)
      .set('Cookie', sessionCookieFor(token))
      .set('Origin', FRONTEND_ORIGIN)
      .send({ interests: ['Music'] });

    expect(response.status).toBe(200);
  });
});

describe('GET /api/users/me/preferences', () => {
  it('returns empty defaults for a user who has not set any (no profile yet)', async () => {
    const { token } = await createUser();

    const response = await read(token);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true, message: 'Preferences retrieved', data: EMPTY_PREFERENCES });
  });
});

describe('stored preferences that no longer fit the rules', () => {
  it('drops interests that are not current event categories', async () => {
    const { user, token } = await createUser();
    await prisma.userPreference.create({ data: { userId: user.id, interests: ['Music', 'Knitting'] } });

    const response = await read(token);

    expect(response.body.data.interests).toEqual(['Music']);
  });

  it('reads a stored value that is not a list as no interests', async () => {
    const { user, token } = await createUser();
    await prisma.userPreference.create({ data: { userId: user.id, interests: { Music: true } } });

    const response = await read(token);

    expect(response.body.data).toMatchObject({ interests: [], saved: true });
  });
});

describe('PUT /api/users/me/preferences', () => {
  it('saves interests, preferred city and budget, and returns them', async () => {
    const { user, token } = await createUser();

    const response = await save(token, {
      interests: ['Music', 'Technology'],
      preferredCity: 'Mumbai',
      minBudgetInPaise: 0,
      maxBudgetInPaise: 150_000,
      onlyWithinBudget: true,
    });

    expect(response.status).toBe(200);
    expect(response.body.message).toBe('Preferences saved');
    expect(response.body.data).toMatchObject({
      interests: ['Music', 'Technology'],
      preferredCity: 'Mumbai',
      minBudgetInPaise: 0,
      maxBudgetInPaise: 150_000,
      onlyWithinBudget: true,
      saved: true,
    });
    expect(new Date(response.body.data.updatedAt).toString()).not.toBe('Invalid Date');

    const stored = await prisma.userPreference.findUnique({ where: { userId: user.id } });
    expect(stored).toMatchObject({ preferredCity: 'Mumbai', minBudgetInPaise: 0, maxBudgetInPaise: 150_000 });
    expect(stored.interests).toEqual(['Music', 'Technology']);
  });

  it('persists the preferences, so a later GET returns them', async () => {
    const { token } = await createUser();
    await save(token, { interests: ['Comedy'], preferredCity: 'Pune' });

    const response = await read(token);

    expect(response.body.data).toMatchObject({ interests: ['Comedy'], preferredCity: 'Pune', saved: true });
  });

  it('replaces the interests on update and keeps a single row per user', async () => {
    const { user, token } = await createUser();
    await save(token, { interests: ['Music', 'Comedy'] });

    const response = await save(token, { interests: ['Sports', 'Workshops'] });

    expect(response.body.data.interests).toEqual(['Sports', 'Workshops']);
    expect(await prisma.userPreference.count({ where: { userId: user.id } })).toBe(1);
  });

  it('removes interests when an empty list is saved', async () => {
    const { token } = await createUser();
    await save(token, { interests: ['Music', 'Comedy'], preferredCity: 'Pune' });

    const response = await save(token, { interests: [], preferredCity: 'Pune' });

    expect(response.status).toBe(200);
    expect(response.body.data.interests).toEqual([]);
    expect(response.body.data.preferredCity).toBe('Pune');
  });

  it('treats fields left out as cleared, because PUT replaces the whole profile', async () => {
    const { token } = await createUser();
    await save(token, { interests: ['Music'], preferredCity: 'Pune', maxBudgetInPaise: 50_000 });

    const response = await save(token, { interests: ['Music'] });

    expect(response.body.data).toMatchObject({ preferredCity: null, maxBudgetInPaise: null, onlyWithinBudget: false });
  });

  it('trims the city and stores an empty city as no preference', async () => {
    const { token } = await createUser();

    const trimmed = await save(token, { preferredCity: '  New Delhi ' });
    const cleared = await save(token, { preferredCity: '   ' });

    expect(trimmed.body.data.preferredCity).toBe('New Delhi');
    expect(cleared.body.data.preferredCity).toBeNull();
  });

  it('removes duplicate interests and keeps the order they were chosen in', async () => {
    const { token } = await createUser();

    const response = await save(token, { interests: ['Technology', 'Music', 'Technology'] });

    expect(response.body.data.interests).toEqual(['Technology', 'Music']);
  });

  it('saves a budget range on its own', async () => {
    const { token } = await createUser();

    const response = await save(token, { minBudgetInPaise: 50_000, maxBudgetInPaise: 200_000 });

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ interests: [], minBudgetInPaise: 50_000, maxBudgetInPaise: 200_000 });
  });

  it('accepts an equal minimum and maximum (one exact price)', async () => {
    const { token } = await createUser();

    const response = await save(token, { minBudgetInPaise: 0, maxBudgetInPaise: 0 });

    expect(response.status).toBe(200);
  });

  it.each([
    ['a minimum above the maximum', { minBudgetInPaise: 200_000, maxBudgetInPaise: 100_000 }, 'maxBudgetInPaise'],
    ['a negative minimum', { minBudgetInPaise: -100 }, 'minBudgetInPaise'],
    ['a negative maximum', { maxBudgetInPaise: -1 }, 'maxBudgetInPaise'],
    ['a fractional amount of paise', { maxBudgetInPaise: 100.5 }, 'maxBudgetInPaise'],
    ['a budget given as text', { maxBudgetInPaise: '500' }, 'maxBudgetInPaise'],
    ['a maximum above the ticket price limit', { maxBudgetInPaise: 10_000_001 }, 'maxBudgetInPaise'],
  ])('rejects %s', async (_label, body, field) => {
    const { user, token } = await createUser();

    const response = await save(token, body);

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Validation failed');
    expect(response.body.errors.map((error) => error.field)).toContain(field);
    expect(await prisma.userPreference.count({ where: { userId: user.id } })).toBe(0);
  });

  it('rejects "budget matches only" when no budget is set', async () => {
    const { token } = await createUser();

    const response = await save(token, { interests: ['Music'], onlyWithinBudget: true });

    expect(response.status).toBe(400);
    expect(response.body.errors[0].field).toBe('onlyWithinBudget');
  });

  it.each([
    ['an unknown interest', { interests: ['Knitting'] }, 'interests.0'],
    ['interests that are not a list', { interests: 'Music' }, 'interests'],
    ['a city that is too long', { preferredCity: 'x'.repeat(61) }, 'preferredCity'],
    ['a city that is not text', { preferredCity: 42 }, 'preferredCity'],
    ['a non-boolean budget flag', { onlyWithinBudget: 'yes' }, 'onlyWithinBudget'],
  ])('rejects %s', async (_label, body, field) => {
    const { token } = await createUser();

    const response = await save(token, body);

    expect(response.status).toBe(400);
    expect(response.body.errors.map((error) => error.field)).toContain(field);
  });

  it('returns only preference fields, never account details', async () => {
    const { token } = await createUser();

    const response = await save(token, { interests: ['Music'] });

    expect(Object.keys(response.body.data).sort()).toEqual(
      ['interests', 'maxBudgetInPaise', 'minBudgetInPaise', 'onlyWithinBudget', 'preferredCity', 'saved', 'updatedAt'].sort(),
    );
    expect(JSON.stringify(response.body)).not.toMatch(/passwordHash|email|userId/);
  });
});

describe('Gather Match preferences belong to the signed-in user only', () => {
  it('does not show one user’s preferences to another', async () => {
    const alice = await createUser();
    const bob = await createUser();
    await save(alice.token, { interests: ['Music'], preferredCity: 'Mumbai' });

    const response = await read(bob.token);

    expect(response.body.data).toEqual(EMPTY_PREFERENCES);
  });

  it('ignores a userId in the body and always updates the caller’s own profile', async () => {
    const alice = await createUser();
    const bob = await createUser();
    await save(alice.token, { interests: ['Music'] });

    const response = await save(bob.token, { userId: alice.user.id, interests: ['Sports'] });

    expect(response.status).toBe(200);
    const aliceRow = await prisma.userPreference.findUnique({ where: { userId: alice.user.id } });
    const bobRow = await prisma.userPreference.findUnique({ where: { userId: bob.user.id } });
    expect(aliceRow.interests).toEqual(['Music']);
    expect(bobRow.interests).toEqual(['Sports']);
  });

  it('has no route that takes another user’s id', async () => {
    const alice = await createUser();
    const bob = await createUser();
    await save(alice.token, { interests: ['Music'] });

    const response = await request(app).get(`/api/users/${alice.user.id}/preferences`).set(authHeader(bob.token));

    expect(response.status).toBe(404);
  });
});

describe('DELETE /api/users/me/preferences', () => {
  it('resets the profile, so recommendations fall back to defaults', async () => {
    const { user, token } = await createUser();
    await save(token, { interests: ['Music'], preferredCity: 'Mumbai' });

    const response = await request(app).delete(PATH).set(authHeader(token));

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true, message: 'Preferences reset', data: EMPTY_PREFERENCES });
    expect(await prisma.userPreference.count({ where: { userId: user.id } })).toBe(0);
    expect((await read(token)).body.data).toEqual(EMPTY_PREFERENCES);
  });

  it('succeeds when there is nothing to reset', async () => {
    const { token } = await createUser();

    const response = await request(app).delete(PATH).set(authHeader(token));

    expect(response.status).toBe(200);
  });

  it('only resets the caller’s own profile', async () => {
    const alice = await createUser();
    const bob = await createUser();
    await save(alice.token, { interests: ['Music'] });

    await request(app).delete(PATH).set(authHeader(bob.token));

    expect((await read(alice.token)).body.data.interests).toEqual(['Music']);
  });
});
