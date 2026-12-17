import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatCard } from '../../src/components/Statcard.component';

describe('StatCard', () => {
  it('muestra la etiqueta y el valor', () => {
    render(<StatCard label="Ingresos totales" value="$120.00" />);

    expect(screen.getByText('Ingresos totales')).toBeInTheDocument();
    expect(screen.getByText('$120.00')).toBeInTheDocument();
  });

  it('muestra la pista cuando se entrega', () => {
    render(
      <StatCard label="Bebida más vendida" value="Mojito" hint="11 pedidos" />,
    );

    expect(screen.getByText('11 pedidos')).toBeInTheDocument();
  });

  it('sin delta no muestra ninguna comparación', () => {
    render(<StatCard label="Bebida" value="Mojito" />);

    expect(screen.queryByText(/vs periodo anterior/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Sin datos/)).not.toBeInTheDocument();
  });

  it('con delta null avisa que no hay datos del periodo anterior', () => {
    render(<StatCard label="Pedidos" value="10" delta={null} />);

    expect(
      screen.getByText('Sin datos del periodo anterior'),
    ).toBeInTheDocument();
  });

  it('un aumento se muestra con signo + y su porcentaje', () => {
    render(<StatCard label="Pedidos" value="10" delta={20} />);

    expect(screen.getByText(/\+/)).toHaveTextContent('+20 %');
    expect(screen.getByText('vs periodo anterior')).toBeInTheDocument();
  });

  it('una disminución se muestra con signo − y su porcentaje', () => {
    render(<StatCard label="Pedidos" value="10" delta={-12.34} />);

    expect(screen.getByText(/−/)).toHaveTextContent('−12,3 %');
  });

  it('un cambio que redondea a cero se muestra sin signo', () => {
    render(<StatCard label="Pedidos" value="10" delta={0.04} />);

    expect(screen.getByText(/0 %/)).not.toHaveTextContent(/[+−]/);
  });
});
