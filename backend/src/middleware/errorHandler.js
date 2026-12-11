import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError.js';

function toHttpError(error) {
  if (error instanceof ApiError) {
    return { statusCode: error.statusCode, message: error.message };
  }

  if (error instanceof ZodError) {
    return {
      statusCode: 400,
      message: 'Validation failed',
      errors: error.issues.map((issue) => ({
        field: issue.path.join('.') || undefined,
        message: issue.message,
      })),
    };
  }

  if (error.type === 'entity.parse.failed') {
    return { statusCode: 400, message: 'Malformed JSON request body' };
  }

  // Client errors raised by Express or body-parser (e.g. 413 payload too large)
  // are flagged as safe to expose.
  if (error.expose && error.status >= 400 && error.status < 500) {
    return { statusCode: error.status, message: error.message };
  }

  return { statusCode: 500, message: 'Internal server error' };
}

// Express recognises error-handling middleware by its four parameters, so `next` must stay.
export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const { statusCode, message, errors } = toHttpError(error);

  // Server-side failures are logged with their cause; details never reach the client.
  if (statusCode >= 500) {
    console.error(error);
  }

  return res.status(statusCode).json({ success: false, message, ...(errors && { errors }) });
}
