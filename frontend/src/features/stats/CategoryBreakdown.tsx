/** Круговая диаграмма и легенда расходов по категориям. */
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { Stats } from '../../api/types';
import { formatMoney } from '../../utils/format';

export function CategoryBreakdown({ data, height = 220 }: { data: Stats['byCategory']; height?: number }) {
  const total = data.reduce((s, c) => s + c.total, 0);
  if (!data.length) return <p className="muted">Расходов пока нет.</p>;
  return (
    <div className="breakdown">
      <div style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="total"
              nameKey="name"
              innerRadius="55%"
              outerRadius="90%"
              paddingAngle={2}
              isAnimationActive={false}
            >
              {data.map((c) => (
                <Cell key={c.categoryId} fill={c.color} />
              ))}
            </Pie>
            <Tooltip formatter={(v) => formatMoney(Number(v))} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="legend">
        {data.map((c) => (
          <li key={c.categoryId}>
            <span className="legend__dot" style={{ backgroundColor: c.color }} />
            <span className="legend__name">{c.name}</span>
            <span className="legend__value">{formatMoney(c.total)}</span>
            <span className="legend__pct">{total ? Math.round((c.total / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
