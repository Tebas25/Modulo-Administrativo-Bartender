import { Navigate, Route, Routes } from 'react-router-dom';
import LoginPage from '../pages/LoginPage';
import { ProtectedRoute } from './ProtectedRoute';
import { ROUTES } from '../constants/routes.constants';
import AdminLayout from '../components/layout/AdminLayout';
import DrinksPage from '../pages/DrinksPage';
import EventsPage from '../pages/EventsPage';
import TransactionsPage from '../pages/TransactionsPage';
import MenuPage from '../pages/MenuPage';

export default function AppRoute() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to={ROUTES.login} replace />} />
      <Route path={ROUTES.login} element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AdminLayout />}>
          <Route path={ROUTES.menu} element={<MenuPage />} />
          <Route path={ROUTES.logs} element={<EventsPage />} />
          <Route path={ROUTES.transactions} element={<TransactionsPage />} />
          <Route path={ROUTES.drinks} element={<DrinksPage />} />
        </Route>
        <Route path="*" element={<Navigate to={ROUTES.menu} replace />} />
      </Route>
    </Routes>
  );
}
