/** Статистика расходов: итоги, расходы по месяцам и по категориям с фильтром по автомобилю и году. */
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useGetCarsQuery } from '../../api/carsApi';
import { useGetStatsQuery } from '../../api/statsApi';
import { EmptyState } from '../../components/EmptyState';
import { ErrorMessage } from '../../components/ErrorMessage';
import { Loader } from '../../components/Loader';
import { PageHeader } from '../../components/PageHeader';
import { formatDate, formatMoney, formatMonth } from '../../utils/format';
import { CategoryBreakdown } from './CategoryBreakdown';

export function StatsPage() {
  const [carId, setCarId] = useState('');
  const [year, setYear] = useState('');
  const { data: cars } = useGetCarsQuery();
  const { data, isLoading, isFetching, error, refetch } = useGetStatsQuery({
    carId: carId ? Number(carId) : undefined,
    year: year ? Number(year) : undefined,
  });

  const thisYear = new Date().getFullYear();
  const years = Array.from({ length: 6 }, (_, i) => thisYear - i);
  const monthly = data?.byMonth.map((m) => ({ ...m, label: formatMonth(m.month) })) ?? [];

  return (
    <>
      <PageHeader title="Статистика расходов" subtitle="Сколько и на что тратится содержание автомобиля" />
      <div className="toolbar">
        <select value={carId} onChange={(e) => setCarId(e.target.value)} aria-label="Автомобиль">
          <option value="">Все автомобили</option>
          {cars?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.brand} {c.model}
            </option>
          ))}
        </select>
        <select value={year} onChange={(e) => setYear(e.target.value)} aria-label="Год">
          <option value="">За всё время</option>
          {years.map((y) => (
            <option key={y} value={y}>
              {y} год
            </option>
          ))}
        </select>
        {isFetching && !isLoading && <Loader inline text="" />}
      </div>

      {isLoading ? (
        <Loader text="Считаем статистику…" />
      ) : error ? (
        <ErrorMessage error={error} onRetry={refetch} />
      ) : !data || data.recordsCount === 0 ? (
        <EmptyState title="Нет данных за выбранный период">
          Добавьте записи в журнал, чтобы увидеть статистику.
        </EmptyState>
      ) : (
        <>
          <section className="tiles">
            <div className="tile">
              <div className="tile__label">Всего потрачено</div>
              <div className="tile__value">{formatMoney(data.totalCost)}</div>
            </div>
            <div className="tile">
              <div className="tile__label">Записей</div>
              <div className="tile__value">{data.recordsCount}</div>
            </div>
            <div className="tile">
              <div className="tile__label">В среднем за месяц</div>
              <div className="tile__value">{formatMoney(data.avgPerMonth)}</div>
            </div>
            <div className="tile">
              <div className="tile__label">Период</div>
              <div className="tile__value tile__value--small">
                {formatDate(data.firstDate)} — {formatDate(data.lastDate)}
              </div>
            </div>
          </section>
          <div className="two-col two-col--even">
            <section className="card">
              <h2 className="section-title">Расходы по месяцам</h2>
              <div style={{ height: 300 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthly} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                    <YAxis
                      tick={{ fontSize: 12 }}
                      tickFormatter={(v) => `${Math.round(Number(v) / 1000)}к`}
                      width={40}
                    />
                    <Tooltip formatter={(v) => [formatMoney(Number(v)), 'Расходы']} />
                    <Bar dataKey="total" fill="#2563eb" radius={[6, 6, 0, 0]} isAnimationActive={false} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
            <section className="card">
              <h2 className="section-title">По категориям</h2>
              <CategoryBreakdown data={data.byCategory} />
            </section>
          </div>
        </>
      )}
    </>
  );
}
