// An error that maps directly to an HTTP response. Services throw it; the
// centralized error handler turns it into the standard error payload.
export class ApiError extends Error {
  constructor(statusCode, message, options) {
    super(message, options);
    this.name = 'ApiError';
    this.statusCode = statusCode;
  }
}
