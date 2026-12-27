/** Проверка формы напоминания. */
import { integerInRange, lengthBetween, type FormErrors } from '../../utils/validation';

export interface ReminderFormValues {
  title: string;
  dueDate: string;
  dueMileage: string;
  note: string;
}

export const emptyReminderForm: ReminderFormValues = { title: '', dueDate: '', dueMileage: '', note: '' };

export function validateReminder(v: ReminderFormValues): FormErrors<ReminderFormValues> {
  const noTarget = !v.dueDate && !v.dueMileage.trim();
  return {
    title: lengthBetween(v.title, 2, 120, 'что нужно сделать'),
    dueDate: noTarget ? 'Укажите дату или пробег' : '',
    dueMileage: integerInRange(v.dueMileage, 0, 2_000_000, 'пробег', true),
    note: v.note.length > 500 ? 'Заметка: не длиннее 500 символов' : '',
  };
}
