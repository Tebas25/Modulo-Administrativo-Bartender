import { AxiosError, CanceledError, type AxiosResponse } from 'axios';
import { describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../src/api/axios.instance';
import { getEvents } from '../../src/api/events.request';
import { EVENTS_ERROR_MESSAGES } from '../../src/constants/endpoints.constants';
import { endOfLocalDayIso, startOfLocalDayIso } from '../../src/utils/date';
import { EVENTS, EVENTS_URL } from '../helpers/events';

const mockResponse = (data: unknown = EVENTS) =>
  vi.spyOn(apiClient, 'get').mockResolvedValue({ data } as AxiosResponse);

// Parámetros de la primera consulta enviada a Axios.
const sentParams = (get: { mock: { calls: unknown[][] } }) =>
  ((get.mock.calls[0][1] as { params?: Record<string, unknown> })?.params ??
    {}) as Record<string, unknown>;

describe('getEvents', () => {
  it('pide los eventos del cobot y devuelve el cuerpo de la respuesta', async () => {
    const get = mockResponse();

    const result = await getEvents({ cobotId: 'CBT000T', types: [] });

    expect(get).toHaveBeenCalledTimes(1);
    expect(get.mock.calls[0][0]).toBe(EVENTS_URL);
    expect(result).toEqual(EVENTS);
  });

  it('envía cobot_id y convierte las fechas a los límites del día local en ISO', async () => {
    const get = mockResponse();

    await getEvents({
      cobotId: 'CBT000T',
      dateFrom: '2026-03-01',
      dateTo: '2026-03-05',
      types: [],
    });

    const params = sentParams(get);
    expect(params.cobot_id).toBe('CBT000T');
    expect(params.fecha_inicio).toBe(startOfLocalDayIso('2026-03-01'));
    expect(params.fecha_fin).toBe(endOfLocalDayIso('2026-03-05'));
  });

  it('omite las fechas vacías y la lista de tipos vacía', async () => {
    const get = mockResponse();

    await getEvents({
      cobotId: 'CBT000T',
      dateFrom: '',
      dateTo: '',
      types: [],
    });

    const params = sentParams(get);
    expect(params.fecha_inicio).toBeUndefined();
    expect(params.fecha_fin).toBeUndefined();
    expect(params.tipo_evento).toBeUndefined();
  });

  it('serializa los tipos de evento repitiendo la clave (sin corchetes)', async () => {
    const get = mockResponse();

    await getEvents({
      cobotId: 'CBT000T',
      types: ['Warning', 'ErrorRobot'],
    });

    const config = get.mock.calls[0][1] ?? {};
    expect(sentParams(get).tipo_evento).toEqual(['Warning', 'ErrorRobot']);
    const uri = apiClient.getUri({ url: EVENTS_URL, ...config });
    expect(uri).toContain('tipo_evento=Warning&tipo_evento=ErrorRobot');
    expect(uri).not.toContain('%5B');
  });

  it('reenvía la señal de cancelación a Axios', async () => {
    const get = mockResponse();
    const controller = new AbortController();

    await getEvents({ cobotId: 'CBT000T', types: [] }, controller.signal);

    expect(get.mock.calls[0][1]?.signal).toBe(controller.signal);
  });

  it('traduce un error de Axios al mensaje amigable y conserva la causa', async () => {
    const cause = new AxiosError('Network Error', 'ERR_NETWORK');
    vi.spyOn(apiClient, 'get').mockRejectedValue(cause);

    const error = await getEvents({ cobotId: 'CBT000T', types: [] }).catch(
      (caught: unknown) => caught as Error,
    );

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toBe(EVENTS_ERROR_MESSAGES.unavailable);
    expect((error as Error).cause).toBe(cause);
  });

  it('deja pasar tal cual una cancelación (no es un fallo del servidor)', async () => {
    const canceled = new CanceledError('canceled');
    vi.spyOn(apiClient, 'get').mockRejectedValue(canceled);

    await expect(getEvents({ cobotId: 'CBT000T', types: [] })).rejects.toBe(
      canceled,
    );
  });

  it('relanza sin cambios un error que no es de Axios', async () => {
    const unexpected = new TypeError('algo inesperado');
    vi.spyOn(apiClient, 'get').mockRejectedValue(unexpected);

    await expect(getEvents({ cobotId: 'CBT000T', types: [] })).rejects.toBe(
      unexpected,
    );
  });
});
