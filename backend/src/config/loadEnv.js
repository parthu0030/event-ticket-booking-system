import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// Loads backend/.env into process.env using Node's built-in loader.
// Variables that are already set (shell, CI, Vitest) take precedence over the file.
// The file is optional so tests and hosted environments can supply variables directly.
const envFilePath = fileURLToPath(new URL('../../.env', import.meta.url));

if (existsSync(envFilePath)) {
  process.loadEnvFile(envFilePath);
}
