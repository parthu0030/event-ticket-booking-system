import { resolveDatabaseUrl } from '../../src/config/databaseUrl.js';

// Tests run against their own SQLite file so they never touch development data.
export const TEST_DATABASE_URL = 'file:./prisma/test.db';

// The suite empties every table before each test. Stop the run outright if the
// configuration ever points it at any other database file.
export function assertTestDatabase(url) {
  if (resolveDatabaseUrl(url) !== resolveDatabaseUrl(TEST_DATABASE_URL)) {
    throw new Error(`Refusing to run tests against ${url}; tests only use ${TEST_DATABASE_URL}`);
  }
}
