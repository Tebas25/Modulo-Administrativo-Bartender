import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../src/api/axios.instance';
import { ToastProvider } from '../../src/components/Toast.provider';
import { DRINKS_ERROR_MESSAGES } from '../../src/constants/endpoints.constants';
import DrinksPage from '../../src/pages/DrinksPage';
import type { GetDrinkCatalogDto } from '../../src/types/drinks.dto';
import {
  ALL_ITEMS_URL,
  CATALOG_ITEMS,
  COBOTS,
  COBOTS_URL,
  NEW_DRINK_PAYLOAD,
  countCalls,
  fillDrinkForm,
  httpError,
  mockGet,
  networkError,
  ok,
} from '../helpers/catalog';

const ONLY_MOJITO: GetDrinkCatalogDto = {
  items: [CATALOG_ITEMS.items[0]],
  total: 1,
};

const renderPage = () =>
  render(
    <ToastProvider>
      <DrinksPage />
    </ToastProvider>,
  );

const getToasts = () => screen.getByRole('region', { name: 'Notificaciones' });

describe('DrinksPage', () => {
  it('al entrar carga el catálogo y lo muestra en la tabla', async () => {
    mockGet({
      [COBOTS_URL]: () => COBOTS,
      [ALL_ITEMS_URL]: () => CATALOG_ITEMS,
    });
    renderPage();

    const table = await screen.findByRole('table', {
      name: 'Catálogo de bebidas',
    });
    expect(within(table).getByText('Mojito Clásico')).toBeInTheDocument();
    expect(within(table).getByText('Ron con Cola')).toBeInTheDocument();
    expect(
      await screen.findByRole('button', { name: 'Crear nueva bebida' }),
    ).toBeEnabled();
  });

  it('si falla el catálogo, avisa con un toast y muestra la tabla vacía', async () => {
    mockGet({
      [COBOTS_URL]: () => COBOTS,
      [ALL_ITEMS_URL]: () => {
        throw networkError();
      },
    });
    renderPage();

    await waitFor(() =>
      expect(getToasts()).toHaveTextContent(DRINKS_ERROR_MESSAGES.unavailable),
    );
    expect(
      screen.getByText('Todavía no hay bebidas en el catálogo.'),
    ).toBeInTheDocument();
  });

  it('al crear una bebida cierra el modal y recarga la tabla con la bebida nueva', async () => {
    const user = userEvent.setup();
    let catalog = ONLY_MOJITO;
    const get = mockGet({
      [COBOTS_URL]: () => COBOTS,
      [ALL_ITEMS_URL]: () => catalog,
    });
    const post = vi.spyOn(apiClient, 'post').mockImplementation(async () => {
      catalog = CATALOG_ITEMS;
      return ok({ mensaje: 'Item creado correctamente' });
    });
    renderPage();

    const createBtn = await screen.findByRole('button', {
      name: 'Crear nueva bebida',
    });
    await waitFor(() => expect(createBtn).toBeEnabled());
    await user.click(createBtn);
    const dialog = screen.getByRole('dialog', { name: 'Crear nueva bebida' });
    await fillDrinkForm(user, dialog);
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    await waitFor(() =>
      expect(post).toHaveBeenCalledWith('/catalog/add-item', NEW_DRINK_PAYLOAD),
    );
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    );
    expect(
      await screen.findByText('Ron con Cola', { selector: 'td' }),
    ).toBeInTheDocument();
    expect(countCalls(get, ALL_ITEMS_URL)).toBe(2);
  });

  describe('eliminar una bebida', () => {
    const openConfirmation = async (
      user: ReturnType<typeof userEvent.setup>,
    ) => {
      await user.click(
        await screen.findByRole('button', { name: 'Eliminar Ron con Cola' }),
      );
      return screen.getByRole('dialog', { name: 'Eliminar bebida' });
    };

    it('el basurero pide confirmación y "Cancelar" no elimina nada', async () => {
      const user = userEvent.setup();
      mockGet({
        [COBOTS_URL]: () => COBOTS,
        [ALL_ITEMS_URL]: () => CATALOG_ITEMS,
      });
      const del = vi.spyOn(apiClient, 'delete');
      renderPage();

      const dialog = await openConfirmation(user);
      expect(dialog).toHaveTextContent('Ron con Cola');
      await user.click(
        within(dialog).getByRole('button', { name: 'Cancelar' }),
      );

      await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
      );
      expect(del).not.toHaveBeenCalled();
      expect(screen.getByText('Ron con Cola')).toBeInTheDocument();
    });

    it('al confirmar elimina, avisa del éxito, cierra el modal y recarga la tabla', async () => {
      const user = userEvent.setup();
      let catalog = CATALOG_ITEMS;
      const get = mockGet({
        [COBOTS_URL]: () => COBOTS,
        [ALL_ITEMS_URL]: () => catalog,
      });
      const del = vi.spyOn(apiClient, 'delete').mockImplementation(async () => {
        catalog = ONLY_MOJITO;
        return ok({});
      });
      renderPage();

      const dialog = await openConfirmation(user);
      await user.click(
        within(dialog).getByRole('button', { name: 'Eliminar' }),
      );

      await waitFor(() =>
        expect(del).toHaveBeenCalledWith('/catalog/delete-item/2'),
      );
      await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
      );
      await waitFor(() =>
        expect(
          screen.queryByText('Ron con Cola', { selector: 'td' }),
        ).not.toBeInTheDocument(),
      );
      expect(getToasts()).toHaveTextContent('Bebida eliminada');
      expect(countCalls(get, ALL_ITEMS_URL)).toBe(2);
    });

    it('si el backend responde 404 con warning, muestra su mensaje y sincroniza la tabla', async () => {
      const user = userEvent.setup();
      let catalog = CATALOG_ITEMS;
      mockGet({
        [COBOTS_URL]: () => COBOTS,
        [ALL_ITEMS_URL]: () => catalog,
      });
      vi.spyOn(apiClient, 'delete').mockImplementation(async () => {
        catalog = ONLY_MOJITO; // otra persona ya la había borrado
        throw httpError(404, {
          detail: {
            status: 'warning',
            message: 'La bebida no existe en el catálogo',
          },
        });
      });
      renderPage();

      const dialog = await openConfirmation(user);
      await user.click(
        within(dialog).getByRole('button', { name: 'Eliminar' }),
      );

      await waitFor(() =>
        expect(getToasts()).toHaveTextContent(
          'La bebida no existe en el catálogo',
        ),
      );
      expect(getToasts()).toHaveTextContent('Atención');
      await waitFor(() =>
        expect(
          screen.queryByText('Ron con Cola', { selector: 'td' }),
        ).not.toBeInTheDocument(),
      );
      await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
      );
    });
  });
});
