import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { createDatabaseAdapter } from '../src/config/databaseAdapter.js';
import { resolveDatabaseUrl } from '../src/config/databaseUrl.js';

const backendRoot = fileURLToPath(new URL('../', import.meta.url));

// Development and the tests use a SQLite file. Production uses Turso, a hosted database that
// speaks the same SQL, so the schema, migrations and queries stay identical. These tests only
// check which driver is chosen; creating an adapter does not open a connection.
describe('database connection', () => {
  it('resolves a relative SQLite file against the backend folder', () => {
    expect(resolveDatabaseUrl('file:./prisma/dev.db')).toBe(`file:${path.resolve(backendRoot, 'prisma/dev.db')}`);
  });

  it.each(['libsql://gather-example.turso.io', 'https://gather-example.turso.io', 'http://127.0.0.1:8080'])(
    'leaves the address of a hosted database unchanged (%s)',
    (url) => {
      expect(resolveDatabaseUrl(url)).toBe(url);
    },
  );

  it('opens a SQLite file with better-sqlite3', () => {
    const adapter = createDatabaseAdapter({ url: 'file:./prisma/test.db' });

    expect(adapter.adapterName).toBe('@prisma/adapter-better-sqlite3');
  });

  it('opens a Turso database with libSQL', () => {
    const adapter = createDatabaseAdapter({ url: 'libsql://gather-example.turso.io', authToken: 'example-token' });

    expect(adapter.adapterName).toBe('@prisma/adapter-libsql');
  });
});
