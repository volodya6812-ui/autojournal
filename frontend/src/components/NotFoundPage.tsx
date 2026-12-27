import { Link } from 'react-router';

/** Страница для несуществующих адресов. */
export function NotFoundPage() {
  return (
    <div className="empty empty--page">
      <div className="empty__title">Страница не найдена</div>
      <Link to="/" className="btn btn--primary">
        На главную
      </Link>
    </div>
  );
}
