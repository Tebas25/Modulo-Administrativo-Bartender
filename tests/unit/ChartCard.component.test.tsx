import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { ChartCard } from '../../src/components/charts/ChartCard.component';

interface Row {
  nombre: string;
  valor: number;
}

const ROWS: Row[] = [
  { nombre: 'Mojito', valor: 3 },
  { nombre: 'Ron con Cola', valor: 5 },
];

const renderCard = (props: { isEmpty?: boolean } = {}) =>
  render(
    <ChartCard<Row>
      title="Ranking"
      description="Descripción del gráfico"
      isEmpty={props.isEmpty ?? false}
      emptyMessage="Sin datos para mostrar."
      columns={[
        { header: 'Nombre', cell: (row) => row.nombre },
        { header: 'Valor', cell: (row) => row.valor, align: 'right' },
      ]}
      rows={ROWS}
      getRowKey={(row) => row.nombre}
      actions={<span>acciones</span>}
    >
      <div>contenido del gráfico</div>
    </ChartCard>,
  );

describe('ChartCard', () => {
  it('muestra título, descripción, acciones y el gráfico', () => {
    renderCard();

    expect(
      screen.getByRole('heading', { name: 'Ranking' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Descripción del gráfico')).toBeInTheDocument();
    expect(screen.getByText('acciones')).toBeInTheDocument();
    expect(screen.getByText('contenido del gráfico')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('"Ver tabla" cambia el gráfico por una tabla accesible con los mismos datos', async () => {
    const user = userEvent.setup();
    renderCard();

    await user.click(screen.getByRole('button', { name: 'Ver tabla' }));

    expect(screen.queryByText('contenido del gráfico')).not.toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Ranking' })).toBeInTheDocument();
    expect(screen.getByText('Ron con Cola')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ver gráfico' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('"Ver gráfico" regresa al gráfico', async () => {
    const user = userEvent.setup();
    renderCard();

    await user.click(screen.getByRole('button', { name: 'Ver tabla' }));
    await user.click(screen.getByRole('button', { name: 'Ver gráfico' }));

    expect(screen.getByText('contenido del gráfico')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('vacío: muestra el mensaje y no ofrece cambiar a tabla', () => {
    renderCard({ isEmpty: true });

    expect(screen.getByText('Sin datos para mostrar.')).toBeInTheDocument();
    expect(screen.queryByText('contenido del gráfico')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Ver tabla' }),
    ).not.toBeInTheDocument();
  });
});
