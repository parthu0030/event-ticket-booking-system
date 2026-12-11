import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function signToken(user) {
  return jwt.sign({ role: user.role }, env.JWT_SECRET, {
    subject: user.id,
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

// Throws if the token is malformed, tampered with or expired.
export function verifyToken(token) {
  return jwt.verify(token, env.JWT_SECRET);
}
