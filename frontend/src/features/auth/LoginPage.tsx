/** Страница входа: email + пароль, после успешного входа токен сохраняется в Redux и localStorage. */
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useLoginMutation } from '../../api/authApi';
import { getErrorMessage } from '../../api/errors';
import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { ErrorMessage } from '../../components/ErrorMessage';
import { Field } from '../../components/Field';
import { email as checkEmail, hasErrors, required, type FormErrors } from '../../utils/validation';
import { AuthLayout } from './AuthLayout';
import { loggedIn } from './authSlice';

interface LoginForm {
  email: string;
  password: string;
}

export function validateLogin(values: LoginForm): FormErrors<LoginForm> {
  return {
    email: checkEmail(values.email),
    password: required(values.password, 'Введите пароль'),
  };
}

export function LoginPage() {
  const [values, setValues] = useState<LoginForm>({ email: '', password: '' });
  const [errors, setErrors] = useState<FormErrors<LoginForm>>({});
  const [login, { isLoading, error }] = useLoginMutation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const logoutReason = useAppSelector((s) => s.auth.logoutReason);
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const change = (field: keyof LoginForm) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: '' }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found = validateLogin(values);
    setErrors(found);
    if (hasErrors(found)) return;
    try {
      const result = await login({ email: values.email.trim(), password: values.password }).unwrap();
      dispatch(loggedIn(result));
      navigate(from, { replace: true });
    } catch {
      /* ошибка показывается через error из хука */
    }
  };

  return (
    <AuthLayout title="Вход" subtitle="Войдите, чтобы открыть журнал своих автомобилей">
      {logoutReason === 'expired' && !error && (
        <div className="alert alert--warning">Сессия истекла. Войдите снова.</div>
      )}
      <ErrorMessage message={error ? getErrorMessage(error) : ''} />
      <form onSubmit={submit} noValidate className="form">
        <Field label="Email" htmlFor="email" error={errors.email} required>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={values.email}
            onChange={change('email')}
            placeholder="you@example.ru"
          />
        </Field>
        <Field label="Пароль" htmlFor="password" error={errors.password} required>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={values.password}
            onChange={change('password')}
          />
        </Field>
        <button type="submit" className="btn btn--primary btn--block" disabled={isLoading}>
          {isLoading ? 'Входим…' : 'Войти'}
        </button>
      </form>
      <p className="auth__switch">
        Нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
      </p>
      <p className="auth__demo muted">Демо-доступ: demo@autojournal.ru / demo123</p>
    </AuthLayout>
  );
}
