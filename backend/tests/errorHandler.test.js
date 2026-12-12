import { Prisma } from '@prisma/client';
import express from 'express';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { ApiError } from '../src/utils/ApiError.js';

// The central error handler is the safety net for database errors that no service
// translated itself. Services still give the specific messages (for example "An event
// with this code already exists"); these tests cover what reaches the handler unmapped.
const RAW_DETAIL = 'Raw database detail: table users, column email';
const clientVersion = Prisma.prismaVersion.client;
const knownError = (code) => new Prisma.PrismaClientKnownRequestError(RAW_DETAIL, { code, clientVersion });

function respondWith(error) {
  const app = express();
  app.get('/fail', () => {
    throw error;
  });
  app.use(errorHandler);
  return request(app).get('/fail');
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('errorHandler: database errors no service handled', () => {
  it('answers 409 for a unique constraint violation (P2002)', async () => {
    const response = await respondWith(knownError('P2002'));

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ success: false, message: 'A record with the same unique details already exists' });
  });

  it('answers 409 for a foreign key violation (P2003)', async () => {
    const response = await respondWith(knownError('P2003'));

    expect(response.status).toBe(409);
    expect(response.body).toEqual({ success: false, message: 'This change conflicts with related records' });
  });

  it('answers 404 when the record to change no longer exists (P2025)', async () => {
    const response = await respondWith(knownError('P2025'));

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ success: false, message: 'The requested record was not found' });
  });

  it('answers 409 and asks the client to retry after a write conflict (P2034)', async () => {
    const response = await respondWith(knownError('P2034'));

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      success: false,
      message: 'The request clashed with another change. Please try again.',
    });
  });

  it('answers 503 when the database is busy or out of reach, and logs the cause', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});

    // P1008: SQLite was locked for too long (SQLITE_BUSY). P1001: the database cannot be reached.
    for (const code of ['P1008', 'P1001']) {
      const response = await respondWith(knownError(code));

      expect(response.status).toBe(503);
      expect(response.body).toEqual({
        success: false,
        message: 'The database is temporarily unavailable. Please try again.',
      });
    }
    expect(log).toHaveBeenCalledTimes(2);
  });

  it('answers 503 when Prisma cannot connect to the database at all', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const error = new Prisma.PrismaClientInitializationError(RAW_DETAIL, clientVersion);

    const response = await respondWith(error);

    expect(response.status).toBe(503);
    expect(response.body.message).toBe('The database is temporarily unavailable. Please try again.');
  });

  it('keeps any other database error a logged 500', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});

    // P2021: a table is missing, i.e. the migrations were not applied. That is a server fault.
    const response = await respondWith(knownError('P2021'));

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ success: false, message: 'Internal server error' });
    expect(log).toHaveBeenCalledOnce();
  });

  it('never sends the raw database message to the client', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    for (const code of ['P2002', 'P2003', 'P2025', 'P2034', 'P1008', 'P2021']) {
      const response = await respondWith(knownError(code));
      expect(JSON.stringify(response.body)).not.toContain(RAW_DETAIL);
    }
  });

  it('does not log the database errors it answers with a 4xx', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});

    await respondWith(knownError('P2002'));
    await respondWith(knownError('P2025'));

    expect(log).not.toHaveBeenCalled();
  });

  it('still prefers an ApiError raised by a service', async () => {
    const response = await respondWith(new ApiError(409, 'An event with this code already exists'));

    expect(response.status).toBe(409);
    expect(response.body.message).toBe('An event with this code already exists');
  });
});
