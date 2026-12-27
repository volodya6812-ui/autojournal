import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { renderWithProviders } from '../../test/renderWithProviders';
import { LoginPage } from './LoginPage';
import { RequireAuth } from './RequireAuth';

describe('LoginPage', () => {
  it('показывает ошибки валидации и не отправляет пустую форму', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    renderWithProviders(<LoginPage />, { route: '/login' });
    await userEvent.click(screen.getByRole('button', { name: 'Войти' }));
    expect(screen.getByText('Введите email')).toBeInTheDocument();
    expect(screen.getByText('Введите пароль')).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });

  it('сообщает о некорректном email', async () => {
    renderWithProviders(<LoginPage />, { route: '/login' });
    await userEvent.type(screen.getByLabelText(/Email/), 'not-email');
    await userEvent.type(screen.getByLabelText(/Пароль/), 'secret1');
    await userEvent.click(screen.getByRole('button', { name: 'Войти' }));
    expect(screen.getByText('Некорректный адрес электронной почты')).toBeInTheDocument();
  });
});

describe('RequireAuth', () => {
  const routes = (
    <Routes>
      <Route path="/login" element={<div>Страница входа</div>} />
      <Route element={<RequireAuth />}>
        <Route path="/records" element={<div>Журнал</div>} />
      </Route>
    </Routes>
  );

  it('без токена перенаправляет на вход', () => {
    renderWithProviders(routes, {
      route: '/records',
      preloadedState: { auth: { token: null, user: null, logoutReason: null } },
    });
    expect(screen.getByText('Страница входа')).toBeInTheDocument();
  });

  it('с токеном показывает защищённую страницу', () => {
    renderWithProviders(routes, {
      route: '/records',
      preloadedState: {
        auth: { token: 'jwt', user: { id: 1, email: 'a@b.ru', name: 'A', createdAt: '' }, logoutReason: null },
      },
    });
    expect(screen.getByText('Журнал')).toBeInTheDocument();
  });
});
