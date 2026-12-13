import { isAxiosError } from 'axios';
import type {
  SentCreateNewDrinkDto,
  CreateNewDrinkDto,
  UpdateItemPriceDto,
  UpdateItemStateDto,
  DrinksDto,
  GetDrinkCatalogDto,
  DrinkItemDto,
  DrinkItem,
  Drinks,
} from '../types/drinks.dto';
import {
  API_BASE_URL,
  DRINKS_ERROR_MESSAGES,
} from '../constants/endpoints.constants';
import { apiClient } from './axios.instance';
import { toApiError } from './errors/toApiError';

const toDrinkItem = (dto: DrinkItemDto): DrinkItem => ({
  nombre_item: dto.nombre_item,
  precio_item: Number(dto.precio_item),
  estado: dto.estado,
  codigo_modbus: dto.codigo_modbus,
});

export const getAllDrinks = async (cobotId: string): Promise<Drinks> => {
  try {
    const url = `${API_BASE_URL}/admin/catalog/get/${cobotId}`;
    const response = await apiClient.get<DrinksDto>(url);
    return { items: (response.data.items ?? []).map(toDrinkItem) };
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(DRINKS_ERROR_MESSAGES.unavailable, {
        cause: error,
      });
    }
    throw error;
  }
};

export const updateDrinkPrice = async (
  cobotId: string,
  drinkName: string,
  price: number,
): Promise<void> => {
  const payload: UpdateItemPriceDto = {
    item_price: price,
    item_name: drinkName,
    id_cobot: cobotId,
  };
  try {
    await apiClient.patch('/catalog/update-price', payload);
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(DRINKS_ERROR_MESSAGES.updateDrinkFailed, {
        cause: error,
      });
    }
    throw error;
  }
};

export const updateDrinkAvailability = async (
  cobotId: string,
  drinkName: string,
  available: boolean,
): Promise<void> => {
  const payload: UpdateItemStateDto = {
    item_state: available,
    item_name: drinkName,
    id_cobot: cobotId,
  };
  try {
    await apiClient.patch('/catalog/update-state', payload);
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(DRINKS_ERROR_MESSAGES.updateStateFailed, {
        cause: error,
      });
    }
    throw error;
  }
};

export const createNewDrink = async (
  createNewDrink: CreateNewDrinkDto,
): Promise<void> => {
  const payload: SentCreateNewDrinkDto = {
    nombre_item: createNewDrink.itemName,
    ingredientes: createNewDrink.ingredients,
    imagen: createNewDrink.image,
    codigo_modbus: createNewDrink.modbusCode,
  };
  try {
    await apiClient.post('/catalog/add-item', payload);
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(DRINKS_ERROR_MESSAGES.createNewDrink, { cause: error });
    }
    throw error;
  }
};

export const getAllItemDrinks = async (): Promise<GetDrinkCatalogDto> => {
  try {
    const url = `${API_BASE_URL}/catalog/all-items`;
    const response = await apiClient.get<GetDrinkCatalogDto>(url);
    return response.data;
  } catch (error) {
    if (isAxiosError(error)) {
      throw new Error(DRINKS_ERROR_MESSAGES.unavailable, {
        cause: error,
      });
    }
    throw error;
  }
};

export const deleteItemDrinks = async (idItem: number): Promise<void> => {
  try {
    await apiClient.delete(`/catalog/delete-item/${idItem}`);
  } catch (error) {
    throw toApiError(error, DRINKS_ERROR_MESSAGES.unavailable);
  }
};
