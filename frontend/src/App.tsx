/**
 * Маршруты приложения (React Router).
 * Публичные: /login, /register. Остальные доступны только с JWT-токеном (RequireAuth).
 */
import { Route, Routes } from 'react-router';
import { Layout } from './components/Layout';
import { NotFoundPage } from './components/NotFoundPage';
import { Notifications } from './components/Notifications';
import { LoginPage } from './features/auth/LoginPage';
import { RegisterPage } from './features/auth/RegisterPage';
import { GuestOnly, RequireAuth } from './features/auth/RequireAuth';
import { CarDetailsPage } from './features/cars/CarDetailsPage';
import { CarFormPage } from './features/cars/CarFormPage';
import { CarsPage } from './features/cars/CarsPage';
import { CategoriesPage } from './features/categories/CategoriesPage';
import { ProfilePage } from './features/profile/ProfilePage';
import { RecordFormPage } from './features/records/RecordFormPage';
import { RecordsPage } from './features/records/RecordsPage';
import { StatsPage } from './features/stats/StatsPage';

export function App() {
  return (
    <>
      <Routes>
        <Route element={<GuestOnly />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
        <Route element={<RequireAuth />}>
          <Route element={<Layout />}>
            <Route index element={<CarsPage />} />
            <Route path="cars/new" element={<CarFormPage />} />
            <Route path="cars/:id" element={<CarDetailsPage />} />
            <Route path="cars/:id/edit" element={<CarFormPage />} />
            <Route path="records" element={<RecordsPage />} />
            <Route path="records/new" element={<RecordFormPage />} />
            <Route path="records/:id/edit" element={<RecordFormPage />} />
            <Route path="categories" element={<CategoriesPage />} />
            <Route path="stats" element={<StatsPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
      <Notifications />
    </>
  );
}
