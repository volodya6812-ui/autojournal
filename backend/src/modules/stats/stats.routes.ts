/**
 * Статистика расходов (защищено JWT).
 *   GET /api/stats?carId=&year= — итоги, расходы по категориям и по месяцам.
 */
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { getStats, statsQuerySchema } from './stats.service.js';

const statsRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('preHandler', app.authenticate);

  app.get(
    '/',
    { schema: { tags: ['stats'], summary: 'Статистика расходов', querystring: statsQuerySchema } },
    async (request) => getStats(app.db, request.user.sub, request.query),
  );
};

export default statsRoutes;
