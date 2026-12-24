/**
 * Конфигурация drizzle-kit — генератора SQL-миграций.
 * Команда `npm run db:generate` сравнивает схему из src/db/schema.ts
 * с последним снимком в папке drizzle/ и создаёт новый файл миграции.
 */
import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/autojournal',
  },
});
