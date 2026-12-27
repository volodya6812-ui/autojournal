import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Icon } from './Icon';

/** Заголовок страницы с необязательной ссылкой «назад» и кнопками действий. */
export function PageHeader({
  title,
  subtitle,
  backTo,
  actions,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  backTo?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div>
        {backTo && (
          <Link to={backTo} className="page-header__back">
            <Icon name="back" size={16} /> Назад
          </Link>
        )}
        <h1 className="page-header__title">{title}</h1>
        {subtitle && <div className="page-header__subtitle">{subtitle}</div>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </header>
  );
}
