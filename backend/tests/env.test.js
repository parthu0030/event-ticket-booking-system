import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';

const run = promisify(execFile);
const backendRoot = fileURLToPath(new URL('../', import.meta.url));

// The placeholder secret in backend/.env.example, read from the template itself.
const EXAMPLE_SECRET = readFileSync(new URL('../.env.example', import.meta.url), 'utf8').match(/^JWT_SECRET="?([^"\n]*)"?$/m)[1];

// Loads the environment configuration in a fresh process, as the server does at startup.
// JWT_SECRET is always passed explicitly, so the value in backend/.env (if any) is not used.
function loadEnvWith(secret, variables = {}) {
  return run(process.execPath, ['--input-type=module', '-e', "await import('./src/config/env.js')"], {
    cwd: backendRoot,
    env: { ...process.env, JWT_SECRET: secret, ...variables },
  }).then(
    () => ({ code: 0, stderr: '' }),
    (error) => ({ code: error.code, stderr: error.stderr }),
  );
}

describe('environment configuration', () => {
  // Copying .env.example without editing it must not sign sessions with a published secret.
  it('refuses to start with the example JWT_SECRET from .env.example', async () => {
    const result = await loadEnvWith(EXAMPLE_SECRET);

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('JWT_SECRET is still the example value from .env.example');
  });

  it('starts with a secret of its own', async () => {
    const result = await loadEnvWith(randomBytes(48).toString('hex'));

    expect(result.code).toBe(0);
  });

  // A Turso database always needs its access token; without one, every query would fail later.
  it('refuses a Turso DATABASE_URL without TURSO_AUTH_TOKEN', async () => {
    const result = await loadEnvWith(randomBytes(48).toString('hex'), {
      DATABASE_URL: 'libsql://gather-example.turso.io',
      TURSO_AUTH_TOKEN: '',
    });

    expect(result.code).toBe(1);
    expect(result.stderr).toContain('TURSO_AUTH_TOKEN is required when DATABASE_URL points to Turso');
  });

  it('starts with a Turso DATABASE_URL and its token', async () => {
    const result = await loadEnvWith(randomBytes(48).toString('hex'), {
      DATABASE_URL: 'libsql://gather-example.turso.io',
      TURSO_AUTH_TOKEN: 'example-token',
    });

    expect(result.code).toBe(0);
  });
});
