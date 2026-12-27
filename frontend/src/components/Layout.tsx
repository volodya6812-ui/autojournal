/**
 * Общий макет защищённых страниц: боковое меню, шапка с пользователем и область контента.
 */
import { NavLink, Outlet, useNavigate } from 'react-router';
import { baseApi } from '../api/baseApi';
import { useAppDispatch, useAppSelector } from '../app/hooks';
import { loggedOut } from '../features/auth/authSlice';
import { Icon } from './Icon';

const NAV = [
  { to: '/', label: 'Автомобили', icon: 'car', end: true },
  { to: '/records', label: 'Журнал', icon: 'journal' },
  { to: '/stats', label: 'Статистика', icon: 'chart' },
  { to: '/categories', label: 'Категории', icon: 'tag' },
  { to: '/profile', label: 'Профиль', icon: 'user' },
];

export function Layout() {
  const user = useAppSelector((s) => s.auth.user);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const logout = () => {
    dispatch(loggedOut());
    dispatch(baseApi.util.resetApiState()); // очищаем кеш данных предыдущего пользователя
    navigate('/login');
  };

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="sidebar__logo">
          <img src="/favicon.svg" alt="" width={32} height={32} />
          <span>АвтоЖурнал</span>
        </div>
        <nav className="sidebar__nav">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar__user">
          <div className="sidebar__avatar">{user?.name?.charAt(0).toUpperCase() ?? '?'}</div>
          <div className="sidebar__who">
            <div className="sidebar__name">{user?.name}</div>
            <div className="sidebar__email">{user?.email}</div>
          </div>
          <button type="button" className="icon-btn" onClick={logout} title="Выйти" aria-label="Выйти">
            <Icon name="logout" />
          </button>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
