/**
 * Интеграционные тесты REST API: регистрация и вход, защита маршрутов JWT,
 * CRUD автомобилей и записей, фильтрация, защита чужих данных.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { auth, createTestApp, registerUser, type TestContext } from './helpers.js';

let ctx: TestContext;
let alice: string;
let bob: string;

const carPayload = {
  brand: 'Kia',
  model: 'Rio',
  year: 2019,
  mileage: 50000,
  fuelType: 'petrol',
  plateNumber: 'а123вс68',
};

beforeAll(async () => {
  ctx = await createTestApp();
  alice = await registerUser(ctx.app, 'alice@test.ru');
  bob = await registerUser(ctx.app, 'bob@test.ru');
});

afterAll(async () => {
  await ctx?.close();
});

describe('Аутентификация', () => {
  it('не даёт зарегистрироваться с тем же email', async () => {
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { email: 'ALICE@test.ru', name: 'Алиса', password: 'secret1' },
    });
    expect(res.statusCode).toBe(409);
  });

  it('проверяет формат данных при регистрации', async () => {
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/register',
      payload: { email: 'not-an-email', name: 'A', password: '123' },
    });
    expect(res.statusCode).toBe(400);
    const fields = res.json().details.map((d: { field: string }) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['email', 'name', 'password']));
  });

  it('выдаёт JWT при верном пароле и 401 при неверном', async () => {
    const ok = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: 'alice@test.ru', password: 'secret1' },
    });
    expect(ok.statusCode).toBe(200);
    expect(ok.json().token).toMatch(/^[\w-]+\.[\w-]+\.[\w-]+$/);
    expect(ok.json().user).not.toHaveProperty('passwordHash');

    const bad = await ctx.app.inject({
      method: 'POST',
      url: '/api/auth/login',
      payload: { email: 'alice@test.ru', password: 'wrong1' },
    });
    expect(bad.statusCode).toBe(401);
  });

  it('хранит пароль только в виде bcrypt-хеша', async () => {
    const rows = await ctx.app.db.query.users.findMany();
    for (const u of rows) {
      expect(u.passwordHash).not.toBe('secret1');
      expect(u.passwordHash).toMatch(/^\$2[aby]\$/);
    }
  });

  it('отклоняет запросы без токена и с невалидным токеном (401)', async () => {
    const noToken = await ctx.app.inject({ method: 'GET', url: '/api/cars' });
    expect(noToken.statusCode).toBe(401);
    const badToken = await ctx.app.inject({ method: 'GET', url: '/api/cars', headers: auth('a.b.c') });
    expect(badToken.statusCode).toBe(401);
  });
});

describe('Автомобили', () => {
  let carId: number;

  it('создаёт автомобиль и нормализует госномер', async () => {
    const res = await ctx.app.inject({ method: 'POST', url: '/api/cars', headers: auth(alice), payload: carPayload });
    expect(res.statusCode).toBe(201);
    carId = res.json().id;
    expect(res.json().plateNumber).toBe('А123ВС68');
  });

  it('возвращает 400 для некорректных данных', async () => {
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/cars',
      headers: auth(alice),
      payload: { ...carPayload, year: 1800, vin: 'short' },
    });
    expect(res.statusCode).toBe(400);
  });

  it('изменяет автомобиль владельца', async () => {
    const res = await ctx.app.inject({
      method: 'PUT',
      url: `/api/cars/${carId}`,
      headers: auth(alice),
      payload: { ...carPayload, model: 'Rio X' },
    });
    expect(res.statusCode).toBe(200);
    expect(res.json().model).toBe('Rio X');
  });

  it('не показывает и не даёт изменить чужой автомобиль (403)', async () => {
    const list = await ctx.app.inject({ method: 'GET', url: '/api/cars', headers: auth(bob) });
    expect(list.json()).toHaveLength(0);

    const get = await ctx.app.inject({ method: 'GET', url: `/api/cars/${carId}`, headers: auth(bob) });
    expect(get.statusCode).toBe(403);
    const put = await ctx.app.inject({
      method: 'PUT',
      url: `/api/cars/${carId}`,
      headers: auth(bob),
      payload: carPayload,
    });
    expect(put.statusCode).toBe(403);
    const del = await ctx.app.inject({ method: 'DELETE', url: `/api/cars/${carId}`, headers: auth(bob) });
    expect(del.statusCode).toBe(403);
  });

  it('ищет по марке и фильтрует по избранному', async () => {
    await ctx.app.inject({
      method: 'PATCH',
      url: `/api/cars/${carId}/favorite`,
      headers: auth(alice),
      payload: { isFavorite: true },
    });
    const found = await ctx.app.inject({ method: 'GET', url: '/api/cars?q=ki&favorite=true', headers: auth(alice) });
    expect(found.json()).toHaveLength(1);
    const none = await ctx.app.inject({ method: 'GET', url: '/api/cars?q=lada', headers: auth(alice) });
    expect(none.json()).toHaveLength(0);
  });
});

describe('Записи журнала', () => {
  let carId: number;
  let recordId: number;
  let categoryId: number;

  beforeAll(async () => {
    const car = await ctx.app.inject({
      method: 'POST',
      url: '/api/cars',
      headers: auth(alice),
      payload: { ...carPayload, mileage: 1000 },
    });
    carId = car.json().id;
    const cats = await ctx.app.inject({ method: 'GET', url: '/api/categories', headers: auth(alice) });
    categoryId = cats.json().find((c: { name: string }) => c.name === 'Ремонт').id;
  });

  it('создаёт запись и обновляет пробег автомобиля', async () => {
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/records',
      headers: auth(alice),
      payload: { carId, categoryId, title: 'Замена колодок', date: '2026-01-15', mileage: 1500, cost: 4600.5 },
    });
    expect(res.statusCode).toBe(201);
    recordId = res.json().id;
    expect(res.json().category.name).toBe('Ремонт');

    const car = await ctx.app.inject({ method: 'GET', url: `/api/cars/${carId}`, headers: auth(alice) });
    expect(car.json().mileage).toBe(1500);
    expect(car.json().totalCost).toBe(4600.5);
  });

  it('не принимает дату из будущего', async () => {
    const res = await ctx.app.inject({
      method: 'POST',
      url: '/api/records',
      headers: auth(alice),
      payload: { carId, categoryId, title: 'Будущее', date: '2999-01-01', cost: 1 },
    });
    expect(res.statusCode).toBe(400);
  });

  it('фильтрует по тексту, категории и периоду', async () => {
    const byText = await ctx.app.inject({ method: 'GET', url: '/api/records?q=колод', headers: auth(alice) });
    expect(byText.json().total).toBe(1);
    const byPeriod = await ctx.app.inject({
      method: 'GET',
      url: '/api/records?dateFrom=2026-02-01',
      headers: auth(alice),
    });
    expect(byPeriod.json().total).toBe(0);
    const byCategory = await ctx.app.inject({
      method: 'GET',
      url: `/api/records?categoryId=${categoryId}`,
      headers: auth(alice),
    });
    expect(byCategory.json().items).toHaveLength(1);
  });

  it('не даёт создать запись для чужого автомобиля и изменить чужую запись', async () => {
    const create = await ctx.app.inject({
      method: 'POST',
      url: '/api/records',
      headers: auth(bob),
      payload: { carId, categoryId, title: 'Чужая', date: '2026-01-15', cost: 1 },
    });
    expect(create.statusCode).toBe(403);
    const update = await ctx.app.inject({
      method: 'PUT',
      url: `/api/records/${recordId}`,
      headers: auth(bob),
      payload: { carId, categoryId, title: 'Взлом', date: '2026-01-15', cost: 1 },
    });
    expect(update.statusCode).toBe(403);
    const del = await ctx.app.inject({ method: 'DELETE', url: `/api/records/${recordId}`, headers: auth(bob) });
    expect(del.statusCode).toBe(403);
  });

  it('удаляет запись владельца', async () => {
    const del = await ctx.app.inject({ method: 'DELETE', url: `/api/records/${recordId}`, headers: auth(alice) });
    expect(del.statusCode).toBe(204);
    const get = await ctx.app.inject({ method: 'GET', url: `/api/records/${recordId}`, headers: auth(alice) });
    expect(get.statusCode).toBe(404);
  });
});

describe('Категории', () => {
  it('запрещает удалять системные категории', async () => {
    const cats = await ctx.app.inject({ method: 'GET', url: '/api/categories', headers: auth(alice) });
    const system = cats.json().find((c: { isSystem: boolean }) => c.isSystem);
    const res = await ctx.app.inject({ method: 'DELETE', url: `/api/categories/${system.id}`, headers: auth(alice) });
    expect(res.statusCode).toBe(403);
  });

  it('создаёт, изменяет и удаляет свою категорию', async () => {
    const created = await ctx.app.inject({
      method: 'POST',
      url: '/api/categories',
      headers: auth(alice),
      payload: { name: 'Парковка', color: '#ec4899' },
    });
    expect(created.statusCode).toBe(201);
    const id = created.json().id;
    const other = await ctx.app.inject({
      method: 'PUT',
      url: `/api/categories/${id}`,
      headers: auth(bob),
      payload: { name: 'Чужая', color: '#000000' },
    });
    expect(other.statusCode).toBe(403);
    const updated = await ctx.app.inject({
      method: 'PUT',
      url: `/api/categories/${id}`,
      headers: auth(alice),
      payload: { name: 'Платная парковка', color: '#ec4899' },
    });
    expect(updated.json().name).toBe('Платная парковка');
    const del = await ctx.app.inject({ method: 'DELETE', url: `/api/categories/${id}`, headers: auth(alice) });
    expect(del.statusCode).toBe(204);
  });
});
