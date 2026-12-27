/** Блок «Ближайшие работы»: активные напоминания по всем автомобилям (или по одному). */
import { Link } from 'react-router';
import { useGetRemindersQuery, useUpdateReminderMutation } from '../../api/remindersApi';
import type { Reminder } from '../../api/types';
import { ErrorMessage } from '../../components/ErrorMessage';
import { Icon } from '../../components/Icon';
import { Loader } from '../../components/Loader';
import { formatDate, formatKm } from '../../utils/format';

/** Текст срока напоминания: дата и/или остаток пробега. */
export function describeDue(r: Reminder): string {
  const parts: string[] = [];
  if (r.dueDate) parts.push(`до ${formatDate(r.dueDate)}`);
  if (r.dueMileage !== null) {
    parts.push(
      r.kmLeft !== null && r.kmLeft > 0
        ? `через ${formatKm(r.kmLeft)}`
        : `на ${formatKm(r.dueMileage)} (пробег достигнут)`,
    );
  }
  return parts.join(' · ');
}

export function UpcomingReminders({ limit = 5 }: { limit?: number }) {
  const { data, isLoading, error, refetch } = useGetRemindersQuery({ status: 'active' });
  const [update] = useUpdateReminderMutation();

  if (isLoading) return <Loader inline />;
  if (error) return <ErrorMessage error={error} onRetry={refetch} />;
  if (!data?.length)
    return <p className="muted">Нет запланированных работ. Добавьте напоминание на странице автомобиля.</p>;

  return (
    <ul className="reminders">
      {data.slice(0, limit).map((r) => (
        <li key={r.id} className={`reminder ${r.overdue ? 'reminder--overdue' : ''}`}>
          <button
            type="button"
            className="reminder__check"
            title="Отметить выполненным"
            aria-label="Отметить выполненным"
            onClick={() => update({ id: r.id, data: { isDone: true } })}
          >
            <Icon name="check" size={14} />
          </button>
          <div className="reminder__body">
            <div className="reminder__title">{r.title}</div>
            <div className="reminder__meta">
              <Link to={`/cars/${r.carId}`}>
                {r.car.brand} {r.car.model}
              </Link>{' '}
              · {describeDue(r)}
            </div>
          </div>
          {r.overdue && <span className="pill pill--danger">пора</span>}
        </li>
      ))}
    </ul>
  );
}
