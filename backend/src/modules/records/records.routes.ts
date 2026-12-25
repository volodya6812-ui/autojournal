/**
 * REST API записей журнала (защищено JWT).
 *   GET    /api/records       — список с фильтрами: q, carId, categoryId, dateFrom, dateTo, sort, page, limit;
 *   GET    /api/records/:id   — одна запись;
 *   POST   /api/records       — создание;
 *   PUT    /api/records/:id   — изменение;
 *   DELETE /api/records/:id   — удаление.
 */
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { idParamsSchema } from '../../utils/validation.js';
import { recordBodySchema, recordsQuerySchema } from './records.schemas.js';
import { createRecord, deleteRecord, getRecord, listRecords, updateRecord } from './records.service.js';

const tags = ['records'];

const recordsRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('preHandler', app.authenticate);

  app.get(
    '/',
    { schema: { tags, summary: 'Список записей с поиском и фильтрами', querystring: recordsQuerySchema } },
    async (request) => listRecords(app.db, request.user.sub, request.query),
  );

  app.get('/:id', { schema: { tags, summary: 'Запись по id', params: idParamsSchema } }, async (request) =>
    getRecord(app.db, request.user.sub, request.params.id),
  );

  app.post('/', { schema: { tags, summary: 'Добавить запись', body: recordBodySchema } }, async (request, reply) => {
    const record = await createRecord(app.db, request.user.sub, request.body);
    return reply.code(201).send(record);
  });

  app.put(
    '/:id',
    { schema: { tags, summary: 'Изменить запись', params: idParamsSchema, body: recordBodySchema } },
    async (request) => updateRecord(app.db, request.user.sub, request.params.id, request.body),
  );

  app.delete(
    '/:id',
    { schema: { tags, summary: 'Удалить запись', params: idParamsSchema } },
    async (request, reply) => {
      await deleteRecord(app.db, request.user.sub, request.params.id);
      return reply.code(204).send();
    },
  );
};

export default recordsRoutes;
