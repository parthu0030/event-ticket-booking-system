import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { env } from '../src/config/env.js';
import { assertTestDatabase, TEST_DATABASE_URL } from './setup/testDatabase.js';

const devDatabasePath = fileURLToPath(new URL('../prisma/dev.db', import.meta.url));

// The suite deletes every row before each test, so it must never point at real data.
describe('test database guard', () => {
  it('allows the dedicated test database', () => {
    expect(() => assertTestDatabase(TEST_DATABASE_URL)).not.toThrow();
  });

  it.each([
    ['the development database', 'file:./prisma/dev.db'],
    ['the development database by absolute path', `file:${devDatabasePath}`],
    ['a file that merely ends in test.db', 'file:./prisma/not-a-test.db'],
  ])('refuses %s', (_case, url) => {
    expect(() => assertTestDatabase(url)).toThrow(/Refusing to run tests against/);
  });

  it('is what this run is actually connected to', () => {
    expect(() => assertTestDatabase(env.DATABASE_URL)).not.toThrow();
  });
});
