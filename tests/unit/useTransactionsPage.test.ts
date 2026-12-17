import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getTransactionsPage } from '../../src/api/transactions.request';
import { useTransactionsPage } from '../../src/hooks/useTransactionsPage';
import { COBOT_ID } from '../helpers/catalog';
import { TRANSACTIONS_PAGE } from '../helpers/transactions';

vi.mock('../../src/api/transactions.request', () => ({
  getTransactionsDashboard: vi.fn(),
  getTransactionsPage: vi.fn(),
}));

const FILTERS = {
  cobotId: COBOT_ID,
  dateFrom: '2026-03-01',
  dateTo: '2026-03-05',
};

describe('useTransactionsPage', () => {
  beforeEach(() => {
    vi.mocked(getTransactionsPage).mockReset();
  });

  it('sin cobot elegido no consulta nada', () => {
    const { result } = renderHook(() =>
      useTransactionsPage({ ...FILTERS, cobotId: '' }, 1, 10, true),
    );

    expect(getTransactionsPage).not.toHaveBeenCalled();
    expect(result.current.data).toBeNull();
  });

  it('con enabled=false no consulta aunque haya cobot', () => {
    renderHook(() => useTransactionsPage(FILTERS, 1, 10, false));

    expect(getTransactionsPage).not.toHaveBeenCalled();
  });

  it('la primera página pide skip=0 y limit=tamaño de página', async () => {
    vi.mocked(getTransactionsPage).mockResolvedValue(TRANSACTIONS_PAGE);

    const { result } = renderHook(() =>
      useTransactionsPage(FILTERS, 1, 10, true),
    );

    await waitFor(() => expect(result.current.data).toEqual(TRANSACTIONS_PAGE));
    expect(getTransactionsPage).toHaveBeenCalledTimes(1);
    expect(vi.mocked(getTransactionsPage).mock.calls[0][0]).toEqual({
      ...FILTERS,
      skip: 0,
      limit: 10,
    });
  });

  it('calcula skip a partir del número de página', async () => {
    vi.mocked(getTransactionsPage).mockResolvedValue(TRANSACTIONS_PAGE);

    renderHook(() => useTransactionsPage(FILTERS, 3, 10, true));

    await waitFor(() => expect(getTransactionsPage).toHaveBeenCalled());
    expect(vi.mocked(getTransactionsPage).mock.calls[0][0]).toMatchObject({
      skip: 20,
      limit: 10,
    });
  });

  it('vuelve a consultar al cambiar de página', async () => {
    vi.mocked(getTransactionsPage).mockResolvedValue(TRANSACTIONS_PAGE);

    const { result, rerender } = renderHook(
      ({ page }) => useTransactionsPage(FILTERS, page, 10, true),
      { initialProps: { page: 1 } },
    );
    await waitFor(() => expect(result.current.data).not.toBeNull());

    rerender({ page: 2 });

    await waitFor(() => expect(getTransactionsPage).toHaveBeenCalledTimes(2));
    expect(vi.mocked(getTransactionsPage).mock.calls[1][0]).toMatchObject({
      skip: 10,
    });
  });

  it('refresh repite la consulta de la misma página', async () => {
    vi.mocked(getTransactionsPage).mockResolvedValue(TRANSACTIONS_PAGE);
    const { result } = renderHook(() =>
      useTransactionsPage(FILTERS, 1, 10, true),
    );
    await waitFor(() => expect(result.current.data).not.toBeNull());

    act(() => result.current.refresh());

    await waitFor(() => expect(getTransactionsPage).toHaveBeenCalledTimes(2));
  });

  it('expone el error cuando falla la consulta', async () => {
    vi.mocked(getTransactionsPage).mockRejectedValue(new Error('Sin servicio'));

    const { result } = renderHook(() =>
      useTransactionsPage(FILTERS, 1, 10, true),
    );

    await waitFor(() => expect(result.current.error).toBe('Sin servicio'));
  });
});
