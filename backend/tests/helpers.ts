/**
 * Тестовое окружение: настоящий PostgreSQL (PGlite) в памяти,
 * поднятый как сервер на свободном порту, с применёнными миграциями.
 * Приложение тестируется через app.inject() — без запуска HTTP-сервера.
 */
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../src/app.js';
import { createDb } from '../src/db/index.js';
import { runMigrations } from '../src/db/migrate.js';

export interface TestContext {
  app: FastifyInstance;
  close: () => Promise<void>;
}

export async function createTestApp(): Promise<TestContext> {
  const pglite = await PGlite.create();
  const server = new PGLiteSocketServer({ db: pglite, port: 0, host: '127.0.0.1', maxConnections: 5 });
  await server.start();
  const { db, pool } = createDb(`postgres://postgres:postgres@${server.getServerConn()}/postgres`);
  await runMigrations(db);
  const app = await buildApp({ db, jwtSecret: 'test-secret-test-secret', jwtExpiresIn: '1h' });
  return {
    app,
    close: async () => {
      await app.close();
      await pool.end();
      await server.stop();
      await pglite.close();
    },
  };
}

/** Регистрирует пользователя и возвращает его токен. */
export async function registerUser(app: FastifyInstance, email: string, password = 'secret1') {
  const res = await app.inject({
    method: 'POST',
    url: '/api/auth/register',
    payload: { email, name: 'Тестовый', password },
  });
  if (res.statusCode !== 201) throw new Error(`register failed: ${res.body}`);
  return res.json().token as string;
}

export const auth = (token: string) => ({ authorization: `Bearer ${token}` });
