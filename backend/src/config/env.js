import './loadEnv.js';
import { z } from 'zod';
import { DEFAULT_DATABASE_URL } from './databaseUrl.js';

// The placeholder in .env.example. It is public, so tokens signed with it could be forged.
const EXAMPLE_JWT_SECRET = 'replace-with-a-long-random-secret-of-at-least-32-characters';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1).default(DEFAULT_DATABASE_URL),
  // Access token of a Turso database. Only used when DATABASE_URL starts with libsql://.
  TURSO_AUTH_TOKEN: z
    .string()
    .trim()
    .optional()
    .transform((token) => token || undefined),
  JWT_SECRET: z
    .string({ error: 'JWT_SECRET is required. Copy .env.example to .env and set it.' })
    .min(32, 'JWT_SECRET must be at least 32 characters long')
    .refine((secret) => secret !== EXAMPLE_JWT_SECRET, 'JWT_SECRET is still the example value from .env.example. Set your own random value.'),
  JWT_EXPIRES_IN: z.string().min(1).default('1d'),
  CLIENT_URL: z.url().default('http://localhost:5173'),
  // SameSite policy of the session cookie. Keep "lax" when the frontend and API share a
  // site (e.g. localhost, or app.example.com and api.example.com). Use "none" only when
  // they are on different sites; the cookie is then always marked Secure (HTTPS only).
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
}).superRefine((config, context) => {
  if (/^libsql:\/\//i.test(config.DATABASE_URL) && !config.TURSO_AUTH_TOKEN) {
    context.addIssue({
      code: 'custom',
      path: ['TURSO_AUTH_TOKEN'],
      message: 'TURSO_AUTH_TOKEN is required when DATABASE_URL points to Turso (libsql://).',
    });
  }
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  throw new Error(`Invalid environment configuration:\n${z.prettifyError(result.error)}`);
}

export const env = Object.freeze({
  ...result.data,
  // The origin (scheme, host and port) of CLIENT_URL, as browsers send it in the Origin header.
  CLIENT_ORIGIN: new URL(result.data.CLIENT_URL).origin,
});
