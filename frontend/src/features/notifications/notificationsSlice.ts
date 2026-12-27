/**
 * Всплывающие уведомления («Запись сохранена», «Автомобиль удалён» и т.п.).
 */
import { createSlice, nanoid, type PayloadAction } from '@reduxjs/toolkit';
import type { AppDispatch } from '../../app/store';

export interface Notification {
  id: string;
  type: 'success' | 'error';
  text: string;
}

const notificationsSlice = createSlice({
  name: 'notifications',
  initialState: [] as Notification[],
  reducers: {
    added: {
      reducer(state, action: PayloadAction<Notification>) {
        state.push(action.payload);
      },
      prepare(text: string, type: Notification['type'] = 'success') {
        return { payload: { id: nanoid(), text, type } };
      },
    },
    removed(state, action: PayloadAction<string>) {
      return state.filter((n) => n.id !== action.payload);
    },
  },
});

export const { added, removed } = notificationsSlice.actions;
export default notificationsSlice.reducer;

/** Показывает уведомление и автоматически скрывает его через 3,5 секунды. */
export const notify =
  (text: string, type: Notification['type'] = 'success') =>
  (dispatch: AppDispatch) => {
    const action = dispatch(added(text, type));
    setTimeout(() => dispatch(removed(action.payload.id)), 3500);
  };
