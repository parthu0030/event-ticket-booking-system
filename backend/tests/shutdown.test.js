import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createShutdown } from '../src/utils/shutdown.js';

// Graceful shutdown on SIGINT/SIGTERM. The server, database client, exit and logger are
// stand-ins, so no port is opened and the test process is never asked to exit.
const TIMEOUT_MS = 10_000;

function setup({ closes = true, disconnect = () => Promise.resolve() } = {}) {
  const server = {
    close: vi.fn((callback) => {
      if (closes) callback();
    }),
    closeAllConnections: vi.fn(),
  };
  const prisma = { $disconnect: vi.fn(disconnect) };
  const exit = vi.fn();
  const logger = { log: vi.fn(), error: vi.fn() };
  const shutdown = createShutdown({ server, prisma, timeoutMs: TIMEOUT_MS, exit, logger });
  return { server, prisma, exit, logger, shutdown };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('createShutdown', () => {
  it('stops accepting connections, disconnects the database, then exits with 0', async () => {
    const { server, prisma, exit, logger, shutdown } = setup();

    shutdown('SIGTERM');
    await vi.waitFor(() => expect(exit).toHaveBeenCalled());

    expect(logger.log).toHaveBeenCalledWith('SIGTERM received, shutting down');
    expect(server.close).toHaveBeenCalledOnce();
    expect(prisma.$disconnect).toHaveBeenCalledOnce();
    expect(exit).toHaveBeenCalledExactlyOnceWith(0);
  });

  it('gives requests in flight until the timeout to finish', () => {
    const { prisma, exit, shutdown } = setup({ closes: false });

    shutdown('SIGTERM');
    vi.advanceTimersByTime(TIMEOUT_MS - 1);

    expect(exit).not.toHaveBeenCalled();
    expect(prisma.$disconnect).not.toHaveBeenCalled();
  });

  it('forces the exit with 1 once the timeout passes', () => {
    const { server, exit, logger, shutdown } = setup({ closes: false });

    shutdown('SIGTERM');
    vi.advanceTimersByTime(TIMEOUT_MS);

    expect(server.closeAllConnections).toHaveBeenCalledOnce();
    expect(logger.error).toHaveBeenCalledWith(`Shutdown did not finish within ${TIMEOUT_MS} ms, forcing exit`);
    expect(exit).toHaveBeenCalledExactlyOnceWith(1);
  });

  it('cancels the timeout after a clean shutdown', async () => {
    const { exit, shutdown } = setup();

    shutdown('SIGINT');
    await vi.waitFor(() => expect(exit).toHaveBeenCalled());
    vi.advanceTimersByTime(TIMEOUT_MS * 2);

    expect(exit).toHaveBeenCalledExactlyOnceWith(0);
  });

  it('exits with 1 if disconnecting from the database fails', async () => {
    const { exit, logger, shutdown } = setup({ disconnect: () => Promise.reject(new Error('disconnect failed')) });

    shutdown('SIGTERM');
    await vi.waitFor(() => expect(exit).toHaveBeenCalled());

    expect(logger.error).toHaveBeenCalledWith('Shutdown failed: disconnect failed');
    expect(exit).toHaveBeenCalledExactlyOnceWith(1);
  });

  it('exits at once with 1 on a second signal (e.g. Ctrl+C pressed twice)', () => {
    const { server, exit, logger, shutdown } = setup({ closes: false });

    shutdown('SIGINT');
    shutdown('SIGINT');

    expect(server.close).toHaveBeenCalledOnce();
    expect(logger.error).toHaveBeenCalledWith('SIGINT received again, exiting now');
    expect(exit).toHaveBeenCalledExactlyOnceWith(1);
  });
});
