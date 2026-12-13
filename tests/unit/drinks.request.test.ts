import { AxiosError, type AxiosResponse } from 'axios';
import { describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../src/api/axios.instance';
import {
  createNewDrink,
  deleteItemDrinks,
  getAllDrinks,
  getAllItemDrinks,
  updateDrinkAvailability,
  updateDrinkPrice,
} from '../../src/api/drinks.request';
import {
  API_BASE_URL,
  DRINKS_ERROR_MESSAGES,
} from '../../src/constants/endpoints.constants';
import type { DrinksDto, GetDrinkCatalogDto } from '../../src/types/drinks.dto';
import { ApiError } from '../../src/api/errors/ApiErrors';
import { httpError } from '../helpers/catalog';

const COBOT_ID = 'CBT000T';

const ok = (data: unknown) => ({ data }) as AxiosResponse;

const networkError = () => new AxiosError('Network Error', 'ERR_NETWORK');

// Espera a que la promesa se rechace y devuelve el error para inspeccionarlo.
const captureError = async (promise: Promise<unknown>): Promise<Error> => {
  try {
    await promise;
  } catch (error) {
    return error as Error;
  }
  throw new Error('La promesa debía rechazarse');
};

describe('getAllDrinks', () => {
  it('pide las bebidas del cobot y convierte el precio de texto a número', async () => {
    const data: DrinksDto = {
      items: [
        {
          nombre_item: 'Mojito Clásico',
          precio_item: '5.50',
          estado: true,
          codigo_modbus: 1,
        },
      ],
    };
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue(ok(data));

    const result = await getAllDrinks(COBOT_ID);

    expect(get).toHaveBeenCalledWith(
      `${API_BASE_URL}/admin/catalog/get/${COBOT_ID}`,
    );
    expect(result).toEqual({
      items: [
        {
          nombre_item: 'Mojito Clásico',
          precio_item: 5.5,
          estado: true,
          codigo_modbus: 1,
        },
      ],
    });
  });

  it('si el backend no envía "items", devuelve una lista vacía', async () => {
    vi.spyOn(apiClient, 'get').mockResolvedValue(ok({}));

    await expect(getAllDrinks(COBOT_ID)).resolves.toEqual({ items: [] });
  });

  it('traduce un error de Axios al mensaje amigable y conserva la causa', async () => {
    const cause = networkError();
    vi.spyOn(apiClient, 'get').mockRejectedValue(cause);

    const error = await captureError(getAllDrinks(COBOT_ID));

    expect(error.message).toBe(DRINKS_ERROR_MESSAGES.unavailable);
    expect(error.cause).toBe(cause);
  });

  it('propaga tal cual un error que no es de Axios', async () => {
    const cause = new TypeError('fallo inesperado');
    vi.spyOn(apiClient, 'get').mockRejectedValue(cause);

    const error = await captureError(getAllDrinks(COBOT_ID));

    expect(error).toBe(cause);
  });
});

describe('updateDrinkPrice', () => {
  it('envía el PATCH con los nombres que espera el backend', async () => {
    const patch = vi
      .spyOn(apiClient, 'patch')
      .mockResolvedValue(ok({ status: 'success' }));

    await expect(
      updateDrinkPrice(COBOT_ID, 'CocaCola', 7.5),
    ).resolves.toBeUndefined();

    expect(patch).toHaveBeenCalledWith('/catalog/update-price', {
      item_price: 7.5,
      item_name: 'CocaCola',
      id_cobot: COBOT_ID,
    });
  });

  it('traduce un error de Axios al mensaje de precio y conserva la causa', async () => {
    const cause = networkError();
    vi.spyOn(apiClient, 'patch').mockRejectedValue(cause);

    const error = await captureError(updateDrinkPrice(COBOT_ID, 'CocaCola', 7));

    expect(error.message).toBe(DRINKS_ERROR_MESSAGES.updateDrinkFailed);
    expect(error.cause).toBe(cause);
  });

  it('propaga tal cual un error que no es de Axios', async () => {
    const cause = new TypeError('fallo inesperado');
    vi.spyOn(apiClient, 'patch').mockRejectedValue(cause);

    const error = await captureError(updateDrinkPrice(COBOT_ID, 'CocaCola', 7));

    expect(error).toBe(cause);
  });
});

describe('getAllItemDrinks', () => {
  it('pide el catálogo completo de bebidas y devuelve el cuerpo de la respuesta', async () => {
    const data: GetDrinkCatalogDto = {
      items: [
        {
          id_item: 1,
          nombre_item: 'Mojito Clásico',
          ingredientes: 'Ron, menta, lima',
          codigo_modbus: 1,
        },
      ],
      total: 1,
    };
    const get = vi.spyOn(apiClient, 'get').mockResolvedValue(ok(data));

    const result = await getAllItemDrinks();

    expect(get).toHaveBeenCalledWith(`${API_BASE_URL}/catalog/all-items`);
    expect(result).toEqual(data);
  });

  it('traduce un error de Axios al mensaje amigable y conserva la causa', async () => {
    const cause = networkError();
    vi.spyOn(apiClient, 'get').mockRejectedValue(cause);

    const error = await captureError(getAllItemDrinks());

    expect(error.message).toBe(DRINKS_ERROR_MESSAGES.unavailable);
    expect(error.cause).toBe(cause);
  });
});

describe('updateDrinkAvailability', () => {
  it('envía el PATCH con los nombres que espera el backend', async () => {
    const patch = vi
      .spyOn(apiClient, 'patch')
      .mockResolvedValue(ok({ status: 'success' }));

    await expect(
      updateDrinkAvailability(COBOT_ID, 'CocaCola', true),
    ).resolves.toBeUndefined();

    expect(patch).toHaveBeenCalledWith('/catalog/update-state', {
      item_state: true,
      item_name: 'CocaCola',
      id_cobot: COBOT_ID,
    });
  });

  it('traduce un error de Axios al mensaje de estado y conserva la causa', async () => {
    const cause = networkError();
    vi.spyOn(apiClient, 'patch').mockRejectedValue(cause);

    const error = await captureError(
      updateDrinkAvailability(COBOT_ID, 'CocaCola', false),
    );

    expect(error.message).toBe(DRINKS_ERROR_MESSAGES.updateStateFailed);
    expect(error.cause).toBe(cause);
  });
});

describe('createNewDrink', () => {
  // Crear una bebida ahora es crear un ítem del catálogo: sin precio, estado ni cobot.
  const newDrink: Parameters<typeof createNewDrink>[0] = {
    itemName: 'Ron con Cola',
    ingredients: 'Ron, Coca-Cola',
    image: 'ron-con-cola.png',
    modbusCode: 7,
  };

  it('envía el POST con el cuerpo traducido a los nombres del backend', async () => {
    const post = vi
      .spyOn(apiClient, 'post')
      .mockResolvedValue(ok({ mensaje: 'Item creado' }));

    await expect(createNewDrink(newDrink)).resolves.toBeUndefined();

    expect(post).toHaveBeenCalledWith('/catalog/add-item', {
      nombre_item: 'Ron con Cola',
      ingredientes: 'Ron, Coca-Cola',
      imagen: 'ron-con-cola.png',
      codigo_modbus: 7,
    });
  });

  it('traduce un error de Axios al mensaje de creación y conserva la causa', async () => {
    const cause = networkError();
    vi.spyOn(apiClient, 'post').mockRejectedValue(cause);

    const error = await captureError(createNewDrink(newDrink));

    expect(error.message).toBe(DRINKS_ERROR_MESSAGES.createNewDrink);
    expect(error.cause).toBe(cause);
  });

  describe('deleteItemDrinks', () => {
    it('envía el DELETE al ítem indicado', async () => {
      const del = vi.spyOn(apiClient, 'delete').mockResolvedValue(ok({}));

      await expect(deleteItemDrinks(5)).resolves.toBeUndefined();

      expect(del).toHaveBeenCalledWith('/catalog/delete-item/5');
    });

    it('ante un error controlado del backend usa su mensaje y su severidad', async () => {
      const cause = httpError(404, {
        detail: {
          status: 'warning',
          message: 'La bebida no existe en el catálogo',
        },
      });
      vi.spyOn(apiClient, 'delete').mockRejectedValue(cause);

      const error = await captureError(deleteItemDrinks(1));

      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({
        message: 'La bebida no existe en el catálogo',
        severity: 'warning',
        statusCode: 404,
      });
      expect(error.cause).toBe(cause);
    });

    it('si el error controlado no trae severidad, usa "error"', async () => {
      vi.spyOn(apiClient, 'delete').mockRejectedValue(
        httpError(409, { detail: { message: 'Bebida en uso' } }),
      );

      const error = await captureError(deleteItemDrinks(1));

      expect(error).toMatchObject({
        message: 'Bebida en uso',
        severity: 'error',
      });
    });

    it('un 500 muestra el mensaje de servicio no disponible aunque traiga detalle', async () => {
      vi.spyOn(apiClient, 'delete').mockRejectedValue(
        httpError(500, {
          detail: { status: 'error', message: 'Traza interna' },
        }),
      );

      const error = await captureError(deleteItemDrinks(1));

      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({
        message: DRINKS_ERROR_MESSAGES.unavailable,
        severity: 'error',
        statusCode: 500,
      });
    });

    it('un 4xx sin "detail.message" cae al mensaje de servicio no disponible', async () => {
      vi.spyOn(apiClient, 'delete').mockRejectedValue(httpError(400, {}));

      const error = await captureError(deleteItemDrinks(1));

      expect(error.message).toBe(DRINKS_ERROR_MESSAGES.unavailable);
    });

    it('sin respuesta del servidor (red caída) muestra servicio no disponible y conserva la causa', async () => {
      const cause = networkError();
      vi.spyOn(apiClient, 'delete').mockRejectedValue(cause);

      const error = await captureError(deleteItemDrinks(1));

      expect(error).toBeInstanceOf(ApiError);
      expect(error.message).toBe(DRINKS_ERROR_MESSAGES.unavailable);
      expect((error as ApiError).statusCode).toBeUndefined();
      expect(error.cause).toBe(cause);
    });

    it('un error que no es de Axios también se convierte en ApiError', async () => {
      const cause = new TypeError('fallo inesperado');
      vi.spyOn(apiClient, 'delete').mockRejectedValue(cause);

      const error = await captureError(deleteItemDrinks(1));

      expect(error).toBeInstanceOf(ApiError);
      expect(error.message).toBe(DRINKS_ERROR_MESSAGES.unavailable);
      expect(error.cause).toBe(cause);
    });
  });
});
