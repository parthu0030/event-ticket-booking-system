import { prisma } from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { readSessionCookie } from '../utils/sessionCookie.js';
import { verifyToken } from '../utils/token.js';

// The browser client sends its token in the HttpOnly session cookie; API clients
// (curl, Postman, tests) send "Authorization: Bearer <token>". A header wins if present.
function readToken(req) {
  const header = req.get('authorization');

  if (header) {
    const [scheme, token] = header.split(' ');
    return scheme === 'Bearer' ? token : undefined;
  }

  return readSessionCookie(req);
}

// Requires a valid token and loads the current user from the database, so deleted
// users and role changes take effect at once.
export async function authenticate(req, res, next) {
  const token = readToken(req);

  if (!token) {
    throw new ApiError(401, 'Authentication required');
  }

  let payload;
  try {
    payload = verifyToken(token);
  } catch {
    throw new ApiError(401, 'Invalid or expired token');
  }

  const user = await prisma.user.findUnique({ where: { id: payload.sub } });

  if (!user) {
    throw new ApiError(401, 'Invalid or expired token');
  }

  req.user = user;
  next();
}

// Must run after authenticate.
export function authorize(...roles) {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      throw new ApiError(403, 'You do not have permission to perform this action');
    }

    next();
  };
}
