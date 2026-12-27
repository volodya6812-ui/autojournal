/** Страница регистрации. После успешной регистрации пользователь сразу входит в систему. */
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useRegisterMutation } from '../../api/authApi';
import { getErrorMessage, getFieldErrors } from '../../api/errors';
import { useAppDispatch } from '../../app/hooks';
import { ErrorMessage } from '../../components/ErrorMessage';
import { Field } from '../../components/Field';
import { email, hasErrors, lengthBetween, password, type FormErrors } from '../../utils/validation';
import { AuthLayout } from './AuthLayout';
import { loggedIn } from './authSlice';

interface RegisterForm {
  name: string;
  email: string;
  password: string;
  confirm: string;
}

export function validateRegister(values: RegisterForm): FormErrors<RegisterForm> {
  return {
    name: lengthBetween(values.name, 2, 100, 'имя'),
    email: email(values.email),
    password: password(values.password),
    confirm: values.confirm !== values.password ? 'Пароли не совпадают' : '',
  };
}

export function RegisterPage() {
  const [values, setValues] = useState<RegisterForm>({ name: '', email: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<FormErrors<RegisterForm>>({});
  const [register, { isLoading, error }] = useRegisterMutation();
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const change = (field: keyof RegisterForm) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    setErrors((er) => ({ ...er, [field]: '' }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found = validateRegister(values);
    setErrors(found);
    if (hasErrors(found)) return;
    try {
      const result = await register({
        name: values.name.trim(),
        email: values.email.trim(),
        password: values.password,
      }).unwrap();
      dispatch(loggedIn(result));
      navigate('/', { replace: true });
    } catch (err) {
      setErrors((prev) => ({ ...prev, ...getFieldErrors(err as never) }));
    }
  };

  return (
    <AuthLayout title="Регистрация" subtitle="Создайте аккаунт — это займёт меньше минуты">
      <ErrorMessage message={error ? getErrorMessage(error) : ''} />
      <form onSubmit={submit} noValidate className="form">
        <Field label="Имя" htmlFor="name" error={errors.name} required>
          <input id="name" autoComplete="name" value={values.name} onChange={change('name')} placeholder="Иван" />
        </Field>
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
        <Field
          label="Пароль"
          htmlFor="password"
          error={errors.password}
          hint="Не короче 6 символов, буквы и цифры"
          required
        >
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            value={values.password}
            onChange={change('password')}
          />
        </Field>
        <Field label="Повторите пароль" htmlFor="confirm" error={errors.confirm} required>
          <input
            id="confirm"
            type="password"
            autoComplete="new-password"
            value={values.confirm}
            onChange={change('confirm')}
          />
        </Field>
        <button type="submit" className="btn btn--primary btn--block" disabled={isLoading}>
          {isLoading ? 'Создаём аккаунт…' : 'Зарегистрироваться'}
        </button>
      </form>
      <p className="auth__switch">
        Уже есть аккаунт? <Link to="/login">Войти</Link>
      </p>
    </AuthLayout>
  );
}
