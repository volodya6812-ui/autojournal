/** Записи журнала обслуживания. */
import { baseApi, cleanParams } from './baseApi';
import type { Paginated, RecordInput, RecordsQuery, ServiceRecord } from './types';

/** После изменения записи меняются суммы по автомобилям, статистика и пробег. */
const affected = ['Record', 'Car', 'Stats', 'Reminder', 'Category'] as const;

export const recordsApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getRecords: build.query<Paginated<ServiceRecord>, RecordsQuery>({
      query: (params) => ({ url: '/records', params: cleanParams(params) }),
      providesTags: ['Record'],
    }),
    getRecord: build.query<ServiceRecord, number>({
      query: (id) => `/records/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Record', id }],
    }),
    createRecord: build.mutation<ServiceRecord, RecordInput>({
      query: (body) => ({ url: '/records', method: 'POST', body }),
      invalidatesTags: [...affected],
    }),
    updateRecord: build.mutation<ServiceRecord, { id: number; data: RecordInput }>({
      query: ({ id, data }) => ({ url: `/records/${id}`, method: 'PUT', body: data }),
      invalidatesTags: [...affected],
    }),
    deleteRecord: build.mutation<void, number>({
      query: (id) => ({ url: `/records/${id}`, method: 'DELETE' }),
      invalidatesTags: [...affected],
    }),
  }),
});

export const {
  useGetRecordsQuery,
  useGetRecordQuery,
  useCreateRecordMutation,
  useUpdateRecordMutation,
  useDeleteRecordMutation,
} = recordsApi;
