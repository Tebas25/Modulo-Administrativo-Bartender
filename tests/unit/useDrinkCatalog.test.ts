import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  deleteItemDrinks,
  getAllItemDrinks,
} from '../../src/api/drinks.request';
import { ApiError } from '../../src/api/errors/ApiErrors';
import { DRINKS_ERROR_MESSAGES } from '../../src/constants/endpoints.constants';
import { useDrinksCatalog } from '../../src/hooks/useDrinksCatalog';
import type { GetDrinkCatalogDto } from '../../src/types/drinks.dto';
import { CATALOG_ITEMS, deferred } from '../helpers/catalog';

const toast = vi.hoisted(() => ({
  success: vi.fn(),
  info: vi.fn(),
  warning: vi.fn(),
  error: vi.fn(),
}));

vi.mock('../../src/components/Toast.provider', () => ({
  useToast: () => toast,
}));

vi.mock('../../src/api/drinks.request', () => ({
  getAllItemDrinks: vi.fn(),
  deleteItemDrinks: vi.fn(),
}));

// Monta el hook y espera a que termine la carga inicial.
const setup = async () => {
  const hook = renderHook(() => useDrinksCatalog());
  await waitFor(() => expect(hook.result.current.isLoading).toBe(false));
  return hook;
};

describe('useDrinksCatalog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getAllItemDrinks).mockResolvedValue(CATALOG_ITEMS);
    vi.mocked(deleteItemDrinks).mockResolvedValue(undefined);
  });

  describe('carga', () => {
    it('empieza cargando y luego expone las bebidas del catálogo', async () => {
      const { result } = renderHook(() => useDrinksCatalog());
      expect(result.current.isLoading).toBe(true);

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(result.current.drinks).toEqual(CATALOG_ITEMS.items);
      expect(result.current.isEmpty).toBe(false);
      expect(result.current.deletingId).toBeNull();
    });

    it('con un catálogo vacío marca isEmpty', async () => {
      vi.mocked(getAllItemDrinks).mockResolvedValue({ items: [], total: 0 });

      const { result } = await setup();

      expect(result.current.drinks).toEqual([]);
      expect(result.current.isEmpty).toBe(true);
    });

    it('si el backend no envía "items", deja una lista vacía', async () => {
      vi.mocked(getAllItemDrinks).mockResolvedValue({
        total: 0,
      } as unknown as GetDrinkCatalogDto);

      const { result } = await setup();

      expect(result.current.drinks).toEqual([]);
    });

    it('si falla con un ApiError, avisa con su severidad y su mensaje', async () => {
      vi.mocked(getAllItemDrinks).mockRejectedValue(
        new ApiError('Catálogo en mantenimiento', 'warning', 409),
      );

      const { result } = await setup();

      expect(toast.warning).toHaveBeenCalledWith({
        title: 'Atención',
        body: 'Catálogo en mantenimiento',
      });
      expect(result.current.drinks).toEqual([]);
    });

    it('si falla con un error desconocido, avisa con el mensaje de no disponible', async () => {
      vi.mocked(getAllItemDrinks).mockRejectedValue(new Error('boom'));

      await setup();

      expect(toast.error).toHaveBeenCalledWith({
        title: 'Error',
        body: DRINKS_ERROR_MESSAGES.unavailable,
      });
    });

    it('reload vuelve a pedir el catálogo', async () => {
      const { result } = await setup();
      expect(getAllItemDrinks).toHaveBeenCalledTimes(1);

      await act(() => result.current.reload());

      expect(getAllItemDrinks).toHaveBeenCalledTimes(2);
    });
  });

  describe('deleteDrink', () => {
    it('elimina la bebida, avisa del éxito y recarga el catálogo', async () => {
      const { result } = await setup();

      await act(() => result.current.deleteDrink(2));

      expect(deleteItemDrinks).toHaveBeenCalledWith(2);
      expect(toast.success).toHaveBeenCalledWith({
        title: 'Bebida eliminada',
        body: 'La bebida se eliminó correctamente.',
      });
      expect(getAllItemDrinks).toHaveBeenCalledTimes(2);
      expect(result.current.deletingId).toBeNull();
    });

    it('marca la bebida como "en eliminación" mientras responde', async () => {
      const pending = deferred<void>();
      vi.mocked(deleteItemDrinks).mockReturnValue(pending.promise);
      const { result } = await setup();

      let deletion!: Promise<void>;
      act(() => {
        deletion = result.current.deleteDrink(2);
      });
      expect(result.current.deletingId).toBe(2);

      await act(async () => {
        pending.resolve();
        await deletion;
      });
      expect(result.current.deletingId).toBeNull();
    });

    it('si el backend responde con un warning, lo muestra como warning y recarga igual', async () => {
      vi.mocked(deleteItemDrinks).mockRejectedValue(
        new ApiError('La bebida no existe en el catálogo', 'warning', 404),
      );
      const { result } = await setup();

      await act(() => result.current.deleteDrink(2));

      expect(toast.warning).toHaveBeenCalledWith({
        title: 'Atención',
        body: 'La bebida no existe en el catálogo',
      });
      expect(toast.success).not.toHaveBeenCalled();
      expect(getAllItemDrinks).toHaveBeenCalledTimes(2);
      expect(result.current.deletingId).toBeNull();
    });

    it('si falla con un error desconocido, avisa de no disponible', async () => {
      vi.mocked(deleteItemDrinks).mockRejectedValue(new Error('boom'));
      const { result } = await setup();

      await act(() => result.current.deleteDrink(2));

      expect(toast.error).toHaveBeenCalledWith({
        title: 'Error',
        body: DRINKS_ERROR_MESSAGES.unavailable,
      });
      expect(toast.success).not.toHaveBeenCalled();
    });
  });
});
