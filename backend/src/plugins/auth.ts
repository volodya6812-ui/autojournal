/**
 * Плагин аутентификации.
 * Регистрирует @fastify/jwt и декоратор `app.authenticate`, который
 * используется как preHandler на защищённых маршрутах: проверяет заголовок
 * `Authorization: Bearer <token>` и при отсутствии/невалидности токена отвечает 401.
 */
import fastifyJwt from '@fastify/jwt';
import type { FastifyReply, FastifyRequest } from 'fastify';
import fp from 'fastify-plugin';

/** Данные, которые кладутся в JWT и доступны как request.user. */
export interface JwtUser {
  sub: number;
  email: string;
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: JwtUser;
    user: JwtUser;
  }
}

declare module 'fastify' {
  interface FastifyInstance {
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

export interface AuthPluginOptions {
  secret: string;
  expiresIn: string;
}

export default fp<AuthPluginOptions>(
  async (app, opts) => {
    await app.register(fastifyJwt, {
      secret: opts.secret,
      sign: { expiresIn: opts.expiresIn },
    });

    app.decorate('authenticate', async (request: FastifyRequest, reply: FastifyReply) => {
      const header = request.headers.authorization;
      if (!header || !header.startsWith('Bearer ')) {
        return reply.code(401).send({
          statusCode: 401,
          error: 'Unauthorized',
          message: 'Требуется авторизация: передайте заголовок Authorization: Bearer <token>',
        });
      }
      try {
        await request.jwtVerify();
      } catch (err) {
        const expired = (err as { code?: string }).code === 'FST_JWT_AUTHORIZATION_TOKEN_EXPIRED';
        return reply.code(401).send({
          statusCode: 401,
          error: 'Unauthorized',
          message: expired ? 'Срок действия токена истёк, войдите снова' : 'Недействительный токен',
        });
      }
    });
  },
  { name: 'auth' },
);
