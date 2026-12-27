/** Автомобили: список, карточка, создание, изменение, избранное, удаление. */
import { baseApi, cleanParams } from './baseApi';
import type { Car, CarInput, CarsQuery } from './types';

export const carsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getCars: build.query<Car[], CarsQuery | void>({
      query: (params) => ({ url: '/cars', params: cleanParams(params ?? {}) }),
      providesTags: (result) => [
        { type: 'Car', id: 'LIST' },
        ...(result ?? []).map((c) => ({ type: 'Car' as const, id: c.id })),
      ],
    }),
    getCar: build.query<Car, number>({
      query: (id) => `/cars/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Car', id }],
    }),
    createCar: build.mutation<Car, CarInput>({
      query: (body) => ({ url: '/cars', method: 'POST', body }),
      invalidatesTags: [{ type: 'Car', id: 'LIST' }],
    }),
    updateCar: build.mutation<Car, { id: number; data: CarInput }>({
      query: ({ id, data }) => ({ url: `/cars/${id}`, method: 'PUT', body: data }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Car', id }, { type: 'Car', id: 'LIST' }, 'Record', 'Reminder'],
    }),
    toggleFavorite: build.mutation<Car, { id: number; isFavorite: boolean }>({
      query: ({ id, isFavorite }) => ({ url: `/cars/${id}/favorite`, method: 'PATCH', body: { isFavorite } }),
      invalidatesTags: (_r, _e, { id }) => [
        { type: 'Car', id },
        { type: 'Car', id: 'LIST' },
      ],
    }),
    deleteCar: build.mutation<void, number>({
      query: (id) => ({ url: `/cars/${id}`, method: 'DELETE' }),
      invalidatesTags: [{ type: 'Car', id: 'LIST' }, 'Record', 'Reminder', 'Stats', 'Category'],
    }),
  }),
});

export const {
  useGetCarsQuery,
  useGetCarQuery,
  useCreateCarMutation,
  useUpdateCarMutation,
  useToggleFavoriteMutation,
  useDeleteCarMutation,
} = carsApi;
