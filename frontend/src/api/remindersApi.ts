/** Напоминания о плановых работах. */
import { baseApi, cleanParams } from './baseApi';
import type { Reminder, ReminderInput } from './types';

export const remindersApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getReminders: build.query<Reminder[], { carId?: number; status?: 'active' | 'done' | 'all' }>({
      query: (params) => ({ url: '/reminders', params: cleanParams(params) }),
      providesTags: ['Reminder'],
    }),
    createReminder: build.mutation<Reminder, ReminderInput>({
      query: (body) => ({ url: '/reminders', method: 'POST', body }),
      invalidatesTags: ['Reminder'],
    }),
    updateReminder: build.mutation<Reminder, { id: number; data: Partial<ReminderInput> & { isDone?: boolean } }>({
      query: ({ id, data }) => ({ url: `/reminders/${id}`, method: 'PATCH', body: data }),
      invalidatesTags: ['Reminder'],
    }),
    deleteReminder: build.mutation<void, number>({
      query: (id) => ({ url: `/reminders/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Reminder'],
    }),
  }),
});

export const { useGetRemindersQuery, useCreateReminderMutation, useUpdateReminderMutation, useDeleteReminderMutation } =
  remindersApi;
