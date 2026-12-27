/**
 * Redux-хранилище приложения.
 *   auth           — токен и текущий пользователь;
 *   recordsFilter  — фильтры журнала записей;
 *   notifications  — всплывающие уведомления;
 *   api            — кеш RTK Query (данные с сервера).
 */
import { combineReducers, configureStore } from '@reduxjs/toolkit';
import { baseApi } from '../api/baseApi';
import authReducer from '../features/auth/authSlice';
import notificationsReducer from '../features/notifications/notificationsSlice';
import recordsFilterReducer from '../features/records/recordsFilterSlice';

const rootReducer = combineReducers({
  auth: authReducer,
  recordsFilter: recordsFilterReducer,
  notifications: notificationsReducer,
  [baseApi.reducerPath]: baseApi.reducer,
});

export function setupStore(preloadedState?: Partial<ReturnType<typeof rootReducer>>) {
  return configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefault) => getDefault().concat(baseApi.middleware),
  });
}

export const store = setupStore();

export type RootState = ReturnType<typeof rootReducer>;
export type AppStore = ReturnType<typeof setupStore>;
export type AppDispatch = AppStore['dispatch'];
