/**
 * Типы данных, которыми клиент обменивается с REST API.
 * Совпадают с ответами backend (см. Swagger: http://localhost:3000/docs).
 */

export type FuelType = 'petrol' | 'diesel' | 'gas' | 'hybrid' | 'electric';

export interface User {
  id: number;
  email: string;
  name: string;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface RegisterInput extends LoginInput {
  name: string;
}

export interface Car {
  id: number;
  userId: number;
  brand: string;
  model: string;
  year: number;
  plateNumber: string | null;
  vin: string | null;
  mileage: number;
  fuelType: FuelType;
  isFavorite: boolean;
  createdAt: string;
  updatedAt: string;
  /** Количество записей в журнале */
  recordsCount: number;
  /** Сумма всех расходов по автомобилю */
  totalCost: number;
  lastRecordDate: string | null;
}

export interface CarInput {
  brand: string;
  model: string;
  year: number;
  plateNumber: string | null;
  vin: string | null;
  mileage: number;
  fuelType: FuelType;
}

export interface CarsQuery {
  q?: string;
  fuelType?: FuelType | '';
  favorite?: boolean;
}

export interface Category {
  id: number;
  name: string;
  color: string;
  isSystem: boolean;
  recordsCount?: number;
}

export interface CategoryInput {
  name: string;
  color: string;
}

export interface ServiceRecord {
  id: number;
  carId: number;
  categoryId: number;
  title: string;
  date: string;
  mileage: number | null;
  cost: number;
  serviceCenter: string | null;
  description: string | null;
  createdAt: string;
  updatedAt: string;
  car: { id: number; brand: string; model: string; plateNumber: string | null };
  category: { id: number; name: string; color: string };
}

export interface RecordInput {
  carId: number;
  categoryId: number;
  title: string;
  date: string;
  mileage: number | null;
  cost: number;
  serviceCenter: string | null;
  description: string | null;
}

export type RecordsSort = 'date_desc' | 'date_asc' | 'cost_desc' | 'cost_asc' | 'mileage_desc';

export interface RecordsQuery {
  q?: string;
  carId?: number;
  categoryId?: number;
  dateFrom?: string;
  dateTo?: string;
  sort?: RecordsSort;
  page?: number;
  limit?: number;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  totalCost: number;
  page: number;
  limit: number;
  pages: number;
}

export interface Reminder {
  id: number;
  carId: number;
  title: string;
  dueDate: string | null;
  dueMileage: number | null;
  note: string | null;
  isDone: boolean;
  createdAt: string;
  car: { id: number; brand: string; model: string; mileage: number };
  /** Сколько километров осталось до работы (если задан пробег) */
  kmLeft: number | null;
  /** Срок наступил или пробег достигнут */
  overdue: boolean;
}

export interface ReminderInput {
  carId: number;
  title: string;
  dueDate: string | null;
  dueMileage: number | null;
  note: string | null;
}

export interface Stats {
  totalCost: number;
  recordsCount: number;
  firstDate: string | null;
  lastDate: string | null;
  avgPerMonth: number;
  byCategory: { categoryId: number; name: string; color: string; total: number; count: number }[];
  byMonth: { month: string; total: number; count: number }[];
}

/** Формат ошибки, который возвращает backend. */
export interface ApiErrorBody {
  statusCode: number;
  error: string;
  message: string;
  details?: { field: string; message: string }[];
}
