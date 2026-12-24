/**
 * Заполнение базы демонстрационными данными.
 * Создаёт пользователя demo@autojournal.ru / demo123 с двумя автомобилями,
 * записями журнала и напоминаниями. Повторный запуск пересоздаёт демо-данные.
 * Запуск: npm run db:seed (после npm run db:migrate).
 */
import { eq, isNull } from 'drizzle-orm';
import { loadConfig } from '../config.js';
import { hashPassword } from '../utils/password.js';
import { createDb } from './index.js';
import { cars, categories, reminders, serviceRecords, users } from './schema.js';

export const DEMO_EMAIL = 'demo@autojournal.ru';
export const DEMO_PASSWORD = 'demo123';

/** Дата N месяцев назад в формате ГГГГ-ММ-ДД (день фиксирован). */
function monthsAgo(n: number, day: number): string {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - n);
  d.setDate(Math.min(day, 28));
  return d.toISOString().slice(0, 10);
}

function inMonths(n: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() + n);
  return d.toISOString().slice(0, 10);
}

async function main() {
  const { db, pool } = createDb(loadConfig().DATABASE_URL);
  try {
    await db.delete(users).where(eq(users.email, DEMO_EMAIL)); // каскадно удалит старые демо-данные

    const [user] = await db
      .insert(users)
      .values({ email: DEMO_EMAIL, name: 'Демо Пользователь', passwordHash: await hashPassword(DEMO_PASSWORD) })
      .returning();

    const system = await db.select().from(categories).where(isNull(categories.userId));
    const cat = (name: string) => system.find((c) => c.name === name)!.id;
    const [parking] = await db
      .insert(categories)
      .values({ userId: user!.id, name: 'Парковка', color: '#ec4899' })
      .returning();

    const [kia, lada] = await db
      .insert(cars)
      .values([
        {
          userId: user!.id,
          brand: 'Kia',
          model: 'Rio',
          year: 2019,
          plateNumber: 'А123ВС68',
          vin: 'Z94C251BBKR123456',
          mileage: 86400,
          fuelType: 'petrol',
          isFavorite: true,
        },
        {
          userId: user!.id,
          brand: 'Lada',
          model: 'Vesta SW',
          year: 2022,
          plateNumber: 'М456ОР68',
          mileage: 31200,
          fuelType: 'gas',
        },
      ])
      .returning();

    await db.insert(serviceRecords).values([
      {
        carId: kia!.id,
        categoryId: cat('Техобслуживание'),
        title: 'ТО-6: замена масла и фильтров',
        date: monthsAgo(11, 14),
        mileage: 75100,
        cost: 8900,
        serviceCenter: 'Киа Центр Тамбов',
        description: 'Масло 5W-30, масляный и воздушный фильтры',
      },
      {
        carId: kia!.id,
        categoryId: cat('Шины и диски'),
        title: 'Сезонная замена шин на летние',
        date: monthsAgo(8, 10),
        mileage: 77900,
        cost: 2400,
        serviceCenter: 'Шиномонтаж на Советской',
      },
      {
        carId: kia!.id,
        categoryId: cat('Топливо'),
        title: 'Заправка АИ-95, 40 л',
        date: monthsAgo(7, 3),
        mileage: 78600,
        cost: 2380,
      },
      {
        carId: kia!.id,
        categoryId: cat('Ремонт'),
        title: 'Замена передних тормозных колодок',
        date: monthsAgo(6, 21),
        mileage: 80150,
        cost: 4600,
        serviceCenter: 'СТО «Мотор»',
        description: 'Колодки Sangsin, проточка дисков не требовалась',
      },
      {
        carId: kia!.id,
        categoryId: cat('Страховка и налоги'),
        title: 'Полис ОСАГО на год',
        date: monthsAgo(5, 2),
        cost: 7350,
      },
      {
        carId: kia!.id,
        categoryId: cat('Мойка и уход'),
        title: 'Комплексная мойка и чистка салона',
        date: monthsAgo(4, 12),
        mileage: 82300,
        cost: 1800,
      },
      {
        carId: kia!.id,
        categoryId: cat('Топливо'),
        title: 'Заправка АИ-95, 45 л',
        date: monthsAgo(3, 8),
        mileage: 83700,
        cost: 2720,
      },
      {
        carId: kia!.id,
        categoryId: cat('Шины и диски'),
        title: 'Сезонная замена шин на зимние',
        date: monthsAgo(2, 25),
        mileage: 85000,
        cost: 2400,
        serviceCenter: 'Шиномонтаж на Советской',
      },
      {
        carId: kia!.id,
        categoryId: cat('Ремонт'),
        title: 'Замена аккумулятора',
        date: monthsAgo(1, 9),
        mileage: 85900,
        cost: 9800,
        description: 'АКБ 60 А·ч, старый не держал заряд на морозе',
      },
      { carId: kia!.id, categoryId: parking!.id, title: 'Абонемент на парковку ТЦ', date: monthsAgo(0, 1), cost: 1500 },
      {
        carId: lada!.id,
        categoryId: cat('Техобслуживание'),
        title: 'ТО-2 у официального дилера',
        date: monthsAgo(9, 18),
        mileage: 24800,
        cost: 11200,
        serviceCenter: 'Лада Тамбов',
        description: 'Плановое ТО по регламенту, замена масла, свечей и салонного фильтра',
      },
      {
        carId: lada!.id,
        categoryId: cat('Топливо'),
        title: 'Заправка пропаном, 50 л',
        date: monthsAgo(6, 4),
        mileage: 26400,
        cost: 1250,
      },
      {
        carId: lada!.id,
        categoryId: cat('Ремонт'),
        title: 'Регулировка развал-схождения',
        date: monthsAgo(4, 27),
        mileage: 28100,
        cost: 1900,
        serviceCenter: 'СТО «Мотор»',
      },
      {
        carId: lada!.id,
        categoryId: cat('Мойка и уход'),
        title: 'Антикоррозийная обработка днища',
        date: monthsAgo(2, 6),
        mileage: 30500,
        cost: 6500,
      },
      {
        carId: lada!.id,
        categoryId: cat('Топливо'),
        title: 'Заправка пропаном, 45 л',
        date: monthsAgo(0, 2),
        mileage: 31200,
        cost: 1130,
      },
    ]);

    await db.insert(reminders).values([
      {
        carId: kia!.id,
        title: 'ТО-7: замена масла и фильтров',
        dueMileage: 90000,
        dueDate: inMonths(1),
        note: 'Записаться в Киа Центр заранее',
      },
      { carId: kia!.id, title: 'Продлить ОСАГО', dueDate: inMonths(7) },
      {
        carId: kia!.id,
        title: 'Замена ремня ГРМ',
        dueMileage: 86000,
        note: 'По регламенту — каждые 90 тыс. км, лучше раньше',
      },
      { carId: lada!.id, title: 'ТО-3', dueMileage: 45000 },
      { carId: lada!.id, title: 'Проверка газового оборудования', dueDate: monthsAgo(1, 15), isDone: true },
    ]);

    console.log(`Демо-данные созданы. Вход: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error('Ошибка заполнения демо-данными:', err);
  process.exitCode = 1;
});
