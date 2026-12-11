import { execSync } from 'node:child_process';
import { rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TEST_DATABASE_URL } from './testDatabase.js';

const backendRoot = fileURLToPath(new URL('../../', import.meta.url));
const testDatabaseFile = new URL('../../prisma/test.db', import.meta.url);

// Recreates the test database from the committed migrations before the suite runs.
export function setup() {
  rmSync(testDatabaseFile, { force: true });

  execSync('npx --no-install prisma migrate deploy', {
    cwd: backendRoot,
    env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    stdio: 'pipe',
  });
}

// Removes the throwaway database afterwards, so no test data is left on disk.
export function teardown() {
  rmSync(testDatabaseFile, { force: true });
}
