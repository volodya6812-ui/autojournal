/**
 * Бизнес-логика для автомобилей.
 * Каждая операция получает id текущего пользователя из JWT и работает
 * только с его автомобилями: попытка обратиться к чужому id даёт 403.
 */
import { and, desc, eq, ilike, or, sql, type SQL } from 'drizzle-orm';
import type { Db } from '../../db/index.js';
import { cars, serviceRecords } from '../../db/schema.js';
import { forbidden, notFound } from '../../utils/errors.js';
import type { CarBody, CarsQuery } from './cars.schemas.js';

/** Агрегаты по записям журнала автомобиля (считаются через LEFT JOIN + GROUP BY). */
const recordsCount = sql<number>`count(${serviceRecords.id})`.mapWith(Number);
const totalCost = sql<number>`coalesce(sum(${serviceRecords.cost}), 0)`.mapWith(Number);
const lastRecordDate = sql<string | null>`max(${serviceRecords.date})::text`;

const carColumns = {
  id: cars.id,
  userId: cars.userId,
  brand: cars.brand,
  model: cars.model,
  year: cars.year,
  plateNumber: cars.plateNumber,
  vin: cars.vin,
  mileage: cars.mileage,
  fuelType: cars.fuelType,
  isFavorite: cars.isFavorite,
  createdAt: cars.createdAt,
  updatedAt: cars.updatedAt,
  recordsCount,
  totalCost,
  lastRecordDate,
};

/** Базовый запрос: автомобили вместе с агрегатами по их записям. */
const selectCars = (db: Db) =>
  db.select(carColumns).from(cars).leftJoin(serviceRecords, eq(serviceRecords.carId, cars.id)).$dynamic();

/** Список автомобилей пользователя с поиском и фильтрами. Избранные — первыми. */
export async function listCars(db: Db, userId: number, query: CarsQuery) {
  const conditions: SQL[] = [eq(cars.userId, userId)];
  if (query.q) {
    const pattern = `%${query.q}%`;
    conditions.push(or(ilike(cars.brand, pattern), ilike(cars.model, pattern), ilike(cars.plateNumber, pattern))!);
  }
  if (query.fuelType) conditions.push(eq(cars.fuelType, query.fuelType));
  if (query.favorite !== undefined) conditions.push(eq(cars.isFavorite, query.favorite));

  return selectCars(db)
    .where(and(...conditions))
    .groupBy(cars.id)
    .orderBy(desc(cars.isFavorite), desc(cars.createdAt));
}

/**
 * Проверяет, что автомобиль существует и принадлежит пользователю.
 * Используется и другими модулями (записи, напоминания, статистика).
 */
export async function assertCarOwner(db: Db, userId: number, carId: number) {
  const [car] = await db.select().from(cars).where(eq(cars.id, carId));
  if (!car) throw notFound('Автомобиль не найден');
  if (car.userId !== userId) throw forbidden('Этот автомобиль принадлежит другому пользователю');
  return car;
}

export async function getCar(db: Db, userId: number, carId: number) {
  await assertCarOwner(db, userId, carId);
  const [car] = await selectCars(db).where(eq(cars.id, carId)).groupBy(cars.id);
  return car!;
}

export async function createCar(db: Db, userId: number, data: CarBody) {
  const [car] = await db
    .insert(cars)
    .values({ ...data, userId })
    .returning({ id: cars.id });
  return getCar(db, userId, car!.id);
}

export async function updateCar(db: Db, userId: number, carId: number, data: CarBody) {
  await assertCarOwner(db, userId, carId);
  await db
    .update(cars)
    .set({ ...data, updatedAt: new Date() })
    .where(eq(cars.id, carId));
  return getCar(db, userId, carId);
}

export async function setFavorite(db: Db, userId: number, carId: number, isFavorite: boolean) {
  await assertCarOwner(db, userId, carId);
  await db.update(cars).set({ isFavorite }).where(eq(cars.id, carId));
  return getCar(db, userId, carId);
}

/** Удаление автомобиля. Записи журнала и напоминания удаляются каскадно (ON DELETE CASCADE). */
export async function deleteCar(db: Db, userId: number, carId: number) {
  await assertCarOwner(db, userId, carId);
  await db.delete(cars).where(eq(cars.id, carId));
}
