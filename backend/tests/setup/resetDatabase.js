import { beforeEach } from 'vitest';
import { prisma } from '../../src/config/database.js';
import { env } from '../../src/config/env.js';
import { assertTestDatabase } from './testDatabase.js';

assertTestDatabase(env.DATABASE_URL);

// Every test starts from empty tables. Bookings go first because they reference users and events.
beforeEach(async () => {
  await prisma.booking.deleteMany();
  await prisma.event.deleteMany();
  await prisma.user.deleteMany();
});
