/**
 * Категории расходов: системные (общие) и личные категории пользователя.
 * Системные категории нельзя изменить или удалить; личные — только владельцу.
 */
import { and, asc, eq, isNull, or, sql } from 'drizzle-orm';
import type { Db } from '../../db/index.js';
import { categories, serviceRecords } from '../../db/schema.js';
import { conflict, forbidden, notFound } from '../../utils/errors.js';

export interface CategoryBody {
  name: string;
  color: string;
}

const visibleTo = (userId: number) => or(isNull(categories.userId), eq(categories.userId, userId));

const recordsCount = sql<number>`count(${serviceRecords.id})`.mapWith(Number);

/** Все категории, доступные пользователю: системные + свои. */
export async function listCategories(db: Db, userId: number) {
  const rows = await db
    .select({
      id: categories.id,
      name: categories.name,
      color: categories.color,
      userId: categories.userId,
      recordsCount,
    })
    .from(categories)
    .leftJoin(serviceRecords, eq(serviceRecords.categoryId, categories.id))
    .where(visibleTo(userId))
    .groupBy(categories.id)
    .orderBy(sql`${categories.userId} nulls first`, asc(categories.name));
  return rows.map(({ userId: owner, ...c }) => ({ ...c, isSystem: owner === null }));
}

/** Проверяет, что категория видна пользователю (используется при создании записей). */
export async function assertCategoryVisible(db: Db, userId: number, categoryId: number) {
  const [category] = await db.select().from(categories).where(eq(categories.id, categoryId));
  if (!category) throw notFound('Категория не найдена');
  if (category.userId !== null && category.userId !== userId)
    throw forbidden('Категория принадлежит другому пользователю');
  return category;
}

/** Проверяет, что категорию можно менять: она личная и принадлежит пользователю. */
async function assertCategoryOwner(db: Db, userId: number, categoryId: number) {
  const category = await assertCategoryVisible(db, userId, categoryId);
  if (category.userId === null) throw forbidden('Системные категории нельзя изменять или удалять');
  return category;
}

async function assertNameFree(db: Db, userId: number, name: string, exceptId?: number) {
  const [same] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(visibleTo(userId), sql`lower(${categories.name}) = lower(${name})`));
  if (same && same.id !== exceptId) throw conflict('Категория с таким названием уже есть');
}

export async function createCategory(db: Db, userId: number, data: CategoryBody) {
  await assertNameFree(db, userId, data.name);
  const [category] = await db
    .insert(categories)
    .values({ ...data, userId })
    .returning();
  return { id: category!.id, name: category!.name, color: category!.color, recordsCount: 0, isSystem: false };
}

export async function updateCategory(db: Db, userId: number, categoryId: number, data: CategoryBody) {
  await assertCategoryOwner(db, userId, categoryId);
  await assertNameFree(db, userId, data.name, categoryId);
  const [category] = await db.update(categories).set(data).where(eq(categories.id, categoryId)).returning();
  return { id: category!.id, name: category!.name, color: category!.color, isSystem: false };
}

/** Удаление личной категории. Если в ней есть записи журнала — 409. */
export async function deleteCategory(db: Db, userId: number, categoryId: number) {
  await assertCategoryOwner(db, userId, categoryId);
  const [{ count }] = (await db
    .select({ count: sql<number>`count(*)`.mapWith(Number) })
    .from(serviceRecords)
    .where(eq(serviceRecords.categoryId, categoryId))) as [{ count: number }];
  if (count > 0) throw conflict(`Нельзя удалить категорию: в ней ${count} записей журнала`);
  await db.delete(categories).where(eq(categories.id, categoryId));
}
