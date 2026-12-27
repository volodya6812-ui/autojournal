/** Статистика расходов. */
import { baseApi, cleanParams } from './baseApi';
import type { Stats } from './types';

export const statsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getStats: build.query<Stats, { carId?: number; year?: number }>({
      query: (params) => ({ url: '/stats', params: cleanParams(params) }),
      providesTags: ['Stats'],
    }),
  }),
});

export const { useGetStatsQuery } = statsApi;
