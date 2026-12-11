import { Prisma } from '@prisma/client';

function hasCode(error, code) {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

// A unique constraint (e.g. user email, event code) was violated.
export const isUniqueConstraintError = (error) => hasCode(error, 'P2002');

// A foreign key constraint was violated (e.g. deleting an event that has bookings).
export const isForeignKeyError = (error) => hasCode(error, 'P2003');

// The record an update or delete targets does not exist (e.g. it was deleted meanwhile).
export const isRecordNotFoundError = (error) => hasCode(error, 'P2025');
