/**
 * Журнал обслуживания: все записи пользователя с поиском, фильтрами
 * (автомобиль, категория, период), сортировкой и постраничным выводом.
 * Значения фильтров хранятся в Redux (recordsFilterSlice).
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useGetCarsQuery } from '../../api/carsApi';
import { useGetCategoriesQuery } from '../../api/categoriesApi';
import { useGetRecordsQuery } from '../../api/recordsApi';
import type { RecordsSort } from '../../api/types';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { EmptyState } from '../../components/EmptyState';
import { ErrorMessage } from '../../components/ErrorMessage';
import { Icon } from '../../components/Icon';
import { Loader } from '../../components/Loader';
import { PageHeader } from '../../components/PageHeader';
import { SORT_LABELS } from '../../utils/constants';
import { formatMoney, plural } from '../../utils/format';
import { useDebounce } from '../../utils/useDebounce';
import { filterChanged, filtersReset, initialRecordsFilter, pageChanged } from './recordsFilterSlice';
import { RecordsTable } from './RecordsTable';

const PAGE_SIZE = 10;

export function RecordsPage() {
  const filter = useAppSelector((s) => s.recordsFilter);
  const dispatch = useAppDispatch();

  // Текст поиска сначала хранится локально и попадает в Redux с задержкой
  const [q, setQ] = useState(filter.q);
  const debouncedQ = useDebounce(q);
  useEffect(() => {
    if (debouncedQ !== filter.q) dispatch(filterChanged({ q: debouncedQ }));
  }, [debouncedQ, filter.q, dispatch]);

  const { data: cars } = useGetCarsQuery();
  const { data: categories } = useGetCategoriesQuery();
  const { data, isLoading, isFetching, error, refetch } = useGetRecordsQuery({
    q: filter.q,
    carId: filter.carId ? Number(filter.carId) : undefined,
    categoryId: filter.categoryId ? Number(filter.categoryId) : undefined,
    dateFrom: filter.dateFrom,
    dateTo: filter.dateTo,
    sort: filter.sort,
    page: filter.page,
    limit: PAGE_SIZE,
  });

  const isFiltered = JSON.stringify({ ...filter, page: 1 }) !== JSON.stringify(initialRecordsFilter);
  const periodError =
    filter.dateFrom && filter.dateTo && filter.dateFrom > filter.dateTo ? 'Дата «с» позже даты «по»' : '';

  const reset = () => {
    setQ('');
    dispatch(filtersReset());
  };

  return (
    <>
      <PageHeader
        title="Журнал обслуживания"
        subtitle="ТО, ремонты, заправки и другие расходы по всем автомобилям"
        actions={
          <Link to="/records/new" className="btn btn--primary">
            <Icon name="plus" size={16} /> Новая запись
          </Link>
        }
      />

      <section className="card filters">
        <div className="search filters__search">
          <Icon name="search" size={16} />
          <input
            type="search"
            placeholder="Поиск по названию, описанию, сервису"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Поиск записей"
          />
        </div>
        <select
          value={filter.carId}
          onChange={(e) => dispatch(filterChanged({ carId: e.target.value }))}
          aria-label="Автомобиль"
        >
          <option value="">Все автомобили</option>
          {cars?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.brand} {c.model}
            </option>
          ))}
        </select>
        <select
          value={filter.categoryId}
          onChange={(e) => dispatch(filterChanged({ categoryId: e.target.value }))}
          aria-label="Категория"
        >
          <option value="">Все категории</option>
          {categories?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <label className="filters__date">
          с
          <input
            type="date"
            value={filter.dateFrom}
            onChange={(e) => dispatch(filterChanged({ dateFrom: e.target.value }))}
          />
        </label>
        <label className="filters__date">
          по
          <input
            type="date"
            value={filter.dateTo}
            onChange={(e) => dispatch(filterChanged({ dateTo: e.target.value }))}
          />
        </label>
        <select
          value={filter.sort}
          onChange={(e) => dispatch(filterChanged({ sort: e.target.value as RecordsSort }))}
          aria-label="Сортировка"
        >
          {Object.entries(SORT_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        {isFiltered && (
          <button type="button" className="btn btn--small btn--ghost" onClick={reset}>
            Сбросить
          </button>
        )}
      </section>

      {periodError ? (
        <ErrorMessage message={periodError} />
      ) : isLoading ? (
        <Loader text="Загружаем журнал…" />
      ) : error ? (
        <ErrorMessage error={error} onRetry={refetch} />
      ) : !data?.items.length ? (
        isFiltered ? (
          <EmptyState title="Ничего не найдено">Измените условия поиска или сбросьте фильтры.</EmptyState>
        ) : (
          <EmptyState title="В журнале пока нет записей">
            <Link to="/records/new" className="btn btn--primary">
              Добавить запись
            </Link>
          </EmptyState>
        )
      ) : (
        <section className={`card ${isFetching ? 'is-fetching' : ''}`}>
          <div className="summary-line">
            Найдено {data.total} {plural(data.total, ['запись', 'записи', 'записей'])} на сумму{' '}
            <strong>{formatMoney(data.totalCost)}</strong>
            {isFetching && <Loader inline text="" />}
          </div>
          <RecordsTable items={data.items} />
          {data.pages > 1 && (
            <nav className="pagination" aria-label="Страницы">
              <button
                type="button"
                className="btn btn--small btn--ghost"
                disabled={data.page <= 1}
                onClick={() => dispatch(pageChanged(data.page - 1))}
              >
                ← Назад
              </button>
              <span>
                Страница {data.page} из {data.pages}
              </span>
              <button
                type="button"
                className="btn btn--small btn--ghost"
                disabled={data.page >= data.pages}
                onClick={() => dispatch(pageChanged(data.page + 1))}
              >
                Вперёд →
              </button>
            </nav>
          )}
        </section>
      )}
    </>
  );
}
