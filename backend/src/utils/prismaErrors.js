import { Prisma } from '@prisma/client';

function hasCode(error, code) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

// Turso's network protocol does not pass SQLite's extended error code to the libSQL driver
// adapter, so the adapter cannot classify a constraint failure: Prisma raises P2039 and only
// the original SQLite message (e.g. "UNIQUE constraint failed: users.email") says which
// constraint failed. A SQLite file reports the same failures as P2002 and P2003.
function driverMessageMatches(error, pattern) {
  const cause = error instanceof Prisma.PrismaClientKnownRequestError ? error.meta?.driverAdapterError?.cause : undefined;
  return pattern.test(cause?.originalMessage ?? cause?.message ?? '');
}

// A unique constraint (e.g. user email, event code) was violated.
export const isUniqueConstraintError = (error) =>
  hasCode(error, 'P2002') || driverMessageMatches(error, /\bUNIQUE constraint failed\b/);

// A foreign key constraint was violated (e.g. deleting an event that has bookings).
export const isForeignKeyError = (error) =>
  hasCode(error, 'P2003') || driverMessageMatches(error, /\bFOREIGN KEY constraint failed\b/);

// The record an update or delete targets does not exist (e.g. it was deleted meanwhile).
export const isRecordNotFoundError = (error) => hasCode(error, 'P2025');

const DATABASE_UNAVAILABLE = { statusCode: 503, message: 'The database is temporarily unavailable. Please try again.' };

// Fallback responses for Prisma errors that reach the error handler untranslated. Services
// still map the errors they expect to specific messages; this only decides what a client
// sees for the rest. Codes not listed here stay a 500.
const KNOWN_REQUEST_ERRORS = {
  P2002: { statusCode: 409, message: 'A record with the same unique details already exists' },
  P2003: { statusCode: 409, message: 'This change conflicts with related records' },
  P2025: { statusCode: 404, message: 'The requested record was not found' },
  // A transaction lost a write conflict; running the request again can succeed.
  P2034: { statusCode: 409, message: 'The request clashed with another change. Please try again.' },
  // The database could not be reached (P1001) or timed out, e.g. SQLite stayed locked (P1008).
  P1001: DATABASE_UNAVAILABLE,
  P1008: DATABASE_UNAVAILABLE,
};

// { statusCode, message } for a Prisma error with a safe client response, or null. The
// response never includes Prisma's own message, which can name tables, columns and values.
export function prismaErrorToHttp(error) {
  if (error instanceof Prisma.PrismaClientInitializationError) return DATABASE_UNAVAILABLE;
  if (isUniqueConstraintError(error)) return KNOWN_REQUEST_ERRORS.P2002;
  if (isForeignKeyError(error)) return KNOWN_REQUEST_ERRORS.P2003;
  if (error instanceof Prisma.PrismaClientKnownRequestError) return KNOWN_REQUEST_ERRORS[error.code] ?? null;
  return null;
}
