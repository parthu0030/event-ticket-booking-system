import { z } from 'zod';

const email = z
  .string({ error: 'Email is required' })
  .trim()
  .toLowerCase()
  .pipe(z.email('Enter a valid email address'));

// bcrypt ignores everything after the first 72 bytes of a password, so a longer one
// would also match any other password sharing those bytes. Characters such as "€" take
// 3 bytes in UTF-8, so the character limit alone is not enough.
const BCRYPT_MAX_BYTES = 72;

export const newPassword = z
  .string({ error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters')
  .max(BCRYPT_MAX_BYTES, { error: 'Password must be at most 72 characters', abort: true })
  .refine(
    (password) => Buffer.byteLength(password, 'utf8') <= BCRYPT_MAX_BYTES,
    'Password is too long: accented letters and symbols count as more than one character',
  );

// Unknown keys such as `role` are stripped, so public registration always creates a USER.
export const registerSchema = z.object({
  name: z
    .string({ error: 'Name is required' })
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(80, 'Name must be at most 80 characters'),
  email,
  password: newPassword,
});

export const loginSchema = z.object({
  email,
  password: z.string({ error: 'Password is required' }).min(1, 'Password is required'),
});
