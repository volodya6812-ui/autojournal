/**
 * Расчёт статистики расходов: итоги, распределение по категориям и по месяцам.
 */
import { and, eq, sql, type SQL } from 'drizzle-orm';
import { z } from 'zod';
import type { Db } from '../../db/index.js';
import { cars, categories, serviceRecords } from '../../db/schema.js';
import { idSchema } from '../../utils/validation.js';
import { assertCarOwner } from '../cars/cars.service.js';

export const statsQuerySchema = z.object({
  carId: idSchema.optional(),
  year: z.coerce.number().int().min(1950).max(2100).optional(),
});

/** Считает статистику расходов пользователя (при необходимости — по одному автомобилю и году). */
export async function getStats(db: Db, userId: number, query: z.infer<typeof statsQuerySchema>) {
  if (query.carId) await assertCarOwner(db, userId, query.carId);

  const conditions: SQL[] = [eq(cars.userId, userId)];
  if (query.carId) conditions.push(eq(serviceRecords.carId, query.carId));
  if (query.year) conditions.push(sql`extract(year from ${serviceRecords.date}) = ${query.year}`);
  const where = and(...conditions);

  const sum = sql<number>`coalesce(sum(${serviceRecords.cost}), 0)`.mapWith(Number);
  const count = sql<number>`count(*)`.mapWith(Number);

  const [totals] = await db
    .select({
      totalCost: sum,
      recordsCount: count,
      firstDate: sql<string | null>`min(${serviceRecords.date})::text`,
      lastDate: sql<string | null>`max(${serviceRecords.date})::text`,
    })
    .from(serviceRecords)
    .innerJoin(cars, eq(serviceRecords.carId, cars.id))
    .where(where);

  const byCategory = await db
    .select({ categoryId: categories.id, name: categories.name, color: categories.color, total: sum, count })
    .from(serviceRecords)
    .innerJoin(cars, eq(serviceRecords.carId, cars.id))
    .innerJoin(categories, eq(serviceRecords.categoryId, categories.id))
    .where(where)
    .groupBy(categories.id, categories.name, categories.color)
    .orderBy(sql`sum(${serviceRecords.cost}) desc`);

  const month = sql<string>`to_char(${serviceRecords.date}, 'YYYY-MM')`;
  const byMonth = await db
    .select({ month, total: sum, count })
    .from(serviceRecords)
    .innerJoin(cars, eq(serviceRecords.carId, cars.id))
    .where(where)
    .groupBy(month)
    .orderBy(month);

  const months = byMonth.length;
  return {
    totalCost: totals?.totalCost ?? 0,
    recordsCount: totals?.recordsCount ?? 0,
    firstDate: totals?.firstDate ?? null,
    lastDate: totals?.lastDate ?? null,
    avgPerMonth: months > 0 ? Math.round(((totals?.totalCost ?? 0) / months) * 100) / 100 : 0,
    byCategory,
    byMonth,
  };
}
