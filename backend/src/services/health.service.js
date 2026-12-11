import { prisma } from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';

export async function checkHealth() {
  try {
    await prisma.$queryRaw`SELECT 1`;
  } catch (error) {
    throw new ApiError(503, 'Database is unavailable', { cause: error });
  }

  return {
    status: 'ok',
    database: 'connected',
    timestamp: new Date().toISOString(),
  };
}
