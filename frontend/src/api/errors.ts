/**
 * Преобразование ошибок RTK Query в понятные пользователю сообщения.
 */
import type { SerializedError } from '@reduxjs/toolkit';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import type { ApiErrorBody } from './types';

type AnyError = FetchBaseQueryError | SerializedError | undefined | null;

function isApiErrorBody(data: unknown): data is ApiErrorBody {
  return typeof data === 'object' && data !== null && 'message' in data;
}

/** Текст ошибки для показа пользователю. */
export function getErrorMessage(error: AnyError): string {
  if (!error) return '';
  if ('status' in error) {
    if (error.status === 'FETCH_ERROR')
      return 'Сервер недоступен. Проверьте, что backend запущен, и повторите попытку.';
    if (error.status === 'PARSING_ERROR') return 'Сервер вернул некорректный ответ.';
    if (error.status === 'TIMEOUT_ERROR') return 'Сервер не ответил вовремя. Повторите попытку.';
    if (isApiErrorBody(error.data)) return error.data.message;
    if (error.status === 404) return 'Данные не найдены.';
    if (error.status === 403) return 'Нет доступа к этим данным.';
    if (typeof error.status === 'number' && error.status >= 500) return 'Ошибка на сервере. Попробуйте позже.';
    return `Ошибка запроса (${String(error.status)})`;
  }
  return error.message ?? 'Неизвестная ошибка';
}

/** Ошибки по полям формы, которые вернул сервер при валидации (400). */
export function getFieldErrors(error: AnyError): Record<string, string> {
  if (error && 'status' in error && isApiErrorBody(error.data) && error.data.details) {
    return Object.fromEntries(error.data.details.filter((d) => d.field).map((d) => [d.field, d.message]));
  }
  return {};
}

/** HTTP-код ошибки, если он есть. */
export function getStatus(error: AnyError): number | null {
  return error && 'status' in error && typeof error.status === 'number' ? error.status : null;
}
