import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { updateDrinkPrice } from '../../src/api/drinks.request';
import { DRINKS_ERROR_MESSAGES } from '../../src/constants/endpoints.constants';
import {
  useUpdateDrinkPrice,
  validatePrice,
} from '../../src/hooks/useUpdateDrinkPrice';
import type { DrinkItem } from '../../src/types/drinks.dto';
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
  updateDrinkPrice: vi.fn(),
}));

const DRINK: DrinkItem = {
  nombre_item: 'Mojito Clásico',
  precio_item: 5.5,
  estado: true,
  codigo_modbus: 1,
};

type HookResult = { current: ReturnType<typeof useUpdateDrinkPrice> };

const setup = (cobotId = COBOT_ID, blockedNames?: string[]) => {
  const onUpdated = vi.fn();
  const hook = renderHook(
    (props: { cobotId: string }) =>
      useUpdateDrinkPrice({ cobotId: props.cobotId, onUpdated, blockedNames }),
    { initialProps: { cobotId } },
  );
  return { ...hook, onUpdated };
};

// Abre la edición de la bebida y escribe el valor indicado.
const edit = (result: HookResult, value: string, drink = DRINK) => {
  act(() => result.current.startEdit(drink));
  act(() => result.current.changeValue(value));
};

describe('validatePrice', () => {
  it.each([
    ['', 'Precio requerido'],
    ['   ', 'Precio requerido'],
    ['-5', 'Precio inválido'],
    ['abc', 'Formato inválido'],
    ['5.', 'Formato inválido'],
    ['1e3', 'Formato inválido'],
    ['1.234', 'Demasiados decimales'],
    ['0', 'Precio inválido'],
    ['0.00', 'Precio inválido'],
    ['100.01', 'Precio fuera de rango'],
  ])('rechaza "%s" con el título "%s"', (raw, title) => {
    const result = validatePrice(raw);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.title).toBe(title);
  });

  it('explica que el máximo es $100.00 cuando el precio se pasa', () => {
    const result = validatePrice('150');

    expect(result).toMatchObject({
      ok: false,
      body: 'El precio no puede superar $100.00.',
    });
  });

  it.each([
    ['7.50', 7.5],
    [' 7.50 ', 7.5],
    ['7,5', 7.5],
    ['0.01', 0.01],
    ['100', 100],
  ])('acepta "%s" y lo convierte a %d', (raw, value) => {
    expect(validatePrice(raw)).toEqual({ ok: true, value });
  });
});

