/**
 * Запуск приложения одной командой: база данных (если встроенная), backend и frontend.
 * Затем открывает браузер. Остановка — Ctrl+C или закрыть окно.
 *
 * Запуск: start.bat (Windows) или `npm start` из корня проекта.
 * Флаг --no-browser — не открывать браузер.
 */
import fs from 'node:fs';
import path from 'node:path';
import {
  API_PORT,
  BACKEND,
  BACKEND_ENV,
  EMBEDDED_DB_PORT,
  FRONTEND,
  UserError,
  WEB_PORT,
  c,
  checkNodeVersion,
  isPortBusy,
  killTree,
  log,
  openBrowser,
  readEnvFile,
  startEmbeddedDb,
  startService,
  waitForHttp,
  waitForPort,
} from './lib.mjs';

const WEB_URL = `http://localhost:${WEB_PORT}`;
const API_URL = `http://localhost:${API_PORT}`;
/** Для проверок обращаемся напрямую к 127.0.0.1: backend слушает все IPv4-адреса. */
const API_CHECK_URL = `http://127.0.0.1:${API_PORT}/api/health`;
const children = [];
let embeddedDb = null;
let shuttingDown = false;

async function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  if (children.length || embeddedDb) console.log(c.gray('\nОстанавливаю приложение...'));
  for (const child of children) killTree(child);
  try {
    await embeddedDb?.stop();
  } catch {
    /* база уже закрыта */
  }
  process.exit(code);
}

process.on('SIGINT', () => shutdown(0)); // Ctrl+C
process.on('SIGTERM', () => shutdown(0));
process.on('SIGHUP', () => shutdown(0)); // Windows: закрытие окна

function checkInstalled() {
  const missing = [BACKEND, FRONTEND].filter((dir) => !fs.existsSync(path.join(dir, 'node_modules')));
  if (missing.length || !fs.existsSync(BACKEND_ENV)) {
    throw new UserError('Проект ещё не настроен. Сначала запустите setup.bat (один раз), потом start.bat.');
  }
}

async function checkPorts(ports) {
  for (const [port, what] of ports) {
    if (await isPortBusy(port)) {
      throw new UserError(
        `Порт ${port} (${what}) уже занят.\n` +
          '    Скорее всего, приложение уже запущено в другом окне — закройте его и запустите start.bat снова.\n' +
          '    Если не помогло — перезагрузите компьютер.',
      );
    }
  }
}

/** Если процесс сервиса упал во время работы — сообщаем и всё останавливаем. */
function watch(child) {
  children.push(child);
  child.on('exit', (code) => {
    if (shuttingDown) return;
    log.error(`Процесс ${child.serviceName} неожиданно завершился (код ${code}). Смотрите сообщения выше.`);
    shutdown(1);
  });
  return child;
}

/**
 * Ждём готовности Vite: по строке «ready in … / Local:» в его выводе
 * или по открытому порту — что наступит раньше.
 */
function waitForWeb(web, timeoutMs = 90000) {
  return new Promise((resolve) => {
    let done = false;
    const finish = (ok) => {
      if (done) return;
      done = true;
      web.off('line', onLine);
      resolve(ok);
    };
    const onLine = (line) => {
      const plain = line.replace(/\x1b\[[0-9;]*m/g, ''); // убираем цветовые коды
      if (/ready in|Local:/i.test(plain)) finish(true);
    };
    web.on('line', onLine);
    waitForPort(WEB_PORT, { timeoutMs, isAlive: () => web.exitCode === null }).then(finish);
  });
}

async function main() {
  console.log(c.bold('\nАвтоЖурнал — запуск\n'));
  checkNodeVersion();
  checkInstalled();

  const env = readEnvFile(BACKEND_ENV);
  const embedded = env.EMBEDDED_DB === 'true';
  await checkPorts([
    ...(embedded ? [[EMBEDDED_DB_PORT, 'встроенная база']] : []),
    [API_PORT, 'сервер API'],
    [WEB_PORT, 'веб-интерфейс'],
  ]);

  if (embedded) {
    log.info('Запускаю встроенную базу данных...');
    embeddedDb = await startEmbeddedDb();
    log.ok(`База данных запущена (порт ${EMBEDDED_DB_PORT})`);
  } else {
    log.info(`База данных: ваш PostgreSQL (${env.DATABASE_URL.replace(/:[^:@/]*@/, ':***@')})`);
  }

  log.info('Запускаю сервер API...');
  const api = watch(startService('API', c.cyan, 'npm', ['run', 'dev'], { cwd: BACKEND }));
  if (!(await waitForHttp(API_CHECK_URL, { isAlive: () => api.exitCode === null }))) {
    throw new UserError(
      'Сервер API не запустился (см. сообщения [API] выше).' +
        (embedded ? '' : '\n    Проверьте, что PostgreSQL запущен, и данные в backend/.env верны.'),
    );
  }
  log.ok(`Сервер API запущен: ${API_URL}/api, документация: ${API_URL}/docs`);

  log.info('Запускаю веб-интерфейс...');
  const web = watch(
    startService('WEB', c.yellow, 'npm', ['run', 'dev', '--', '--port', String(WEB_PORT), '--strictPort'], {
      cwd: FRONTEND,
    }),
  );
  if (await waitForWeb(web)) log.ok(`Веб-интерфейс запущен: ${WEB_URL}`);
  else {
    // Не останавливаем приложение: Vite может работать, даже если проверка не прошла
    log.warn('Не удалось убедиться, что веб-интерфейс запустился. Попробуйте открыть адрес ниже.');
  }

  console.log(`
  ${c.green(c.bold('Приложение работает:'))} ${c.bold(WEB_URL)}
  Демо-вход:  ${c.bold('demo@autojournal.ru')} / ${c.bold('demo123')}
  Swagger:    ${API_URL}/docs

  ${c.yellow('Не закрывайте это окно, пока пользуетесь приложением.')}
  Остановить: нажмите ${c.bold('Ctrl+C')} или просто закройте окно.
`);
  if (!process.argv.includes('--no-browser')) openBrowser(WEB_URL);
}

main().catch(async (err) => {
  console.log('');
  if (err instanceof UserError) log.error(err.message);
  else {
    log.error('Запуск прервался из-за ошибки:');
    console.error(err);
  }
  console.log(c.gray('\n    Если не получается — см. раздел «Частые проблемы» в ИНСТРУКЦИЯ.pdf'));
  await shutdown(1);
});
