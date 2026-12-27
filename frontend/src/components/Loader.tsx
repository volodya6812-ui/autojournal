/** Индикатор загрузки, который показывается, пока ожидается ответ сервера. */
export function Loader({ text = 'Загрузка…', inline = false }: { text?: string; inline?: boolean }) {
  return (
    <div className={inline ? 'loader loader--inline' : 'loader'} role="status" aria-live="polite">
      <span className="loader__spinner" aria-hidden="true" />
      <span>{text}</span>
    </div>
  );
}
