// Helpers for tests that use the browser session cookie instead of a Bearer header.
export const SESSION_COOKIE = 'gather_session';
export const FRONTEND_ORIGIN = 'http://localhost:5173';

// The raw Set-Cookie header for the session cookie, or undefined if none was set.
export function findSessionCookie(response) {
  const cookies = response.headers['set-cookie'] ?? [];
  return cookies.find((cookie) => cookie.startsWith(`${SESSION_COOKIE}=`));
}

// "gather_session=<jwt>", the value a browser sends back in its Cookie header.
export function sessionCookiePair(response) {
  return findSessionCookie(response)?.split(';')[0];
}

export function sessionCookieFor(token) {
  return `${SESSION_COOKIE}=${token}`;
}

// Cookie attributes as a lower-cased map, e.g. { httponly: true, samesite: 'Lax', path: '/api' }.
export function cookieAttributes(setCookie) {
  const [, ...parts] = setCookie.split(';');
  return Object.fromEntries(
    parts.map((part) => {
      const [key, ...value] = part.trim().split('=');
      return [key.toLowerCase(), value.length ? value.join('=') : true];
    }),
  );
}
