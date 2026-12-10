import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../src/api/axios.instance';
import { ToastProvider } from '../../src/components/Toast.provider';
import { DRINKS_ERROR_MESSAGES } from '../../src/constants/endpoints.constants';
import DrinkMenu from '../../src/pages/DrinkMenu';
import {
  COBOT_ID,
  MENU_JAKA,
  deferred,
  drinksUrl,
  mockGet,
  networkError,
  ok,
} from '../helpers/catalog';

const renderMenu = (cobotId = COBOT_ID) =>
  render(
    <ToastProvider>
      <DrinkMenu cobotId={cobotId} />
    </ToastProvider>,
  );

const getToggle = (drinkName: string) =>
  screen.findByRole('switch', { name: `Disponibilidad de ${drinkName}` });

const getEditButton = (drinkName: string) =>
  screen.findByRole('button', { name: `Editar precio de ${drinkName}` });

const getPriceInput = (drinkName: string) =>
  screen.getByRole('textbox', { name: `Nuevo precio de ${drinkName}` });

const getSaveButton = (drinkName: string) =>
  screen.getByRole('button', { name: `Guardar precio de ${drinkName}` });

// Abre el editor de precio de una bebida y devuelve su campo de texto.
async function openPriceEditor(user: UserEvent, drinkName: string) {
  await user.click(await getEditButton(drinkName));
  return getPriceInput(drinkName);
}

// Reemplaza el contenido del campo de precio por el valor indicado.
async function typePrice(user: UserEvent, input: HTMLElement, value: string) {
  await user.clear(input);
  await user.type(input, value);
}

