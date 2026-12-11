import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { readSessionCookie } from '../utils/sessionCookie.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

function originOf(url) {
  try {
    return new URL(url).origin;
  } catch {
    return undefined;
  }
}

// Cross-site request forgery protection for cookie sessions. Browsers attach cookies
// automatically, so a state-changing request that carries the session cookie must come
// from the Gather frontend: its Origin (or, failing that, Referer) has to match CLIENT_URL.
// The SameSite cookie policy already blocks most cross-site requests; this is the second layer.
// Bearer-token requests are not affected, because a browser never adds that header by itself.
export function requireTrustedOrigin(req, res, next) {
  if (SAFE_METHODS.has(req.method) || !readSessionCookie(req)) {
    return next();
  }

  const origin = req.get('origin') ?? originOf(req.get('referer'));

  if (origin !== env.CLIENT_ORIGIN) {
    throw new ApiError(403, 'Request origin not allowed');
  }

  return next();
}
