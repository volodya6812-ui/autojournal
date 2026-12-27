/**
 * Главная страница: список автомобилей пользователя с поиском и фильтрами,
 * сводка расходов и ближайшие плановые работы.
 */
import { useState } from 'react';
import { Link } from 'react-router';
import { useGetCarsQuery } from '../../api/carsApi';
import type { FuelType } from '../../api/types';
import { EmptyState } from '../../components/EmptyState';
import { ErrorMessage } from '../../components/ErrorMessage';
import { Icon } from '../../components/Icon';
import { Loader } from '../../components/Loader';
import { PageHeader } from '../../components/PageHeader';
import { FUEL_OPTIONS } from '../../utils/constants';
import { formatKm, formatMoney } from '../../utils/format';
import { useDebounce } from '../../utils/useDebounce';
import { UpcomingReminders } from '../reminders/UpcomingReminders';
import { CarCard } from './CarCard';

export function CarsPage() {
  const [q, setQ] = useState('');
  const [fuelType, setFuelType] = useState<FuelType | ''>('');
  const [favoriteOnly, setFavoriteOnly] = useState(false);
  const search = useDebounce(q);

  const filtered = Boolean(search || fuelType || favoriteOnly);
  const {
    data: cars,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useGetCarsQuery({
    q: search,
    fuelType,
    favorite: favoriteOnly ? true : undefined,
  });
  // Сводка — по всем автомобилям, без учёта фильтров
  const { data: allCars } = useGetCarsQuery();

  const totalCost = allCars?.reduce((s, c) => s + c.totalCost, 0) ?? 0;
  const totalKm = allCars?.reduce((s, c) => s + c.mileage, 0) ?? 0;

  return (
    <>
      <PageHeader
        title="Мои автомобили"
        subtitle="Пробег, расходы и история обслуживания"
        actions={
          <Link to="/cars/new" className="btn btn--primary">
            <Icon name="plus" size={16} /> Добавить автомобиль
          </Link>
        }
      />

      <section className="tiles">
        <div className="tile">
          <div className="tile__label">Автомобилей</div>
          <div className="tile__value">{allCars?.length ?? '—'}</div>
        </div>
        <div className="tile">
          <div className="tile__label">Всего потрачено</div>
          <div className="tile__value">{formatMoney(totalCost)}</div>
        </div>
        <div className="tile">
          <div className="tile__label">Суммарный пробег</div>
          <div className="tile__value">{formatKm(totalKm)}</div>
        </div>
      </section>

      <div className="two-col">
        <section>
          <div className="toolbar">
            <div className="search">
              <Icon name="search" size={16} />
              <input
                type="search"
                placeholder="Поиск по марке, модели или номеру"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                aria-label="Поиск автомобилей"
              />
            </div>
            <select
              value={fuelType}
              onChange={(e) => setFuelType(e.target.value as FuelType | '')}
              aria-label="Тип топлива"
            >
              <option value="">Любое топливо</option>
              {FUEL_OPTIONS.map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
            <label className="checkbox">
              <input type="checkbox" checked={favoriteOnly} onChange={(e) => setFavoriteOnly(e.target.checked)} />
              Только избранные
            </label>
            {isFetching && !isLoading && <Loader inline text="" />}
          </div>

          {isLoading ? (
            <Loader text="Загружаем автомобили…" />
          ) : error ? (
            <ErrorMessage error={error} onRetry={refetch} />
          ) : !cars?.length ? (
            filtered ? (
              <EmptyState title="Ничего не найдено">Попробуйте изменить условия поиска.</EmptyState>
            ) : (
              <EmptyState title="Пока нет ни одного автомобиля">
                <Link to="/cars/new" className="btn btn--primary">
                  Добавить первый автомобиль
                </Link>
              </EmptyState>
            )
          ) : (
            <div className="cards">
              {cars.map((car) => (
                <CarCard key={car.id} car={car} />
              ))}
            </div>
          )}
        </section>

        <aside className="panel">
          <h2 className="panel__title">
            <Icon name="bell" /> Ближайшие работы
          </h2>
          <UpcomingReminders />
        </aside>
      </div>
    </>
  );
}