describe('DrinkMenu', () => {
  it('muestra "cargando" y luego la tabla con el precio y la disponibilidad de cada bebida', async () => {
    mockGet({ [drinksUrl(COBOT_ID)]: () => MENU_JAKA });
    renderMenu();
    expect(screen.getByRole('status')).toBeInTheDocument();

    const table = await screen.findByRole('table', {
      name: 'Bebidas del menú',
    });

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(within(table).getByText('$5.50')).toBeInTheDocument();
    expect(within(table).getByText('$3.50')).toBeInTheDocument();
    expect(within(table).getByText('1')).toBeInTheDocument();
    expect(await getToggle('Mojito Clásico')).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(await getToggle('Cerveza Artesanal')).toHaveAttribute(
      'aria-checked',
      'false',
    );
  });

  it('el toggle espera al servidor: se bloquea mientras responde y luego cambia', async () => {
    const user = userEvent.setup();
    mockGet({ [drinksUrl(COBOT_ID)]: () => MENU_JAKA });
    const response = deferred<void>();
    const patch = vi.spyOn(apiClient, 'patch').mockImplementation(async () => {
      await response.promise;
      return ok({ status: 'success' });
    });
    renderMenu();
    const toggle = await getToggle('Mojito Clásico');

    await user.click(toggle);

    expect(patch).toHaveBeenCalledWith('/catalog/update-state', {
      item_state: false,
      item_name: 'Mojito Clásico',
      id_cobot: COBOT_ID,
    });
    expect(toggle).toBeDisabled();
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(await getEditButton('Mojito Clásico')).toBeDisabled();

    response.resolve();

    await waitFor(() =>
      expect(toggle).toHaveAttribute('aria-checked', 'false'),
    );
    expect(toggle).toBeEnabled();
    expect(await getEditButton('Mojito Clásico')).toBeEnabled();
  });

  it('si el toggle falla, avisa, conserva el estado anterior y desbloquea el switch', async () => {
    const user = userEvent.setup();
    mockGet({ [drinksUrl(COBOT_ID)]: () => MENU_JAKA });
    vi.spyOn(apiClient, 'patch').mockRejectedValue(networkError());
    renderMenu();
    const toggle = await getToggle('Mojito Clásico');

    await user.click(toggle);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      DRINKS_ERROR_MESSAGES.updateStateFailed,
    );
    expect(toggle).toHaveAttribute('aria-checked', 'true');
    expect(toggle).toBeEnabled();
  });

  it('si falla la carga inicial, muestra el error y no dibuja la tabla', async () => {
    mockGet({
      [drinksUrl(COBOT_ID)]: () => {
        throw networkError();
      },
    });
    renderMenu();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      DRINKS_ERROR_MESSAGES.unavailable,
    );
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  describe('edición de precio', () => {
    it('al pulsar el lápiz abre el campo con el precio actual', async () => {
      const user = userEvent.setup();
      mockGet({ [drinksUrl(COBOT_ID)]: () => MENU_JAKA });
      renderMenu();

      const input = await openPriceEditor(user, 'Mojito Clásico');

      expect(input).toHaveValue('5.50');
      expect(input).toHaveFocus();
      expect(
        screen.queryByRole('textbox', {
          name: 'Nuevo precio de Cerveza Artesanal',
        }),
      ).not.toBeInTheDocument();
    });

    it('guarda el precio nuevo: espera al servidor, bloquea los controles y luego actualiza la tabla', async () => {
      const user = userEvent.setup();
      mockGet({ [drinksUrl(COBOT_ID)]: () => MENU_JAKA });
      const response = deferred<void>();
      const patch = vi
        .spyOn(apiClient, 'patch')
        .mockImplementation(async () => {
          await response.promise;
          return ok({ status: 'success' });
        });
      renderMenu();
      const input = await openPriceEditor(user, 'Mojito Clásico');
      await typePrice(user, input, '7,5');

      await user.click(getSaveButton('Mojito Clásico'));

      expect(patch).toHaveBeenCalledWith('/catalog/update-price', {
        item_price: 7.5,
        item_name: 'Mojito Clásico',
        id_cobot: COBOT_ID,
      });
      expect(input).toHaveAttribute('readonly');
      expect(getSaveButton('Mojito Clásico')).toBeDisabled();
      expect(await getToggle('Mojito Clásico')).toBeDisabled();

      response.resolve();

      await waitFor(() =>
        expect(screen.queryByRole('textbox')).not.toBeInTheDocument(),
      );
      expect(screen.getByText('$7.50')).toBeInTheDocument();
      expect(screen.queryByText('$5.50')).not.toBeInTheDocument();
      expect(
        await screen.findByText(/El nuevo precio de Mojito Clásico es \$7\.50/),
      ).toBeInTheDocument();
      expect(await getToggle('Mojito Clásico')).toBeEnabled();
    });

    it('Enter guarda el precio igual que el botón', async () => {
      const user = userEvent.setup();
      mockGet({ [drinksUrl(COBOT_ID)]: () => MENU_JAKA });
      const patch = vi
        .spyOn(apiClient, 'patch')
        .mockResolvedValue(ok({ status: 'success' }));
      renderMenu();
      const input = await openPriceEditor(user, 'Cerveza Artesanal');
      await typePrice(user, input, '4');

      await user.keyboard('{Enter}');

      await waitFor(() =>
        expect(patch).toHaveBeenCalledWith('/catalog/update-price', {
          item_price: 4,
          item_name: 'Cerveza Artesanal',
          id_cobot: COBOT_ID,
        }),
      );
      expect(await screen.findByText('$4.00')).toBeInTheDocument();
    });

    it('si el servidor falla, avisa y deja el campo abierto con lo escrito', async () => {
      const user = userEvent.setup();
      mockGet({ [drinksUrl(COBOT_ID)]: () => MENU_JAKA });
      vi.spyOn(apiClient, 'patch').mockRejectedValue(networkError());
      renderMenu();
      const input = await openPriceEditor(user, 'Mojito Clásico');
      await typePrice(user, input, '8');

      await user.click(getSaveButton('Mojito Clásico'));

      expect(await screen.findByRole('alert')).toHaveTextContent(
        DRINKS_ERROR_MESSAGES.updateDrinkFailed,
      );
      expect(getPriceInput('Mojito Clásico')).toHaveValue('8');
      expect(getPriceInput('Mojito Clásico')).not.toHaveAttribute('readonly');
      expect(getSaveButton('Mojito Clásico')).toBeEnabled();
      expect(await getToggle('Mojito Clásico')).toBeEnabled();
    });

    it('con un precio inválido no llama al servidor y explica el motivo', async () => {
      const user = userEvent.setup();
      mockGet({ [drinksUrl(COBOT_ID)]: () => MENU_JAKA });
      const patch = vi.spyOn(apiClient, 'patch');
      renderMenu();
      const input = await openPriceEditor(user, 'Mojito Clásico');
      await typePrice(user, input, 'abc');

      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(getSaveButton('Mojito Clásico')).toBeDisabled();

      await user.keyboard('{Enter}');

      expect(
        await screen.findByText('Usa solo números, por ejemplo 7.50.'),
      ).toBeInTheDocument();
      expect(patch).not.toHaveBeenCalled();
      expect(getPriceInput('Mojito Clásico')).toBeInTheDocument();
    });

    it('si el precio no cambió, cierra el campo sin llamar al servidor', async () => {
      const user = userEvent.setup();
      mockGet({ [drinksUrl(COBOT_ID)]: () => MENU_JAKA });
      const patch = vi.spyOn(apiClient, 'patch');
      renderMenu();
      await openPriceEditor(user, 'Mojito Clásico');

      await user.click(getSaveButton('Mojito Clásico'));

      await waitFor(() =>
        expect(screen.queryByRole('textbox')).not.toBeInTheDocument(),
      );
      expect(patch).not.toHaveBeenCalled();
      expect(screen.getByText('$5.50')).toBeInTheDocument();
    });

    it('Escape cancela la edición y conserva el precio original', async () => {
      const user = userEvent.setup();
      mockGet({ [drinksUrl(COBOT_ID)]: () => MENU_JAKA });
      const patch = vi.spyOn(apiClient, 'patch');
      renderMenu();
      const input = await openPriceEditor(user, 'Mojito Clásico');
      await typePrice(user, input, '9');

      await user.keyboard('{Escape}');

      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
      expect(screen.getByText('$5.50')).toBeInTheDocument();
      expect(patch).not.toHaveBeenCalled();
    });
  });
});
