/**
 * Общие zod-схемы, которые используются в нескольких модулях.
 */
import { z } from 'zod';

/** Положительный целочисленный идентификатор (в пути или строке запроса). */
export const idSchema = z.coerce.number().int().positive('Некорректный идентификатор');

/** Параметры пути вида /:id */
export const idParamsSchema = z.object({ id: idSchema });

/** Дата в формате ГГГГ-ММ-ДД. */
export const isoDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Дата должна быть в формате ГГГГ-ММ-ДД')
  .refine((v) => !Number.isNaN(Date.parse(v)), 'Некорректная дата');

/** Сегодняшняя дата в формате ГГГГ-ММ-ДД (по местному времени сервера). */
export function today(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Пробег в километрах. */
export const mileageSchema = z
  .number({ error: 'Пробег должен быть числом' })
  .int('Пробег должен быть целым числом')
  .min(0, 'Пробег не может быть отрицательным')
  .max(2_000_000, 'Слишком большой пробег');

/** Булево значение из строки запроса ("true"/"false"). */
export const queryBoolean = z.enum(['true', 'false']).transform((v) => v === 'true');

/**
 * Необязательное поле: пустая строка, null и отсутствие значения превращаются в null,
 * иначе значение проверяется переданной схемой.
 */
export function nullable<T extends z.ZodType>(schema: T) {
  return z.preprocess(
    (v) => (v === undefined || v === null || (typeof v === 'string' && v.trim() === '') ? null : v),
    schema.nullable(),
  );
}
