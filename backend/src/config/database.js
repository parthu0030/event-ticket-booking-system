import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaClient } from '@prisma/client';
import { resolveDatabaseUrl } from './databaseUrl.js';
import { env } from './env.js';

const adapter = new PrismaBetterSqlite3({
  url: resolveDatabaseUrl(env.DATABASE_URL),
  // Fail loudly instead of silently creating an empty, unmigrated database file.
  fileMustExist: true,
});

export const prisma = new PrismaClient({ adapter });
