import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import bcrypt from 'bcrypt';
import { describe, expect, it } from 'vitest';
import { prisma } from '../src/config/database.js';
import { TEST_DATABASE_URL } from './setup/testDatabase.js';
import { createUser, TEST_PASSWORD } from './helpers/factories.js';

const run = promisify(execFile);
const backendRoot = fileURLToPath(new URL('../', import.meta.url));

// Runs `npm run db:create-admin` the way an operator would, but against the test database.
// Every ADMIN_* variable is passed explicitly so nothing is read from backend/.env.
function runCreateAdmin({ name = 'Test Admin', email = 'admin@example.com', password }) {
  return run(process.execPath, ['prisma/create-admin.js'], {
    cwd: backendRoot,
    env: {
      ...process.env,
      DATABASE_URL: TEST_DATABASE_URL,
      ADMIN_NAME: name,
      ADMIN_EMAIL: email,
      ADMIN_PASSWORD: password,
    },
  }).then(
    ({ stdout }) => ({ code: 0, stdout }),
    (error) => ({ code: error.code, stdout: error.stdout, stderr: error.stderr }),
  );
}

// The placeholder password in backend/.env.example, read from the template itself.
const EXAMPLE_PASSWORD = readFileSync(new URL('../.env.example', import.meta.url), 'utf8').match(/^ADMIN_PASSWORD="?([^"\n]*)"?$/m)[1];

function findWithHash(email) {
  return prisma.user.findUnique({ where: { email }, omit: { passwordHash: false } });
}

describe('db:create-admin script', () => {
  it('creates an ADMIN account with a bcrypt hash of the password', async () => {
    const result = await runCreateAdmin({ password: 'admin-password-123' });

    expect(result.code).toBe(0);
    const admin = await findWithHash('admin@example.com');
    expect(admin).toMatchObject({ name: 'Test Admin', role: 'ADMIN' });
    await expect(bcrypt.compare('admin-password-123', admin.passwordHash)).resolves.toBe(true);
    expect(result.stdout).not.toContain('admin-password-123');
  });

  it('promotes an existing account without changing its password', async () => {
    const { user } = await createUser();

    const result = await runCreateAdmin({ email: user.email, password: 'ignored-password-1' });

    expect(result.code).toBe(0);
    const promoted = await findWithHash(user.email);
    expect(promoted.role).toBe('ADMIN');
    expect(promoted.id).toBe(user.id);
    await expect(bcrypt.compare(TEST_PASSWORD, promoted.passwordHash)).resolves.toBe(true);
  });

  // bcrypt only uses the first 72 bytes, so a longer password would be silently truncated.
  it('refuses a password longer than 72 bytes and creates nothing', async () => {
    const result = await runCreateAdmin({ password: '€'.repeat(40) });

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('Cannot create admin');
    expect(await prisma.user.count()).toBe(0);
  });

  // Copying .env.example without editing it must not create an admin with a published password.
  it('refuses the example password from .env.example and creates nothing', async () => {
    const result = await runCreateAdmin({ password: EXAMPLE_PASSWORD });

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('ADMIN_PASSWORD is still the example value from .env.example');
    expect(await prisma.user.count()).toBe(0);
  });
});
