import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { ACCESS_TOKEN_KEY } from '../../src/constants/endpoints.constants';
import { AuthProvider } from '../../src/providers/AuthProvider';
import AppRoutes from '../../src/routes/AppRoutes';
import { validToken } from '../helpers/jwt';

vi.mock('../../src/pages/MenuPage', () => ({
  default: () => <p>Pantalla de menú</p>,
}));

vi.mock('../../src/pages/DrinksPage', () => ({
  default: () => <p>Pantalla de bebidas</p>,
}));

vi.mock('../../src/pages/EventsPage', () => ({
  default: () => <p>Pantalla de eventos</p>,
}));

vi.mock('../../src/pages/TransactionsPage', () => ({
  default: () => <p>Pantalla de transacciones</p>,
}));

const renderAt = (path: string) =>
  render(
    <AuthProvider>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AuthProvider>,
  );

const loginTitle = () => screen.queryByText('Panel de administrador');
const menuScreen = () => screen.queryByText('Pantalla de menú');
const drinksScreen = () => screen.queryByText('Pantalla de bebidas');
const eventsScreen = () => screen.queryByText('Pantalla de eventos');
const transactionsScreen = () =>
  screen.queryByText('Pantalla de transacciones');

describe('AppRoutes sin sesión', () => {
  it.each([
    '/',
    '/login',
    '/menu',
    '/drinks',
    '/logs',
    '/transactions',
    '/ruta-inexistente',
  ])('%s termina en el login', (path) => {
    renderAt(path);

    expect(loginTitle()).toBeInTheDocument();
    expect(menuScreen()).not.toBeInTheDocument();
    expect(drinksScreen()).not.toBeInTheDocument();
    expect(eventsScreen()).not.toBeInTheDocument();
    expect(transactionsScreen()).not.toBeInTheDocument();
  });
});

describe('AppRoutes con sesión', () => {
  it.each(['/login', '/ruta-inexistente'])('%s termina en el menú', (path) => {
    localStorage.setItem(ACCESS_TOKEN_KEY, validToken());

    renderAt(path);

    expect(menuScreen()).toBeInTheDocument();
    expect(loginTitle()).not.toBeInTheDocument();
  });

  it('/ pasa por el login y termina en el menú', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, validToken());

    renderAt('/');

    expect(menuScreen()).toBeInTheDocument();
  });

  it('/menu muestra la pantalla dentro del layout y su enlace del sidebar queda activo', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, validToken());

    renderAt('/menu');

    expect(menuScreen()).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Configuración de menú' }),
    ).toHaveAttribute('aria-current', 'page');
  });

  it('/logs muestra la pantalla de eventos dentro del layout y su enlace del sidebar queda activo', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, validToken());

    renderAt('/logs');

    expect(eventsScreen()).toBeInTheDocument();
    expect(menuScreen()).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Monitoreo de eventos' }),
    ).toHaveAttribute('aria-current', 'page');
    expect(
      screen.getByRole('link', { name: 'Configuración de menú' }),
    ).not.toHaveAttribute('aria-current');
  });

  it('/drinks muestra la pantalla de bebidas dentro del layout y su enlace del sidebar queda activo', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, validToken());

    renderAt('/drinks');

    expect(drinksScreen()).toBeInTheDocument();
    expect(menuScreen()).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Configuración de bebidas' }),
    ).toHaveAttribute('aria-current', 'page');
    expect(
      screen.getByRole('link', { name: 'Configuración de menú' }),
    ).not.toHaveAttribute('aria-current');
  });

  it('/transactions muestra la pantalla de transacciones dentro del layout y su enlace del sidebar queda activo', () => {
    localStorage.setItem(ACCESS_TOKEN_KEY, validToken());

    renderAt('/transactions');

    expect(transactionsScreen()).toBeInTheDocument();
    expect(menuScreen()).not.toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Monitoreo de transacciones' }),
    ).toHaveAttribute('aria-current', 'page');
    expect(
      screen.getByRole('link', { name: 'Configuración de menú' }),
    ).not.toHaveAttribute('aria-current');
  });
});
