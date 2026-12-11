import * as authService from '../services/auth.service.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { clearSessionCookie, setSessionCookie } from '../utils/sessionCookie.js';

// Register and login set the HttpOnly session cookie used by the web app. The token is
// also returned in the body for API clients that send it as a Bearer header.
export async function register(req, res) {
  const result = await authService.register(req.validated.body);
  setSessionCookie(res, result.token);
  sendSuccess(res, { statusCode: 201, message: 'Account created', data: result });
}

export async function login(req, res) {
  const result = await authService.login(req.validated.body);
  setSessionCookie(res, result.token);
  sendSuccess(res, { message: 'Logged in', data: result });
}

export function getCurrentUser(req, res) {
  sendSuccess(res, { message: 'Current user', data: req.user });
}

// Clears the session cookie. It needs no valid session, so an expired one can always be cleared.
export function logout(req, res) {
  clearSessionCookie(res);
  sendSuccess(res, { message: 'Logged out', data: null });
}
