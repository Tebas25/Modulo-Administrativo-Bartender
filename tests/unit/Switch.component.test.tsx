import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Switch } from '../../src/components/Switch.component';

describe('Switch', () => {
  it('es un switch con el nombre accesible recibido', () => {
    render(<Switch checked={false} onChange={() => {}} label="Modo noche" />);

    expect(screen.getByRole('switch', { name: 'Modo noche' })).toBeVisible();
  });

  it.each([true, false])('refleja checked=%s en aria-checked', (checked) => {
    render(<Switch checked={checked} onChange={() => {}} label="Modo" />);

    expect(screen.getByRole('switch')).toHaveAttribute(
      'aria-checked',
      String(checked),
    );
  });

  it('al pulsarlo apagado pide encenderlo', async () => {
    const onChange = vi.fn();
    render(<Switch checked={false} onChange={onChange} label="Modo" />);

    await userEvent.click(screen.getByRole('switch'));

    expect(onChange).toHaveBeenCalledWith(true);
  });

  it('al pulsarlo encendido pide apagarlo', async () => {
    const onChange = vi.fn();
    render(<Switch checked onChange={onChange} label="Modo" />);

    await userEvent.click(screen.getByRole('switch'));

    expect(onChange).toHaveBeenCalledWith(false);
  });

  it('deshabilitado no responde a los clics', async () => {
    const onChange = vi.fn();
    render(
      <Switch checked={false} disabled onChange={onChange} label="Modo" />,
    );

    await userEvent.click(screen.getByRole('switch'));

    expect(screen.getByRole('switch')).toBeDisabled();
    expect(onChange).not.toHaveBeenCalled();
  });
});
