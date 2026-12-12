import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Component tests (*.test.jsx): React components rendered into jsdom with Testing Library,
// with the API services mocked. Pure logic tests (*.test.js) run on Node's own test runner
// instead (npm run test:unit). `npm test` runs both.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.jsx'],
    setupFiles: ['./vitest.setup.js'],
  },
});
