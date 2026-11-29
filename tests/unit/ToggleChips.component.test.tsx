import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ToggleChips } from '../../src/components/ToggleChips.component';

const OPTIONS = [
  { value: 'a', label: 'Opción A' },
  { value: 'b', label: 'Opción B' },
  { value: 'c', label: 'Opción C' },
];

const renderChips = (selected: string[] = []) => {
  const onChange = vi.fn();
  render(
    <ToggleChips
      label="Tipo de evento"
      options={OPTIONS}
      selected={selected}
      onChange={onChange}
    />,
  );
  return onChange;
};

describe('ToggleChips', () => {
  it('agrupa los chips bajo la etiqueta recibida', () => {
    renderChips();

    expect(
      screen.getByRole('group', { name: 'Tipo de evento' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(3);
  });

  it('marca con aria-pressed solo los chips seleccionados', () => {
    renderChips(['b']);

    expect(screen.getByRole('button', { name: 'Opción A' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    expect(screen.getByRole('button', { name: 'Opción B' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('al pulsar un chip sin seleccionar lo agrega al final de la selección', async () => {
    const onChange = renderChips(['a']);

    await userEvent.click(screen.getByRole('button', { name: 'Opción C' }));

    expect(onChange).toHaveBeenCalledWith(['a', 'c']);
  });

  it('al pulsar un chip seleccionado lo quita y conserva los demás', async () => {
    const onChange = renderChips(['a', 'b', 'c']);

    await userEvent.click(screen.getByRole('button', { name: 'Opción B' }));

    expect(onChange).toHaveBeenCalledWith(['a', 'c']);
  });

  it('sus botones son type="button" (no envían formularios)', () => {
    renderChips();

    for (const button of screen.getAllByRole('button')) {
      expect(button).toHaveAttribute('type', 'button');
    }
  });
});
