/**
 * REST API категорий расходов (защищено JWT).
 *   GET    /api/categories      — системные и свои категории;
 *   POST   /api/categories      — создать свою категорию;
 *   PUT    /api/categories/:id  — изменить свою категорию;
 *   DELETE /api/categories/:id  — удалить свою категорию (если в ней нет записей).
 */
import { z } from 'zod';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { idParamsSchema } from '../../utils/validation.js';
import { createCategory, deleteCategory, listCategories, updateCategory } from './categories.service.js';

const categoryBodySchema = z.object({
  name: z
    .string({ error: 'Укажите название' })
    .trim()
    .min(2, 'Название не короче 2 символов')
    .max(60, 'Не более 60 символов'),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Цвет в формате #RRGGBB')
    .default('#64748b'),
});

const tags = ['categories'];

const categoriesRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('preHandler', app.authenticate);

  app.get('/', { schema: { tags, summary: 'Список категорий' } }, async (request) =>
    listCategories(app.db, request.user.sub),
  );

  app.post(
    '/',
    { schema: { tags, summary: 'Создать категорию', body: categoryBodySchema } },
    async (request, reply) => {
      const category = await createCategory(app.db, request.user.sub, request.body);
      return reply.code(201).send(category);
    },
  );

  app.put(
    '/:id',
    { schema: { tags, summary: 'Изменить категорию', params: idParamsSchema, body: categoryBodySchema } },
    async (request) => updateCategory(app.db, request.user.sub, request.params.id, request.body),
  );

  app.delete(
    '/:id',
    { schema: { tags, summary: 'Удалить категорию', params: idParamsSchema } },
    async (request, reply) => {
      await deleteCategory(app.db, request.user.sub, request.params.id);
      return reply.code(204).send();
    },
  );
};

export default categoriesRoutes;
