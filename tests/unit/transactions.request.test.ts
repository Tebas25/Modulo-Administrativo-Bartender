import { AxiosError, CanceledError, type AxiosResponse } from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../src/api/axios.instance';
import {
  getAllTransactions,
  getTransactionsDashboard,
  getTransactionsPage,
} from '../../src/api/transactions.request';
import { TRANSACTIONS_ERROR_MESSAGES } from '../../src/constants/endpoints.constants';
import { endOfLocalDayIso, startOfLocalDayIso } from '../../src/utils/date';
import {
  DASHBOARD,
  DASHBOARD_URL,
  makeTransactions,
  TRANSACTIONS_PAGE,
  TRANSACTIONS_URL,
} from '../helpers/transactions';

const mockResponse = (data: unknown) =>
  vi.spyOn(apiClient, 'get').mockResolvedValue({ data } as AxiosResponse);

// Parámetros de la primera consulta enviada a Axios.
const sentParams = (get: { mock: { calls: unknown[][] } }) =>
  ((get.mock.calls[0][1] as { params?: Record<string, unknown> })?.params ??
    {}) as Record<string, unknown>;

const DASHBOARD_ARGS = {
  cobotId: 'CBT000T',
  dateFrom: '2026-03-01',
  dateTo: '2026-03-05',
  timeZone: 'America/Guayaquil',
};

const PAGE_ARGS = {
  cobotId: 'CBT000T',
  dateFrom: '2026-03-01',
  dateTo: '2026-03-05',
  skip: 20,
  limit: 10,
};

describe('getTransactionsDashboard', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  it('pide el dashboard y devuelve el cuerpo de la respuesta', async () => {
    const get = mockResponse(DASHBOARD);

    const result = await getTransactionsDashboard(DASHBOARD_ARGS);

    expect(get).toHaveBeenCalledTimes(1);
    expect(get.mock.calls[0][0]).toBe(DASHBOARD_URL);
    expect(result).toEqual(DASHBOARD);
  });

  it('envía cobot, zona horaria y las fechas como límites del día local en ISO', async () => {
    const get = mockResponse(DASHBOARD);

    await getTransactionsDashboard(DASHBOARD_ARGS);

    expect(sentParams(get)).toEqual({
      cobot_id: 'CBT000T',
      fecha_inicio: startOfLocalDayIso('2026-03-01'),
      fecha_fin: endOfLocalDayIso('2026-03-05'),
      tz: 'America/Guayaquil',
    });
  });

  it('reenvía la señal de cancelación a Axios', async () => {
    const get = mockResponse(DASHBOARD);
    const controller = new AbortController();

    await getTransactionsDashboard(DASHBOARD_ARGS, controller.signal);

    expect(get.mock.calls[0][1]?.signal).toBe(controller.signal);
  });

  it('muestra en consola la URL completa de la petición', async () => {
    mockResponse(DASHBOARD);

    await getTransactionsDashboard(DASHBOARD_ARGS);

    expect(console.log).toHaveBeenCalledWith(
      '[transactions] GET',
      expect.stringContaining(`${DASHBOARD_URL}?cobot_id=CBT000T`),
    );
    expect(console.log).toHaveBeenCalledWith(
      '[transactions] GET',
      expect.stringContaining('tz=America/Guayaquil'),
    );
  });

  it('traduce un error de Axios al mensaje amigable y conserva la causa', async () => {
    const cause = new AxiosError('Network Error', 'ERR_NETWORK');
    vi.spyOn(apiClient, 'get').mockRejectedValue(cause);

    const error = await getTransactionsDashboard(DASHBOARD_ARGS).catch(
      (caught: unknown) => caught as Error,
    );

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe(
      TRANSACTIONS_ERROR_MESSAGES.unavailable,
    );
    expect((error as Error).cause).toBe(cause);
  });

  it('deja pasar tal cual una cancelación (no es un fallo del servidor)', async () => {
    const canceled = new CanceledError('canceled');
    vi.spyOn(apiClient, 'get').mockRejectedValue(canceled);

    await expect(getTransactionsDashboard(DASHBOARD_ARGS)).rejects.toBe(
      canceled,
    );
  });

  it('relanza sin cambios un error que no es de Axios', async () => {
    const unexpected = new TypeError('algo inesperado');
    vi.spyOn(apiClient, 'get').mockRejectedValue(unexpected);

    await expect(getTransactionsDashboard(DASHBOARD_ARGS)).rejects.toBe(
      unexpected,
    );
  });
});

