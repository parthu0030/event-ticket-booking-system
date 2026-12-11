import bcrypt from 'bcrypt';
import { prisma } from '../config/database.js';
import { ApiError } from '../utils/ApiError.js';
import { isUniqueConstraintError } from '../utils/prismaErrors.js';
import { signToken } from '../utils/token.js';

const SALT_ROUNDS = 10;

// Compared against when the email is unknown, so a login attempt takes about the
// same time whether or not the account exists (no user enumeration by timing).
const DUMMY_HASH = bcrypt.hashSync('gather-timing-safe-placeholder', SALT_ROUNDS);

export async function register({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    const user = await prisma.user.create({ data: { name, email, passwordHash } });
    return { user, token: signToken(user) };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      throw new ApiError(409, 'An account with this email already exists');
    }
    throw error;
  }
}

export async function login({ email, password }) {
  const user = await prisma.user.findUnique({
    where: { email },
    omit: { passwordHash: false },
  });

  const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);

  if (!user || !passwordMatches) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const { passwordHash: _passwordHash, ...safeUser } = user;
  return { user: safeUser, token: signToken(user) };
}
