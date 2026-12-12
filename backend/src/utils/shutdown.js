// Graceful shutdown for SIGINT and SIGTERM. The server stops accepting connections and
// closes idle keep-alive ones; requests already in flight may finish; then the database
// is disconnected and the process exits with 0. If that has not happened within
// `timeoutMs` (a slow request, a stuck query), the remaining connections are dropped and
// the process exits with 1 instead of hanging. A second signal exits straight away.
export function createShutdown({ server, prisma, timeoutMs, exit = process.exit, logger = console }) {
  let shuttingDown = false;

  return function shutdown(signal) {
    if (shuttingDown) {
      logger.error(`${signal} received again, exiting now`);
      exit(1);
      return;
    }
    shuttingDown = true;
    logger.log(`${signal} received, shutting down`);

    const timer = setTimeout(() => {
      logger.error(`Shutdown did not finish within ${timeoutMs} ms, forcing exit`);
      server.closeAllConnections();
      exit(1);
    }, timeoutMs);
    // The timer only guards the shutdown; it must not keep the process alive by itself.
    timer.unref();

    server.close(async () => {
      try {
        await prisma.$disconnect();
        clearTimeout(timer);
        exit(0);
      } catch (error) {
        clearTimeout(timer);
        logger.error(`Shutdown failed: ${error.message}`);
        exit(1);
      }
    });
  };
}
