import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaLibSql } from '@prisma/adapter-libsql';
import { isRemoteDatabaseUrl, resolveDatabaseUrl } from './databaseUrl.js';

// Chooses the driver Prisma uses to reach the database. Development and the tests use
// a SQLite file; production uses Turso, a hosted database that runs the same SQLite SQL,
// so the schema, migrations and queries are identical in both. Creating an adapter does
// not open a connection.
export function createDatabaseAdapter({ url, authToken }) {
  if (isRemoteDatabaseUrl(url)) {
    return new PrismaLibSql({ url, authToken });
  }

  return new PrismaBetterSqlite3({
    url: resolveDatabaseUrl(url),
    // Fail loudly instead of silently creating an empty, unmigrated database file.
    fileMustExist: true,
  });
}
