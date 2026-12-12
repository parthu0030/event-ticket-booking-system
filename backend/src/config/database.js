import { PrismaClient } from '@prisma/client';
import { createDatabaseAdapter } from './databaseAdapter.js';
import { env } from './env.js';

const adapter = createDatabaseAdapter({ url: env.DATABASE_URL, authToken: env.TURSO_AUTH_TOKEN });

export const prisma = new PrismaClient({
  adapter,
  // Password hashes are never selected unless a query explicitly opts in, so they
  // cannot leak into API responses by accident.
  omit: { user: { passwordHash: true } },
});
