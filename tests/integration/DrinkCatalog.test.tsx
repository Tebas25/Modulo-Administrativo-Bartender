import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import DrinksCatalogTable from '../../src/pages/DrinkCatalogTable';
import type { GetItemDetailDto } from '../../src/types/drinks.dto';
import { CATALOG_ITEMS } from '../helpers/catalog';

function renderTable(
  props: Partial<{
    drinks: GetItemDetailDto[];
    isLoading: boolean;
    deletingId: number | null;
  }> = {},
) {
  const onDelete = vi.fn();
  render(
    <DrinksCatalogTable
      drinks={CATALOG_ITEMS.items}
      isLoading={false}
      deletingId={null}
      onDelete={onDelete}
      {...props}
    />,
  );
  return { onDelete };
}

describe('DrinksCatalogTable', () => {
  it('muestra código Modbus, bebida e ingredientes de cada fila', () => {
    renderTable();

    const table = screen.getByRole('table', { name: 'Catálogo de bebidas' });
    for (const header of [
      'Código Modbus',
      'Bebida',
      'Ingredientes',
      'Acciones',
    ]) {
      expect(
        within(table).getByRole('columnheader', { name: header }),
      ).toBeInTheDocument();
    }
    expect(within(table).getByText('Mojito Clásico')).toBeInTheDocument();
    expect(
      within(table).getByText('Ron, menta, lima, soda'),
    ).toBeInTheDocument();
    expect(within(table).getByText('Ron con Cola')).toBeInTheDocument();
    expect(within(table).getByText('7')).toBeInTheDocument();
  });

  it('sin bebidas muestra el mensaje de catálogo vacío', () => {
    renderTable({ drinks: [] });

    expect(
      screen.getByText('Todavía no hay bebidas en el catálogo.'),
    ).toBeInTheDocument();
  });

  it('mientras carga no muestra la tabla', () => {
    renderTable({ isLoading: true });

    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('el basurero de una fila pide eliminar esa bebida', async () => {
    const user = userEvent.setup();
    const { onDelete } = renderTable();

    await user.click(
      screen.getByRole('button', { name: 'Eliminar Ron con Cola' }),
    );

    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledWith(2);
  });

  it('deshabilita solo el basurero de la bebida que se está eliminando', () => {
    renderTable({ deletingId: 2 });

    expect(
      screen.getByRole('button', { name: 'Eliminar Ron con Cola' }),
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Eliminar Mojito Clásico' }),
    ).toBeEnabled();
  });
});
