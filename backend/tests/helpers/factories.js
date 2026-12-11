import bcrypt from 'bcrypt';
import { prisma } from '../../src/config/database.js';
import { signToken } from '../../src/utils/token.js';

// Test fixtures only: these records live in the throwaway test database.
let sequence = 0;
const next = () => ++sequence;

export const TEST_PASSWORD = 'test-password-123';
const testPasswordHash = bcrypt.hashSync(TEST_PASSWORD, 4);

export function daysFromNow(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

export async function createUser({ role = 'USER' } = {}) {
  const n = next();
  const user = await prisma.user.create({
    data: {
      name: `Test User ${n}`,
      email: `user${n}@example.com`,
      passwordHash: testPasswordHash,
      role,
    },
  });
  return { user, token: signToken(user) };
}

export const createAdmin = () => createUser({ role: 'ADMIN' });

export function authHeader(token) {
  return { Authorization: `Bearer ${token}` };
}

// A valid request body for POST /api/events.
export function eventInput(overrides = {}) {
  const n = next();
  return {
    code: `EVT-${n}`,
    name: `Test Event ${n}`,
    description: 'A test event used by the automated test suite.',
    category: 'Music',
    organizer: 'Test Organiser',
    venue: 'Test Hall',
    address: '1 Test Street, Test Nagar',
    city: 'Mumbai',
    date: daysFromNow(10).toISOString(),
    priceInPaise: 50000,
    totalSeats: 100,
    imageUrl: 'https://example.com/event.jpg',
    ...overrides,
  };
}

// Inserts an event directly (bypassing the API), e.g. to create past events.
export function createEvent(overrides = {}) {
  const { availableSeats, ...input } = eventInput(overrides);
  return prisma.event.create({
    data: {
      ...input,
      date: new Date(input.date),
      availableSeats: availableSeats ?? input.totalSeats,
    },
  });
}
