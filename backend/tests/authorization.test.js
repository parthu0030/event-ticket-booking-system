import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { prisma } from '../src/config/database.js';
import { env } from '../src/config/env.js';
import { authHeader, createAdmin, createUser, eventInput } from './helpers/factories.js';

const nowInSeconds = () => Math.floor(Date.now() / 1000);

// A customer-only route and an admin-only route.
const myBookings = (headers = {}) => request(app).get('/api/bookings/me').set(headers);
const createEventAs = (headers = {}) => request(app).post('/api/events').set(headers).send(eventInput());

describe('token validation on protected routes', () => {
  it('rejects a request without a token', async () => {
    const response = await myBookings();

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ success: false, message: 'Authentication required' });
  });

  it('rejects a malformed token', async () => {
    const response = await myBookings(authHeader('not-a-real-token'));

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ success: false, message: 'Invalid or expired token' });
  });

  it('rejects a token signed with another secret', async () => {
    const { user } = await createUser();
    const forged = jwt.sign({}, 'a-different-secret-that-is-also-32-characters', {
      subject: user.id,
      expiresIn: '1h',
    });

    const response = await myBookings(authHeader(forged));

    expect(response.status).toBe(401);
  });

  it('rejects an expired token', async () => {
    const { user } = await createUser();
    const expired = jwt.sign({ sub: user.id, iat: nowInSeconds() - 7200, exp: nowInSeconds() - 60 }, env.JWT_SECRET);

    const response = await myBookings(authHeader(expired));

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ success: false, message: 'Invalid or expired token' });
  });

  it('rejects an unsigned token (alg "none")', async () => {
    const { user } = await createUser();
    const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url');
    const unsigned = `${encode({ alg: 'none', typ: 'JWT' })}.${encode({ sub: user.id, exp: nowInSeconds() + 3600 })}.`;

    const response = await myBookings(authHeader(unsigned));

    expect(response.status).toBe(401);
  });

  it('only accepts the algorithm the API signs with (HS256)', async () => {
    const { user } = await createUser();
    const otherAlgorithm = jwt.sign({}, env.JWT_SECRET, { subject: user.id, expiresIn: '1h', algorithm: 'HS512' });

    const response = await myBookings(authHeader(otherAlgorithm));

    expect(response.status).toBe(401);
  });

  it('accepts a valid customer token', async () => {
    const { token } = await createUser();

    const response = await myBookings(authHeader(token));

    expect(response.status).toBe(200);
  });
});

describe('role-based access to admin routes', () => {
  it('lets an admin use admin endpoints', async () => {
    const { token } = await createAdmin();

    const response = await createEventAs(authHeader(token));

    expect(response.status).toBe(201);
  });

  it('forbids a customer from admin endpoints and changes nothing', async () => {
    const { token } = await createUser();

    const response = await createEventAs(authHeader(token));

    expect(response.status).toBe(403);
    expect(response.body).toEqual({
      success: false,
      message: 'You do not have permission to perform this action',
    });
    expect(await prisma.event.count()).toBe(0);
  });

  it('reads the role from the database, so a demoted admin loses access at once', async () => {
    const { user, token } = await createAdmin();
    await prisma.user.update({ where: { id: user.id }, data: { role: 'USER' } });

    const response = await createEventAs(authHeader(token));

    expect(response.status).toBe(403);
  });
});

describe('issued tokens', () => {
  it('carry only the user id and the standard timing claims', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ name: 'Meera Iyer', email: 'meera@example.com', password: 'a-long-test-password' });
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'meera@example.com', password: 'a-long-test-password' });

    const claims = jwt.decode(response.body.data.token);
    expect(Object.keys(claims).sort()).toEqual(['exp', 'iat', 'sub']);
    expect(claims.sub).toBe(response.body.data.user.id);
  });

  it('are signed with HS256', async () => {
    const { token } = await createUser();

    expect(jwt.decode(token, { complete: true }).header.alg).toBe('HS256');
  });
});