describe('useUpdateDrinkPrice', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(updateDrinkPrice).mockResolvedValue(undefined);
  });

  describe('edición', () => {
    it('startEdit abre la edición con el precio actual a dos decimales', () => {
      const { result } = setup();

      act(() => result.current.startEdit(DRINK));

      expect(result.current.isEditing(DRINK.nombre_item)).toBe(true);
      expect(result.current.isEditing('Otra bebida')).toBe(false);
      expect(result.current.editingValue).toBe('5.50');
    });

    it('startEdit no hace nada si la bebida está bloqueada por otra operación', () => {
      const { result } = setup(COBOT_ID, [DRINK.nombre_item]);

      expect(result.current.isBusy(DRINK.nombre_item)).toBe(true);
      act(() => result.current.startEdit(DRINK));

      expect(result.current.isEditing(DRINK.nombre_item)).toBe(false);
    });

    it('changeValue actualiza el valor, y no hace nada si no se está editando', () => {
      const { result } = setup();

      act(() => result.current.changeValue('9'));
      expect(result.current.editingValue).toBe('');

      edit(result, '8.25');
      expect(result.current.editingValue).toBe('8.25');
    });

    it('cancelEdit cierra la edición', () => {
      const { result } = setup();
      edit(result, '8');

      act(() => result.current.cancelEdit());

      expect(result.current.isEditing(DRINK.nombre_item)).toBe(false);
      expect(result.current.editingValue).toBe('');
    });
  });

  describe('savePrice', () => {
    it('no llama a la API si no hay una edición abierta', async () => {
      const { result } = setup();

      await act(() => result.current.savePrice(DRINK));

      expect(updateDrinkPrice).not.toHaveBeenCalled();
    });

    it('no llama a la API si la edición abierta es de otra bebida', async () => {
      const { result } = setup();
      edit(result, '8');

      await act(() =>
        result.current.savePrice({ ...DRINK, nombre_item: 'Otra bebida' }),
      );

      expect(updateDrinkPrice).not.toHaveBeenCalled();
      expect(result.current.isEditing(DRINK.nombre_item)).toBe(true);
    });

    it('sin cobot seleccionado avisa y mantiene la edición abierta', async () => {
      const { result } = setup('');
      edit(result, '8');

      await act(() => result.current.savePrice(DRINK));

      expect(toast.warning).toHaveBeenCalledWith({
        title: 'Sin cobot seleccionado',
        body: 'Selecciona un cobot antes de editar precios.',
      });
      expect(updateDrinkPrice).not.toHaveBeenCalled();
      expect(result.current.isEditing(DRINK.nombre_item)).toBe(true);
    });

    it('con un precio inválido avisa por qué y mantiene la edición abierta', async () => {
      const { result } = setup();
      edit(result, '-1');

      await act(() => result.current.savePrice(DRINK));

      expect(toast.warning).toHaveBeenCalledWith({
        title: 'Precio inválido',
        body: 'El precio no puede ser negativo.',
      });
      expect(updateDrinkPrice).not.toHaveBeenCalled();
      expect(result.current.isEditing(DRINK.nombre_item)).toBe(true);
    });

    it('si el precio no cambió, cierra la edición sin llamar a la API ni avisar', async () => {
      const { result, onUpdated } = setup();
      edit(result, '5.5');

      await act(() => result.current.savePrice(DRINK));

      expect(updateDrinkPrice).not.toHaveBeenCalled();
      expect(onUpdated).not.toHaveBeenCalled();
      expect(toast.success).not.toHaveBeenCalled();
      expect(result.current.isEditing(DRINK.nombre_item)).toBe(false);
    });

    it('al guardar un precio nuevo llama a la API, notifica, avisa y cierra la edición', async () => {
      const { result, onUpdated } = setup();
      edit(result, '7,5');

      await act(() => result.current.savePrice(DRINK));

      expect(updateDrinkPrice).toHaveBeenCalledWith(
        COBOT_ID,
        DRINK.nombre_item,
        7.5,
      );
      expect(onUpdated).toHaveBeenCalledWith(DRINK.nombre_item, {
        precio_item: 7.5,
      });
      expect(toast.success).toHaveBeenCalledWith({
        title: 'Precio actualizado',
        body: 'El nuevo precio de Mojito Clásico es $7.50.',
      });
      expect(result.current.isEditing(DRINK.nombre_item)).toBe(false);
      expect(result.current.isBusy(DRINK.nombre_item)).toBe(false);
    });

    it('si la API falla, muestra el mensaje del error y conserva la edición', async () => {
      vi.mocked(updateDrinkPrice).mockRejectedValue(new Error('Fallo de red'));
      const { result, onUpdated } = setup();
      edit(result, '8');

      await act(() => result.current.savePrice(DRINK));

      expect(toast.error).toHaveBeenCalledWith({
        title: 'Error al actualizar el precio',
        body: 'Fallo de red',
      });
      expect(onUpdated).not.toHaveBeenCalled();
      expect(toast.success).not.toHaveBeenCalled();
      expect(result.current.isEditing(DRINK.nombre_item)).toBe(true);
      expect(result.current.isBusy(DRINK.nombre_item)).toBe(false);
    });

    it('usa el mensaje por defecto cuando el rechazo no es una instancia de Error', async () => {
      vi.mocked(updateDrinkPrice).mockRejectedValue('error desconocido');
      const { result } = setup();
      edit(result, '8');

      await act(() => result.current.savePrice(DRINK));

      expect(toast.error).toHaveBeenCalledWith({
        title: 'Error al actualizar el precio',
        body: DRINKS_ERROR_MESSAGES.updateDrinkFailed,
      });
    });
  });

  describe('operaciones en curso', () => {
    it('marca la bebida como ocupada mientras responde e ignora un segundo guardado', async () => {
      const pending = deferred<void>();
      vi.mocked(updateDrinkPrice).mockReturnValue(pending.promise);
      const { result } = setup();
      edit(result, '8');

      let first!: Promise<void>;
      act(() => {
        first = result.current.savePrice(DRINK);
      });
      expect(result.current.isBusy(DRINK.nombre_item)).toBe(true);

      await act(() => result.current.savePrice(DRINK));
      expect(updateDrinkPrice).toHaveBeenCalledTimes(1);

      await act(async () => {
        pending.resolve();
        await first;
      });
      expect(result.current.isBusy(DRINK.nombre_item)).toBe(false);
    });

    it('al cambiar de cobot se descarta la edición abierta', () => {
      const { result, rerender } = setup();
      edit(result, '8');

      rerender({ cobotId: 'CBT001' });

      expect(result.current.isEditing(DRINK.nombre_item)).toBe(false);
    });

    it('si el cobot cambia durante la petición, no aplica el cambio al menú nuevo', async () => {
      const pending = deferred<void>();
      vi.mocked(updateDrinkPrice).mockReturnValue(pending.promise);
      const { result, rerender, onUpdated } = setup();
      edit(result, '8');

      let first!: Promise<void>;
      act(() => {
        first = result.current.savePrice(DRINK);
      });
      rerender({ cobotId: 'CBT001' });

      await act(async () => {
        pending.resolve();
        await first;
      });

      expect(onUpdated).not.toHaveBeenCalled();
      expect(result.current.isEditing(DRINK.nombre_item)).toBe(false);
      expect(result.current.isBusy(DRINK.nombre_item)).toBe(false);
    });
  });
});
