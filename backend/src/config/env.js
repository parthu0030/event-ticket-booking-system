import './loadEnv.js';
import { z } from 'zod';
import { DEFAULT_DATABASE_URL } from './databaseUrl.js';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1).default(DEFAULT_DATABASE_URL),
  JWT_SECRET: z
    .string({ error: 'JWT_SECRET is required. Copy .env.example to .env and set it.' })
    .min(32, 'JWT_SECRET must be at least 32 characters long'),
  JWT_EXPIRES_IN: z.string().min(1).default('1d'),
  CLIENT_URL: z.url().default('http://localhost:5173'),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  throw new Error(`Invalid environment configuration:\n${z.prettifyError(result.error)}`);
}

export const env = Object.freeze(result.data);
