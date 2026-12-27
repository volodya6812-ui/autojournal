/**
 * Базовый слой работы с API на RTK Query.
 * Все запросы к backend проходят здесь:
 *   - к каждому запросу добавляется заголовок Authorization: Bearer <token>;
 *   - при ответе 401 (токен истёк или недействителен) пользователь разлогинивается.
 * Эндпоинты отдельных сущностей добавляются через injectEndpoints в соседних файлах.
 */
import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import { loggedOut } from '../features/auth/authSlice';
import type { RootState } from '../app/store';

export const API_URL: string = import.meta.env.VITE_API_URL || '/api';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_URL,
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.token;
    if (token) headers.set('Authorization', `Bearer ${token}`);
    return headers;
  },
});

const baseQueryWithAuth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (args, api, extra) => {
  const result = await rawBaseQuery(args, api, extra);
  const hadToken = Boolean((api.getState() as RootState).auth.token);
  if (result.error?.status === 401 && hadToken) {
    api.dispatch(loggedOut({ reason: 'expired' }));
    api.dispatch(baseApi.util.resetApiState());
  }
  return result;
};

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithAuth,
  tagTypes: ['Me', 'Car', 'Record', 'Category', 'Reminder', 'Stats'],
  endpoints: () => ({}),
});

/** Удаляет из объекта параметров пустые значения, чтобы не отправлять ?q=&carId= */
export function cleanParams<T extends object>(params: T): Record<string, string | number | boolean> {
  return Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  ) as Record<string, string | number | boolean>;
}
