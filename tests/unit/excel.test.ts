import ExcelJS from 'exceljs';
import { describe, expect, it, vi } from 'vitest';
import {
  buildWorkbook,
  downloadExcel,
  sanitizeFileName,
  toExcelLocalDate,
  type ExcelReport,
} from '../../src/utils/excel';

interface Row {
  nombre: string;
  monto: number;
  fecha: Date;
}

const REPORT: ExcelReport<Row> = {
  fileName: 'prueba',
  sheetName: 'Datos',
  columns: [
    { header: 'Nombre', width: 20, value: (row) => row.nombre },
    { header: 'Monto', width: 12, value: (row) => row.monto, numFmt: '0.00' },
    { header: 'Fecha', width: 22, value: (row) => row.fecha },
  ],
  rows: [
    {
      nombre: 'Mojito',
      monto: 5.5,
      fecha: new Date(Date.UTC(2026, 2, 1, 9, 30)),
    },
    {
      nombre: '=SUMA(A1)',
      monto: 6,
      fecha: new Date(Date.UTC(2026, 2, 2, 18, 5)),
    },
  ],
  filters: [
    ['Cobot', 'Cobot JAKA'],
    ['Desde', '01/03/2026'],
  ],
};

describe('toExcelLocalDate', () => {
  it('conserva los campos locales como si fueran UTC, para que Excel muestre la hora local', () => {
    const local = new Date(2026, 2, 1, 5, 10, 20);

    const result = toExcelLocalDate(local);

    expect(result.getUTCFullYear()).toBe(2026);
    expect(result.getUTCMonth()).toBe(2);
    expect(result.getUTCDate()).toBe(1);
    expect(result.getUTCHours()).toBe(5);
    expect(result.getUTCMinutes()).toBe(10);
    expect(result.getUTCSeconds()).toBe(20);
  });
});

describe('sanitizeFileName', () => {
  it('quita tildes, espacios y símbolos', () => {
    expect(sanitizeFileName('Eventos Cobot Ñoño/2026')).toBe(
      'Eventos_Cobot_Nono_2026',
    );
  });

  it('no deja el nombre vacío', () => {
    expect(sanitizeFileName('///')).toBe('reporte');
  });
});

describe('buildWorkbook', () => {
  it('crea la hoja de datos con encabezados, filas y filtro automático', async () => {
    const workbook = await buildWorkbook(REPORT);
    const sheet = workbook.getWorksheet('Datos')!;

    expect(sheet.getRow(1).values).toEqual([
      undefined,
      'Nombre',
      'Monto',
      'Fecha',
    ]);
    expect(sheet.rowCount).toBe(3);
    expect(sheet.getRow(2).getCell(1).value).toBe('Mojito');
    expect(sheet.getRow(2).getCell(2).value).toBe(5.5);
    expect(sheet.getRow(1).font?.bold).toBe(true);
    expect(sheet.views[0]).toMatchObject({ state: 'frozen', ySplit: 1 });
    expect(sheet.autoFilter).toBeTruthy();
  });

  it('aplica el formato numérico de cada columna', async () => {
    const workbook = await buildWorkbook(REPORT);
    const sheet = workbook.getWorksheet('Datos')!;

    expect(sheet.getRow(2).getCell(2).numFmt).toBe('0.00');
  });

  it('un texto que parece fórmula se guarda como texto, no como fórmula', async () => {
    const workbook = await buildWorkbook(REPORT);
    const cell = workbook.getWorksheet('Datos')!.getRow(3).getCell(1);

    expect(cell.value).toBe('=SUMA(A1)');
    expect(cell.type).toBe(ExcelJS.ValueType.String);
  });

  it('agrega la hoja "Filtros" con los filtros aplicados', async () => {
    const workbook = await buildWorkbook(REPORT);
    const sheet = workbook.getWorksheet('Filtros')!;

    expect(sheet.getRow(2).values).toEqual([undefined, 'Cobot', 'Cobot JAKA']);
    expect(sheet.getRow(3).values).toEqual([undefined, 'Desde', '01/03/2026']);
  });

  it('sin filas genera solo los encabezados', async () => {
    const workbook = await buildWorkbook({ ...REPORT, rows: [] });

    expect(workbook.getWorksheet('Datos')!.rowCount).toBe(1);
  });
});

describe('downloadExcel', () => {
  it('descarga un .xlsx con el nombre indicado y libera la URL temporal', async () => {
    const createObjectURL = vi.fn<(blob: Blob) => string>(() => 'blob:prueba');
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(function (this: HTMLAnchorElement) {
        expect(this.download).toBe('prueba.xlsx');
        expect(this.href).toBe('blob:prueba');
      });

    await downloadExcel(REPORT);

    expect(click).toHaveBeenCalledTimes(1);
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    const blob = createObjectURL.mock.calls[0][0];
    expect(blob.type).toBe(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    expect(blob.size).toBeGreaterThan(0);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:prueba');
    expect(document.querySelector('a[download]')).toBeNull();
  });
});