describe('getTransactionsPage', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  it('pide la página de transacciones y devuelve el cuerpo de la respuesta', async () => {
    const get = mockResponse(TRANSACTIONS_PAGE);

    const result = await getTransactionsPage(PAGE_ARGS);

    expect(get).toHaveBeenCalledTimes(1);
    expect(get.mock.calls[0][0]).toBe(TRANSACTIONS_URL);
    expect(result).toEqual(TRANSACTIONS_PAGE);
  });

  it('envía cobot, fechas locales en ISO, skip y limit (sin zona horaria)', async () => {
    const get = mockResponse(TRANSACTIONS_PAGE);

    await getTransactionsPage(PAGE_ARGS);

    expect(sentParams(get)).toEqual({
      cobot_id: 'CBT000T',
      fecha_inicio: startOfLocalDayIso('2026-03-01'),
      fecha_fin: endOfLocalDayIso('2026-03-05'),
      skip: 20,
      limit: 10,
    });
  });

  it('traduce un error de Axios al mensaje amigable', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(
      new AxiosError('Network Error', 'ERR_NETWORK'),
    );

    await expect(getTransactionsPage(PAGE_ARGS)).rejects.toThrow(
      TRANSACTIONS_ERROR_MESSAGES.unavailable,
    );
  });

  it('deja pasar tal cual una cancelación', async () => {
    const canceled = new CanceledError('canceled');
    vi.spyOn(apiClient, 'get').mockRejectedValue(canceled);

    await expect(getTransactionsPage(PAGE_ARGS)).rejects.toBe(canceled);
  });
});

describe('getAllTransactions', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  const FILTERS = {
    cobotId: 'CBT000T',
    dateFrom: '2026-03-01',
    dateTo: '2026-03-05',
  };

  it('recorre todas las páginas de 100 hasta completar el total', async () => {
    const get = vi
      .spyOn(apiClient, 'get')
      .mockImplementation(async (_url, config) => {
        const { skip, limit } = config!.params as {
          skip: number;
          limit: number;
        };
        const count = Math.min(limit, 250 - skip);
        return { data: { total: 250, items: makeTransactions(count, skip) } };
      });

    const result = await getAllTransactions(FILTERS);

    expect(result).toHaveLength(250);
    expect(result[0].item).toBe('Bebida 1');
    expect(result[249].item).toBe('Bebida 250');
    const sent = get.mock.calls.map(
      ([, config]) => config?.params as { skip: number; limit: number },
    );
    expect(sent.map((params) => params.skip)).toEqual([0, 100, 200]);
    expect(sent.every((params) => params.limit === 100)).toBe(true);
  });

  it('con una sola página hace una sola petición', async () => {
    const get = mockResponse(TRANSACTIONS_PAGE);

    const result = await getAllTransactions(FILTERS);

    expect(result).toEqual(TRANSACTIONS_PAGE.items);
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('si el backend devuelve una página vacía antes de tiempo, no se queda en bucle', async () => {
    const get = mockResponse({ total: 500, items: [] });

    const result = await getAllTransactions(FILTERS);

    expect(result).toEqual([]);
    expect(get).toHaveBeenCalledTimes(1);
  });

  it('propaga el error de una página', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValue(
      new AxiosError('Network Error', 'ERR_NETWORK'),
    );

    await expect(getAllTransactions(FILTERS)).rejects.toThrow(
      TRANSACTIONS_ERROR_MESSAGES.unavailable,
    );
  });
});
