import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EditablePriceCell } from '../../src/components/EditablePriceCell.component';

const DRINK = 'Mojito Clásico';

const renderCell = (
  props: Partial<Parameters<typeof EditablePriceCell>[0]> = {},
) => {
  const handlers = {
    onStartEdit: vi.fn(),
    onChange: vi.fn(),
    onSave: vi.fn(),
    onCancel: vi.fn(),
  };
  render(
    <EditablePriceCell
      drinkName={DRINK}
      price={5.5}
      isEditing={false}
      value="5.50"
      isBusy={false}
      {...handlers}
      {...props}
    />,
  );
  return handlers;
};

const getInput = () =>
  screen.getByRole('textbox', { name: `Nuevo precio de ${DRINK}` });
const getSave = () =>
  screen.getByRole('button', { name: `Guardar precio de ${DRINK}` });
const getCancel = () =>
  screen.getByRole('button', { name: `Cancelar edición de ${DRINK}` });

describe('EditablePriceCell', () => {
  describe('modo lectura', () => {
    it('muestra el precio con dos decimales y un botón para editar', () => {
      renderCell({ price: 5 });

      expect(screen.getByText('$5.00')).toBeInTheDocument();
      expect(
        screen.getByRole('button', { name: `Editar precio de ${DRINK}` }),
      ).toBeEnabled();
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    });

    it('al pulsar el lápiz avisa que se quiere editar', async () => {
      const user = userEvent.setup();
      const { onStartEdit } = renderCell();

      await user.click(
        screen.getByRole('button', { name: `Editar precio de ${DRINK}` }),
      );

      expect(onStartEdit).toHaveBeenCalledTimes(1);
    });

    it('deshabilita el botón de editar mientras la bebida está ocupada', () => {
      renderCell({ isBusy: true });

      expect(
        screen.getByRole('button', { name: `Editar precio de ${DRINK}` }),
      ).toBeDisabled();
    });
  });

  describe('modo edición', () => {
    it('muestra el campo con el valor actual y los botones de guardar y cancelar', () => {
      renderCell({ isEditing: true, value: '6.25' });

      expect(getInput()).toHaveValue('6.25');
      expect(getInput()).toHaveFocus();
      expect(getSave()).toBeEnabled();
      expect(getCancel()).toBeEnabled();
      expect(screen.queryByText('$5.50')).not.toBeInTheDocument();
    });

    it('avisa del texto escrito', () => {
      const { onChange } = renderCell({ isEditing: true });

      fireEvent.change(getInput(), { target: { value: '8' } });

      expect(onChange).toHaveBeenCalledWith('8');
    });

    it('los botones de guardar y cancelar avisan al padre', async () => {
      const user = userEvent.setup();
      const { onSave, onCancel } = renderCell({ isEditing: true });

      await user.click(getSave());
      await user.click(getCancel());

      expect(onSave).toHaveBeenCalledTimes(1);
      expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it('Enter guarda y Escape cancela', () => {
      const { onSave, onCancel } = renderCell({ isEditing: true });

      fireEvent.keyDown(getInput(), { key: 'Enter' });
      expect(onSave).toHaveBeenCalledTimes(1);

      fireEvent.keyDown(getInput(), { key: 'Escape' });
      expect(onCancel).toHaveBeenCalledTimes(1);
    });

    it('otras teclas no guardan ni cancelan', () => {
      const { onSave, onCancel } = renderCell({ isEditing: true });

      fireEvent.keyDown(getInput(), { key: 'a' });

      expect(onSave).not.toHaveBeenCalled();
      expect(onCancel).not.toHaveBeenCalled();
    });
  });

  describe('validación visual', () => {
    it('con un valor válido no marca error y permite guardar', () => {
      renderCell({ isEditing: true, value: '7.50' });

      expect(getInput()).toHaveAttribute('aria-invalid', 'false');
      expect(getInput()).not.toHaveAttribute('title');
      expect(getSave()).toBeEnabled();
    });

    it('con un valor inválido marca error, explica el motivo y bloquea guardar', () => {
      renderCell({ isEditing: true, value: 'abc' });

      expect(getInput()).toHaveAttribute('aria-invalid', 'true');
      expect(getInput()).toHaveAttribute(
        'title',
        'Usa solo números, por ejemplo 7.50.',
      );
      expect(getSave()).toBeDisabled();
    });

    it('con el campo vacío no marca error pero tampoco permite guardar', () => {
      renderCell({ isEditing: true, value: '' });

      expect(getInput()).toHaveAttribute('aria-invalid', 'false');
      expect(getSave()).toBeDisabled();
    });

    it('con un valor inválido, Enter igualmente avisa para que el hook explique el motivo', () => {
      const { onSave } = renderCell({ isEditing: true, value: '-3' });

      fireEvent.keyDown(getInput(), { key: 'Enter' });

      expect(onSave).toHaveBeenCalledTimes(1);
    });
  });

  describe('bebida ocupada (guardando)', () => {
    it('bloquea el campo y los botones, y ignora Enter y Escape', () => {
      const { onSave, onCancel } = renderCell({
        isEditing: true,
        isBusy: true,
      });

      expect(getInput()).toHaveAttribute('readonly');
      expect(getSave()).toBeDisabled();
      expect(getSave()).toHaveAttribute('title', 'Guardando…');
      expect(getCancel()).toBeDisabled();

      fireEvent.keyDown(getInput(), { key: 'Enter' });
      fireEvent.keyDown(getInput(), { key: 'Escape' });

      expect(onSave).not.toHaveBeenCalled();
      expect(onCancel).not.toHaveBeenCalled();
    });
  });
});
