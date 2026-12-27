/** Проверка формы записи журнала. */
import type { RecordInput } from '../../api/types';
import { todayIso } from '../../utils/format';
import { integerInRange, lengthBetween, money, parseMoney, type FormErrors } from '../../utils/validation';

export interface RecordFormValues {
  carId: string;
  categoryId: string;
  title: string;
  date: string;
  mileage: string;
  cost: string;
  serviceCenter: string;
  description: string;
}

export const emptyRecordForm = (): RecordFormValues => ({
  carId: '',
  categoryId: '',
  title: '',
  date: todayIso(),
  mileage: '',
  cost: '',
  serviceCenter: '',
  description: '',
});

export function validateRecord(v: RecordFormValues): FormErrors<RecordFormValues> {
  return {
    carId: v.carId ? '' : 'Выберите автомобиль',
    categoryId: v.categoryId ? '' : 'Выберите категорию',
    title: lengthBetween(v.title, 2, 120, 'название работы'),
    date: !v.date ? 'Укажите дату' : v.date > todayIso() ? 'Дата не может быть в будущем' : '',
    mileage: integerInRange(v.mileage, 0, 2_000_000, 'пробег', true),
    cost: money(v.cost),
    serviceCenter: v.serviceCenter.trim().length > 120 ? 'Не длиннее 120 символов' : '',
    description: v.description.trim().length > 1000 ? 'Не длиннее 1000 символов' : '',
  };
}

export function toRecordInput(v: RecordFormValues): RecordInput {
  return {
    carId: Number(v.carId),
    categoryId: Number(v.categoryId),
    title: v.title.trim(),
    date: v.date,
    mileage: v.mileage.trim() ? Number(v.mileage) : null,
    cost: parseMoney(v.cost),
    serviceCenter: v.serviceCenter.trim() || null,
    description: v.description.trim() || null,
  };
}
