import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getTransactionsDashboard } from '../../src/api/transactions.request';
import { useTransactionsDashboard } from '../../src/hooks/useTransactionsDashboard';
import { getUserTimeZone } from '../../src/utils/date';
import { COBOT_ID } from '../helpers/catalog';
import { DASHBOARD, PREVIOUS_DASHBOARD } from '../helpers/transactions';

vi.mock('../../src/api/transactions.request', () => ({
  getTransactionsDashboard: vi.fn(),
  getTransactionsPage: vi.fn(),
}));

const FILTERS = {
  cobotId: COBOT_ID,
  dateFrom: '2026-03-04',
  dateTo: '2026-03-10',
};

describe('useTransactionsDashboard', () => {
  beforeEach(() => {
    vi.mocked(getTransactionsDashboard).mockReset();
  });

  it('sin cobot elegido no consulta nada', () => {
    const { result } = renderHook(() =>
      useTransactionsDashboard({ ...FILTERS, cobotId: '' }, true),
    );

    expect(getTransactionsDashboard).not.toHaveBeenCalled();
    expect(result.current.data).toBeNull();
    expect(result.current.isLoading).toBe(false);
  });

  it('con enabled=false no consulta aunque haya cobot', () => {
    renderHook(() => useTransactionsDashboard(FILTERS, false));

    expect(getTransactionsDashboard).not.toHaveBeenCalled();
  });

  it('pide el periodo actual y el anterior de igual duración, con la zona horaria local', async () => {
    vi.mocked(getTransactionsDashboard)
      .mockResolvedValueOnce(DASHBOARD)
      .mockResolvedValueOnce(PREVIOUS_DASHBOARD);

    const { result } = renderHook(() =>
      useTransactionsDashboard(FILTERS, true),
    );

    await waitFor(() => expect(result.current.data).not.toBeNull());
    expect(getTransactionsDashboard).toHaveBeenCalledTimes(2);

    const calls = vi
      .mocked(getTransactionsDashboard)
      .mock.calls.map(([args]) => args);
    expect(calls).toContainEqual({
      cobotId: COBOT_ID,
      dateFrom: '2026-03-04',
      dateTo: '2026-03-10',
      timeZone: getUserTimeZone(),
    });
    expect(calls).toContainEqual({
      cobotId: COBOT_ID,
      dateFrom: '2026-02-25',
      dateTo: '2026-03-03',
      timeZone: getUserTimeZone(),
    });
  });

  it('entrega el periodo actual y el anterior en el resultado', async () => {
    vi.mocked(getTransactionsDashboard).mockImplementation(async (args) =>
      args.dateTo === '2026-03-10' ? DASHBOARD : PREVIOUS_DASHBOARD,
    );

    const { result } = renderHook(() =>
      useTransactionsDashboard(FILTERS, true),
    );

    await waitFor(() => expect(result.current.data).not.toBeNull());
    expect(result.current.data).toEqual({
      current: DASHBOARD,
      previous: PREVIOUS_DASHBOARD,
    });
  });

  it('si falla solo el periodo anterior igual muestra el actual, sin comparación', async () => {
    vi.mocked(getTransactionsDashboard).mockImplementation(async (args) => {
      if (args.dateTo === '2026-03-10') return DASHBOARD;
      throw new Error('sin histórico');
    });

    const { result } = renderHook(() =>
      useTransactionsDashboard(FILTERS, true),
    );

    await waitFor(() => expect(result.current.data).not.toBeNull());
    expect(result.current.data).toEqual({ current: DASHBOARD, previous: null });
    expect(result.current.error).toBeNull();
  });

  it('si falla el periodo actual expone el error', async () => {
    vi.mocked(getTransactionsDashboard).mockImplementation(async (args) => {
      if (args.dateTo === '2026-03-10') throw new Error('Servicio caído');
      return PREVIOUS_DASHBOARD;
    });

    const { result } = renderHook(() =>
      useTransactionsDashboard(FILTERS, true),
    );

    await waitFor(() => expect(result.current.error).toBe('Servicio caído'));
    expect(result.current.data).toBeNull();
  });

  it('vuelve a consultar al cambiar el rango de fechas', async () => {
    vi.mocked(getTransactionsDashboard).mockResolvedValue(DASHBOARD);

    const { result, rerender } = renderHook(
      ({ dateTo }) => useTransactionsDashboard({ ...FILTERS, dateTo }, true),
      { initialProps: { dateTo: '2026-03-10' } },
    );
    await waitFor(() => expect(result.current.data).not.toBeNull());
    expect(getTransactionsDashboard).toHaveBeenCalledTimes(2);

    rerender({ dateTo: '2026-03-12' });

    await waitFor(() =>
      expect(getTransactionsDashboard).toHaveBeenCalledTimes(4),
    );
  });
});
