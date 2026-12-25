/**
 * REST API автомобилей (все маршруты защищены JWT).
 *   GET    /api/cars                 — список (q, fuelType, favorite);
 *   GET    /api/cars/:id             — один автомобиль;
 *   POST   /api/cars                 — создание;
 *   PUT    /api/cars/:id             — изменение;
 *   PATCH  /api/cars/:id/favorite    — добавить/убрать из избранного;
 *   DELETE /api/cars/:id             — удаление.
 */
import type { FastifyPluginAsyncZod } from 'fastify-type-provider-zod';
import { idParamsSchema } from '../../utils/validation.js';
import { carBodySchema, carsQuerySchema, favoriteBodySchema } from './cars.schemas.js';
import { createCar, deleteCar, getCar, listCars, setFavorite, updateCar } from './cars.service.js';

const tags = ['cars'];

const carsRoutes: FastifyPluginAsyncZod = async (app) => {
  app.addHook('preHandler', app.authenticate);

  app.get('/', { schema: { tags, summary: 'Список автомобилей', querystring: carsQuerySchema } }, async (request) =>
    listCars(app.db, request.user.sub, request.query),
  );

  app.get('/:id', { schema: { tags, summary: 'Автомобиль по id', params: idParamsSchema } }, async (request) =>
    getCar(app.db, request.user.sub, request.params.id),
  );

  app.post('/', { schema: { tags, summary: 'Добавить автомобиль', body: carBodySchema } }, async (request, reply) => {
    const car = await createCar(app.db, request.user.sub, request.body);
    return reply.code(201).send(car);
  });

  app.put(
    '/:id',
    { schema: { tags, summary: 'Изменить автомобиль', params: idParamsSchema, body: carBodySchema } },
    async (request) => updateCar(app.db, request.user.sub, request.params.id, request.body),
  );

  app.patch(
    '/:id/favorite',
    { schema: { tags, summary: 'Избранное', params: idParamsSchema, body: favoriteBodySchema } },
    async (request) => setFavorite(app.db, request.user.sub, request.params.id, request.body.isFavorite),
  );

  app.delete(
    '/:id',
    { schema: { tags, summary: 'Удалить автомобиль', params: idParamsSchema } },
    async (request, reply) => {
      await deleteCar(app.db, request.user.sub, request.params.id);
      return reply.code(204).send();
    },
  );
};

export default carsRoutes;
