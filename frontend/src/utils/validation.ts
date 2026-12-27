/**
 * Простые функции проверки полей форм.
 * Каждая возвращает текст ошибки или пустую строку, если значение корректно.
 */

export type FormErrors<T> = Partial<Record<keyof T, string>>;

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function required(value: string, message = 'Обязательное поле'): string {
  return value.trim() ? '' : message;
}

export function email(value: string): string {
  if (!value.trim()) return 'Введите email';
  return EMAIL_RE.test(value.trim()) ? '' : 'Некорректный адрес электронной почты';
}

export function password(value: string): string {
  if (!value) return 'Введите пароль';
  if (value.length < 6) return 'Пароль должен быть не короче 6 символов';
  if (value.length > 72) return 'Пароль должен быть не длиннее 72 символов';
  if (!/[A-Za-zА-Яа-яЁё]/.test(value)) return 'Пароль должен содержать хотя бы одну букву';
  if (!/\d/.test(value)) return 'Пароль должен содержать хотя бы одну цифру';
  return '';
}

export function lengthBetween(value: string, min: number, max: number, label: string): string {
  const len = value.trim().length;
  if (len < min) return min === 1 ? `Укажите ${label}` : `${capitalize(label)}: не короче ${min} символов`;
  if (len > max) return `${capitalize(label)}: не длиннее ${max} символов`;
  return '';
}

/** Целое число в диапазоне; пустая строка допустима, если поле необязательное. */
export function integerInRange(value: string, min: number, max: number, label: string, optional = false): string {
  if (!value.trim()) return optional ? '' : `Укажите ${label}`;
  if (!/^\d+$/.test(value.trim())) return `${capitalize(label)}: введите целое число`;
  const n = Number(value);
  if (n < min || n > max) return `${capitalize(label)}: от ${min} до ${max}`;
  return '';
}

/** Сумма в рублях: неотрицательное число, не более двух знаков после запятой. */
export function money(value: string, label = 'стоимость'): string {
  const v = value.trim().replace(',', '.');
  if (!v) return `Укажите ${label}`;
  if (!/^\d+(\.\d{1,2})?$/.test(v)) return `${capitalize(label)}: число, не более 2 знаков после запятой`;
  if (Number(v) > 10_000_000) return `${capitalize(label)}: слишком большое значение`;
  return '';
}

export const parseMoney = (value: string) => Number(value.trim().replace(',', '.'));

export function hasErrors<T>(errors: FormErrors<T>): boolean {
  return Object.values(errors).some(Boolean);
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
