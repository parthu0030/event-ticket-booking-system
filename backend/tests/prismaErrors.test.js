import { Prisma } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { isForeignKeyError, isUniqueConstraintError, prismaErrorToHttp } from '../src/utils/prismaErrors.js';

const clientVersion = Prisma.prismaVersion.client;

// How a constraint failure reaches the API from Turso, recorded from a throwaway Turso
// database through @prisma/adapter-libsql 7.10.1. Turso's network protocol does not pass
// SQLite's extended error code to the adapter, so the adapter cannot classify the failure:
// Prisma raises P2039 instead of P2002 or P2003, and only the original SQLite message says
// which constraint failed.
function tursoError(originalMessage) {
  return new Prisma.PrismaClientKnownRequestError('Raw driver adapter error', {
    code: 'P2039',
    clientVersion,
    meta: {
      modelName: 'User',
      driverAdapterError: {
        name: 'DriverAdapterError',
        cause: { originalMessage, kind: 'sqlite', extendedCode: 1, message: originalMessage },
      },
    },
  });
}

const tursoUnique = tursoError('SQLITE_CONSTRAINT: SQLite error: UNIQUE constraint failed: users.email');
const tursoForeignKey = tursoError('SQLITE_CONSTRAINT: SQLite error: FOREIGN KEY constraint failed');
const tursoOther = tursoError('SQLITE_ERROR: SQLite error: no such table: missing');

describe('database errors from Turso', () => {
  it('recognises a unique constraint failure', () => {
    expect(isUniqueConstraintError(tursoUnique)).toBe(true);
    expect(isForeignKeyError(tursoUnique)).toBe(false);
  });

  it('recognises a foreign key failure', () => {
    expect(isForeignKeyError(tursoForeignKey)).toBe(true);
    expect(isUniqueConstraintError(tursoForeignKey)).toBe(false);
  });

  it('answers both with 409, like the same failures from a SQLite file', () => {
    expect(prismaErrorToHttp(tursoUnique)).toEqual({
      statusCode: 409,
      message: 'A record with the same unique details already exists',
    });
    expect(prismaErrorToHttp(tursoForeignKey)).toEqual({
      statusCode: 409,
      message: 'This change conflicts with related records',
    });
  });

  it('leaves any other driver error unclassified, so it stays a logged 500', () => {
    expect(isUniqueConstraintError(tursoOther)).toBe(false);
    expect(isForeignKeyError(tursoOther)).toBe(false);
    expect(prismaErrorToHttp(tursoOther)).toBeNull();
  });
});
