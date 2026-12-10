import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getAllDrinks,
  updateDrinkAvailability,
} from '../../src/api/drinks.request';
import { DRINKS_ERROR_MESSAGES } from '../../src/constants/endpoints.constants';
import { useDrinks } from '../../src/hooks/useDrinks';
import type { DrinkItem, Drinks } from '../../src/types/drinks.dto';
import { COBOT_ID, deferred } from '../helpers/catalog';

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
  getAllDrinks: vi.fn(),
  updateDrinkAvailability: vi.fn(),
}));

const MOJITO: DrinkItem = {
  nombre_item: 'Mojito Clásico',
  precio_item: 5.5,
  estado: true,
  codigo_modbus: 1,
};
const CERVEZA: DrinkItem = {
  nombre_item: 'Cerveza Artesanal',
  precio_item: 3.5,
  estado: false,
  codigo_modbus: 2,
};
const WHISKY: DrinkItem = {
  nombre_item: 'Whisky',
  precio_item: 7,
  estado: true,
  codigo_modbus: 3,
};

// Monta el hook y espera a que termine la carga inicial.
const setupLoaded = async (items: DrinkItem[] = [MOJITO, CERVEZA]) => {
  vi.mocked(getAllDrinks).mockResolvedValue({ items });
  const hook = renderHook(
    (props: { cobotId: string }) => useDrinks(props.cobotId),
    { initialProps: { cobotId: COBOT_ID } },
  );
  await waitFor(() => expect(hook.result.current.isLoading).toBe(false));
  return hook;
};

