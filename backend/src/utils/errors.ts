/**
 * Ошибки приложения с HTTP-кодом. Бросаются из сервисов
 * и превращаются в JSON-ответ в общем обработчике ошибок (plugins/errors.ts).
 */
export class AppError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
    public readonly details?: unknown,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const badRequest = (message: string, details?: unknown) => new AppError(400, message, details);
export const unauthorized = (message = 'Требуется авторизация') => new AppError(401, message);
export const forbidden = (message = 'Нет доступа к этому ресурсу') => new AppError(403, message);
export const notFound = (message = 'Запись не найдена') => new AppError(404, message);
export const conflict = (message: string) => new AppError(409, message);
