import { isAxiosError, isCancel, type AxiosRequestConfig } from 'axios';
import type {
  TransactionsDashboardDto,
  TransactionsPageDto,
} from '../types/transactions.dto';
import {
  API_BASE_ENDPOINT,
  API_BASE_URL,
  TRANSACTIONS_ERROR_MESSAGES,
} from '../constants/endpoints.constants';
import { endOfLocalDayIso, startOfLocalDayIso } from '../utils/date';
import { apiClient } from './axios.instance';

interface DashboardParams {
  cobotId: string;
  /** 'YYYY-MM-DD' (día local) */
  dateFrom: string;
  /** 'YYYY-MM-DD' (día local) */
  dateTo: string;
  /** Zona horaria IANA con la que el backend agrupa días y horas. */
  timeZone: string;
}

interface PageParams {
  cobotId: string;
  dateFrom: string;
  dateTo: string;
  skip: number;
  limit: number;
}

const analyticsGet = async <T>(
  path: string,
  params: Record<string, string | number>,
  signal?: AbortSignal,
): Promise<T> => {
  const config: AxiosRequestConfig = {
    url: `${API_BASE_URL}${API_BASE_ENDPOINT}${path}`,
    params,
    signal,
  };

  // Muestra en consola la URL completa (con query string) de la petición.
  console.log(
    '[transactions] GET',
    decodeURIComponent(apiClient.getUri(config)),
  );

  try {
    const response = await apiClient.get<T>(config.url!, config);
    return response.data;
  } catch (error) {
    if (isCancel(error)) throw error;
    if (isAxiosError(error)) {
      throw new Error(TRANSACTIONS_ERROR_MESSAGES.unavailable, {
        cause: error,
      });
    }
    throw error;
  }
};

export const getTransactionsDashboard = (
  { cobotId, dateFrom, dateTo, timeZone }: DashboardParams,
  signal?: AbortSignal,
): Promise<TransactionsDashboardDto> =>
  analyticsGet<TransactionsDashboardDto>(
    '/transactions/dashboard',
    {
      cobot_id: cobotId,
      fecha_inicio: startOfLocalDayIso(dateFrom),
      fecha_fin: endOfLocalDayIso(dateTo),
      tz: timeZone,
    },
    signal,
  );

export const getTransactionsPage = (
  { cobotId, dateFrom, dateTo, skip, limit }: PageParams,
  signal?: AbortSignal,
): Promise<TransactionsPageDto> =>
  analyticsGet<TransactionsPageDto>(
    '/get-transactions',
    {
      cobot_id: cobotId,
      fecha_inicio: startOfLocalDayIso(dateFrom),
      fecha_fin: endOfLocalDayIso(dateTo),
      skip,
      limit,
    },
    signal,
  );
