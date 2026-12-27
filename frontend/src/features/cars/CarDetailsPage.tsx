/**
 * Карточка автомобиля: основные данные, сводка расходов, последние записи журнала,
 * плановые работы и распределение расходов по категориям.
 */
import { Link, useNavigate, useParams } from 'react-router';
import { useDeleteCarMutation, useGetCarQuery, useToggleFavoriteMutation } from '../../api/carsApi';
import { getErrorMessage } from '../../api/errors';
import { useGetRecordsQuery } from '../../api/recordsApi';
import { useGetStatsQuery } from '../../api/statsApi';
import { useAppDispatch } from '../../app/hooks';
import { EmptyState } from '../../components/EmptyState';
import { ErrorMessage } from '../../components/ErrorMessage';
import { Icon } from '../../components/Icon';
import { Loader } from '../../components/Loader';
import { PageHeader } from '../../components/PageHeader';
import { PlateNumber } from '../../components/PlateNumber';
import { FUEL_LABELS } from '../../utils/constants';
import { formatKm, formatMoney } from '../../utils/format';
import { notify } from '../notifications/notificationsSlice';
import { CarReminders } from '../reminders/CarReminders';
import { filterChanged, filtersReset } from '../records/recordsFilterSlice';
import { RecordsTable } from '../records/RecordsTable';
import { CategoryBreakdown } from '../stats/CategoryBreakdown';

export function CarDetailsPage() {
  const carId = Number(useParams().id);
  const { data: car, isLoading, error, refetch } = useGetCarQuery(carId);
  const records = useGetRecordsQuery({ carId, limit: 8, sort: 'date_desc' }, { skip: !car });
  const stats = useGetStatsQuery({ carId }, { skip: !car });
  const [deleteCar, { isLoading: deleting }] = useDeleteCarMutation();
  const [toggleFavorite] = useToggleFavoriteMutation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  if (isLoading) return <Loader text="Загружаем автомобиль…" />;
  if (error || !car) {
    return (
      <>
        <PageHeader title="Автомобиль" backTo="/" />
        <ErrorMessage error={error} onRetry={refetch} />
      </>
    );
  }

  const remove = async () => {
    const msg = `Удалить ${car.brand} ${car.model}? Будут удалены также ${car.recordsCount} записей журнала и все напоминания.`;
    if (!window.confirm(msg)) return;
    try {
      await deleteCar(car.id).unwrap();
      dispatch(notify('Автомобиль удалён'));
      navigate('/');
    } catch (err) {
      dispatch(notify(getErrorMessage(err as never), 'error'));
    }
  };

  const openJournal = () => {
    dispatch(filtersReset());
    dispatch(filterChanged({ carId: String(car.id) }));
    navigate('/records');
  };

  return (
    <>
      <PageHeader
        backTo="/"
        title={
          <span className="title-with-star">
            {car.brand} {car.model}
            <button
              type="button"
              className={`icon-btn star ${car.isFavorite ? 'star--on' : ''}`}
              onClick={() => toggleFavorite({ id: car.id, isFavorite: !car.isFavorite })}
              aria-label={car.isFavorite ? 'Убрать из избранного' : 'Добавить в избранное'}
              title={car.isFavorite ? 'Убрать из избранного' : 'В избранное'}
            >
              <Icon name="star" filled={car.isFavorite} size={20} />
            </button>
          </span>
        }
        subtitle={
          <span className="car-meta">
            <PlateNumber value={car.plateNumber} />
            <span className="chip">{car.year} г.</span>
            <span className="chip">{FUEL_LABELS[car.fuelType]}</span>
            {car.vin && <span className="chip chip--mono">VIN {car.vin}</span>}
          </span>
        }
        actions={
          <>
            <Link to={`/records/new?carId=${car.id}`} className="btn btn--primary">
              <Icon name="plus" size={16} /> Запись
            </Link>
            <Link to={`/cars/${car.id}/edit`} className="btn btn--ghost">
              <Icon name="edit" size={16} /> Изменить
            </Link>
            <button type="button" className="btn btn--danger-ghost" onClick={remove} disabled={deleting}>
              <Icon name="trash" size={16} /> Удалить
            </button>
          </>
        }
      />

      <section className="tiles">
        <div className="tile">
          <div className="tile__label">Пробег</div>
          <div className="tile__value">{formatKm(car.mileage)}</div>
        </div>
        <div className="tile">
          <div className="tile__label">Всего потрачено</div>
          <div className="tile__value">{formatMoney(car.totalCost)}</div>
        </div>
        <div className="tile">
          <div className="tile__label">Записей в журнале</div>
          <div className="tile__value">{car.recordsCount}</div>
        </div>
        <div className="tile">
          <div className="tile__label">В среднем в месяц</div>
          <div className="tile__value">{stats.data ? formatMoney(stats.data.avgPerMonth) : '—'}</div>
        </div>
      </section>

      <div className="two-col">
        <section className="card">
          <div className="panel__head">
            <h2 className="panel__title">
              <Icon name="journal" /> Последние записи
            </h2>
            <button type="button" className="btn btn--small btn--ghost" onClick={openJournal}>
              Весь журнал →
            </button>
          </div>
          {records.isLoading ? (
            <Loader inline />
          ) : records.error ? (
            <ErrorMessage error={records.error} onRetry={records.refetch} />
          ) : !records.data?.items.length ? (
            <EmptyState title="Журнал пуст">
              <Link to={`/records/new?carId=${car.id}`}>Добавьте первую запись</Link>
            </EmptyState>
          ) : (
            <RecordsTable items={records.data.items} showCar={false} />
          )}
        </section>

        <div className="stack">
          <aside className="panel">
            <CarReminders carId={car.id} />
          </aside>
          <aside className="panel">
            <h2 className="panel__title">
              <Icon name="chart" /> Расходы по категориям
            </h2>
            {stats.isLoading ? (
              <Loader inline />
            ) : stats.error ? (
              <ErrorMessage error={stats.error} />
            ) : (
              <CategoryBreakdown data={stats.data?.byCategory ?? []} height={180} />
            )}
          </aside>
        </div>
      </div>
    </>
  );
}
