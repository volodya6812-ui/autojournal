/** Таблица записей журнала. Используется на странице журнала и в карточке автомобиля. */
import { Link } from 'react-router';
import { useDeleteRecordMutation } from '../../api/recordsApi';
import type { ServiceRecord } from '../../api/types';
import { CategoryBadge } from '../../components/CategoryBadge';
import { Icon } from '../../components/Icon';
import { useAppDispatch } from '../../app/hooks';
import { getErrorMessage } from '../../api/errors';
import { formatDate, formatKm, formatMoney } from '../../utils/format';
import { notify } from '../notifications/notificationsSlice';

export function RecordsTable({ items, showCar = true }: { items: ServiceRecord[]; showCar?: boolean }) {
  const [deleteRecord, { isLoading: deleting }] = useDeleteRecordMutation();
  const dispatch = useAppDispatch();

  const remove = async (r: ServiceRecord) => {
    if (!window.confirm(`Удалить запись «${r.title}» от ${formatDate(r.date)}?`)) return;
    try {
      await deleteRecord(r.id).unwrap();
      dispatch(notify('Запись удалена'));
    } catch (err) {
      dispatch(notify(getErrorMessage(err as never), 'error'));
    }
  };

  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Дата</th>
            <th>Работа</th>
            <th>Категория</th>
            {showCar && <th>Автомобиль</th>}
            <th className="num">Пробег</th>
            <th className="num">Стоимость</th>
            <th aria-label="Действия" />
          </tr>
        </thead>
        <tbody>
          {items.map((r) => (
            <tr key={r.id}>
              <td className="nowrap">{formatDate(r.date)}</td>
              <td>
                <div className="cell-title">{r.title}</div>
                {(r.serviceCenter || r.description) && (
                  <div className="cell-sub">{[r.serviceCenter, r.description].filter(Boolean).join(' · ')}</div>
                )}
              </td>
              <td>
                <CategoryBadge name={r.category.name} color={r.category.color} />
              </td>
              {showCar && (
                <td className="nowrap">
                  <Link to={`/cars/${r.car.id}`}>
                    {r.car.brand} {r.car.model}
                  </Link>
                </td>
              )}
              <td className="num nowrap">{formatKm(r.mileage)}</td>
              <td className="num nowrap strong">{formatMoney(r.cost)}</td>
              <td className="actions-cell">
                <div className="row-actions">
                  <Link to={`/records/${r.id}/edit`} className="icon-btn" title="Изменить" aria-label="Изменить">
                    <Icon name="edit" size={16} />
                  </Link>
                  <button
                    type="button"
                    className="icon-btn icon-btn--danger"
                    title="Удалить"
                    aria-label="Удалить"
                    disabled={deleting}
                    onClick={() => remove(r)}
                  >
                    <Icon name="trash" size={16} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
