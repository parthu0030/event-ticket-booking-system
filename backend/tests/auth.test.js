import bcrypt from 'bcrypt';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import app from '../src/app.js';
import { prisma } from '../src/config/database.js';

const newUser = {
  name: 'Asha Mehta',
  email: 'asha@example.com',
  password: 'correct-horse-battery',
};

function register(body = newUser) {
  return request(app).post('/api/auth/register').send(body);
}

function login(body) {
  return request(app).post('/api/auth/login').send(body);
}

describe('POST /api/auth/register', () => {
  it('creates a USER account and returns a token without exposing the password', async () => {
    const response = await register();

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.token).toEqual(expect.any(String));
    expect(response.body.data.user).toMatchObject({
      name: 'Asha Mehta',
      email: 'asha@example.com',
      role: 'USER',
    });
    expect(response.body.data.user).not.toHaveProperty('passwordHash');
    expect(response.body.data.user).not.toHaveProperty('password');
  });

  it('stores a bcrypt hash instead of the plain password', async () => {
    await register();

    const stored = await prisma.user.findUnique({
      where: { email: 'asha@example.com' },
      omit: { passwordHash: false },
    });

    expect(stored.passwordHash).not.toBe(newUser.password);
    await expect(bcrypt.compare(newUser.password, stored.passwordHash)).resolves.toBe(true);
  });

  it('normalises the email address to lower case', async () => {
    const response = await register({ ...newUser, email: '  Asha@Example.COM ' });

    expect(response.status).toBe(201);
    expect(response.body.data.user.email).toBe('asha@example.com');
  });

  it('never lets a public registration choose the ADMIN role', async () => {
    const response = await register({ ...newUser, role: 'ADMIN' });

    expect(response.status).toBe(201);
    expect(response.body.data.user.role).toBe('USER');
  });

  it('rejects a second account with the same email', async () => {
    await register();

    const response = await register({ ...newUser, email: 'ASHA@example.com' });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      success: false,
      message: 'An account with this email already exists',
    });
  });

  it('returns field-level validation errors for invalid input', async () => {
    const response = await register({ name: 'A', email: 'not-an-email', password: 'short' });

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Validation failed');
    const fields = response.body.errors.map((error) => error.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'password']));
  });

  it.each([
    ['a missing name', { name: undefined }, 'name', 'Name is required'],
    ['an invalid email', { email: 'asha.example.com' }, 'email', 'Enter a valid email address'],
    ['a missing password', { password: undefined }, 'password', 'Password is required'],
    ['a password under 8 characters', { password: 'short12' }, 'password', 'Password must be at least 8 characters'],
    // 40 characters but 120 UTF-8 bytes. bcrypt ignores everything after byte 72, so
    // accepting it would let a different password with the same first 72 bytes sign in.
    [
      'a password over 72 bytes',
      { password: '€'.repeat(40) },
      'password',
      'Password is too long: accented letters and symbols count as more than one character',
    ],
  ])('rejects %s without creating an account', async (_case, change, field, message) => {
    const response = await register({ ...newUser, ...change });

    expect(response.status).toBe(400);
    expect(response.body.errors).toContainEqual({ field, message });
    expect(await prisma.user.count()).toBe(0);
  });
});

describe('authentication logging', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('never writes passwords or tokens to the console', async () => {
    const spies = ['log', 'info', 'warn', 'error', 'debug'].map((level) =>
      vi.spyOn(console, level).mockImplementation(() => {}),
    );

    const { body } = await register();
    await login({ email: newUser.email, password: newUser.password });
    await login({ email: newUser.email, password: 'wrong-password-123' });

    const written = spies.flatMap((spy) => spy.mock.calls.flat().map(String)).join('\n');
    expect(written).not.toContain(newUser.password);
    expect(written).not.toContain('wrong-password-123');
    expect(written).not.toContain(body.data.token);
  });
});

describe('POST /api/auth/login', () => {
  it('returns the user and a token for valid credentials', async () => {
    await register();

    const response = await login({ email: 'ASHA@example.com', password: newUser.password });

    expect(response.status).toBe(200);
    expect(response.body.data.token).toEqual(expect.any(String));
    expect(response.body.data.user).toMatchObject({ email: 'asha@example.com', role: 'USER' });
    expect(response.body.data.user).not.toHaveProperty('passwordHash');
  });

  it('rejects a wrong password with 401', async () => {
    await register();

    const response = await login({ email: newUser.email, password: 'wrong-password' });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ success: false, message: 'Invalid email or password' });
  });

  it('gives an unknown email the same response as a wrong password', async () => {
    const response = await login({ email: 'nobody@example.com', password: 'whatever-123' });

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ success: false, message: 'Invalid email or password' });
  });

  it('requires an email and password', async () => {
    const response = await login({});

    expect(response.status).toBe(400);
    expect(response.body.message).toBe('Validation failed');
  });
});

describe('GET /api/auth/me', () => {
  it('returns the signed-in user', async () => {
    const { body } = await register();

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${body.data.token}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toMatchObject({ email: 'asha@example.com', role: 'USER' });
    expect(response.body.data).not.toHaveProperty('passwordHash');
  });

  it('requires a token', async () => {
    const response = await request(app).get('/api/auth/me');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ success: false, message: 'Authentication required' });
  });

  it('rejects an invalid token', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer not-a-real-token');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ success: false, message: 'Invalid or expired token' });
  });

  it('rejects the token of a user who no longer exists', async () => {
    const { body } = await register();
    await prisma.user.delete({ where: { email: 'asha@example.com' } });

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${body.data.token}`);

    expect(response.status).toBe(401);
  });
});
