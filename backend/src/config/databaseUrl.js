import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const DEFAULT_DATABASE_URL = 'file:./prisma/dev.db';

const backendRoot = fileURLToPath(new URL('../../', import.meta.url));

// True for a database reached over the network, such as Turso (libsql://...), rather
// than a SQLite file on this machine.
export function isRemoteDatabaseUrl(url) {
  return /^(libsql|https?|wss?):\/\//i.test(url);
}

// Resolves a relative SQLite URL (e.g. "file:./prisma/dev.db") against the backend
// folder, so the API, the tests and the Prisma CLI always open the same database
// file regardless of the directory the process was started from. The address of a
// remote database is returned unchanged.
export function resolveDatabaseUrl(url = DEFAULT_DATABASE_URL) {
  if (isRemoteDatabaseUrl(url)) {
    return url;
  }

  const filePath = url.replace(/^file:/, '');

  if (path.isAbsolute(filePath)) {
    return url;
  }

  return `file:${path.resolve(backendRoot, filePath)}`;
}
