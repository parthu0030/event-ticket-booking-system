import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

const ALGORITHM = 'HS256';

// The token carries only the user id (sub) plus iat and exp. The role is not included:
// authenticate() loads the user from the database on every request instead.
export function signToken(user) {
  return jwt.sign({}, env.JWT_SECRET, {
    algorithm: ALGORITHM,
    subject: user.id,
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

// Throws if the token is malformed, tampered with, expired or signed with another algorithm.
export function verifyToken(token) {
  return jwt.verify(token, env.JWT_SECRET, { algorithms: [ALGORITHM] });
}

// When a token we signed expires, so the session cookie can expire with it.
export function getTokenExpiry(token) {
  return new Date(jwt.decode(token).exp * 1000);
}
