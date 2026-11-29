import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Pagination } from '../../src/components/Pagination.component';

const renderPagination = (
  props: Partial<Parameters<typeof Pagination>[0]> = {},
) => {
  const onPageChange = vi.fn();
  render(
    <Pagination
      page={1}
      pageSize={15}
      totalItems={40}
      onPageChange={onPageChange}
      {...props}
    />,
  );
  return onPageChange;
};

const previous = () => screen.getByRole('button', { name: 'Anterior' });
const next = () => screen.getByRole('button', { name: 'Siguiente' });

describe('Pagination', () => {
  it('no se muestra cuando no hay elementos', () => {
    renderPagination({ totalItems: 0 });

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('en la primera página muestra el rango y deshabilita "Anterior"', () => {
    renderPagination();

    expect(
      screen.getByRole('navigation', { name: 'Paginación' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Mostrando 1–15 de 40')).toBeInTheDocument();
    expect(screen.getByText('Página 1 de 3')).toBeInTheDocument();
    expect(previous()).toBeDisabled();
    expect(next()).toBeEnabled();
  });

  it('en una página intermedia habilita ambos botones', () => {
    renderPagination({ page: 2 });

    expect(screen.getByText('Mostrando 16–30 de 40')).toBeInTheDocument();
    expect(previous()).toBeEnabled();
    expect(next()).toBeEnabled();
  });

  it('en la última página recorta el rango al total y deshabilita "Siguiente"', () => {
    renderPagination({ page: 3 });

    expect(screen.getByText('Mostrando 31–40 de 40')).toBeInTheDocument();
    expect(screen.getByText('Página 3 de 3')).toBeInTheDocument();
    expect(next()).toBeDisabled();
  });

  it('con menos elementos que el tamaño de página hay una sola página', () => {
    renderPagination({ totalItems: 4 });

    expect(screen.getByText('Mostrando 1–4 de 4')).toBeInTheDocument();
    expect(screen.getByText('Página 1 de 1')).toBeInTheDocument();
    expect(previous()).toBeDisabled();
    expect(next()).toBeDisabled();
  });

  it('"Siguiente" pide la página siguiente', async () => {
    const onPageChange = renderPagination({ page: 2 });

    await userEvent.click(next());

    expect(onPageChange).toHaveBeenCalledWith(3);
  });

  it('"Anterior" pide la página anterior', async () => {
    const onPageChange = renderPagination({ page: 2 });

    await userEvent.click(previous());

    expect(onPageChange).toHaveBeenCalledWith(1);
  });

  it('un botón deshabilitado no dispara el cambio de página', async () => {
    const onPageChange = renderPagination({ page: 1 });

    await userEvent.click(previous());

    expect(onPageChange).not.toHaveBeenCalled();
  });
});
