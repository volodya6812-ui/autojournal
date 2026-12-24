/**
 * Схема базы данных (Drizzle ORM).
 *
 * Сущности и связи:
 *   users 1:N cars             — у пользователя может быть несколько автомобилей;
 *   users 1:N categories       — пользовательские категории расходов
 *                                (категории с user_id = NULL — системные, общие для всех);
 *   cars 1:N service_records   — записи журнала (ТО, ремонт, заправки и т.д.);
 *   categories 1:N service_records;
 *   cars 1:N reminders         — напоминания о плановых работах.
 */
import { relations } from 'drizzle-orm';
import {
  boolean,
  date,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from 'drizzle-orm/pg-core';

/** Тип топлива автомобиля. */
export const fuelTypeEnum = pgEnum('fuel_type', ['petrol', 'diesel', 'gas', 'hybrid', 'electric']);
export const FUEL_TYPES = fuelTypeEnum.enumValues;

const createdAt = () => timestamp('created_at', { withTimezone: true }).defaultNow().notNull();
const updatedAt = () => timestamp('updated_at', { withTimezone: true }).defaultNow().notNull();

/** Пользователи. Пароль хранится только в виде bcrypt-хеша. */
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 100 }).notNull(),
  passwordHash: text('password_hash').notNull(),
  createdAt: createdAt(),
});

/** Автомобили пользователя. */
export const cars = pgTable(
  'cars',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    brand: varchar('brand', { length: 60 }).notNull(),
    model: varchar('model', { length: 60 }).notNull(),
    year: integer('year').notNull(),
    plateNumber: varchar('plate_number', { length: 15 }),
    vin: varchar('vin', { length: 17 }),
    mileage: integer('mileage').notNull().default(0),
    fuelType: fuelTypeEnum('fuel_type').notNull().default('petrol'),
    isFavorite: boolean('is_favorite').notNull().default(false),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [index('cars_user_id_idx').on(t.userId)],
);

/** Категории расходов. user_id = NULL — системная категория. */
export const categories = pgTable(
  'categories',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id').references(() => users.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 60 }).notNull(),
    color: varchar('color', { length: 7 }).notNull().default('#64748b'),
    createdAt: createdAt(),
  },
  (t) => [index('categories_user_id_idx').on(t.userId)],
);

/** Записи журнала обслуживания: что сделано, когда, на каком пробеге и сколько стоило. */
export const serviceRecords = pgTable(
  'service_records',
  {
    id: serial('id').primaryKey(),
    carId: integer('car_id')
      .notNull()
      .references(() => cars.id, { onDelete: 'cascade' }),
    categoryId: integer('category_id')
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict' }),
    title: varchar('title', { length: 120 }).notNull(),
    date: date('date', { mode: 'string' }).notNull(),
    mileage: integer('mileage'),
    cost: numeric('cost', { precision: 12, scale: 2, mode: 'number' }).notNull().default(0),
    serviceCenter: varchar('service_center', { length: 120 }),
    description: text('description'),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (t) => [
    index('service_records_car_id_idx').on(t.carId),
    index('service_records_category_id_idx').on(t.categoryId),
    index('service_records_date_idx').on(t.date),
  ],
);

/** Напоминания о плановых работах: по дате и/или по пробегу. */
export const reminders = pgTable(
  'reminders',
  {
    id: serial('id').primaryKey(),
    carId: integer('car_id')
      .notNull()
      .references(() => cars.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 120 }).notNull(),
    dueDate: date('due_date', { mode: 'string' }),
    dueMileage: integer('due_mileage'),
    note: text('note'),
    isDone: boolean('is_done').notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [index('reminders_car_id_idx').on(t.carId)],
);

/* ---------- Связи для реляционных запросов Drizzle ---------- */

export const usersRelations = relations(users, ({ many }) => ({
  cars: many(cars),
  categories: many(categories),
}));

export const carsRelations = relations(cars, ({ one, many }) => ({
  owner: one(users, { fields: [cars.userId], references: [users.id] }),
  records: many(serviceRecords),
  reminders: many(reminders),
}));

export const categoriesRelations = relations(categories, ({ one, many }) => ({
  owner: one(users, { fields: [categories.userId], references: [users.id] }),
  records: many(serviceRecords),
}));

export const serviceRecordsRelations = relations(serviceRecords, ({ one }) => ({
  car: one(cars, { fields: [serviceRecords.carId], references: [cars.id] }),
  category: one(categories, { fields: [serviceRecords.categoryId], references: [categories.id] }),
}));

export const remindersRelations = relations(reminders, ({ one }) => ({
  car: one(cars, { fields: [reminders.carId], references: [cars.id] }),
}));
