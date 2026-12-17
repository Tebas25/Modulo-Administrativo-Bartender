import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EXPORT_ERROR_MESSAGES } from '../../src/constants/endpoints.constants';
import { useExcelExport } from '../../src/hooks/useExcelExport';
import { deferred } from '../helpers/catalog';

describe('useExcelExport', () => {
  it('empieza sin exportar y sin error', () => {
    const { result } = renderHook(() => useExcelExport());

    expect(result.current.isExporting).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('está exportando mientras la tarea sigue en curso', async () => {
    const task = deferred<void>();
    const { result } = renderHook(() => useExcelExport());

    let run!: Promise<void>;
    act(() => {
      run = result.current.runExport(() => task.promise);
    });
    expect(result.current.isExporting).toBe(true);

    await act(async () => {
      task.resolve();
      await run;
    });
    expect(result.current.isExporting).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('si la tarea falla expone el mensaje y deja de exportar', async () => {
    const { result } = renderHook(() => useExcelExport());

    await act(async () => {
      await result.current.runExport(async () => {
        throw new Error('detalle técnico');
      });
    });

    expect(result.current.error).toBe(EXPORT_ERROR_MESSAGES.failed);
    expect(result.current.isExporting).toBe(false);
  });

  it('un nuevo intento limpia el error anterior', async () => {
    const { result } = renderHook(() => useExcelExport());
    await act(async () => {
      await result.current.runExport(async () => {
        throw new Error('falla');
      });
    });

    await act(async () => {
      await result.current.runExport(async () => {});
    });

    expect(result.current.error).toBeNull();
  });
});
