/**
 * Напоминания о плановых работах (например, «Замена масла через 10 000 км»).
 * Напоминание считается просроченным, если наступила дата или
 * пробег автомобиля достиг указанного значения.
 */
import { and, asc, eq, sql, type SQL } from 'drizzle-orm';
import type { Db } from '../../db/index.js';
import { cars, reminders } from '../../db/schema.js';
import { forbidden, notFound } from '../../utils/errors.js';
import { today } from '../../utils/validation.js';
import { assertCarOwner } from '../cars/cars.service.js';

export interface ReminderBody {
  carId: number;
  title: string;
  dueDate: string | null;
  dueMileage: number | null;
  note: string | null;
  isDone?: boolean;
}

export interface RemindersQuery {
  carId?: number;
  status: 'active' | 'done' | 'all';
}

const reminderColumns = {
  id: reminders.id,
  carId: reminders.carId,
  title: reminders.title,
  dueDate: reminders.dueDate,
  dueMileage: reminders.dueMileage,
  note: reminders.note,
  isDone: reminders.isDone,
  createdAt: reminders.createdAt,
  car: { id: cars.id, brand: cars.brand, model: cars.model, mileage: cars.mileage },
};

type ReminderRow = {
  dueDate: string | null;
  dueMileage: number | null;
  isDone: boolean;
  car: { mileage: number };
};

/** Добавляет вычисляемые поля: просрочено ли напоминание и сколько км осталось. */
function withStatus<T extends ReminderRow>(r: T) {
  const kmLeft = r.dueMileage !== null ? r.dueMileage - r.car.mileage : null;
  const overdue = !r.isDone && ((r.dueDate !== null && r.dueDate < today()) || (kmLeft !== null && kmLeft <= 0));
  return { ...r, kmLeft, overdue };
}

export async function listReminders(db: Db, userId: number, query: RemindersQuery) {
  const conditions: SQL[] = [eq(cars.userId, userId)];
  if (query.carId) conditions.push(eq(reminders.carId, query.carId));
  if (query.status !== 'all') conditions.push(eq(reminders.isDone, query.status === 'done'));
  const rows = await db
    .select(reminderColumns)
    .from(reminders)
    .innerJoin(cars, eq(reminders.carId, cars.id))
    .where(and(...conditions))
    .orderBy(asc(reminders.isDone), sql`${reminders.dueDate} asc nulls last`, asc(reminders.dueMileage));
  // Сначала невыполненные просроченные, затем остальные в порядке срока
  return rows
    .map(withStatus)
    .sort((a, b) => Number(a.isDone) - Number(b.isDone) || Number(b.overdue) - Number(a.overdue));
}

async function getReminder(db: Db, userId: number, id: number) {
  const [row] = await db
    .select({ ...reminderColumns, ownerId: cars.userId })
    .from(reminders)
    .innerJoin(cars, eq(reminders.carId, cars.id))
    .where(eq(reminders.id, id));
  if (!row) throw notFound('Напоминание не найдено');
  if (row.ownerId !== userId) throw forbidden('Это напоминание принадлежит другому пользователю');
  const { ownerId: _owner, ...rest } = row;
  return withStatus(rest);
}

export async function createReminder(db: Db, userId: number, data: ReminderBody) {
  await assertCarOwner(db, userId, data.carId);
  const [row] = await db.insert(reminders).values(data).returning({ id: reminders.id });
  return getReminder(db, userId, row!.id);
}

export async function updateReminder(db: Db, userId: number, id: number, data: Partial<ReminderBody>) {
  await getReminder(db, userId, id);
  if (data.carId !== undefined) await assertCarOwner(db, userId, data.carId);
  await db.update(reminders).set(data).where(eq(reminders.id, id));
  return getReminder(db, userId, id);
}

export async function deleteReminder(db: Db, userId: number, id: number) {
  await getReminder(db, userId, id);
  await db.delete(reminders).where(eq(reminders.id, id));
}
