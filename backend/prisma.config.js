import './src/config/loadEnv.js';
import { defineConfig } from 'prisma/config';
import { resolveDatabaseUrl } from './src/config/databaseUrl.js';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // Falls back to the default SQLite file so `prisma generate` also works on a
    // fresh clone before backend/.env has been created.
    url: resolveDatabaseUrl(process.env.DATABASE_URL),
  },
});
