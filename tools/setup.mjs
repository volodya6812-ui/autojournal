/**
 * Первичная настройка проекта: зависимости, файлы .env, база данных, миграции, демо-данные.
 *
 * Запуск: setup.bat (Windows) или `npm run setup` из корня проекта.
 * Флаги (для запуска без вопросов):
 *   --embedded        встроенная база (PGlite), ничего ставить не нужно
 *   --postgres=URL    свой PostgreSQL, например postgres://postgres:пароль@localhost:5432/autojournal
 *   --reset           заново спросить про базу, даже если backend/.env уже есть
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import {
  BACKEND,
  BACKEND_ENV,
  EMBEDDED_DB_PORT,
  EMBEDDED_DB_URL,
  FRONTEND,
  FRONTEND_ENV,
  UserError,
  c,
  checkNodeVersion,
  importFromBackend,
  isPortBusy,
  log,
  readEnvFile,
  run,
  startEmbeddedDb,
} from './lib.mjs';

const TOTAL = 5;
const args = process.argv.slice(2);
const flag = (name) => args.find((a) => a === `--${name}` || a.startsWith(`--${name}=`));
const flagValue = (name) => flag(name)?.split('=').slice(1).join('=');

/**
 * Ввод с клавиатуры. Строки складываются в очередь, поэтому ответы не теряются,
 * даже если пришли раньше вопроса (например, при вставке нескольких строк сразу).
 */
let rl;
const pendingLines = [];
let waiting = null;
let inputClosed = false;
function initInput() {
  rl = readline.createInterface({ input: process.stdin, terminal: process.stdin.isTTY });
  rl.on('line', (line) => {
    if (waiting) {
      const resolve = waiting;
      waiting = null;
      resolve(line);
    } else pendingLines.push(line);
  });
  rl.on('close', () => {
    inputClosed = true;
    waiting?.(null);
  });
}
const ask = async (question, def = '') => {
  if (!rl) initInput();
  const hint = def ? c.gray(` [${def}]`) : '';
  process.stdout.write(`    ${question}${hint}: `);
  let line;
  if (pendingLines.length) line = pendingLines.shift();
  else if (inputClosed) line = null;
  else line = await new Promise((resolve) => (waiting = resolve));
  if (line === null) throw new UserError('Ввод прерван. Запустите setup.bat ещё раз.');
  if (!process.stdin.isTTY) process.stdout.write(`${line}\n`);
  return line.trim() || def;
};

async function installDependencies() {
  for (const [name, dir] of [
    ['backend', BACKEND],
    ['frontend', FRONTEND],
  ]) {
    // Первый раз — чистая установка по package-lock.json; повторно — только докачать недостающее
    const firstTime = !fs.existsSync(path.join(dir, 'node_modules'));
    log.info(
      firstTime
        ? `Устанавливаю пакеты для ${name} (это может занять несколько минут)...`
        : `Проверяю пакеты для ${name}...`,
    );
    try {
      await run('npm', [firstTime ? 'ci' : 'install', '--no-audit', '--no-fund', '--loglevel=error'], { cwd: dir });
    } catch {
      log.warn('npm ci не сработал, пробую npm install...');
      try {
        await run('npm', ['install', '--no-audit', '--no-fund', '--loglevel=error'], { cwd: dir });
      } catch {
        throw new UserError(
          `Не удалось скачать пакеты для ${name}.\n` +
            '    Проверьте подключение к интернету (VPN/прокси/антивирус) и запустите setup.bat ещё раз.',
        );
      }
    }
    log.ok(`Пакеты ${name} установлены`);
  }
}

/** Подключается к PostgreSQL; если базы нет — создаёт её. Возвращает текст ошибки или null. */
async function checkPostgres(url) {
  const { default: pg } = await importFromBackend('pg');
  const { Client } = pg;
  const tryConnect = async (connectionString) => {
    const client = new Client({ connectionString, connectionTimeoutMillis: 5000 });
    await client.connect();
    return client;
  };
  try {
    const client = await tryConnect(url);
    await client.end();
    return null;
  } catch (err) {
    if (err.code === '3D000') {
      // базы ещё нет — создаём её, подключившись к служебной базе postgres
      const target = new URL(url);
      const dbName = decodeURIComponent(target.pathname.slice(1));
      target.pathname = '/postgres';
      try {
        const admin = await tryConnect(target.toString());
        await admin.query(`CREATE DATABASE "${dbName.replace(/"/g, '""')}"`);
        await admin.end();
        log.ok(`Создана база данных «${dbName}»`);
        return null;
      } catch (e) {
        return `не удалось создать базу «${dbName}»: ${e.message}`;
      }
    }
    if (err.code === '28P01') return 'неверный пароль или имя пользователя';
    if (err.code === 'ECONNREFUSED' || err.errors?.some?.((e) => e.code === 'ECONNREFUSED'))
      return 'PostgreSQL не отвечает по этому адресу (не установлен, не запущен или другой порт)';
    return err.message || String(err);
  }
}

