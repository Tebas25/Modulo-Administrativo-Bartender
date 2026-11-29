import { createRef } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FloatingInput } from '../../src/components/FloatingLabel.component';

describe('FloatingInput', () => {
  it('asocia la etiqueta con el campo', () => {
    render(<FloatingInput label="Correo" />);

    expect(screen.getByLabelText('Correo')).toBeInTheDocument();
  });

  it('usa el id recibido o genera uno propio', () => {
    const { rerender } = render(<FloatingInput label="Correo" id="mi-id" />);
    expect(screen.getByLabelText('Correo')).toHaveAttribute('id', 'mi-id');

    rerender(<FloatingInput label="Correo" />);

    expect(screen.getByLabelText('Correo').id).not.toBe('');
  });

  it('reenvía las props nativas y la ref al input', async () => {
    const onChange = vi.fn();
    const ref = createRef<HTMLInputElement>();
    render(
      <FloatingInput
        ref={ref}
        label="Correo"
        type="email"
        onChange={onChange}
      />,
    );

    await userEvent.type(screen.getByLabelText('Correo'), 'a');

    expect(ref.current).toBeInstanceOf(HTMLInputElement);
    expect(screen.getByLabelText('Correo')).toHaveAttribute('type', 'email');
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('sin texto de ayuda no declara aria-describedby', () => {
    render(<FloatingInput label="Correo" />);

    expect(screen.getByLabelText('Correo')).not.toHaveAttribute(
      'aria-describedby',
    );
  });

  it('con texto de ayuda lo muestra y lo enlaza con aria-describedby', () => {
    render(<FloatingInput label="Correo" helperText="Use su correo UDLA" />);

    const input = screen.getByLabelText('Correo');
    const helper = screen.getByText('Use su correo UDLA');
    expect(input).toHaveAttribute('aria-describedby', helper.id);
  });

  it('solo marca aria-invalid cuando el estado es error', () => {
    const { rerender } = render(<FloatingInput label="Correo" />);
    expect(screen.getByLabelText('Correo')).toHaveAttribute(
      'aria-invalid',
      'false',
    );

    rerender(<FloatingInput label="Correo" status="success" />);
    expect(screen.getByLabelText('Correo')).toHaveAttribute(
      'aria-invalid',
      'false',
    );

    rerender(<FloatingInput label="Correo" status="error" />);
    expect(screen.getByLabelText('Correo')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
  });

  it('cambia el color del borde según el estado', () => {
    const { rerender } = render(<FloatingInput label="Correo" />);
    expect(screen.getByLabelText('Correo')).toHaveClass('border-steel-400/50');

    rerender(<FloatingInput label="Correo" status="success" />);
    expect(screen.getByLabelText('Correo')).toHaveClass('border-emerald-400');

    rerender(<FloatingInput label="Correo" status="error" />);
    expect(screen.getByLabelText('Correo')).toHaveClass('border-red-400');
  });

  it('el tono claro usa texto negro y colores propios del estado', () => {
    const { rerender } = render(<FloatingInput label="Correo" tone="light" />);
    expect(screen.getByLabelText('Correo')).toHaveClass('text-black');
    expect(screen.getByLabelText('Correo')).toHaveClass('border-slate-300');

    rerender(<FloatingInput label="Correo" tone="light" status="success" />);
    expect(screen.getByLabelText('Correo')).toHaveClass('border-emerald-600');

    rerender(<FloatingInput label="Correo" tone="light" status="error" />);
    expect(screen.getByLabelText('Correo')).toHaveClass('border-red-600');
  });

  it('el tono oscuro (por defecto) usa texto claro', () => {
    render(<FloatingInput label="Correo" />);

    expect(screen.getByLabelText('Correo')).toHaveClass('text-slate-100');
  });

  it('agrega la clase externa al input', () => {
    render(<FloatingInput label="Correo" className="mi-clase" />);

    expect(screen.getByLabelText('Correo')).toHaveClass('mi-clase');
  });
});
