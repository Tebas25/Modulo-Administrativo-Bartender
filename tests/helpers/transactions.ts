import {
  API_BASE_ENDPOINT,
  API_BASE_URL,
} from '../../src/constants/endpoints.constants';
import type {
  TransactionItemDto,
  TransactionsDashboardDto,
  TransactionsPageDto,
} from '../../src/types/transactions.dto';

export const DASHBOARD_URL = `${API_BASE_URL}${API_BASE_ENDPOINT}/transactions/dashboard`;
export const TRANSACTIONS_URL = `${API_BASE_URL}${API_BASE_ENDPOINT}/get-transactions`;

// Periodo actual: 20 pedidos, $120.00 de ingresos, ticket promedio $6.00.
export const DASHBOARD: TransactionsDashboardDto = {
  kpis: { total_ingresos: 120, total_pedidos: 20, ticket_promedio: 6 },
  por_dia: [
    { dia: '2026-03-05', pedidos: 12, ingresos: 72 },
    { dia: '2026-03-07', pedidos: 8, ingresos: 48 },
  ],
  por_hora: [
    { hora: 18, pedidos: 12 },
    { hora: 21, pedidos: 8 },
  ],
  ranking_bebidas: [
    { bebida: 'Mojito Clásico', pedidos: 11, ingresos: 60.5 },
    { bebida: 'Ron con Cola', pedidos: 9, ingresos: 59.5 },
  ],
};

// Periodo anterior: respecto al actual, ingresos +20 %, pedidos −20 % y ticket +50 %.
export const PREVIOUS_DASHBOARD: TransactionsDashboardDto = {
  kpis: { total_ingresos: 100, total_pedidos: 25, ticket_promedio: 4 },
  por_dia: [{ dia: '2026-02-27', pedidos: 25, ingresos: 100 }],
  por_hora: [{ hora: 19, pedidos: 25 }],
  ranking_bebidas: [{ bebida: 'Ron con Cola', pedidos: 25, ingresos: 100 }],
};

export const EMPTY_DASHBOARD: TransactionsDashboardDto = {
  kpis: { total_ingresos: 0, total_pedidos: 0, ticket_promedio: 0 },
  por_dia: [],
  por_hora: [],
  ranking_bebidas: [],
};

// Genera n transacciones; `offset` permite distinguir una página de otra por el nombre de la bebida.
export const makeTransactions = (
  count: number,
  offset = 0,
): TransactionItemDto[] =>
  Array.from({ length: count }, (_, index) => ({
    fecha: '2026-03-07T23:30:00+00:00',
    item: `Bebida ${offset + index + 1}`,
    ingreso: 5.5,
  }));

export const TRANSACTIONS_PAGE: TransactionsPageDto = {
  total: 2,
  items: [
    {
      fecha: '2026-03-07T23:30:00+00:00',
      item: 'Mojito Clásico',
      ingreso: 5.5,
    },
    { fecha: '2026-03-05T18:10:00+00:00', item: 'Ron con Cola', ingreso: 6.6 },
  ],
};