describe('useDrinks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(updateDrinkAvailability).mockResolvedValue(undefined);
  });

  describe('carga inicial', () => {
    it('empieza cargando y luego expone las bebidas del cobot', async () => {
      vi.mocked(getAllDrinks).mockResolvedValue({ items: [MOJITO, CERVEZA] });

      const { result } = renderHook(() => useDrinks(COBOT_ID));

      expect(result.current.isLoading).toBe(true);
      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(getAllDrinks).toHaveBeenCalledWith(COBOT_ID);
      expect(result.current.drinks).toEqual([MOJITO, CERVEZA]);
      expect(result.current.error).toBeNull();
    });

    it('sin cobot no llama a la API y deja de cargar', async () => {
      const { result } = renderHook(() => useDrinks(''));

      await waitFor(() => expect(result.current.isLoading).toBe(false));

      expect(getAllDrinks).not.toHaveBeenCalled();
      expect(result.current.drinks).toEqual([]);
    });

    it('expone el mensaje cuando la API falla con un Error', async () => {
      vi.mocked(getAllDrinks).mockRejectedValue(new Error('Fallo de red'));

      const { result } = renderHook(() => useDrinks(COBOT_ID));

      await waitFor(() => expect(result.current.error).toBe('Fallo de red'));
      expect(result.current.isLoading).toBe(false);
      expect(result.current.drinks).toEqual([]);
    });

    it('usa el mensaje por defecto cuando el rechazo no es una instancia de Error', async () => {
      vi.mocked(getAllDrinks).mockRejectedValue('error desconocido');

      const { result } = renderHook(() => useDrinks(COBOT_ID));

      await waitFor(() =>
        expect(result.current.error).toBe(DRINKS_ERROR_MESSAGES.unavailable),
      );
    });

    it('si cambia el cobot, descarta la respuesta tardía del anterior', async () => {
      const slow = deferred<Drinks>();
      vi.mocked(getAllDrinks)
        .mockReturnValueOnce(slow.promise)
        .mockResolvedValueOnce({ items: [WHISKY] });
      const { result, rerender } = renderHook(
        (props: { cobotId: string }) => useDrinks(props.cobotId),
        { initialProps: { cobotId: COBOT_ID } },
      );

      rerender({ cobotId: 'CBT001' });
      await waitFor(() => expect(result.current.drinks).toEqual([WHISKY]));

      await act(async () => {
        slow.resolve({ items: [MOJITO] });
      });

      expect(result.current.drinks).toEqual([WHISKY]);
      expect(result.current.isLoading).toBe(false);
    });
  });

  describe('toggleDrink', () => {
    it('actualiza la disponibilidad tras la respuesta y avisa del cambio', async () => {
      const { result } = await setupLoaded();

      await act(() => result.current.toggleDrink(MOJITO.nombre_item, false));

      expect(updateDrinkAvailability).toHaveBeenCalledWith(
        COBOT_ID,
        MOJITO.nombre_item,
        false,
      );
      expect(result.current.drinks).toEqual([
        { ...MOJITO, estado: false },
        CERVEZA,
      ]);
      expect(toast.success).toHaveBeenCalledWith({
        title: 'Menú actualizado',
        body: 'Mojito Clásico ahora está no disponible.',
      });
      expect(result.current.pendingNames).toEqual([]);
    });

    it('al activar una bebida el aviso dice "disponible"', async () => {
      const { result } = await setupLoaded();

      await act(() => result.current.toggleDrink(CERVEZA.nombre_item, true));

      expect(toast.success).toHaveBeenCalledWith({
        title: 'Menú actualizado',
        body: 'Cerveza Artesanal ahora está disponible.',
      });
      expect(toast.warning).not.toHaveBeenCalled();
    });

    it('si se desactiva la última bebida disponible, advierte que el menú quedó vacío', async () => {
      const { result } = await setupLoaded();

      await act(() => result.current.toggleDrink(MOJITO.nombre_item, false));

      expect(toast.warning).toHaveBeenCalledWith({
        title: 'Menú sin bebidas disponibles',
        body: 'El cobot no podrá recibir pedidos hasta activar al menos una bebida.',
      });
    });

    it('si la API falla, avisa, conserva el estado y libera la bebida', async () => {
      vi.mocked(updateDrinkAvailability).mockRejectedValue(
        new Error('Fallo de red'),
      );
      const { result } = await setupLoaded();

      await act(() => result.current.toggleDrink(MOJITO.nombre_item, false));

      expect(toast.error).toHaveBeenCalledWith({
        title: 'Error al actualizar',
        body: 'Fallo de red',
      });
      expect(result.current.drinks).toEqual([MOJITO, CERVEZA]);
      expect(result.current.pendingNames).toEqual([]);
    });

    it('usa el mensaje por defecto cuando el rechazo no es una instancia de Error', async () => {
      vi.mocked(updateDrinkAvailability).mockRejectedValue('desconocido');
      const { result } = await setupLoaded();

      await act(() => result.current.toggleDrink(MOJITO.nombre_item, false));

      expect(toast.error).toHaveBeenCalledWith({
        title: 'Error al actualizar',
        body: DRINKS_ERROR_MESSAGES.updateStateFailed,
      });
    });

    it('marca la bebida como pendiente e ignora un segundo cambio mientras responde', async () => {
      const pending = deferred<void>();
      vi.mocked(updateDrinkAvailability).mockReturnValue(pending.promise);
      const { result } = await setupLoaded();

      let first!: Promise<void>;
      act(() => {
        first = result.current.toggleDrink(MOJITO.nombre_item, false);
      });
      expect(result.current.pendingNames).toEqual([MOJITO.nombre_item]);

      await act(() => result.current.toggleDrink(MOJITO.nombre_item, false));
      expect(updateDrinkAvailability).toHaveBeenCalledTimes(1);

      await act(async () => {
        pending.resolve();
        await first;
      });
      expect(result.current.pendingNames).toEqual([]);
    });
  });

  describe('patchDrink', () => {
    it('aplica los cambios solo a la bebida indicada', async () => {
      const { result } = await setupLoaded();

      act(() =>
        result.current.patchDrink(MOJITO.nombre_item, { precio_item: 9 }),
      );

      expect(result.current.drinks).toEqual([
        { ...MOJITO, precio_item: 9 },
        CERVEZA,
      ]);
    });

    it('ignora una bebida que no existe', async () => {
      const { result } = await setupLoaded();

      act(() => result.current.patchDrink('Inexistente', { precio_item: 9 }));

      expect(result.current.drinks).toEqual([MOJITO, CERVEZA]);
    });
  });
});
