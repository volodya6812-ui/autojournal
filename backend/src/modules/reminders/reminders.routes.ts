/**
 * REST API напоминаний (защищено JWT).
 *   GET    /api/reminders       — список (carId, status=active|done|all);
 *   POST   /api/reminders       — создание;
 *   PATCH  /api/reminders/:id   — частичное изменение (в т.ч. отметка «выполнено»);
 *   DELETE /api/reminders/:id   — удаление.
 */
import { z } from 'zod';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { idParamsSchema, idSchema, isoDateSchema, mileageSchema, nullable } from '../../utils/validation.js';
import { createReminder, deleteReminder, listReminders, updateReminder } from './reminders.service.js';

const reminderFields = {
  carId: idSchema,
  title: z
    .string({ error: 'Укажите, что нужно сделать' })
    .trim()
    .min(2, 'Не короче 2 символов')
    .max(120, 'Не более 120 символов'),
  dueDate: nullable(isoDateSchema),
  dueMileage: nullable(mileageSchema),
  note: nullable(z.string().trim().max(500, 'Не более 500 символов')),
  isDone: z.boolean().optional(),
};

const createSchema = z.object(reminderFields).refine((v) => v.dueDate !== null || v.dueMileage !== null, {
  message: 'Укажите дату или пробег, к которому нужно выполнить работу',
  path: ['dueDate'],
});

const patchSchema = z
  .object(reminderFields)
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Нужно передать хотя бы одно поле');

const querySchema = z.object({
  carId: idSchema.optional(),
  status: z.enum(['active', 'done', 'all']).default('active'),
});

const tags = ['reminders'];

const remindersRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('preHandler', app.authenticate);

  app.get('/', { schema: { tags, summary: 'Список напоминаний', querystring: querySchema } }, async (request) =>
    listReminders(app.db, request.user.sub, request.query),
  );

  app.post('/', { schema: { tags, summary: 'Создать напоминание', body: createSchema } }, async (request, reply) => {
    const reminder = await createReminder(app.db, request.user.sub, request.body);
    return reply.code(201).send(reminder);
  });

  app.patch(
    '/:id',
    { schema: { tags, summary: 'Изменить напоминание', params: idParamsSchema, body: patchSchema } },
    async (request) => updateReminder(app.db, request.user.sub, request.params.id, request.body),
  );

  app.delete(
    '/:id',
    { schema: { tags, summary: 'Удалить напоминание', params: idParamsSchema } },
    async (request, reply) => {
      await deleteReminder(app.db, request.user.sub, request.params.id);
      return reply.code(204).send();
    },
  );
};

export default remindersRoutes;
