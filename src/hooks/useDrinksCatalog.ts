// src/hooks/useDrinksCatalog.ts
import { useCallback, useEffect, useState } from 'react';
import { useToast } from '../components/Toast.provider';
import { ApiError, type ToastSeverity } from '../api/errors/ApiErrors';
import { deleteItemDrinks, getAllItemDrinks } from '../api/drinks.request';
import { DRINKS_ERROR_MESSAGES } from '../constants/endpoints.constants';
import type { GetItemDetailDto } from '../types/drinks.dto';

const SEVERITY_TITLES: Record<ToastSeverity, string> = {
  success: 'Operación exitosa',
  warning: 'Atención',
  error: 'Error',
};

export const useDrinksCatalog = () => {
  const toast = useToast();

  const [drinks, setDrinks] = useState<GetItemDetailDto[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const notifyApiError = useCallback(
    (error: unknown) => {
      if (error instanceof ApiError) {
        toast[error.severity]({
          title: SEVERITY_TITLES[error.severity],
          body: error.message,
        });
      } else {
        toast.error({
          title: SEVERITY_TITLES.error,
          body: DRINKS_ERROR_MESSAGES.unavailable,
        });
      }
    },
    [toast],
  );

  const loadDrinks = useCallback(async () => {
    setIsLoading(true);
    try {
      const { items } = await getAllItemDrinks();
      setDrinks(items ?? []);
    } catch (error) {
      notifyApiError(error);
    } finally {
      setIsLoading(false);
    }
  }, [notifyApiError]);

  useEffect(() => {
    loadDrinks();
  }, [loadDrinks]);

  const deleteDrink = useCallback(
    async (idItem: number) => {
      setDeletingId(idItem);
      try {
        await deleteItemDrinks(idItem);
        toast.success({
          title: 'Bebida eliminada',
          body: 'La bebida se eliminó correctamente.',
        });
      } catch (error) {
        notifyApiError(error);
      } finally {
        setDeletingId(null);
        await loadDrinks();
      }
    },
    [toast, notifyApiError, loadDrinks],
  );

  return {
    drinks,
    isLoading,
    isEmpty: !isLoading && drinks.length === 0,
    deletingId,
    deleteDrink,
    reload: loadDrinks,
  };
};
