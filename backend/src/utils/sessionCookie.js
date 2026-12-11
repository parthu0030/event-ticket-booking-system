import { env } from '../config/env.js';
import { getTokenExpiry } from './token.js';

// The browser client keeps its JWT in this cookie. It is HttpOnly, so page scripts
// (and any injected script) cannot read it; the browser attaches it to API requests.
export const SESSION_COOKIE = 'gather_session';

export function sessionCookieOptions({ NODE_ENV, COOKIE_SAME_SITE } = env) {
  return {
    httpOnly: true,
    // HTTPS only in production. Browsers also drop SameSite=None cookies that are not Secure.
    secure: NODE_ENV === 'production' || COOKIE_SAME_SITE === 'none',
    sameSite: COOKIE_SAME_SITE,
    // Only API requests need it.
    path: '/api',
  };
}

export function setSessionCookie(res, token) {
  res.cookie(SESSION_COOKIE, token, { ...sessionCookieOptions(), expires: getTokenExpiry(token) });
}

export function clearSessionCookie(res) {
  res.clearCookie(SESSION_COOKIE, sessionCookieOptions());
}

// Reads the session cookie from the Cookie header. A JWT never needs URL decoding.
export function readSessionCookie(req) {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const separator = part.indexOf('=');
    if (separator === -1) continue;
    if (part.slice(0, separator).trim() === SESSION_COOKIE) {
      return part.slice(separator + 1).trim() || undefined;
    }
  }
  return undefined;
}
