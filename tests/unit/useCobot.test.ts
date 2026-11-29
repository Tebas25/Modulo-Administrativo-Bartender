import { renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getAllCobots } from '../../src/api/cobot.request';
import { COBOT_ERROR_MESSAGES } from '../../src/constants/endpoints.constants';
import { useCobots } from '../../src/hooks/useCobot';
import type { CobotDto } from '../../src/types/cobot.dto';

vi.mock('../../src/api/cobot.request', () => ({
  getAllCobots: vi.fn(),
}));

describe('useCobots', () => {
  beforeEach(() => {
    vi.mocked(getAllCobots).mockReset();
  });

  it('carga la lista de cobots: primero isLoading y luego los datos', async () => {
    const data: CobotDto = {
      items: [{ id_cobot: 'CBT000T', nombre_cobot: 'Cobot JAKA' }],
    };
    vi.mocked(getAllCobots).mockResolvedValueOnce(data);

    const { result } = renderHook(() => useCobots());

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.cobots).toEqual(data.items));
    expect(result.current.isLoading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('usa una lista vacía cuando la respuesta no trae items', async () => {
    vi.mocked(getAllCobots).mockResolvedValueOnce({} as CobotDto);

    const { result } = renderHook(() => useCobots());

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.cobots).toEqual([]);
  });

  it('expone el mensaje de un Error y deja de cargar', async () => {
    vi.mocked(getAllCobots).mockRejectedValueOnce(new Error('Fallo de red'));

    const { result } = renderHook(() => useCobots());

    await waitFor(() => expect(result.current.error).toBe('Fallo de red'));
    expect(result.current.isLoading).toBe(false);
    expect(result.current.cobots).toEqual([]);
  });

  it('usa COBOT_ERROR_MESSAGES.unavailable cuando el error no es una instancia de Error', async () => {
    vi.mocked(getAllCobots).mockRejectedValueOnce('error desconocido');

    const { result } = renderHook(() => useCobots());

    await waitFor(() =>
      expect(result.current.error).toBe(COBOT_ERROR_MESSAGES.unavailable),
    );
  });
});
