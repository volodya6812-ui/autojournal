/** Схемы запросов для записей журнала обслуживания. */
import { z } from 'zod';
import { idSchema, isoDateSchema, mileageSchema, nullable, today } from '../../utils/validation.js';

export const recordBodySchema = z.object({
  carId: idSchema,
  categoryId: idSchema,
  title: z
    .string({ error: 'Укажите название работы' })
    .trim()
    .min(2, 'Название не короче 2 символов')
    .max(120, 'Не более 120 символов'),
  date: isoDateSchema.refine((d) => d <= today(), 'Дата не может быть в будущем'),
  mileage: nullable(mileageSchema),
  cost: z
    .number({ error: 'Укажите стоимость' })
    .min(0, 'Стоимость не может быть отрицательной')
    .max(10_000_000, 'Слишком большая стоимость')
    .multipleOf(0.01, 'Не более двух знаков после запятой'),
  serviceCenter: nullable(z.string().trim().max(120, 'Не более 120 символов')),
  description: nullable(z.string().trim().max(1000, 'Не более 1000 символов')),
});

export const SORT_OPTIONS = ['date_desc', 'date_asc', 'cost_desc', 'cost_asc', 'mileage_desc'] as const;

export const recordsQuerySchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    carId: idSchema.optional(),
    categoryId: idSchema.optional(),
    dateFrom: isoDateSchema.optional(),
    dateTo: isoDateSchema.optional(),
    sort: z.enum(SORT_OPTIONS).default('date_desc'),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .refine((v) => !v.dateFrom || !v.dateTo || v.dateFrom <= v.dateTo, {
    message: 'Дата «с» должна быть не позже даты «по»',
    path: ['dateTo'],
  });

export type RecordBody = z.infer<typeof recordBodySchema>;
export type RecordsQuery = z.infer<typeof recordsQuerySchema>;
