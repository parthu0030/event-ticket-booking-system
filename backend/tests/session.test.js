import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { prisma } from '../src/config/database.js';
import { createEvent, createUser } from './helpers/factories.js';
import {
  FRONTEND_ORIGIN,
  cookieAttributes,
  findSessionCookie,
  sessionCookieFor,
  sessionCookiePair,
} from './helpers/session.js';

const account = { name: 'Ravi Kapoor', email: 'ravi@example.com', password: 'a-long-test-password' };

const register = (body = account) => request(app).post('/api/auth/register').send(body);
const login = (body) => request(app).post('/api/auth/login').send(body);

describe('browser session cookie', () => {
  it('is set on login as an HttpOnly, SameSite=Lax cookie scoped to the API', async () => {
    await register();

    const response = await login({ email: account.email, password: account.password });

    const setCookie = findSessionCookie(response);
    expect(setCookie).toBeDefined();
    const attributes = cookieAttributes(setCookie);
    expect(attributes.httponly).toBe(true);
    expect(attributes.samesite).toBe('Lax');
    expect(attributes.path).toBe('/api');
    // Secure is only added in production, where the API is served over HTTPS.
    expect(attributes.secure).toBeUndefined();
  });

  it('expires together with the token it carries', async () => {
    const response = await register();

    const token = sessionCookiePair(response).split('=')[1];
    const { exp } = jwt.decode(token);
    const expires = Date.parse(cookieAttributes(findSessionCookie(response)).expires);
    expect(Math.abs(expires - exp * 1000)).toBeLessThan(1000);
  });

  it('is set on registration, so a new account is signed in straight away', async () => {
    const response = await register();

    expect(response.status).toBe(201);
    expect(findSessionCookie(response)).toBeDefined();
  });

  it('is not set when login fails', async () => {
    await register();

    const response = await login({ email: account.email, password: 'not-the-password' });

    expect(response.status).toBe(401);
    expect(findSessionCookie(response)).toBeUndefined();
  });

  it('is not set when registration fails', async () => {
    await register();

    const response = await register();

    expect(response.status).toBe(409);
    expect(findSessionCookie(response)).toBeUndefined();
  });

  it('restores the session on its own, without an Authorization header', async () => {
    const cookie = sessionCookiePair(await register());

    const response = await request(app).get('/api/auth/me').set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ email: account.email, role: 'USER' });
    expect(response.body.data).not.toHaveProperty('passwordHash');
  });

  it('gives access to protected routes', async () => {
    const cookie = sessionCookiePair(await register());

    const response = await request(app).get('/api/bookings/me').set('Cookie', cookie);

    expect(response.status).toBe(200);
    expect(response.body.data).toEqual([]);
  });

  it('is rejected when it does not hold a valid token', async () => {
    const response = await request(app).get('/api/auth/me').set('Cookie', sessionCookieFor('not-a-real-token'));

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ success: false, message: 'Invalid or expired token' });
  });
});

describe('POST /api/auth/logout', () => {
  it('clears the session cookie', async () => {
    const cookie = sessionCookiePair(await register());

    const response = await request(app)
      .post('/api/auth/logout')
      .set('Cookie', cookie)
      .set('Origin', FRONTEND_ORIGIN);

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ success: true, message: 'Logged out', data: null });
    const cleared = findSessionCookie(response);
    expect(cleared).toBeDefined();
    expect(sessionCookiePair(response)).toBe('gather_session=');
    expect(Date.parse(cookieAttributes(cleared).expires)).toBeLessThan(Date.now());
    expect(cookieAttributes(cleared).path).toBe('/api');
  });

  it('succeeds without a session, so a stale or expired login can always be cleared', async () => {
    const response = await request(app).post('/api/auth/logout');

    expect(response.status).toBe(200);
    expect(findSessionCookie(response)).toBeDefined();
  });
});

describe('cross-site request protection for cookie sessions', () => {
  async function bookWithCookie(headers) {
    const { token } = await createUser();
    const event = await createEvent();
    const pending = request(app).post(`/api/events/${event.id}/book`).set('Cookie', sessionCookieFor(token));
    for (const [name, value] of Object.entries(headers)) pending.set(name, value);
    return pending.send({ quantity: 1 });
  }

  it('accepts a state-changing request from the Gather frontend', async () => {
    const response = await bookWithCookie({ Origin: FRONTEND_ORIGIN });

    expect(response.status).toBe(201);
  });

  it('accepts a Referer from the frontend when the Origin header is absent', async () => {
    const response = await bookWithCookie({ Referer: `${FRONTEND_ORIGIN}/events/abc` });

    expect(response.status).toBe(201);
  });

  it('rejects a state-changing request from another origin and changes nothing', async () => {
    const response = await bookWithCookie({ Origin: 'https://evil.example' });

    expect(response.status).toBe(403);
    expect(response.body).toEqual({ success: false, message: 'Request origin not allowed' });
    expect(await prisma.booking.count()).toBe(0);
  });

  it('rejects a cookie-authenticated request that names no origin at all', async () => {
    const response = await bookWithCookie({});

    expect(response.status).toBe(403);
    expect(await prisma.booking.count()).toBe(0);
  });

  it('does not apply to Bearer-token requests, which a browser never sends on its own', async () => {
    const { token } = await createUser();
    const event = await createEvent();

    const response = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${token}`)
      .send({ quantity: 1 });

    expect(response.status).toBe(201);
  });

  it('leaves read-only requests alone', async () => {
    const { token } = await createUser();

    const response = await request(app)
      .get('/api/bookings/me')
      .set('Cookie', sessionCookieFor(token))
      .set('Origin', 'https://evil.example');

    expect(response.status).toBe(200);
  });
});

describe('CORS for the browser client', () => {
  it('lets the frontend origin send credentials', async () => {
    const response = await request(app).get('/api/health').set('Origin', FRONTEND_ORIGIN);

    expect(response.headers['access-control-allow-origin']).toBe(FRONTEND_ORIGIN);
    expect(response.headers['access-control-allow-credentials']).toBe('true');
  });

  it('does not allow other origins', async () => {
    const response = await request(app)
      .options('/api/auth/login')
      .set('Origin', 'https://evil.example')
      .set('Access-Control-Request-Method', 'POST');

    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });
});
