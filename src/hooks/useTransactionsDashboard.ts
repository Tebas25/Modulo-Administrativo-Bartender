import { useCallback } from 'react';
import { getTransactionsDashboard } from '../api/transactions.request';
import { TRANSACTIONS_ERROR_MESSAGES } from '../constants/endpoints.constants';
import type {
  TransactionFilters,
  TransactionsDashboardDto,
} from '../types/transactions.dto';
import { getPreviousRange, getUserTimeZone } from '../utils/date';
import { useRemoteData } from './useRemoteData';

export interface DashboardBundle {
  current: TransactionsDashboardDto;
  /** null si la consulta del periodo anterior falló. */
  previous: TransactionsDashboardDto | null;
}

const TIME_ZONE = getUserTimeZone();


export const useTransactionsDashboard = (
  { cobotId, dateFrom, dateTo }: TransactionFilters,
  enabled: boolean,
) => {
  const fetcher = useCallback(
    async (signal: AbortSignal): Promise<DashboardBundle> => {
      const previousRange = getPreviousRange(dateFrom, dateTo);
      const [current, previous] = await Promise.all([
        getTransactionsDashboard(
          { cobotId, dateFrom, dateTo, timeZone: TIME_ZONE },
          signal,
        ),
        getTransactionsDashboard(
          { cobotId, ...previousRange, timeZone: TIME_ZONE },
          signal,
        ).catch(() => null),
      ]);
      return { current, previous };
    },
    [cobotId, dateFrom, dateTo],
  );

  return useRemoteData({
    requestKey: [cobotId, dateFrom, dateTo].join('|'),
    enabled: enabled && cobotId !== '',
    fetcher,
    fallbackError: TRANSACTIONS_ERROR_MESSAGES.unavailable,
  });
};
