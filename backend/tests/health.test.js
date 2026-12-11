import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import app from '../src/app.js';
import { prisma } from '../src/config/database.js';

describe('GET /api/health', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reports the API and database as healthy', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      message: 'Service is healthy',
      data: { status: 'ok', database: 'connected' },
    });
    expect(Date.parse(response.body.data.timestamp)).not.toBeNaN();
  });

  it('responds with 503 and logs the cause when the database is unreachable', async () => {
    vi.spyOn(prisma, '$queryRaw').mockRejectedValueOnce(new Error('connection refused'));
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {});

    const response = await request(app).get('/api/health');

    expect(response.status).toBe(503);
    expect(response.body).toEqual({ success: false, message: 'Database is unavailable' });
    expect(logError).toHaveBeenCalledOnce();
  });
});
