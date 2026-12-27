/** Госномер в стиле номерного знака. */
export function PlateNumber({ value }: { value: string | null }) {
  if (!value) return <span className="plate plate--empty">без номера</span>;
  const match = value.replace(/\s/g, '').match(/^(.+?)(\d{2,3})$/);
  return (
    <span className="plate">
      <span className="plate__main">{match ? match[1] : value}</span>
      {match && <span className="plate__region">{match[2]}</span>}
    </span>
  );
}
