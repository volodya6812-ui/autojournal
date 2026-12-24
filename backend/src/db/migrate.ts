/**
 * Применение миграций из папки drizzle/ к базе данных.
 * Запуск: `npm run db:migrate`.
 * Drizzle хранит список применённых миграций в таблице drizzle.__drizzle_migrations,
 * поэтому повторный запуск применяет только новые миграции.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { loadConfig } from '../config.js';
import { createDb, type Db } from './index.js';

export const MIGRATIONS_FOLDER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../drizzle');

/** Применяет все ещё не применённые миграции. */
export async function runMigrations(db: Db): Promise<void> {
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
}

// Запуск как самостоятельного скрипта
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const config = loadConfig();
  const { db, pool } = createDb(config.DATABASE_URL);
  runMigrations(db)
    .then(() => console.log('Миграции применены'))
    .catch((err) => {
      console.error('Ошибка применения миграций:', err);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
