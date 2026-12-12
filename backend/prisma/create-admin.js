// Creates the first ADMIN account, or promotes an existing account to ADMIN.
// Public registration always creates USER accounts, so this is the only way to
// get an administrator. Reads ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD from
// backend/.env (or the shell). Usage: npm run db:create-admin
import bcrypt from 'bcrypt';
import { z } from 'zod';
import { prisma } from '../src/config/database.js';
import { newPassword } from '../src/validators/auth.validator.js';

// The placeholder in .env.example. It is public, so an admin must never get it as a password.
const EXAMPLE_ADMIN_PASSWORD = 'replace-with-a-strong-admin-password';

const adminSchema = z.object({
  ADMIN_NAME: z.string().trim().min(2).default('Gather Admin'),
  ADMIN_EMAIL: z
    .string({ error: 'ADMIN_EMAIL is required' })
    .trim()
    .toLowerCase()
    .pipe(z.email('ADMIN_EMAIL must be a valid email address')),
  // Same rules as public registration, including bcrypt's 72-byte limit.
  ADMIN_PASSWORD: newPassword.refine(
    (password) => password !== EXAMPLE_ADMIN_PASSWORD,
    'ADMIN_PASSWORD is still the example value from .env.example. Choose your own password.',
  ),
});

const result = adminSchema.safeParse(process.env);

if (!result.success) {
  console.error(`Cannot create admin:\n${z.prettifyError(result.error)}`);
  process.exit(1);
}

const { ADMIN_NAME: name, ADMIN_EMAIL: email, ADMIN_PASSWORD: password } = result.data;

try {
  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    await prisma.user.update({ where: { email }, data: { role: 'ADMIN' } });
    console.log(`${email} already exists; its role is now ADMIN (password unchanged).`);
  } else {
    const passwordHash = await bcrypt.hash(password, 10);
    await prisma.user.create({ data: { name, email, passwordHash, role: 'ADMIN' } });
    console.log(`Created admin account ${email}.`);
  }
} finally {
  await prisma.$disconnect();
}
