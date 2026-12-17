import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { DrinksRankingChart } from '../../src/components/charts/DrinksRankingChart.component';
import type { DrinkSalesDto } from '../../src/types/transactions.dto';

const DATA: DrinkSalesDto[] = [
  { bebida: 'Mojito', pedidos: 3, ingresos: 30 },
  { bebida: 'Ron con Cola', pedidos: 9, ingresos: 18 },
  { bebida: 'Whisky', pedidos: 5, ingresos: 50 },
];

// Nombres de bebida en el orden en que aparecen en la tabla.
const tableOrder = () =>
  within(screen.getByRole('table'))
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent);

describe('DrinksRankingChart', () => {
  it('vacío: muestra el mensaje en lugar del gráfico', () => {
    render(<DrinksRankingChart data={[]} />);

    expect(
      screen.getByText('No hay transacciones en este periodo.'),
    ).toBeInTheDocument();
  });

  it('por defecto ordena por pedidos', async () => {
    const user = userEvent.setup();
    render(<DrinksRankingChart data={DATA} />);

    expect(screen.getByRole('button', { name: 'Pedidos' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(screen.getByRole('button', { name: 'Ver tabla' }));

    expect(tableOrder()).toEqual(['Ron con Cola', 'Whisky', 'Mojito']);
  });

  it('al elegir "Ingresos" reordena por ingresos', async () => {
    const user = userEvent.setup();
    render(<DrinksRankingChart data={DATA} />);

    await user.click(screen.getByRole('button', { name: 'Ingresos' }));
    await user.click(screen.getByRole('button', { name: 'Ver tabla' }));

    expect(screen.getByRole('button', { name: 'Ingresos' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(tableOrder()).toEqual(['Whisky', 'Mojito', 'Ron con Cola']);
  });

  it('con más de 8 bebidas aclara que el gráfico muestra solo las primeras y la tabla todas', async () => {
    const many = Array.from({ length: 10 }, (_, index) => ({
      bebida: `Bebida ${index}`,
      pedidos: 10 - index,
      ingresos: index,
    }));
    const user = userEvent.setup();
    render(<DrinksRankingChart data={many} />);

    expect(
      screen.getByText('Las 8 primeras de 10; en la tabla están todas'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ver tabla' }));
    expect(tableOrder()).toHaveLength(10);
  });
});
