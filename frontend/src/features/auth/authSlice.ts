/**
 * Состояние аутентификации: JWT-токен и данные текущего пользователя.
 * Токен дублируется в localStorage, чтобы вход сохранялся после перезагрузки страницы.
 */
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AuthResponse, User } from '../../api/types';

export const TOKEN_KEY = 'autojournal_token';
const USER_KEY = 'autojournal_user';

export interface AuthState {
  token: string | null;
  user: User | null;
  /** Причина последнего выхода — чтобы показать сообщение на странице входа */
  logoutReason: 'expired' | null;
}

function readUser(): User | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

const initialState: AuthState = {
  token: localStorage.getItem(TOKEN_KEY),
  user: readUser(),
  logoutReason: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    /** Успешный вход или регистрация */
    loggedIn(state, action: PayloadAction<AuthResponse>) {
      state.token = action.payload.token;
      state.user = action.payload.user;
      state.logoutReason = null;
      localStorage.setItem(TOKEN_KEY, action.payload.token);
      localStorage.setItem(USER_KEY, JSON.stringify(action.payload.user));
    },
    /** Обновлённые данные профиля */
    userUpdated(state, action: PayloadAction<User>) {
      state.user = action.payload;
      localStorage.setItem(USER_KEY, JSON.stringify(action.payload));
    },
    /** Выход: вручную или потому что сервер ответил 401 */
    loggedOut(state, action: PayloadAction<{ reason?: 'expired' } | undefined>) {
      state.token = null;
      state.user = null;
      state.logoutReason = action.payload?.reason ?? null;
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    },
  },
});

export const { loggedIn, loggedOut, userUpdated } = authSlice.actions;
export default authSlice.reducer;
