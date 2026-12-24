/**
 * Запасной вариант для разработки без установленного PostgreSQL и Docker.
 * Запускает PGlite (PostgreSQL, собранный в WebAssembly) как обычный сервер
 * на порту 5432. Данные сохраняются в папку .pglite-data между перезапусками.
 *
 * Запуск: npm run db:local   (окно не закрывать, пока работает backend)
 * Строка подключения: postgres://postgres:postgres@localhost:5432/postgres
 * Порт можно сменить переменной PGLITE_PORT (start.bat использует 5433,
 * чтобы не мешать установленному PostgreSQL).
 */
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';

const port = Number(process.env.PGLITE_PORT ?? 5432);
const db = await PGlite.create('./.pglite-data');
const server = new PGLiteSocketServer({ db, port, host: '127.0.0.1', maxConnections: 10 });
await server.start();
console.log(`Локальный PostgreSQL (PGlite) запущен: postgres://postgres:postgres@localhost:${port}/postgres`);

let stopping = false;
const stop = async () => {
  if (stopping) return;
  stopping = true;
  await server.stop();
  await db.close();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
process.on('SIGHUP', stop); // Windows: закрытие окна консоли
