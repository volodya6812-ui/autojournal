/** Цветная метка категории расходов. */
export function CategoryBadge({ name, color }: { name: string; color: string }) {
  return (
    <span className="badge" style={{ backgroundColor: `${color}1a`, color, borderColor: `${color}55` }}>
      <span className="badge__dot" style={{ backgroundColor: color }} />
      {name}
    </span>
  );
}
