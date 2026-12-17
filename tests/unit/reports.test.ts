import { describe, expect, it } from 'vitest';
import {
  buildEventsReport,
  buildTransactionsReport,
} from '../../src/utils/reports';
import { EVENTS } from '../helpers/events';
import { TRANSACTIONS_PAGE } from '../helpers/transactions';

const CONTEXT = {
  cobotId: 'CBT000T',
  cobotName: 'Cobot JAKA',
  dateFrom: '2026-03-01',
  dateTo: '2026-03-05',
};

const cells = <T>(
  report: { columns: { value: (row: T) => unknown }[] },
  row: T,
) => report.columns.map((column) => column.value(row));

describe('buildEventsReport', () => {
  it('arma las columnas igual que la tabla de la pantalla', () => {
    const report = buildEventsReport(EVENTS, { ...CONTEXT, types: [] });

    expect(report.columns.map((column) => column.header)).toEqual([
      'Fecha y hora',
      'Tipo',
      'ID evento',
      'Descripción',
    ]);
    expect(report.rows).toBe(EVENTS);
    expect(report.sheetName).toBe('Eventos');
  });

  it('traduce el tipo a su etiqueta y deja la hora como fecha local', () => {
    const report = buildEventsReport(EVENTS, { ...CONTEXT, types: [] });

    const [fecha, tipo, id, descripcion] = cells(report, EVENTS[1]);

    expect(tipo).toBe('Error robot');
    expect(id).toBe('EVT-002');
    expect(descripcion).toBe('Fallo al tomar la botella');
    const local = new Date('2026-03-01T10:05:00Z');
    expect((fecha as Date).getUTCHours()).toBe(local.getHours());
    expect((fecha as Date).getUTCMinutes()).toBe(local.getMinutes());
  });

  it('el nombre del archivo incluye cobot y rango, sin caracteres raros', () => {
    const report = buildEventsReport(EVENTS, { ...CONTEXT, types: [] });

    expect(report.fileName).toBe('eventos_CBT000T_2026-03-01_2026-03-05');
  });

  it('sin fechas el nombre usa "inicio" y "hoy" y los filtros dicen "Sin límite"', () => {
    const report = buildEventsReport(EVENTS, {
      ...CONTEXT,
      dateFrom: '',
      dateTo: '',
      types: [],
    });
    const filters = new Map(report.filters);

    expect(report.fileName).toBe('eventos_CBT000T_inicio_hoy');
    expect(filters.get('Desde')).toBe('Sin límite');
    expect(filters.get('Hasta')).toBe('Sin límite');
  });

  it('documenta los filtros aplicados en la hoja de filtros', () => {
    const report = buildEventsReport(EVENTS, {
      ...CONTEXT,
      types: ['ErrorRobot', 'Warning'],
    });
    const filters = new Map(report.filters);

    expect(filters.get('Cobot')).toBe('Cobot JAKA');
    expect(filters.get('Desde')).toBe('01/03/2026');
    expect(filters.get('Hasta')).toBe('05/03/2026');
    expect(filters.get('Tipos de evento')).toBe('Error robot, Advertencia');
    expect(filters.get('Total de registros')).toBe('2');
    expect(filters.has('Generado el')).toBe(true);
  });

  it('sin tipos elegidos indica "Todos"', () => {
    const report = buildEventsReport(EVENTS, { ...CONTEXT, types: [] });

    expect(new Map(report.filters).get('Tipos de evento')).toBe('Todos');
  });

  it('si no hay nombre de cobot usa el id', () => {
    const report = buildEventsReport(EVENTS, {
      ...CONTEXT,
      cobotName: undefined,
      types: [],
    });

    expect(new Map(report.filters).get('Cobot')).toBe('CBT000T');
  });
});

describe('buildTransactionsReport', () => {
  it('arma bebida e ingreso como número, con formato de dinero', () => {
    const report = buildTransactionsReport(TRANSACTIONS_PAGE.items, CONTEXT);

    expect(report.columns.map((column) => column.header)).toEqual([
      'Fecha y hora',
      'Bebida',
      'Ingreso (USD)',
    ]);
    const [, bebida, ingreso] = cells(report, TRANSACTIONS_PAGE.items[0]);
    expect(bebida).toBe('Mojito Clásico');
    expect(ingreso).toBe(5.5);
    expect(report.columns[2].numFmt).toBe('"$"#,##0.00');
  });

  it('nombra el archivo y documenta cobot, rango y total', () => {
    const report = buildTransactionsReport(TRANSACTIONS_PAGE.items, CONTEXT);
    const filters = new Map(report.filters);

    expect(report.fileName).toBe('transacciones_CBT000T_2026-03-01_2026-03-05');
    expect(report.sheetName).toBe('Transacciones');
    expect(filters.get('Cobot')).toBe('Cobot JAKA');
    expect(filters.get('Total de registros')).toBe('2');
  });
});
