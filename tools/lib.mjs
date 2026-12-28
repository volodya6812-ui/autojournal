/**
 * Общие функции для скриптов установки и запуска (setup.mjs, start.mjs).
 * Используют только встроенные модули Node.js, поэтому работают до npm install.
 */
import { spawn, execSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const BACKEND = path.join(ROOT, 'backend');
export const FRONTEND = path.join(ROOT, 'frontend');
export const BACKEND_ENV = path.join(BACKEND, '.env');
export const FRONTEND_ENV = path.join(FRONTEND, '.env');

export const API_PORT = 3000;
export const WEB_PORT = 5173;
/** Встроенная БД работает на 5433, чтобы не конфликтовать с установленным PostgreSQL (5432). */
export const EMBEDDED_DB_PORT = 5433;
export const EMBEDDED_DB_URL = `postgres://postgres:postgres@127.0.0.1:${EMBEDDED_DB_PORT}/postgres`;

const isWin = process.platform === 'win32';
const useColor = process.stdout.isTTY;
const paint = (code) => (s) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : s);
export const c = { green: paint(32), red: paint(31), yellow: paint(33), cyan: paint(36), gray: paint(90), bold: paint(1) };

export const log = {
  step: (n, total, text) => console.log(`\n${c.cyan(`[${n}/${total}]`)} ${c.bold(text)}`),
  ok: (text) => console.log(`${c.green('  ✔')} ${text}`),
  info: (text) => console.log(`    ${text}`),
  warn: (text) => console.log(`${c.yellow('  !')} ${text}`),
  error: (text) => console.log(`${c.red('  ✖')} ${text}`),
};

/** Ошибка, которую нужно просто показать пользователю (без стека). */
export class UserError extends Error {}

/** Проверяет версию Node.js: Vite 8 требует 20.19+ или 22.12+. */
export function checkNodeVersion() {
  const [major, minor] = process.versions.node.split('.').map(Number);
  const ok = major > 22 || (major === 22 && minor >= 12) || (major === 20 && minor >= 19) || major === 21;
  if (!ok) {
    throw new UserError(
      `Установлен Node.js ${process.versions.node}, а нужен 22.12 или новее.\n` +
        '    Скачайте версию LTS с https://nodejs.org, установите её поверх старой и запустите скрипт снова.',
    );
  }
  return process.versions.node;
}

/**
 * На Windows npm — это npm.cmd, который запускается только через оболочку.
 * Команду собираем в одну строку (все аргументы у нас простые, без пробелов).
 */
function spawnCmd(command, args, options) {
  return isWin ? spawn([command, ...args].join(' '), { ...options, shell: true }) : spawn(command, args, options);
}

/**
 * Запускает команду и ждёт завершения. Вывод идёт прямо в консоль.
 */
export function run(command, args, { cwd, env, quiet = false } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawnCmd(command, args, {
      cwd,
      env: { ...process.env, ...env },
      stdio: quiet ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    });
    let output = '';
    if (quiet) {
      child.stdout.on('data', (d) => (output += d));
      child.stderr.on('data', (d) => (output += d));
    }
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve(output);
      else {
        const err = new Error(`Команда «${command} ${args.join(' ')}» завершилась с кодом ${code}`);
        err.output = output;
        reject(err);
      }
    });
  });
}

/**
 * Строки журнала Fastify (JSON) показываем только для предупреждений и ошибок,
 * чтобы в окне не было потока «incoming request / request completed».
 */
function formatLine(line) {
  if (!line.startsWith('{"level"')) return line;
  try {
    const entry = JSON.parse(line);
    if (entry.level < 40) return null;
    const text = entry.err?.message ? `${entry.msg} — ${entry.err.message}` : entry.msg;
    return entry.level >= 50 ? c.red(`Ошибка: ${text}`) : c.yellow(text);
  } catch {
    return line;
  }
}

