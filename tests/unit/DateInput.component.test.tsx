import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DateInput } from '../../src/components/DateInput.component';

describe('DateInput', () => {
  it('asocia la etiqueta con el campo de fecha', () => {
    render(<DateInput label="Desde" value="" onChange={() => {}} />);

    const input = screen.getByLabelText('Desde');
    expect(input).toHaveAttribute('type', 'date');
  });

  it('muestra el valor recibido', () => {
    render(<DateInput label="Desde" value="2026-03-01" onChange={() => {}} />);

    expect(screen.getByLabelText('Desde')).toHaveValue('2026-03-01');
  });

  it('avisa con el nuevo valor (texto) al cambiar la fecha', () => {
    const onChange = vi.fn();
    render(<DateInput label="Desde" value="" onChange={onChange} />);

    fireEvent.change(screen.getByLabelText('Desde'), {
      target: { value: '2026-03-10' },
    });

    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith('2026-03-10');
  });

  it('pasa min y max al campo', () => {
    render(
      <DateInput
        label="Hasta"
        value=""
        min="2026-03-01"
        max="2026-03-31"
        onChange={() => {}}
      />,
    );

    const input = screen.getByLabelText('Hasta');
    expect(input).toHaveAttribute('min', '2026-03-01');
    expect(input).toHaveAttribute('max', '2026-03-31');
  });

  it('puede deshabilitarse y está habilitado por defecto', () => {
    const { rerender } = render(
      <DateInput label="Desde" value="" onChange={() => {}} />,
    );
    expect(screen.getByLabelText('Desde')).toBeEnabled();

    rerender(<DateInput label="Desde" value="" disabled onChange={() => {}} />);

    expect(screen.getByLabelText('Desde')).toBeDisabled();
  });

  it('usa w-full por defecto y acepta una clase propia en el contenedor', () => {
    const { container, rerender } = render(
      <DateInput label="Desde" value="" onChange={() => {}} />,
    );
    expect(container.firstElementChild).toHaveClass('w-full');

    rerender(
      <DateInput
        label="Desde"
        value=""
        className="mi-clase"
        onChange={() => {}}
      />,
    );

    expect(container.firstElementChild).toHaveClass('mi-clase');
    expect(container.firstElementChild).not.toHaveClass('w-full');
  });
});
