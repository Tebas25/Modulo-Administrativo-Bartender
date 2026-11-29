import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  ToastCard,
  type ToastVariant,
} from '../../src/components/ToastCards.component';

describe('ToastCard', () => {
  it('muestra el título y el cuerpo', () => {
    render(<ToastCard title="Guardado" body="La bebida se creó" />);

    expect(screen.getByText('Guardado')).toBeInTheDocument();
    expect(screen.getByText('La bebida se creó')).toBeInTheDocument();
  });

  it('el cuerpo es opcional', () => {
    render(<ToastCard title="Guardado" />);

    expect(screen.getByRole('status')).toHaveTextContent(/^Guardado$/);
  });

  it('por defecto es informativo y se anuncia como status', () => {
    render(<ToastCard title="Aviso" />);

    expect(screen.getByRole('status')).toHaveClass('border-l-blue-500');
  });

  it.each([
    ['success', 'status', 'border-l-emerald-500'],
    ['info', 'status', 'border-l-blue-500'],
    ['warning', 'status', 'border-l-amber-500'],
    ['error', 'alert', 'border-l-red-500'],
  ] as [ToastVariant, string, string][])(
    'la variante %s usa role=%s y el borde %s',
    (variant, role, borderClass) => {
      render(<ToastCard variant={variant} title="Mensaje" />);

      expect(screen.getByRole(role)).toHaveClass(borderClass);
    },
  );

  it('el ícono es decorativo', () => {
    const { container } = render(<ToastCard title="Aviso" />);

    expect(container.querySelector('svg')).toHaveAttribute(
      'aria-hidden',
      'true',
    );
  });

  it('sin onDismiss no muestra el botón de cerrar', () => {
    render(<ToastCard title="Aviso" />);

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('con onDismiss muestra el botón y lo ejecuta al pulsarlo', async () => {
    const onDismiss = vi.fn();
    render(<ToastCard title="Aviso" onDismiss={onDismiss} />);

    await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }));

    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('agrega la clase externa', () => {
    render(<ToastCard title="Aviso" className="mi-clase" />);

    expect(screen.getByRole('status')).toHaveClass('mi-clase');
  });
});