/** Запускает долгоживущий процесс (сервер); его вывод помечается префиксом. */
export function startService(name, color, command, args, { cwd, env } = {}) {
  const colorEnv = process.env.NO_COLOR || !useColor ? {} : { FORCE_COLOR: '1' };
  const child = spawnCmd(command, args, {
    cwd,
    env: { ...process.env, ...colorEnv, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const prefix = color(`[${name}]`.padEnd(6));
  const pipe = (stream) => {
    let buf = '';
    stream.on('data', (chunk) => {
      buf += chunk;
      const lines = buf.split(/\r?\n/);
      buf = lines.pop();
      for (const raw of lines) {
        child.emit('line', raw);
        const line = raw.trim() ? formatLine(raw) : null;
        if (line) console.log(`${prefix} ${line}`);
      }
    });
  };
  pipe(child.stdout);
  pipe(child.stderr);
  child.serviceName = name;
  return child;
}

/** Завершает процесс вместе со всеми дочерними (на Windows через taskkill). */
export function killTree(child) {
  if (!child || child.exitCode !== null || child.killed) return;
  try {
    if (isWin) execSync(`taskkill /PID ${child.pid} /T /F`, { stdio: 'ignore' });
    else child.kill('SIGTERM');
  } catch {
    /* процесс уже завершился */
  }
}

/** Пробует подключиться к конкретному адресу (без DNS). */
function canConnect(port, host) {
  return new Promise((resolve) => {
    const socket = net.connect({ port, host });
    socket.setTimeout(1500);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('error', () => resolve(false));
  });
}

/**
 * true, если на порту кто-то слушает. Проверяем и IPv4 (127.0.0.1), и IPv6 (::1):
 * на разных компьютерах «localhost» указывает на разные адреса, и сервер может
 * оказаться только на одном из них.
 */
export async function isPortBusy(port) {
  const [v4, v6] = await Promise.all([canConnect(port, '127.0.0.1'), canConnect(port, '::1')]);
  return v4 || v6;
}

/** Ждёт, пока порт начнёт принимать подключения. */
export async function waitForPort(port, { timeoutMs = 60000, isAlive = () => true } = {}) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await isPortBusy(port)) return true;
    if (!isAlive()) return false;
    await new Promise((r) => setTimeout(r, 400));
  }
  return false;
}

/** Ждёт, пока URL начнёт отвечать кодом 2xx. */
export async function waitForHttp(url, { timeoutMs = 90000, isAlive = () => true } = {}) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(2000) });
      if (res.ok) return true;
    } catch {
      /* ещё не запустился */
    }
    if (!isAlive()) return false;
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

/** Простейший разбор .env: KEY=VALUE, строки с # — комментарии. */
export function readEnvFile(file) {
  const result = {};
  if (!fs.existsSync(file)) return result;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m) result[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  }
  return result;
}

/** Импортирует пакет из backend/node_modules (доступно после npm install). */
export async function importFromBackend(name) {
  const require = createRequire(path.join(BACKEND, 'package.json'));
  return import(pathToFileURL(require.resolve(name)).href);
}

/**
 * Запускает встроенный PostgreSQL (PGlite) прямо в этом процессе.
 * Так его можно корректно остановить (на Windows дочерний процесс можно только «убить»,
 * а базе нужно успеть сохранить данные). Данные лежат в backend/.pglite-data.
 */
export async function startEmbeddedDb(port = EMBEDDED_DB_PORT) {
  const { PGlite } = await importFromBackend('@electric-sql/pglite');
  const { PGLiteSocketServer } = await importFromBackend('@electric-sql/pglite-socket');
  const db = await PGlite.create(path.join(BACKEND, '.pglite-data'));
  const server = new PGLiteSocketServer({ db, port, host: '127.0.0.1', maxConnections: 10 });
  await server.start();
  let stopped = false;
  return {
    async stop() {
      if (stopped) return;
      stopped = true;
      await server.stop();
      await db.close();
    },
  };
}

/** Открывает адрес в браузере по умолчанию. */
export function openBrowser(url) {
  try {
    if (isWin) spawn('cmd', ['/c', 'start', '""', url], { stdio: 'ignore', detached: true }).unref();
    else if (process.platform === 'darwin') spawn('open', [url], { stdio: 'ignore', detached: true }).unref();
    else spawn('xdg-open', [url], { stdio: 'ignore', detached: true }).unref();
  } catch {
    /* не получилось — адрес всё равно напечатан в консоли */
  }
}
