/**
 * Профиль текущего пользователя (все маршруты защищены JWT).
 *   GET   /api/users/me           — данные профиля;
 *   PATCH /api/users/me           — изменение имени и email;
 *   PUT   /api/users/me/password  — смена пароля.
 */
import { z } from 'zod';
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { emailSchema, nameSchema, passwordSchema } from '../auth/auth.schemas.js';
import { changePassword, findUserById, updateProfile } from './users.service.js';

const updateProfileSchema = z
  .object({ name: nameSchema.optional(), email: emailSchema.optional() })
  .refine((v) => v.name !== undefined || v.email !== undefined, 'Нужно передать хотя бы одно поле');

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Введите текущий пароль'),
  newPassword: passwordSchema,
});

const usersRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('preHandler', app.authenticate);

  app.get('/me', { schema: { tags: ['users'], summary: 'Профиль текущего пользователя' } }, async (request) =>
    findUserById(app.db, request.user.sub),
  );

  app.patch(
    '/me',
    { schema: { tags: ['users'], summary: 'Изменить профиль', body: updateProfileSchema } },
    async (request) => updateProfile(app.db, request.user.sub, request.body),
  );

  app.put(
    '/me/password',
    { schema: { tags: ['users'], summary: 'Сменить пароль', body: changePasswordSchema } },
    async (request, reply) => {
      await changePassword(app.db, request.user.sub, request.body.currentPassword, request.body.newPassword);
      return reply.code(204).send();
    },
  );
};

export default usersRoutes;
