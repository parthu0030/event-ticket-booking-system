import { defineConfig } from 'vitest/config';
import { TEST_DATABASE_URL } from './tests/setup/testDatabase.js';

export default defineConfig({
  test: {
    environment: 'node',
    globalSetup: ['./tests/setup/globalSetup.js'],
    setupFiles: ['./tests/setup/resetDatabase.js'],
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: TEST_DATABASE_URL,
      JWT_SECRET: 'test-only-jwt-secret-that-is-at-least-32-characters',
      CLIENT_URL: 'http://localhost:5173',
    },
    // Test files share one SQLite database, so run them one at a time.
    fileParallelism: false,
    // npm run test:coverage. Every file under src/ counts, including ones no test loads.
    coverage: {
      provider: 'v8',
      include: ['src/**/*.js'],
      reporter: ['text', 'html', 'json-summary'],
      reportsDirectory: './coverage',
    },
  },
});