async function askPostgresUrl() {
  console.log(c.gray('    Данные, которые вы указали при установке PostgreSQL (для Docker: пароль postgres).'));
  for (let attempt = 1; attempt <= 3; attempt++) {
    const host = await ask('Адрес сервера', 'localhost');
    const port = await ask('Порт', '5432');
    const user = await ask('Пользователь', 'postgres');
    const password = await ask('Пароль');
    const db = await ask('Имя базы данных (создам, если её нет)', 'autojournal');
    const url = `postgres://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}:${port}/${encodeURIComponent(db)}`;
    const problem = await checkPostgres(url);
    if (!problem) return url;
    log.error(`Не получилось подключиться: ${problem}`);
    if (attempt < 3) console.log(c.gray('    Попробуйте ещё раз.'));
  }
  return null;
}

/** Определяет, какую базу использовать, и записывает backend/.env. */
async function configure() {
  const existing = readEnvFile(BACKEND_ENV);
  if (existing.DATABASE_URL && !flag('reset') && !flag('embedded') && !flag('postgres')) {
    const embedded = existing.EMBEDDED_DB === 'true';
    log.ok(`Настройки уже есть (backend/.env), база: ${embedded ? 'встроенная' : existing.DATABASE_URL}`);
    log.info(c.gray('Чтобы выбрать базу заново, запустите setup.bat --reset'));
    return { embedded, url: existing.DATABASE_URL };
  }

  let embedded = true;
  let url = EMBEDDED_DB_URL;
  if (flag('postgres')) {
    embedded = false;
    url = flagValue('postgres');
    const problem = await checkPostgres(url);
    if (problem) throw new UserError(`Не получилось подключиться к PostgreSQL: ${problem}`);
  } else if (!flag('embedded')) {
    console.log('    Какую базу данных использовать?');
    console.log(`      ${c.bold('1')} — встроенную: ничего ставить не нужно ${c.green('(рекомендуется)')}`);
    console.log(`      ${c.bold('2')} — установленный PostgreSQL или Docker`);
    const choice = await ask('Введите 1 или 2 и нажмите Enter', '1');
    if (choice === '2') {
      const pgUrl = await askPostgresUrl();
      if (pgUrl) {
        embedded = false;
        url = pgUrl;
      } else {
        log.warn('Подключиться к PostgreSQL не удалось — использую встроенную базу.');
      }
    }
  }

  // backend/.env на основе .env.example
  let env = fs.readFileSync(path.join(BACKEND, '.env.example'), 'utf8');
  env = env
    .replace(/^DATABASE_URL=.*$/m, `DATABASE_URL=${url}`)
    .replace(/^JWT_SECRET=.*$/m, `JWT_SECRET=${crypto.randomBytes(32).toString('hex')}`);
  env +=
    '\n# true — start.bat сам запускает встроенную базу (PGlite) на порту ' +
    `${EMBEDDED_DB_PORT}\nEMBEDDED_DB=${embedded}\n`;
  fs.writeFileSync(BACKEND_ENV, env);
  if (!fs.existsSync(FRONTEND_ENV)) fs.copyFileSync(path.join(FRONTEND, '.env.example'), FRONTEND_ENV);
  log.ok(`Создан backend/.env, база: ${embedded ? 'встроенная' : url.replace(/:[^:@/]*@/, ':***@')}`);
  return { embedded, url };
}

async function prepareDatabase({ embedded }) {
  let embeddedDb = null;
  try {
    if (embedded) {
      if (await isPortBusy(EMBEDDED_DB_PORT)) {
        throw new UserError(
          `Порт ${EMBEDDED_DB_PORT} занят — скорее всего, приложение уже запущено (окно start.bat).\n` +
            '    Закройте его и запустите setup.bat снова.',
        );
      }
      log.info('Запускаю встроенную базу...');
      embeddedDb = await startEmbeddedDb();
    }
    log.info('Создаю таблицы (миграции)...');
    await run('npm', ['run', '--silent', 'db:migrate'], { cwd: BACKEND });
    log.info('Добавляю демо-данные...');
    await run('npm', ['run', '--silent', 'db:seed'], { cwd: BACKEND });
  } finally {
    await embeddedDb?.stop();
  }
}

async function main() {
  console.log(c.bold('\nАвтоЖурнал — первичная настройка\n'));

  log.step(1, TOTAL, 'Проверка Node.js');
  log.ok(`Node.js ${checkNodeVersion()}`);

  log.step(2, TOTAL, 'Установка пакетов (нужен интернет)');
  await installDependencies();

  log.step(3, TOTAL, 'Выбор базы данных');
  const dbConfig = await configure();
  rl?.close();

  log.step(4, TOTAL, 'Подготовка базы данных');
  await prepareDatabase(dbConfig);
  log.ok('Таблицы созданы, демо-данные добавлены');

  log.step(5, TOTAL, 'Готово!');
  console.log(`
    ${c.green('Всё настроено.')} Теперь запустите ${c.bold('start.bat')} — приложение откроется в браузере.

    Демо-вход:  ${c.bold('demo@autojournal.ru')} / ${c.bold('demo123')}
`);
}

main().catch((err) => {
  rl?.close();
  console.log('');
  if (err instanceof UserError) log.error(err.message);
  else {
    log.error('Настройка прервалась из-за ошибки:');
    console.error(err);
  }
  console.log(c.gray('\n    Если не получается — см. раздел «Частые проблемы» в ИНСТРУКЦИЯ.pdf'));
  process.exitCode = 1;
});
