import type { DailySalesDto, HourlyOrdersDto } from '../types/transactions.dto';
import {
  addDays,
  countDaysInclusive,
  formatShortDay,
  parseLocalDate,
  toDateInputValue,
} from './date';

export interface DayPoint {
  dia: string;
  label: string;
  pedidos: number;
  ingresos: number;
}

export interface HourPoint {
  hora: number;
  label: string;
  pedidos: number;
}

export function fillDays(
  rows: DailySalesDto[],
  dateFrom: string,
  dateTo: string,
): DayPoint[] {
  const byDay = new Map(rows.map((row) => [row.dia, row]));
  const start = parseLocalDate(dateFrom);

  return Array.from(
    { length: countDaysInclusive(dateFrom, dateTo) },
    (_, i) => {
      const dia = toDateInputValue(addDays(start, i));
      const row = byDay.get(dia);
      return {
        dia,
        label: formatShortDay(dia),
        pedidos: row?.pedidos ?? 0,
        ingresos: row?.ingresos ?? 0,
      };
    },
  );
}

export function fillHours(rows: HourlyOrdersDto[]): HourPoint[] {
  const byHour = new Map(rows.map((row) => [row.hora, row.pedidos]));
  return Array.from({ length: 24 }, (_, hora) => ({
    hora,
    label: `${hora}h`,
    pedidos: byHour.get(hora) ?? 0,
  }));
}

export function percentChange(
  current: number,
  previous: number,
): number | null {
  if (previous === 0) return null;
  return ((current - previous) / previous) * 100;
}
