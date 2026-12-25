/**
 * Сборка Fastify-приложения: плагины, обработчик ошибок, документация API и маршруты модулей.
 * Функция buildApp используется и сервером (server.ts), и тестами.
 */
import cors from '@fastify/cors';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import Fastify, { type FastifyInstance } from 'fastify';
import {
  jsonSchemaTransform,
  serializerCompiler,
  validatorCompiler,
  type ZodTypeProvider,
} from 'fastify-type-provider-zod';
import { z } from 'zod';
import type { Db } from './db/index.js';
import authRoutes from './modules/auth/auth.routes.js';
import carsRoutes from './modules/cars/cars.routes.js';
import categoriesRoutes from './modules/categories/categories.routes.js';
import recordsRoutes from './modules/records/records.routes.js';
import remindersRoutes from './modules/reminders/reminders.routes.js';
import statsRoutes from './modules/stats/stats.routes.js';
import usersRoutes from './modules/users/users.routes.js';
import authPlugin from './plugins/auth.js';
import { registerErrorHandler } from './plugins/errors.js';

// Сообщения стандартных проверок zod — на русском языке
z.config(z.locales.ru());

declare module 'fastify' {
  interface FastifyInstance {
    db: Db;
  }
}

export interface BuildAppOptions {
  db: Db;
  jwtSecret: string;
  jwtExpiresIn?: string;
  corsOrigin?: string | string[];
  logger?: boolean;
}

export async function buildApp(opts: BuildAppOptions): Promise<FastifyInstance> {
  const app = Fastify({ logger: opts.logger ?? false }).withTypeProvider<ZodTypeProvider>();

  // zod-схемы используются и для проверки входных данных, и для документации
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  app.decorate('db', opts.db);
  registerErrorHandler(app);

  await app.register(cors, {
    origin: opts.corsOrigin ?? true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  await app.register(swagger, {
    openapi: {
      info: { title: 'АвтоЖурнал API', description: 'REST API для учёта обслуживания автомобиля', version: '1.0.0' },
      components: {
        securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
      },
      security: [{ bearerAuth: [] }],
    },
    transform: jsonSchemaTransform,
  });
  await app.register(swaggerUi, { routePrefix: '/docs' });

  await app.register(authPlugin, { secret: opts.jwtSecret, expiresIn: opts.jwtExpiresIn ?? '1d' });

  app.get('/api/health', { schema: { hide: true } }, async () => ({ status: 'ok' }));

  await app.register(authRoutes, { prefix: '/api/auth' });
  await app.register(usersRoutes, { prefix: '/api/users' });
  await app.register(carsRoutes, { prefix: '/api/cars' });
  await app.register(categoriesRoutes, { prefix: '/api/categories' });
  await app.register(recordsRoutes, { prefix: '/api/records' });
  await app.register(remindersRoutes, { prefix: '/api/reminders' });
  await app.register(statsRoutes, { prefix: '/api/stats' });

  return app;
}
