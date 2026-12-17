import { EVENT_TYPE_LABELS } from '../constants/events.constants';
import type { EventDto, EventType } from '../types/events.dto';
import type { TransactionItemDto } from '../types/transactions.dto';
import { parseBackendDate } from './date';
import {
  EXCEL_DATE_TIME_FORMAT,
  sanitizeFileName,
  toExcelLocalDate,
  type ExcelColumn,
  type ExcelReport,
} from './excel';

interface ReportContext {
  cobotId: string;
  /** Nombre visible del cobot; si falta se usa el id. */
  cobotName?: string;
  dateFrom: string;
  dateTo: string;
}

/** 'YYYY-MM-DD' → 'DD/MM/YYYY'. Vacío significa que no se filtró. */
const displayDay = (day: string) =>
  day === '' ? 'Sin límite' : day.split('-').reverse().join('/');

const dateTimeCell = (value: string) =>
  toExcelLocalDate(parseBackendDate(value));

const fileName = (
  prefix: string,
  { cobotId, dateFrom, dateTo }: ReportContext,
) =>
  sanitizeFileName(
    [prefix, cobotId, dateFrom || 'inicio', dateTo || 'hoy'].join('_'),
  );

const commonFilters = (
  context: ReportContext,
  total: number,
): [string, string][] => [
  ['Cobot', context.cobotName || context.cobotId],
  ['Desde', displayDay(context.dateFrom)],
  ['Hasta', displayDay(context.dateTo)],
  ['Total de registros', String(total)],
  [
    'Generado el',
    new Intl.DateTimeFormat('es-EC', {
      dateStyle: 'medium',
      timeStyle: 'medium',
    }).format(new Date()),
  ],
];

const EVENT_COLUMNS: ExcelColumn<EventDto>[] = [
  {
    header: 'Fecha y hora',
    width: 22,
    value: (row) => dateTimeCell(row.fecha),
    numFmt: EXCEL_DATE_TIME_FORMAT,
  },
  {
    header: 'Tipo',
    width: 16,
    value: (row) => EVENT_TYPE_LABELS[row.tipo_evento] ?? row.tipo_evento,
  },
  { header: 'ID evento', width: 16, value: (row) => row.evento_id },
  { header: 'Descripción', width: 70, value: (row) => row.descripcion },
];

export function buildEventsReport(
  events: EventDto[],
  context: ReportContext & { types: EventType[] },
): ExcelReport<EventDto> {
  const filters = commonFilters(context, events.length);
  filters.splice(3, 0, [
    'Tipos de evento',
    context.types.length > 0
      ? context.types.map((type) => EVENT_TYPE_LABELS[type]).join(', ')
      : 'Todos',
  ]);

  return {
    fileName: fileName('eventos', context),
    sheetName: 'Eventos',
    columns: EVENT_COLUMNS,
    rows: events,
    filters,
  };
}

const TRANSACTION_COLUMNS: ExcelColumn<TransactionItemDto>[] = [
  {
    header: 'Fecha y hora',
    width: 22,
    value: (row) => dateTimeCell(row.fecha),
    numFmt: EXCEL_DATE_TIME_FORMAT,
  },
  { header: 'Bebida', width: 32, value: (row) => row.item },
  {
    header: 'Ingreso (USD)',
    width: 16,
    value: (row) => row.ingreso,
    numFmt: '"$"#,##0.00',
  },
];

export function buildTransactionsReport(
  transactions: TransactionItemDto[],
  context: ReportContext,
): ExcelReport<TransactionItemDto> {
  return {
    fileName: fileName('transacciones', context),
    sheetName: 'Transacciones',
    columns: TRANSACTION_COLUMNS,
    rows: transactions,
    filters: commonFilters(context, transactions.length),
  };
}
