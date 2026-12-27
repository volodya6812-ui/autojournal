import type { FuelType, RecordsSort } from '../api/types';

/** Подписи типов топлива. */
export const FUEL_LABELS: Record<FuelType, string> = {
  petrol: 'Бензин',
  diesel: 'Дизель',
  gas: 'Газ / ГБО',
  hybrid: 'Гибрид',
  electric: 'Электро',
};

export const FUEL_OPTIONS = Object.entries(FUEL_LABELS) as [FuelType, string][];

export const SORT_LABELS: Record<RecordsSort, string> = {
  date_desc: 'Сначала новые',
  date_asc: 'Сначала старые',
  cost_desc: 'Сначала дорогие',
  cost_asc: 'Сначала дешёвые',
  mileage_desc: 'По пробегу',
};
