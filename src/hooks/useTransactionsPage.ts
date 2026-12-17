import { useCallback } from 'react';
import { getTransactionsPage } from '../api/transactions.request';
import { TRANSACTIONS_ERROR_MESSAGES } from '../constants/endpoints.constants';
import type { TransactionFilters } from '../types/transactions.dto';
import { useRemoteData } from './useRemoteData';

/** Una página de la tabla de transacciones (paginada en el servidor). */
export const useTransactionsPage = (
  { cobotId, dateFrom, dateTo }: TransactionFilters,
  page: number,
  pageSize: number,
  enabled: boolean,
) => {
  const fetcher = useCallback(
    (signal: AbortSignal) =>
      getTransactionsPage(
        {
          cobotId,
          dateFrom,
          dateTo,
          skip: (page - 1) * pageSize,
          limit: pageSize,
        },
        signal,
      ),
    [cobotId, dateFrom, dateTo, page, pageSize],
  );

  return useRemoteData({
    requestKey: [cobotId, dateFrom, dateTo, page].join('|'),
    enabled: enabled && cobotId !== '',
    fetcher,
    fallbackError: TRANSACTIONS_ERROR_MESSAGES.unavailable,
  });
};
