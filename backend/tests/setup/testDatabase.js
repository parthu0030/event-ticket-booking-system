// Tests run against their own SQLite file so they never touch development data.
export const TEST_DATABASE_URL = 'file:./prisma/test.db';
