/**
 * Подключение к PostgreSQL через пул соединений `pg` и Drizzle ORM.
 */
import { drizzle, type NodePgDatabase } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema.js';

export type Db = NodePgDatabase<typeof schema>;

export interface DbConnection {
  db: Db;
  pool: pg.Pool;
}

/** Создаёт пул соединений и экземпляр Drizzle для указанной строки подключения. */
export function createDb(databaseUrl: string): DbConnection {
  const pool = new pg.Pool({ connectionString: databaseUrl, max: 10 });
  const db = drizzle(pool, { schema });
  return { db, pool };
}

export { schema };
