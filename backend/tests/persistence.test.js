import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { prisma } from '../src/config/database.js';
import { authHeader, createAdmin, createEvent, createUser, eventInput } from './helpers/factories.js';
import { TEST_DATABASE_URL } from './setup/testDatabase.js';

const run = promisify(execFile);
const backendRoot = fileURLToPath(new URL('../', import.meta.url));

// A new process has no shared memory, connection or Prisma client with this one, so
// whatever it reads must have been written to the database file.
async function readBookingInNewProcess(bookingId) {
  const { stdout } = await run(process.execPath, ['tests/helpers/readBooking.script.js', bookingId], {
    cwd: backendRoot,
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
  });
  return JSON.parse(stdout);
}

function bookingData(userId, eventId) {
  return { userId, eventId, quantity: 1, unitPriceInPaise: 1000, totalPriceInPaise: 1000 };
}

describe('persistence', () => {
  it('keeps a user, event and booking made through the API, with their links, for a new process', async () => {
    const { token: adminToken } = await createAdmin();
    const registered = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Persist Person', email: 'persist@example.com', password: 'persist-password-1' });
    const created = await request(app)
      .post('/api/events')
      .set(authHeader(adminToken))
      .send(eventInput({ code: 'PERSIST-1', totalSeats: 30, priceInPaise: 25000 }));
    const booked = await request(app)
      .post(`/api/events/${created.body.data.id}/book`)
      .set(authHeader(registered.body.data.token))
      .send({ quantity: 2 });
    expect([registered.status, created.status, booked.status]).toEqual([201, 201, 201]);

    const stored = await readBookingInNewProcess(booked.body.data.id);

    expect(stored).toMatchObject({
      id: booked.body.data.id,
      quantity: 2,
      unitPriceInPaise: 25000,
      totalPriceInPaise: 50000,
      status: 'CONFIRMED',
      createdAt: booked.body.data.createdAt,
      user: { id: registered.body.data.user.id, email: 'persist@example.com', role: 'USER' },
      event: { id: created.body.data.id, code: 'PERSIST-1', totalSeats: 30, availableSeats: 28 },
    });
    expect(stored.user).not.toHaveProperty('passwordHash');
  });
});

// The API relies on these constraints rather than on read-then-write checks, so they are
// verified against the migrated schema directly.
describe('database constraints', () => {
  it('refuses a second user with the same email', async () => {
    const { user } = await createUser();

    await expect(
      prisma.user.create({ data: { name: 'Copy', email: user.email, passwordHash: 'not-used' } }),
    ).rejects.toMatchObject({ code: 'P2002' });
    expect(await prisma.user.count()).toBe(1);
  });

  it('refuses a second event with the same code', async () => {
    await createEvent({ code: 'SAME-CODE' });

    await expect(createEvent({ code: 'SAME-CODE' })).rejects.toMatchObject({ code: 'P2002' });
    expect(await prisma.event.count()).toBe(1);
  });

  it('will not delete a user or an event that still has bookings', async () => {
    const { user } = await createUser();
    const event = await createEvent();
    const booking = await prisma.booking.create({ data: bookingData(user.id, event.id) });

    await expect(prisma.user.delete({ where: { id: user.id } })).rejects.toMatchObject({ code: 'P2003' });
    await expect(prisma.event.delete({ where: { id: event.id } })).rejects.toMatchObject({ code: 'P2003' });
    expect(await prisma.booking.findUnique({ where: { id: booking.id } })).not.toBeNull();
  });

  it('will not store a booking for a user or an event that does not exist', async () => {
    const { user } = await createUser();
    const event = await createEvent();

    await expect(prisma.booking.create({ data: bookingData(user.id, 'missing-event') })).rejects.toMatchObject({
      code: 'P2003',
    });
    await expect(prisma.booking.create({ data: bookingData('missing-user', event.id) })).rejects.toMatchObject({
      code: 'P2003',
    });
    expect(await prisma.booking.count()).toBe(0);
  });
});
