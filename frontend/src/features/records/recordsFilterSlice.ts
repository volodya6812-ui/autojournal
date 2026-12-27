/**
 * Фильтры журнала записей. Хранятся в Redux, чтобы не сбрасываться
 * при переходе на страницу редактирования записи и обратно.
 */
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { RecordsSort } from '../../api/types';

export interface RecordsFilterState {
  q: string;
  carId: string;
  categoryId: string;
  dateFrom: string;
  dateTo: string;
  sort: RecordsSort;
  page: number;
}

export const initialRecordsFilter: RecordsFilterState = {
  q: '',
  carId: '',
  categoryId: '',
  dateFrom: '',
  dateTo: '',
  sort: 'date_desc',
  page: 1,
};

const recordsFilterSlice = createSlice({
  name: 'recordsFilter',
  initialState: initialRecordsFilter,
  reducers: {
    /** Изменение любого фильтра возвращает на первую страницу */
    filterChanged(state, action: PayloadAction<Partial<Omit<RecordsFilterState, 'page'>>>) {
      return { ...state, ...action.payload, page: 1 };
    },
    pageChanged(state, action: PayloadAction<number>) {
      state.page = action.payload;
    },
    filtersReset() {
      return initialRecordsFilter;
    },
  },
});

export const { filterChanged, pageChanged, filtersReset } = recordsFilterSlice.actions;
export default recordsFilterSlice.reducer;
