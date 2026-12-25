/** Схемы запросов для автомобилей. */
import { z } from 'zod';
import { FUEL_TYPES } from '../../db/schema.js';
import { mileageSchema, nullable, queryBoolean } from '../../utils/validation.js';

const currentYear = new Date().getFullYear();

export const carBodySchema = z.object({
  brand: z.string({ error: 'Укажите марку' }).trim().min(1, 'Укажите марку').max(60, 'Не более 60 символов'),
  model: z.string({ error: 'Укажите модель' }).trim().min(1, 'Укажите модель').max(60, 'Не более 60 символов'),
  year: z
    .number({ error: 'Укажите год выпуска' })
    .int('Год должен быть целым числом')
    .min(1950, 'Год выпуска не раньше 1950')
    .max(currentYear + 1, `Год выпуска не позже ${currentYear + 1}`),
  plateNumber: nullable(
    z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[0-9A-ZА-ЯЁ -]{4,15}$/, 'Госномер: 4–15 символов, буквы и цифры'),
  ),
  vin: nullable(
    z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-HJ-NPR-Z0-9]{17}$/, 'VIN состоит из 17 латинских букв и цифр (без I, O, Q)'),
  ),
  mileage: mileageSchema,
  fuelType: z.enum(FUEL_TYPES, { error: 'Выберите тип топлива из списка' }),
  isFavorite: z.boolean().optional(),
});

export const carsQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  fuelType: z.enum(FUEL_TYPES).optional(),
  favorite: queryBoolean.optional(),
});

export const favoriteBodySchema = z.object({ isFavorite: z.boolean({ error: 'Ожидается true или false' }) });

export type CarBody = z.infer<typeof carBodySchema>;
export type CarsQuery = z.infer<typeof carsQuerySchema>;
