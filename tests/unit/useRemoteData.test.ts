import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { useRemoteData } from '../../src/hooks/useRemoteData';
import { deferred } from '../helpers/catalog';

const FALLBACK = 'No se pudo cargar';

interface Props {
  requestKey: string;
  enabled?: boolean;
  fetcher: (signal: AbortSignal) => Promise<string>;
}

const setup = (initial: Props) =>
  renderHook(
    ({ requestKey, enabled = true, fetcher }: Props) =>
      useRemoteData<string>({
        requestKey,
        enabled,
        fetcher,
        fallbackError: FALLBACK,
      }),
    { initialProps: initial },
  );

describe('useRemoteData', () => {
  it('con enabled=false no consulta ni queda cargando', () => {
    const fetcher = vi.fn().mockResolvedValue('x');
    const { result } = setup({ requestKey: 'a', enabled: false, fetcher });

    expect(fetcher).not.toHaveBeenCalled();
    expect(result.current.isLoading).toBe(false);
    expect(result.current.isFetching).toBe(false);
    expect(result.current.data).toBeNull();
  });

  it('carga los datos y deja de estar cargando', async () => {
    const fetcher = vi.fn().mockResolvedValue('datos A');
    const { result } = setup({ requestKey: 'a', fetcher });

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.data).toBe('datos A'));
    expect(result.current.isLoading).toBe(false);
    expect(result.current.isFetching).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('entrega una señal de cancelación al fetcher', async () => {
    const fetcher = vi.fn().mockResolvedValue('x');
    setup({ requestKey: 'a', fetcher });

    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1));
    expect(fetcher.mock.calls[0][0]).toBeInstanceOf(AbortSignal);
  });

  it('muestra el mensaje del error cuando falla', async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error('Servicio caído'));
    const { result } = setup({ requestKey: 'a', fetcher });

    await waitFor(() => expect(result.current.error).toBe('Servicio caído'));
    expect(result.current.data).toBeNull();
    expect(result.current.isLoading).toBe(false);
  });

  it('usa el mensaje por defecto si el error no es una instancia de Error', async () => {
    const fetcher = vi.fn().mockRejectedValue('fallo raro');
    const { result } = setup({ requestKey: 'a', fetcher });

    await waitFor(() => expect(result.current.error).toBe(FALLBACK));
  });

  it('al cambiar la clave conserva los datos anteriores mientras llegan los nuevos', async () => {
    const second = deferred<string>();
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce('datos A')
      .mockReturnValueOnce(second.promise);
    const { result, rerender } = setup({ requestKey: 'a', fetcher });
    await waitFor(() => expect(result.current.data).toBe('datos A'));

    rerender({ requestKey: 'b', fetcher });

    await waitFor(() => expect(result.current.isFetching).toBe(true));
    expect(result.current.data).toBe('datos A');
    expect(result.current.isLoading).toBe(false);

    await act(async () => second.resolve('datos B'));
    await waitFor(() => expect(result.current.data).toBe('datos B'));
    expect(result.current.isFetching).toBe(false);
  });

  it('cancela la consulta anterior al cambiar la clave e ignora su resultado', async () => {
    const first = deferred<string>();
    const signals: AbortSignal[] = [];
    const fetcher = vi.fn((signal: AbortSignal) => {
      signals.push(signal);
      return signals.length === 1 ? first.promise : Promise.resolve('datos B');
    });
    const { result, rerender } = setup({ requestKey: 'a', fetcher });
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1));

    rerender({ requestKey: 'b', fetcher });
    await waitFor(() => expect(result.current.data).toBe('datos B'));
    expect(signals[0].aborted).toBe(true);

    await act(async () => first.resolve('datos A (tarde)'));
    expect(result.current.data).toBe('datos B');
  });

  it('ignora el error de una consulta que ya fue cancelada', async () => {
    const first = deferred<string>();
    let call = 0;
    const fetcher = vi.fn(() => {
      call += 1;
      return call === 1 ? first.promise : Promise.resolve('datos B');
    });
    const { result, rerender } = setup({ requestKey: 'a', fetcher });
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1));

    rerender({ requestKey: 'b', fetcher });
    await waitFor(() => expect(result.current.data).toBe('datos B'));
    await act(async () => {
      first.promise.catch(() => {});
    });

    expect(result.current.error).toBeNull();
  });

  it('si falla la nueva clave no muestra los datos de la anterior', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce('datos A')
      .mockRejectedValueOnce(new Error('Falló B'));
    const { result, rerender } = setup({ requestKey: 'a', fetcher });
    await waitFor(() => expect(result.current.data).toBe('datos A'));

    rerender({ requestKey: 'b', fetcher });

    await waitFor(() => expect(result.current.error).toBe('Falló B'));
    expect(result.current.data).toBeNull();
  });

  it('refresh vuelve a consultar con la misma clave', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce('primera')
      .mockResolvedValueOnce('segunda');
    const { result } = setup({ requestKey: 'a', fetcher });
    await waitFor(() => expect(result.current.data).toBe('primera'));

    act(() => result.current.refresh());

    await waitFor(() => expect(result.current.data).toBe('segunda'));
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('cancela la consulta en curso al desmontar', async () => {
    const pending = deferred<string>();
    const signals: AbortSignal[] = [];
    const fetcher = vi.fn((signal: AbortSignal) => {
      signals.push(signal);
      return pending.promise;
    });
    const { unmount } = setup({ requestKey: 'a', fetcher });
    await waitFor(() => expect(fetcher).toHaveBeenCalled());

    unmount();

    expect(signals[0].aborted).toBe(true);
  });
});
