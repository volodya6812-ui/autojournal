import type { ReactNode } from 'react';

/** Оформление страниц входа и регистрации. */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="auth">
      <div className="auth__promo">
        <div className="auth__logo">
          <img src="/favicon.svg" alt="" width={40} height={40} />
          <span>АвтоЖурнал</span>
        </div>
        <h2>Вся история вашего автомобиля в одном месте</h2>
        <ul>
          <li>Журнал ТО, ремонтов и заправок</li>
          <li>Напоминания о плановых работах по дате и пробегу</li>
          <li>Статистика расходов по категориям и месяцам</li>
        </ul>
      </div>
      <div className="auth__panel">
        <div className="auth__card">
          <h1>{title}</h1>
          <p className="muted">{subtitle}</p>
          {children}
        </div>
      </div>
    </div>
  );
}
