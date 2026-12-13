import { within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import {
  AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { vi } from 'vitest';
import { apiClient } from '../../src/api/axios.instance';
import { API_BASE_URL } from '../../src/constants/endpoints.constants';
import type { CobotDto } from '../../src/types/cobot.dto';
import type {
  DrinksDto,
  GetDrinkCatalogDto,
  SentCreateNewDrinkDto,
} from '../../src/types/drinks.dto';

export const COBOT_ID = 'CBT000T';
export const COBOTS_URL = `${API_BASE_URL}/catalog/cobots`;
export const ALL_ITEMS_URL = `${API_BASE_URL}/catalog/all-items`;
export const drinksUrl = (cobotId: string) =>
  `${API_BASE_URL}/admin/catalog/get/${cobotId}`;

export const COBOTS: CobotDto = {
  items: [
    { id_cobot: 'CBT000T', nombre_cobot: 'Cobot JAKA' },
    { id_cobot: 'CBT001', nombre_cobot: 'Cobot Norte' },
  ],
};

export const CATALOG_ITEMS: GetDrinkCatalogDto = {
  items: [
    {
      id_item: 1,
      nombre_item: 'Mojito Clásico',
      ingredientes: 'Ron, menta, lima, soda',
      codigo_modbus: 1,
    },
    {
      id_item: 2,
      nombre_item: 'Ron con Cola',
      ingredientes: 'Ron, Coca-Cola',
      codigo_modbus: 7,
    },
  ],
  total: 2,
};

export const MENU_JAKA: DrinksDto = {
  items: [
    {
      nombre_item: 'Mojito Clásico',
      precio_item: '5.50',
      estado: true,
      codigo_modbus: 1,
    },
    {
      nombre_item: 'Cerveza Artesanal',
      precio_item: '3.50',
      estado: false,
      codigo_modbus: 2,
    },
  ],
};

export const MENU_NORTE: DrinksDto = {
  items: [
    {
      nombre_item: 'Whisky',
      precio_item: '7.00',
      estado: true,
      codigo_modbus: 3,
    },
  ],
};

// Cuerpo que debe recibir el backend tras llenar el formulario con fillDrinkForm.
export const NEW_DRINK_PAYLOAD: SentCreateNewDrinkDto = {
  nombre_item: 'Ron con Cola',
  ingredientes: 'Ron, Coca-Cola',
  imagen: 'https://ejemplo.com/ron-con-cola.png',
  codigo_modbus: 7,
};

export const ok = (data: unknown) => ({ data }) as AxiosResponse;

export const networkError = () =>
  new AxiosError('Network Error', 'ERR_NETWORK');

// Promesa que se resuelve cuando la prueba lo decide (para controlar el orden de las respuestas).
export const deferred = <T>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
};

// Servidor falso: cada URL responde lo que devuelve su función (o rechaza si lanza).
export const mockGet = (routes: Record<string, () => unknown>) =>
  vi.spyOn(apiClient, 'get').mockImplementation(async (url: string) => {
    const route = routes[url];
    if (!route) throw new Error(`Sin ruta simulada para GET ${url}`);
    return ok(await route());
  });

export const countCalls = (
  spy: { mock: { calls: unknown[][] } },
  url: string,
) => spy.mock.calls.filter(([calledUrl]) => calledUrl === url).length;

// Llena el formulario de "Crear nueva bebida" con los valores de NEW_DRINK_PAYLOAD.
export async function fillDrinkForm(user: UserEvent, dialog: HTMLElement) {
  const form = within(dialog);
  await user.type(form.getByLabelText('Nombre'), 'Ron con Cola');
  await user.type(form.getByLabelText('Ingredientes'), 'Ron, Coca-Cola');
  await user.type(
    form.getByLabelText('URL de la imagen'),
    'https://ejemplo.com/ron-con-cola.png',
  );
  await user.type(form.getByLabelText('Código Modbus'), '7');
}

export const httpError = (status: number, data?: unknown) =>
  new AxiosError('Request failed', 'ERR_BAD_REQUEST', undefined, undefined, {
    status,
    data,
    statusText: '',
    headers: {},
    config: {} as InternalAxiosRequestConfig,
  });
