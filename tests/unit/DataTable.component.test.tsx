import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  DataTable,
  type Column,
} from '../../src/components/DataTable.component';

interface Row {
  id: string;
  name: string;
  qty: number;
}

const ROWS: Row[] = [
  { id: 'a', name: 'Mojito', qty: 2 },
  { id: 'b', name: 'Daiquiri', qty: 5 },
];

const COLUMNS: Column<Row>[] = [
  { header: 'Nombre', cell: (row) => row.name },
  { header: 'Cantidad', cell: (row) => row.qty, align: 'right' },
];

const renderTable = (
  props: Partial<Parameters<typeof DataTable<Row>>[0]> = {},
) =>
  render(
    <DataTable
      caption="Tabla de prueba"
      columns={COLUMNS}
      rows={ROWS}
      getRowKey={(row) => row.id}
      {...props}
    />,
  );

describe('DataTable', () => {
  it('expone la tabla con su caption como nombre accesible', () => {
    renderTable();

    expect(
      screen.getByRole('table', { name: 'Tabla de prueba' }),
    ).toBeInTheDocument();
  });

  it('muestra una cabecera por columna', () => {
    renderTable();

    expect(
      screen.getAllByRole('columnheader').map((header) => header.textContent),
    ).toEqual(['Nombre', 'Cantidad']);
  });

  it('dibuja una fila por elemento usando el render de cada columna', () => {
    renderTable();

    const rows = screen.getAllByRole('row').slice(1); // la primera es la cabecera
    expect(rows).toHaveLength(2);
    expect(within(rows[0]).getByText('Mojito')).toBeInTheDocument();
    expect(within(rows[0]).getByText('2')).toBeInTheDocument();
    expect(within(rows[1]).getByText('Daiquiri')).toBeInTheDocument();
    expect(within(rows[1]).getByText('5')).toBeInTheDocument();
  });

  it('permite que la celda devuelva elementos de React', () => {
    renderTable({
      columns: [
        {
          header: 'Nombre',
          cell: (row) => <strong data-testid="nombre">{row.name}</strong>,
        },
      ],
    });

    expect(screen.getAllByTestId('nombre')).toHaveLength(2);
  });

  it('alinea a la izquierda por defecto y respeta align', () => {
    renderTable();

    expect(screen.getByRole('columnheader', { name: 'Nombre' })).toHaveClass(
      'text-left',
    );
    expect(screen.getByRole('columnheader', { name: 'Cantidad' })).toHaveClass(
      'text-right',
    );
    expect(screen.getByRole('cell', { name: '2' })).toHaveClass('text-right');
  });

  it('aplica la alineación centrada', () => {
    renderTable({
      columns: [{ header: 'Nombre', cell: (row) => row.name, align: 'center' }],
    });

    expect(screen.getByRole('columnheader', { name: 'Nombre' })).toHaveClass(
      'text-center',
    );
  });

  it('sin filas muestra el mensaje por defecto ocupando todas las columnas', () => {
    renderTable({ rows: [] });

    const cell = screen.getByRole('cell', {
      name: 'No hay datos para mostrar.',
    });
    expect(cell).toHaveAttribute('colspan', '2');
  });

  it('sin filas muestra el emptyMessage recibido', () => {
    renderTable({ rows: [], emptyMessage: 'Nada por aquí' });

    expect(screen.getByText('Nada por aquí')).toBeInTheDocument();
    expect(
      screen.queryByText('No hay datos para mostrar.'),
    ).not.toBeInTheDocument();
  });
});
