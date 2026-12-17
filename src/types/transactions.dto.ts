export interface DashboardKpisDto {
  total_ingresos: number;
  total_pedidos: number;
  ticket_promedio: number;
}

export interface DailySalesDto {
  /** 'YYYY-MM-DD' en la zona horaria enviada en `tz`. */
  dia: string;
  pedidos: number;
  ingresos: number;
}

export interface HourlyOrdersDto {
  /** 0-23 en la zona horaria enviada en `tz`. */
  hora: number;
  pedidos: number;
}

export interface DrinkSalesDto {
  bebida: string;
  pedidos: number;
  ingresos: number;
}

/** Respuesta de GET /transactions/dashboard. */
export interface TransactionsDashboardDto {
  kpis: DashboardKpisDto;
  por_dia: DailySalesDto[];
  por_hora: HourlyOrdersDto[];
  ranking_bebidas: DrinkSalesDto[];
}

export interface TransactionItemDto {
  /** ISO con zona horaria (UTC). */
  fecha: string;
  item: string;
  ingreso: number;
}

/** Respuesta de GET /get-transactions. */
export interface TransactionsPageDto {
  total: number;
  items: TransactionItemDto[];
}

/** Filtros de la pantalla. Las fechas son 'YYYY-MM-DD' (día local). */
export interface TransactionFilters {
  cobotId: string;
  dateFrom: string;
  dateTo: string;
}
