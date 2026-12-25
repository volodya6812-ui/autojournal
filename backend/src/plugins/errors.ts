/**
 * Единый обработчик ошибок: все ошибки возвращаются клиенту в формате
 * { statusCode, error, message, details? }.
 */
import type { FastifyError, FastifyInstance } from 'fastify';
import { hasZodFastifySchemaValidationErrors } from 'fastify-type-provider-zod';
import { AppError } from '../utils/errors.js';

const STATUS_TEXT: Record<number, string> = {
  400: 'Bad Request',
  401: 'Unauthorized',
  403: 'Forbidden',
  404: 'Not Found',
  409: 'Conflict',
  500: 'Internal Server Error',
};

export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((error: FastifyError | AppError, request, reply) => {
    // Ошибки валидации zod-схем запроса → 400 с перечнем полей
    if (hasZodFastifySchemaValidationErrors(error)) {
      const details = error.validation.map((v) => ({
        field: v.instancePath.replace(/^\//, '').replace(/\//g, '.'),
        message: v.message,
      }));
      return reply.code(400).send({
        statusCode: 400,
        error: 'Bad Request',
        message: details[0]?.message ? `Ошибка валидации: ${details[0].message}` : 'Ошибка валидации',
        details,
      });
    }

    if (error instanceof AppError) {
      return reply.code(error.statusCode).send({
        statusCode: error.statusCode,
        error: STATUS_TEXT[error.statusCode] ?? 'Error',
        message: error.message,
        ...(error.details !== undefined ? { details: error.details } : {}),
      });
    }

    // Ошибки самого Fastify (например, некорректный JSON в теле)
    const status = error.statusCode && error.statusCode < 500 ? error.statusCode : 500;
    if (status >= 500) request.log.error(error);
    return reply.code(status).send({
      statusCode: status,
      error: STATUS_TEXT[status] ?? 'Error',
      message: status >= 500 ? 'Внутренняя ошибка сервера' : error.message,
    });
  });

  app.setNotFoundHandler((request, reply) => {
    reply
      .code(404)
      .send({ statusCode: 404, error: 'Not Found', message: `Маршрут ${request.method} ${request.url} не найден` });
  });
}
