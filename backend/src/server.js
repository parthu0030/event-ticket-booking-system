import app from './app.js';
import { prisma } from './config/database.js';
import { env } from './config/env.js';
import { createShutdown } from './utils/shutdown.js';

// How long requests in flight get to finish after SIGINT/SIGTERM before the process exits anyway.
const SHUTDOWN_TIMEOUT_MS = 10_000;

const server = app.listen(env.PORT, (error) => {
  if (error) {
    console.error(`Failed to start the API on port ${env.PORT}: ${error.message}`);
    process.exit(1);
  }

  console.log(`Gather API listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

const shutdown = createShutdown({ server, prisma, timeoutMs: SHUTDOWN_TIMEOUT_MS });

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
