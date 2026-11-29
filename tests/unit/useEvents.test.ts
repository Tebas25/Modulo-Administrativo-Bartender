import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getEvents } from '../../src/api/events.request';
import { EVENTS_ERROR_MESSAGES } from '../../src/constants/endpoints.constants';
import { useEvents, type EventFilters } from '../../src/hooks/useEvents';
import type { EventDto } from '../../src/types/events.dto';
import { EVENTS, makeEvents } from '../helpers/events';
import { deferred } from '../helpers/catalog';

vi.mock('../../src/api/events.request', () => ({
  getEvents: vi.fn(),
}));

const FILTERS: EventFilters = {
  cobotId: 'CBT000T',
  dateFrom: '',
  dateTo: '',
  types: [],
};

describe('useEvents', () => {
  beforeEach(() => {
    vi.mocked(getEvents).mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('sin cobot elegido no consulta nada ni queda cargando', () => {
    const { result } = renderHook(() => useEvents({ ...FILTERS, cobotId: '' }));

    expect(getEvents).not.toHaveBeenCalled();
    expect(result.current.isLoading).toBe(false);
    expect(result.current.events).toEqual([]);
    expect(result.current.error).toBeNull();
  });

  it('con enabled=false no consulta aunque haya cobot', () => {
    const { result } = renderHook(() => useEvents(FILTERS, { enabled: false }));

    expect(getEvents).not.toHaveBeenCalled();
    expect(result.current.isLoading).toBe(false);
  });

  it('carga los eventos del cobot: primero isLoading y luego los datos', async () => {
    vi.mocked(getEvents).mockResolvedValueOnce(EVENTS);

    const { result } = renderHook(() => useEvents(FILTERS));

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.events).toEqual(EVENTS));
    expect(result.current.isLoading).toBe(false);
    expect(result.current.isRefreshing).toBe(false);
    expect(result.current.error).toBeNull();
    expect(getEvents).toHaveBeenCalledWith(
      { cobotId: 'CBT000T', dateFrom: '', dateTo: '', types: [] },
      expect.any(AbortSignal),
    );
  });

  it('envía fechas y tipos de evento tal como están en los filtros', async () => {
    vi.mocked(getEvents).mockResolvedValue(EVENTS);

    renderHook(() =>
      useEvents({
        cobotId: 'CBT000T',
        dateFrom: '2026-03-01',
        dateTo: '2026-03-05',
        types: ['Warning', 'ErrorRobot'],
      }),
    );

    await waitFor(() => expect(getEvents).toHaveBeenCalledTimes(1));
    expect(vi.mocked(getEvents).mock.calls[0][0]).toEqual({
      cobotId: 'CBT000T',
      dateFrom: '2026-03-01',
      dateTo: '2026-03-05',
      types: ['Warning', 'ErrorRobot'],
    });
  });

  it('expone el mensaje cuando falla con una instancia de Error', async () => {
    vi.mocked(getEvents).mockRejectedValueOnce(new Error('Fallo de red'));

    const { result } = renderHook(() => useEvents(FILTERS));

    await waitFor(() => expect(result.current.error).toBe('Fallo de red'));
    expect(result.current.events).toEqual([]);
    expect(result.current.isLoading).toBe(false);
  });

  it('usa EVENTS_ERROR_MESSAGES.unavailable cuando el error no es una instancia de Error', async () => {
    vi.mocked(getEvents).mockRejectedValueOnce('error desconocido');

    const { result } = renderHook(() => useEvents(FILTERS));

    await waitFor(() =>
      expect(result.current.error).toBe(EVENTS_ERROR_MESSAGES.unavailable),
    );
  });

  it('refresh vuelve a consultar y marca isRefreshing mientras responde', async () => {
    const second = deferred<EventDto[]>();
    vi.mocked(getEvents)
      .mockResolvedValueOnce(EVENTS)
      .mockReturnValueOnce(second.promise);
    const { result } = renderHook(() => useEvents(FILTERS));
    await waitFor(() => expect(result.current.events).toEqual(EVENTS));

    act(() => result.current.refresh());

    await waitFor(() => expect(result.current.isRefreshing).toBe(true));
    expect(result.current.isLoading).toBe(false);
    expect(result.current.events).toEqual(EVENTS);

    await act(async () => {
      second.resolve(makeEvents(3));
    });

    await waitFor(() => expect(result.current.events).toHaveLength(3));
    expect(result.current.isRefreshing).toBe(false);
    expect(getEvents).toHaveBeenCalledTimes(2);
  });

  it('si falla un refresco con los mismos filtros conserva los eventos anteriores y muestra el error', async () => {
    vi.mocked(getEvents)
      .mockResolvedValueOnce(EVENTS)
      .mockRejectedValueOnce(new Error('Sin conexión'));
    const { result } = renderHook(() => useEvents(FILTERS));
    await waitFor(() => expect(result.current.events).toEqual(EVENTS));

    act(() => result.current.refresh());

    await waitFor(() => expect(result.current.error).toBe('Sin conexión'));
    expect(result.current.events).toEqual(EVENTS);
  });

  it('si falla una consulta con otros filtros no arrastra los eventos del cobot anterior', async () => {
    vi.mocked(getEvents)
      .mockResolvedValueOnce(EVENTS)
      .mockRejectedValueOnce(new Error('Sin conexión'));
    const { result, rerender } = renderHook(
      (filters: EventFilters) => useEvents(filters),
      { initialProps: FILTERS },
    );
    await waitFor(() => expect(result.current.events).toEqual(EVENTS));

    rerender({ ...FILTERS, cobotId: 'CBT001' });

    await waitFor(() => expect(result.current.error).toBe('Sin conexión'));
    expect(result.current.events).toEqual([]);
  });

  it('al cambiar de filtros vuelve a quedar cargando y descarta los datos viejos', async () => {
    const next = deferred<EventDto[]>();
    vi.mocked(getEvents)
      .mockResolvedValueOnce(EVENTS)
      .mockReturnValueOnce(next.promise);
    const { result, rerender } = renderHook(
      (filters: EventFilters) => useEvents(filters),
      { initialProps: FILTERS },
    );
    await waitFor(() => expect(result.current.events).toEqual(EVENTS));

    rerender({ ...FILTERS, types: ['Warning'] });

    expect(result.current.isLoading).toBe(true);
    expect(result.current.events).toEqual([]);
    await act(async () => {
      next.resolve(makeEvents(1));
    });
    await waitFor(() => expect(result.current.events).toHaveLength(1));
  });

  it('cancela la consulta anterior al cambiar de filtros y al desmontar', async () => {
    vi.mocked(getEvents).mockReturnValue(new Promise(() => {}));
    const { rerender, unmount } = renderHook(
      (filters: EventFilters) => useEvents(filters),
      { initialProps: FILTERS },
    );
    await waitFor(() => expect(getEvents).toHaveBeenCalledTimes(1));
    const firstSignal = vi.mocked(getEvents).mock.calls[0][1] as AbortSignal;
    expect(firstSignal.aborted).toBe(false);

    rerender({ ...FILTERS, cobotId: 'CBT001' });

    await waitFor(() => expect(getEvents).toHaveBeenCalledTimes(2));
    expect(firstSignal.aborted).toBe(true);
    const secondSignal = vi.mocked(getEvents).mock.calls[1][1] as AbortSignal;

    unmount();

    expect(secondSignal.aborted).toBe(true);
  });

  it('ignora el error de una consulta que ya fue cancelada', async () => {
    let rejectStale!: (reason: Error) => void;
    const stale = new Promise<EventDto[]>((_, reject) => {
      rejectStale = reject;
    });
    vi.mocked(getEvents)
      .mockReturnValueOnce(stale)
      .mockResolvedValueOnce(EVENTS);
    const { result, rerender } = renderHook(
      (filters: EventFilters) => useEvents(filters),
      { initialProps: FILTERS },
    );
    await waitFor(() => expect(getEvents).toHaveBeenCalledTimes(1));

    rerender({ ...FILTERS, cobotId: 'CBT001' });
    await waitFor(() => expect(result.current.events).toEqual(EVENTS));
    await act(async () => {
      rejectStale(new Error('cancelada'));
    });

    expect(result.current.error).toBeNull();
    expect(result.current.events).toEqual(EVENTS);
  });

  it('con autoRefreshMs repite la consulta en cada intervalo', async () => {
    vi.useFakeTimers();
    vi.mocked(getEvents).mockResolvedValue(EVENTS);
    renderHook(() => useEvents(FILTERS, { autoRefreshMs: 15_000 }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(getEvents).toHaveBeenCalledTimes(1);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });
    expect(getEvents).toHaveBeenCalledTimes(2);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(15_000);
    });
    expect(getEvents).toHaveBeenCalledTimes(3);
  });

  it('sin autoRefreshMs no repite la consulta por sí sola', async () => {
    vi.useFakeTimers();
    vi.mocked(getEvents).mockResolvedValue(EVENTS);
    renderHook(() => useEvents(FILTERS));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });

    expect(getEvents).toHaveBeenCalledTimes(1);
  });

  it('detiene el refresco automático al desmontar', async () => {
    vi.useFakeTimers();
    vi.mocked(getEvents).mockResolvedValue(EVENTS);
    const { unmount } = renderHook(() =>
      useEvents(FILTERS, { autoRefreshMs: 15_000 }),
    );
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });

    unmount();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });

    expect(getEvents).toHaveBeenCalledTimes(1);
  });
});
