/**
 * Бизнес-логика записей журнала обслуживания.
 *
 * Запись принадлежит автомобилю, а автомобиль — пользователю, поэтому
 * права проверяются через владельца автомобиля. При сохранении записи
 * с пробегом больше текущего пробег автомобиля автоматически увеличивается.
 */
import { and, asc, desc, eq, gte, ilike, lte, or, sql, type SQL } from 'drizzle-orm';
import type { Db } from '../../db/index.js';
import { cars, categories, serviceRecords } from '../../db/schema.js';
import { forbidden, notFound } from '../../utils/errors.js';
import { assertCarOwner } from '../cars/cars.service.js';
import { assertCategoryVisible } from '../categories/categories.service.js';
import type { RecordBody, RecordsQuery } from './records.schemas.js';

/** Поля записи вместе с данными связанных сущностей (автомобиль, категория). */
const recordColumns = {
  id: serviceRecords.id,
  carId: serviceRecords.carId,
  categoryId: serviceRecords.categoryId,
  title: serviceRecords.title,
  date: serviceRecords.date,
  mileage: serviceRecords.mileage,
  cost: serviceRecords.cost,
  serviceCenter: serviceRecords.serviceCenter,
  description: serviceRecords.description,
  createdAt: serviceRecords.createdAt,
  updatedAt: serviceRecords.updatedAt,
  car: { id: cars.id, brand: cars.brand, model: cars.model, plateNumber: cars.plateNumber },
  category: { id: categories.id, name: categories.name, color: categories.color },
};

const SORTS: Record<RecordsQuery['sort'], SQL[]> = {
  date_desc: [desc(serviceRecords.date), desc(serviceRecords.id)],
  date_asc: [asc(serviceRecords.date), asc(serviceRecords.id)],
  cost_desc: [desc(serviceRecords.cost), desc(serviceRecords.date)],
  cost_asc: [asc(serviceRecords.cost), desc(serviceRecords.date)],
  mileage_desc: [sql`${serviceRecords.mileage} desc nulls last`, desc(serviceRecords.date)],
};

/**
 * Список записей пользователя с поиском, фильтрами, сортировкой и пагинацией.
 * Возвращает также общее количество и сумму расходов по отфильтрованным записям.
 */
export async function listRecords(db: Db, userId: number, query: RecordsQuery) {
  const conditions: SQL[] = [eq(cars.userId, userId)];
  if (query.carId) conditions.push(eq(serviceRecords.carId, query.carId));
  if (query.categoryId) conditions.push(eq(serviceRecords.categoryId, query.categoryId));
  if (query.dateFrom) conditions.push(gte(serviceRecords.date, query.dateFrom));
  if (query.dateTo) conditions.push(lte(serviceRecords.date, query.dateTo));
  if (query.q) {
    const pattern = `%${query.q}%`;
    conditions.push(
      or(
        ilike(serviceRecords.title, pattern),
        ilike(serviceRecords.description, pattern),
        ilike(serviceRecords.serviceCenter, pattern),
      )!,
    );
  }
  const where = and(...conditions);

  const items = await db
    .select(recordColumns)
    .from(serviceRecords)
    .innerJoin(cars, eq(serviceRecords.carId, cars.id))
    .innerJoin(categories, eq(serviceRecords.categoryId, categories.id))
    .where(where)
    .orderBy(...SORTS[query.sort])
    .limit(query.limit)
    .offset((query.page - 1) * query.limit);

  const [summary] = await db
    .select({
      total: sql<number>`count(*)`.mapWith(Number),
      totalCost: sql<number>`coalesce(sum(${serviceRecords.cost}), 0)`.mapWith(Number),
    })
    .from(serviceRecords)
    .innerJoin(cars, eq(serviceRecords.carId, cars.id))
    .where(where);

  return {
    items,
    total: summary?.total ?? 0,
    totalCost: summary?.totalCost ?? 0,
    page: query.page,
    limit: query.limit,
    pages: Math.max(1, Math.ceil((summary?.total ?? 0) / query.limit)),
  };
}

/** Возвращает запись, если она принадлежит автомобилю текущего пользователя. */
export async function getRecord(db: Db, userId: number, recordId: number) {
  const [record] = await db
    .select({ ...recordColumns, ownerId: cars.userId })
    .from(serviceRecords)
    .innerJoin(cars, eq(serviceRecords.carId, cars.id))
    .innerJoin(categories, eq(serviceRecords.categoryId, categories.id))
    .where(eq(serviceRecords.id, recordId));
  if (!record) throw notFound('Запись журнала не найдена');
  if (record.ownerId !== userId) throw forbidden('Эта запись принадлежит другому пользователю');
  const { ownerId: _owner, ...rest } = record;
  return rest;
}

/** Если пробег в записи больше текущего пробега автомобиля — обновляем пробег автомобиля. */
async function bumpCarMileage(db: Db, carId: number, mileage: number | null, currentMileage: number) {
  if (mileage !== null && mileage > currentMileage) {
    await db.update(cars).set({ mileage, updatedAt: new Date() }).where(eq(cars.id, carId));
  }
}

export async function createRecord(db: Db, userId: number, data: RecordBody) {
  const car = await assertCarOwner(db, userId, data.carId);
  await assertCategoryVisible(db, userId, data.categoryId);
  const [created] = await db.insert(serviceRecords).values(data).returning({ id: serviceRecords.id });
  await bumpCarMileage(db, car.id, data.mileage, car.mileage);
  return getRecord(db, userId, created!.id);
}

export async function updateRecord(db: Db, userId: number, recordId: number, data: RecordBody) {
  await getRecord(db, userId, recordId); // проверка владельца самой записи
  const car = await assertCarOwner(db, userId, data.carId); // и нового автомобиля, если его поменяли
  await assertCategoryVisible(db, userId, data.categoryId);
  await db
    .update(serviceRecords)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(serviceRecords.id, recordId));
  await bumpCarMileage(db, car.id, data.mileage, car.mileage);
  return getRecord(db, userId, recordId);
}

export async function deleteRecord(db: Db, userId: number, recordId: number) {
  await getRecord(db, userId, recordId);
  await db.delete(serviceRecords).where(eq(serviceRecords.id, recordId));
}
