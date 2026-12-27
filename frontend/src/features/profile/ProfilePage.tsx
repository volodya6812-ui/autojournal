/** Профиль пользователя: изменение имени и email, смена пароля. */
import { useEffect, useState, type FormEvent } from 'react';
import { useChangePasswordMutation, useGetMeQuery, useUpdateProfileMutation } from '../../api/authApi';
import { getErrorMessage, getFieldErrors } from '../../api/errors';
import { useAppDispatch } from '../../app/hooks';
import { ErrorMessage } from '../../components/ErrorMessage';
import { Field } from '../../components/Field';
import { Loader } from '../../components/Loader';
import { PageHeader } from '../../components/PageHeader';
import { formatDate } from '../../utils/format';
import { email, hasErrors, lengthBetween, password, required, type FormErrors } from '../../utils/validation';
import { userUpdated } from '../auth/authSlice';
import { notify } from '../notifications/notificationsSlice';

interface ProfileForm {
  name: string;
  email: string;
}
interface PasswordForm {
  currentPassword: string;
  newPassword: string;
  confirm: string;
}

const EMPTY_PASSWORD: PasswordForm = { currentPassword: '', newPassword: '', confirm: '' };

export function ProfilePage() {
  const { data: me, isLoading, error, refetch } = useGetMeQuery();
  const [updateProfile, profileState] = useUpdateProfileMutation();
  const [changePassword, passwordState] = useChangePasswordMutation();
  const dispatch = useAppDispatch();

  const [profile, setProfile] = useState<ProfileForm>({ name: '', email: '' });
  const [profileErrors, setProfileErrors] = useState<FormErrors<ProfileForm>>({});
  const [pwd, setPwd] = useState<PasswordForm>(EMPTY_PASSWORD);
  const [pwdErrors, setPwdErrors] = useState<FormErrors<PasswordForm>>({});

  useEffect(() => {
    if (me) setProfile({ name: me.name, email: me.email });
  }, [me]);

  const saveProfile = async (e: FormEvent) => {
    e.preventDefault();
    const found = { name: lengthBetween(profile.name, 2, 100, 'имя'), email: email(profile.email) };
    setProfileErrors(found);
    if (hasErrors(found)) return;
    try {
      const user = await updateProfile({ name: profile.name.trim(), email: profile.email.trim() }).unwrap();
      dispatch(userUpdated(user));
      dispatch(notify('Профиль сохранён'));
    } catch (err) {
      setProfileErrors(getFieldErrors(err as never));
    }
  };

  const savePassword = async (e: FormEvent) => {
    e.preventDefault();
    const found: FormErrors<PasswordForm> = {
      currentPassword: required(pwd.currentPassword, 'Введите текущий пароль'),
      newPassword: password(pwd.newPassword),
      confirm: pwd.confirm !== pwd.newPassword ? 'Пароли не совпадают' : '',
    };
    setPwdErrors(found);
    if (hasErrors(found)) return;
    try {
      await changePassword({ currentPassword: pwd.currentPassword, newPassword: pwd.newPassword }).unwrap();
      setPwd(EMPTY_PASSWORD);
      dispatch(notify('Пароль изменён'));
    } catch (err) {
      setPwdErrors(getFieldErrors(err as never));
    }
  };

  if (isLoading) return <Loader />;
  if (error || !me) return <ErrorMessage error={error} onRetry={refetch} />;

  return (
    <>
      <PageHeader title="Профиль" subtitle={`Аккаунт создан ${formatDate(me.createdAt)}`} />
      <div className="two-col two-col--even">
        <form className="card form" onSubmit={saveProfile} noValidate>
          <h2 className="section-title">Личные данные</h2>
          <ErrorMessage message={profileState.error ? getErrorMessage(profileState.error) : ''} />
          <Field label="Имя" htmlFor="p-name" error={profileErrors.name} required>
            <input
              id="p-name"
              value={profile.name}
              onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
            />
          </Field>
          <Field label="Email" htmlFor="p-email" error={profileErrors.email} required>
            <input
              id="p-email"
              type="email"
              value={profile.email}
              onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
            />
          </Field>
          <div className="form__actions">
            <button type="submit" className="btn btn--primary" disabled={profileState.isLoading}>
              {profileState.isLoading ? 'Сохраняем…' : 'Сохранить'}
            </button>
          </div>
        </form>

        <form className="card form" onSubmit={savePassword} noValidate>
          <h2 className="section-title">Смена пароля</h2>
          <ErrorMessage message={passwordState.error ? getErrorMessage(passwordState.error) : ''} />
          <Field label="Текущий пароль" htmlFor="p-current" error={pwdErrors.currentPassword} required>
            <input
              id="p-current"
              type="password"
              autoComplete="current-password"
              value={pwd.currentPassword}
              onChange={(e) => setPwd((p) => ({ ...p, currentPassword: e.target.value }))}
            />
          </Field>
          <Field
            label="Новый пароль"
            htmlFor="p-new"
            error={pwdErrors.newPassword}
            hint="Не короче 6 символов, буквы и цифры"
            required
          >
            <input
              id="p-new"
              type="password"
              autoComplete="new-password"
              value={pwd.newPassword}
              onChange={(e) => setPwd((p) => ({ ...p, newPassword: e.target.value }))}
            />
          </Field>
          <Field label="Повторите новый пароль" htmlFor="p-confirm" error={pwdErrors.confirm} required>
            <input
              id="p-confirm"
              type="password"
              autoComplete="new-password"
              value={pwd.confirm}
              onChange={(e) => setPwd((p) => ({ ...p, confirm: e.target.value }))}
            />
          </Field>
          <div className="form__actions">
            <button type="submit" className="btn btn--primary" disabled={passwordState.isLoading}>
              {passwordState.isLoading ? 'Сохраняем…' : 'Изменить пароль'}
            </button>
          </div>
        </form>
      </div>
    </>
  );
}
