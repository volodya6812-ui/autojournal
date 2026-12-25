/**
 * Точка входа сервера: читает конфигурацию, подключается к БД и запускает HTTP-сервер.
 */
import { buildApp } from './app.js';
import { loadConfig } from './config.js';
import { createDb } from './db/index.js';

async function main() {
  const config = loadConfig();
  const { db, pool } = createDb(config.DATABASE_URL);

  const app = await buildApp({
    db,
    jwtSecret: config.JWT_SECRET,
    jwtExpiresIn: config.JWT_EXPIRES_IN,
    corsOrigin: config.CORS_ORIGIN.split(',').map((s) => s.trim()),
    logger: true,
  });

  // Корректное завершение: закрываем сервер и пул соединений с БД
  const shutdown = async () => {
    await app.close();
    await pool.end();
    process.exit(0);
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  await app.listen({ host: config.HOST, port: config.PORT });
  app.log.info(`Документация API: http://localhost:${config.PORT}/docs`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
