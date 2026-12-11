import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const DEFAULT_DATABASE_URL = 'file:./prisma/dev.db';

const backendRoot = fileURLToPath(new URL('../../', import.meta.url));

// Resolves a relative SQLite URL (e.g. "file:./prisma/dev.db") against the backend
// folder, so the API, the tests and the Prisma CLI always open the same database
// file regardless of the directory the process was started from.
export function resolveDatabaseUrl(url = DEFAULT_DATABASE_URL) {
  const filePath = url.replace(/^file:/, '');

  if (path.isAbsolute(filePath)) {
    return url;
  }

  return `file:${path.resolve(backendRoot, filePath)}`;
}
