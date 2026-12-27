/**
 * Защита маршрутов: без JWT-токена пользователь перенаправляется на страницу входа,
 * а после входа возвращается на страницу, которую пытался открыть.
 */
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAppSelector } from '../../app/hooks';

export function RequireAuth() {
  const token = useAppSelector((s) => s.auth.token);
  const location = useLocation();
  if (!token) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }
  return <Outlet />;
}

/** Обратная защита: залогиненного пользователя со страниц входа/регистрации отправляем на главную. */
export function GuestOnly() {
  const token = useAppSelector((s) => s.auth.token);
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';
  return token ? <Navigate to={from} replace /> : <Outlet />;
}
