/** Форматирование чисел и дат для отображения. */

const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 2 });
const number = new Intl.NumberFormat('ru-RU');

/** 12 345,5 ₽ */
export const formatMoney = (value: number) => money.format(value);

/** 86 400 км */
export const formatKm = (value: number | null | undefined) =>
  value === null || value === undefined ? '—' : `${number.format(value)} км`;

/** 2026-03-14 → 14.03.2026 */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}.${m}.${y}`;
}

const MONTHS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];

/** 2026-03 → мар 2026 */
export function formatMonth(ym: string): string {
  const [y, m] = ym.split('-');
  return `${MONTHS[Number(m) - 1]} ${y}`;
}

/** Сегодняшняя дата в формате ГГГГ-ММ-ДД. */
export function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Склонение: plural(5, ['запись', 'записи', 'записей']) → «записей» */
export function plural(n: number, forms: [string, string, string]): string {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1];
  return forms[2];
}
