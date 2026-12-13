import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../../src/components/Toast.provider';
import {
  API_BASE_URL,
  COBOT_ERROR_MESSAGES,
} from '../../src/constants/endpoints.constants';
import type { DrinksDto } from '../../src/types/drinks.dto';
import {
  ALL_ITEMS_URL,
  CATALOG_ITEMS,
  COBOTS,
  COBOTS_URL,
  MENU_JAKA,
  MENU_NORTE,
  countCalls,
  deferred,
  drinksUrl,
  mockGet,
  networkError,
  ok,
} from '../helpers/catalog';
import MenuPage from '../../src/pages/MenuPage';
import { apiClient } from '../../src/api/axios.instance';

const renderPage = () =>
  render(
    <ToastProvider>
      <MenuPage />
    </ToastProvider>,
  );

// El selector de la página es el único botón con aria-expanded="false" mientras no hay modal.
const getCobotTrigger = () => screen.getByRole('button', { expanded: false });

async function chooseCobot(user: UserEvent, name: string) {
  await waitFor(() => expect(getCobotTrigger()).toBeEnabled());
  await user.click(getCobotTrigger());
  await user.click(screen.getByRole('option', { name }));
}

mockGet({
  [COBOTS_URL]: () => COBOTS,
  [ALL_ITEMS_URL]: () => ({
    items: [{ id_item: 1, nombre_item: 'Mojito Clásico' }],
  }),
});

describe('MenuPage', () => {
  it('al entrar pide elegir un cobot y no muestra ninguna tabla', async () => {
    mockGet({ [COBOTS_URL]: () => COBOTS });
    renderPage();

    expect(
      screen.getByText('Elija un cobot para ver y configurar su menú.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(getCobotTrigger()).toBeEnabled());
    expect(
      screen.getByRole('button', { name: 'Añadir bebida al menú' }),
    ).toBeEnabled();
    expect(
      screen.queryByRole('button', { name: 'Crear nueva bebida' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('al elegir un cobot carga su tabla, y al cambiar de cobot la reemplaza', async () => {
    const user = userEvent.setup();
    mockGet({
      [COBOTS_URL]: () => COBOTS,
      [drinksUrl('CBT000T')]: () => MENU_JAKA,
      [drinksUrl('CBT001')]: () => MENU_NORTE,
    });
    renderPage();

    await chooseCobot(user, 'Cobot JAKA');
    const table = await screen.findByRole('table', {
      name: 'Bebidas del menú',
    });
    expect(within(table).getByText('Mojito Clásico')).toBeInTheDocument();

    await chooseCobot(user, 'Cobot Norte');
    expect(await screen.findByText('Whisky')).toBeInTheDocument();
    expect(screen.queryByText('Mojito Clásico')).not.toBeInTheDocument();
  });

  it('si falla la lista de cobots, muestra el error y no deja añadir bebidas', async () => {
    mockGet({
      [COBOTS_URL]: () => {
        throw networkError();
      },
    });
    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      COBOT_ERROR_MESSAGES.unavailable,
    );
    expect(
      screen.getByRole('button', { name: 'Añadir bebida al menú' }),
    ).toBeDisabled();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('al hacer clic en "Añadir bebida al menú" abre el modal correspondiente y permite cerrarlo', async () => {
    const user = userEvent.setup();
    mockGet({
      [COBOTS_URL]: () => COBOTS,
      [`${API_BASE_URL}/catalog/all-items`]: () => ({
        items: [{ id_item: 1, nombre_item: 'Mojito Clásico' }],
      }),
    });
    renderPage();

    const addBtn = await screen.findByRole('button', {
      name: 'Añadir bebida al menú',
    });
    await waitFor(() => expect(addBtn).toBeEnabled());
    await user.click(addBtn);

    const dialog = screen.getByRole('dialog', {
      name: 'Agregar bebidas al menú',
    });
    expect(dialog).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
  });

  it('si la respuesta de un cobot anterior llega tarde, no pisa la tabla del cobot elegido', async () => {
    const user = userEvent.setup();
    const slowJaka = deferred<DrinksDto>();
    mockGet({
      [COBOTS_URL]: () => COBOTS,
      [drinksUrl('CBT000T')]: () => slowJaka.promise,
      [drinksUrl('CBT001')]: () => MENU_NORTE,
    });
    renderPage();

    await chooseCobot(user, 'Cobot JAKA');
    await chooseCobot(user, 'Cobot Norte');
    expect(await screen.findByText('Whisky')).toBeInTheDocument();

    await act(async () => {
      slowJaka.resolve(MENU_JAKA);
    });

    expect(screen.getByText('Whisky')).toBeInTheDocument();
    expect(screen.queryByText('Mojito Clásico')).not.toBeInTheDocument();
  });

  it('al añadir una bebida al menú cierra el modal y recarga la tabla del cobot', async () => {
    const user = userEvent.setup();
    const get = mockGet({
      [COBOTS_URL]: () => COBOTS,
      [drinksUrl('CBT000T')]: () => MENU_JAKA,
      [ALL_ITEMS_URL]: () => CATALOG_ITEMS,
    });
    const post = vi
      .spyOn(apiClient, 'post')
      .mockResolvedValue(ok({ mensaje: 'Agregado correctamente' }));
    renderPage();
    await chooseCobot(user, 'Cobot JAKA');
    await screen.findByRole('table', { name: 'Bebidas del menú' });

    await user.click(
      screen.getByRole('button', { name: 'Añadir bebida al menú' }),
    );
    const dialog = screen.getByRole('dialog', {
      name: 'Agregar bebidas al menú',
    });
    await user.click(within(dialog).getByRole('button', { name: /^Cobot/i }));
    await user.click(
      within(dialog).getByRole('option', { name: 'Cobot JAKA' }),
    );
    await user.click(within(dialog).getByRole('button', { name: /^Bebida/i }));
    await user.click(
      await within(dialog).findByRole('option', { name: 'Mojito Clásico' }),
    );
    await user.type(within(dialog).getByLabelText('Precio'), '5.50');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    await waitFor(() => expect(countCalls(get, drinksUrl('CBT000T'))).toBe(2));
    expect(
      await screen.findByRole('table', { name: 'Bebidas del menú' }),
    ).toBeInTheDocument();
  });
});
