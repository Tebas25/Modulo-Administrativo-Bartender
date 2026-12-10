import { useCallback, useEffect, useRef, useState } from 'react';
import type { DrinkItem } from '../types/drinks.dto';
import { useToast } from '../components/Toast.provider';
import { updateDrinkPrice } from '../api/drinks.request';
import { DRINKS_ERROR_MESSAGES } from '../constants/endpoints.constants';

type OnPriceUpdated = (
  drinkName: string,
  changes: Pick<DrinkItem, 'precio_item'>,
) => void;

interface UseUpdateDrinkPriceParams {
  cobotId: string;
  onUpdated: OnPriceUpdated;
  blockedNames?: string[];
}

interface EditingPrice {
  name: string;
  value: string;
}

const MAX_DRINK_PRICE = 100;

type PriceValidation =
  { ok: true; value: number } | { ok: false; title: string; body: string };

export const validatePrice = (raw: string): PriceValidation => {
  const normalized = raw.trim().replace(',', '.');

  if (normalized === '') {
    return {
      ok: false,
      title: 'Precio requerido',
      body: 'Ingresa un precio para la bebida.',
    };
  }
  if (normalized.startsWith('-')) {
    return {
      ok: false,
      title: 'Precio inválido',
      body: 'El precio no puede ser negativo.',
    };
  }
  if (!/^\d+(\.\d+)?$/.test(normalized)) {
    return {
      ok: false,
      title: 'Formato inválido',
      body: 'Usa solo números, por ejemplo 7.50.',
    };
  }
  if (/\.\d{3,}$/.test(normalized)) {
    return {
      ok: false,
      title: 'Demasiados decimales',
      body: 'El precio admite máximo 2 decimales.',
    };
  }

  const value = Number(normalized);

  if (value <= 0) {
    return {
      ok: false,
      title: 'Precio inválido',
      body: 'El precio debe ser mayor a $0.00.',
    };
  }
  if (value > MAX_DRINK_PRICE) {
    return {
      ok: false,
      title: 'Precio fuera de rango',
      body: `El precio no puede superar $${MAX_DRINK_PRICE.toFixed(2)}.`,
    };
  }

  return { ok: true, value };
};

export const useUpdateDrinkPrice = ({
  cobotId,
  onUpdated,
  blockedNames = [],
}: UseUpdateDrinkPriceParams) => {
  const toast = useToast();
  const [pendingPriceNames, setPendingPriceNames] = useState<string[]>([]);
  const [editing, setEditing] = useState<EditingPrice | null>(null);
  const [prevCobotId, setPrevCobotId] = useState(cobotId);
  const pendingRef = useRef<Set<string>>(new Set());
  const cobotIdRef = useRef(cobotId);

  // Al cambiar de cobot se reinicia el estado durante el render (patrón
  // recomendado por React) en vez de hacer setState dentro del efecto.
  if (prevCobotId !== cobotId) {
    setPrevCobotId(cobotId);
    setPendingPriceNames([]);
    setEditing(null);
  }

  useEffect(() => {
    cobotIdRef.current = cobotId;
    pendingRef.current.clear();
  }, [cobotId]);

  const isBusy = useCallback(
    (drinkName: string) =>
      blockedNames.includes(drinkName) || pendingPriceNames.includes(drinkName),
    [blockedNames, pendingPriceNames],
  );

  const isEditing = useCallback(
    (drinkName: string) => editing?.name === drinkName,
    [editing],
  );

  const updatePrice = useCallback(
    async (drink: DrinkItem, rawPrice: string): Promise<boolean> => {
      const drinkName = drink.nombre_item;

      if (!cobotId) {
        toast.warning({
          title: 'Sin cobot seleccionado',
          body: 'Selecciona un cobot antes de editar precios.',
        });
        return false;
      }

      const validation = validatePrice(rawPrice);
      if (!validation.ok) {
        toast.warning({ title: validation.title, body: validation.body });
        return false;
      }
      const price = validation.value;

      if (price === drink.precio_item) return true;

      if (pendingRef.current.has(drinkName)) return false;
      pendingRef.current.add(drinkName);
      setPendingPriceNames((prev) => [...prev, drinkName]);

      const requestCobotId = cobotId;

      try {
        await updateDrinkPrice(requestCobotId, drinkName, price);

        if (cobotIdRef.current === requestCobotId) {
          onUpdated(drinkName, { precio_item: price });
        }

        toast.success({
          title: 'Precio actualizado',
          body: `El nuevo precio de ${drinkName} es $${price.toFixed(2)}.`,
        });
        return true;
      } catch (err) {
        toast.error({
          title: 'Error al actualizar el precio',
          body:
            err instanceof Error
              ? err.message
              : DRINKS_ERROR_MESSAGES.updateDrinkFailed,
        });
        return false;
      } finally {
        if (cobotIdRef.current === requestCobotId) {
          pendingRef.current.delete(drinkName);
          setPendingPriceNames((prev) => prev.filter((n) => n !== drinkName));
        }
      }
    },
    [cobotId, onUpdated, toast],
  );

  const startEdit = useCallback(
    (drink: DrinkItem) => {
      if (isBusy(drink.nombre_item)) return;
      setEditing({
        name: drink.nombre_item,
        value: drink.precio_item.toFixed(2),
      });
    },
    [isBusy],
  );

  const changeValue = useCallback((value: string) => {
    setEditing((prev) => (prev ? { ...prev, value } : prev));
  }, []);

  const cancelEdit = useCallback(() => setEditing(null), []);

  const savePrice = useCallback(
    async (drink: DrinkItem) => {
      if (!editing || editing.name !== drink.nombre_item) return;

      const ok = await updatePrice(drink, editing.value);

      if (ok) {
        setEditing((prev) => (prev?.name === drink.nombre_item ? null : prev));
      }
    },
    [editing, updatePrice],
  );

  return {
    editingValue: editing?.value ?? '',
    isEditing,
    isBusy,
    startEdit,
    changeValue,
    cancelEdit,
    savePrice,
  };
};
