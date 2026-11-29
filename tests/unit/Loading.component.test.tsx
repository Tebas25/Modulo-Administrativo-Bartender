import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Loading, Spinner } from '../../src/components/Loading.component';

describe('Spinner', () => {
  it('es decorativo y usa size-5 por defecto', () => {
    const { container } = render(<Spinner />);

    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveClass('size-5', 'animate-spin');
  });

  it('acepta una clase de tamaño propia', () => {
    const { container } = render(<Spinner className="size-12" />);

    expect(container.querySelector('svg')).toHaveClass('size-12');
  });
});

describe('Loading', () => {
  it('se anuncia como estado de carga', () => {
    render(<Loading />);

    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it.each([
    ['sm', 'size-5'],
    ['md', 'size-8'],
    ['lg', 'size-12'],
  ] as const)('el tamaño %s usa la clase %s', (size, className) => {
    const { container } = render(<Loading size={size} />);

    expect(container.querySelector('svg')).toHaveClass(className);
  });

  it('por defecto es inline y sin centrar', () => {
    render(<Loading />);

    expect(screen.getByRole('status')).toHaveClass('inline-flex');
    expect(screen.getByRole('status')).not.toHaveClass('justify-center');
  });

  it('centered lo centra con espacio vertical', () => {
    render(<Loading centered />);

    expect(screen.getByRole('status')).toHaveClass(
      'flex',
      'justify-center',
      'py-16',
    );
  });

  it('acepta una clase externa', () => {
    render(<Loading className="mi-clase" />);

    expect(screen.getByRole('status')).toHaveClass('mi-clase');
  });

  it('hideLabel deja la etiqueta solo para lectores de pantalla', () => {
    render(<Loading hideLabel />);

    expect(screen.getByRole('status').lastElementChild).toHaveClass('sr-only');
  });
});
