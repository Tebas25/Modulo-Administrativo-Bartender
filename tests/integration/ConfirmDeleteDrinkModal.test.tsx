import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDeleteDrinkModal } from '../../src/pages/ConfirmDeleteDrinkModal';
import { CATALOG_ITEMS } from '../helpers/catalog';

const DRINK = CATALOG_ITEMS.items[1];

function renderModal(isDeleting = false) {
  const onConfirm = vi.fn();
  const onClose = vi.fn();
  render(
    <ConfirmDeleteDrinkModal
      drink={DRINK}
      isDeleting={isDeleting}
      onConfirm={onConfirm}
      onClose={onClose}
    />,
  );
  return { onConfirm, onClose };
}

describe('ConfirmDeleteDrinkModal', () => {
  it('pregunta por la bebida concreta y avisa de que no se puede deshacer', () => {
    renderModal();

    const dialog = screen.getByRole('dialog', { name: 'Eliminar bebida' });
    expect(dialog).toHaveTextContent('Ron con Cola');
    expect(dialog).toHaveTextContent('Esta acción no se puede deshacer.');
  });

  it('"Eliminar" confirma y no cierra por su cuenta', async () => {
    const user = userEvent.setup();
    const { onConfirm, onClose } = renderModal();

    await user.click(screen.getByRole('button', { name: 'Eliminar' }));

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('"Cancelar" cierra sin confirmar', async () => {
    const user = userEvent.setup();
    const { onConfirm, onClose } = renderModal();

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('mientras elimina muestra el progreso y bloquea ambos botones', () => {
    renderModal(true);

    expect(
      screen.getByRole('button', { name: 'Eliminando...' }),
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    expect(
      screen.queryByRole('button', { name: 'Eliminar' }),
    ).not.toBeInTheDocument();
  });
});
