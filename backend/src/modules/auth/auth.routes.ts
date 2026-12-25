/**
 * Маршруты регистрации и входа.
 *   POST /api/auth/register — регистрация, в ответ JWT и данные пользователя;
 *   POST /api/auth/login    — вход по email и паролю, в ответ JWT.
 */
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { unauthorized } from '../../utils/errors.js';
import { verifyPassword } from '../../utils/password.js';
import { createUser, findUserWithPasswordByEmail } from '../users/users.service.js';
import { loginSchema, registerSchema } from './auth.schemas.js';

const authRoutes: FastifyPluginAsyncZod = async (app) => {
  app.post(
    '/register',
    { schema: { tags: ['auth'], summary: 'Регистрация пользователя', body: registerSchema } },
    async (request, reply) => {
      const user = await createUser(app.db, request.body);
      const token = app.jwt.sign({ sub: user.id, email: user.email });
      return reply.code(201).send({ token, user });
    },
  );

  app.post(
    '/login',
    { schema: { tags: ['auth'], summary: 'Вход по email и паролю', body: loginSchema } },
    async (request) => {
      const { email, password } = request.body;
      const user = await findUserWithPasswordByEmail(app.db, email);
      // Одинаковое сообщение для неверного email и пароля — не раскрываем, какие email зарегистрированы
      if (!user || !(await verifyPassword(password, user.passwordHash))) {
        throw unauthorized('Неверный email или пароль');
      }
      const token = app.jwt.sign({ sub: user.id, email: user.email });
      return {
        token,
        user: { id: user.id, email: user.email, name: user.name, createdAt: user.createdAt },
      };
    },
  );
};

export default authRoutes;
