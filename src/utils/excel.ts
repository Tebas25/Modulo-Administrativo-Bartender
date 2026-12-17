export type ExcelCell = string | number | Date;

export interface ExcelColumn<T> {
  header: string;
  width: number;
  value: (row: T) => ExcelCell;
  /** Formato de número o fecha de Excel, p. ej. '"$"#,##0.00'. */
  numFmt?: string;
}

export interface ExcelReport<T> {
  fileName: string;
  sheetName: string;
  columns: ExcelColumn<T>[];
  rows: T[];
  /** Filtros aplicados; se escriben en una segunda hoja "Filtros". */
  filters: [label: string, value: string][];
}

export const EXCEL_DATE_TIME_FORMAT = 'dd/mm/yyyy hh:mm:ss';

const XLSX_MIME =
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/**
 * Excel guarda las fechas sin zona horaria. Para que muestre la hora local del
 * usuario (y no la UTC), se crea una fecha cuyos campos UTC son los locales.
 */
export const toExcelLocalDate = (date: Date): Date =>
  new Date(
    Date.UTC(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
      date.getHours(),
      date.getMinutes(),
      date.getSeconds(),
    ),
  );

/** Quita lo que no sirve en un nombre de archivo y evita nombres vacíos. */
export const sanitizeFileName = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '') || 'reporte';

export async function buildWorkbook<T>(report: ExcelReport<T>) {
  // Se carga solo al exportar: ExcelJS es pesada y no debe estar en el bundle inicial.
  const module = await import('exceljs');
  const ExcelJS = module.default ?? module;

  const workbook = new ExcelJS.Workbook();
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(report.sheetName, {
    views: [{ state: 'frozen', ySplit: 1 }],
  });
  sheet.columns = report.columns.map((column) => ({
    header: column.header,
    width: column.width,
    style: column.numFmt ? { numFmt: column.numFmt } : {},
  }));
  sheet.getRow(1).font = { bold: true };
  sheet.getRow(1).alignment = { vertical: 'middle' };

  for (const row of report.rows) {
    sheet.addRow(report.columns.map((column) => column.value(row)));
  }

  if (report.columns.length > 0) {
    sheet.autoFilter = {
      from: { row: 1, column: 1 },
      to: { row: 1, column: report.columns.length },
    };
  }

  const filtersSheet = workbook.addWorksheet('Filtros');
  filtersSheet.columns = [
    { header: 'Filtro', width: 28 },
    { header: 'Valor', width: 48 },
  ];
  filtersSheet.getRow(1).font = { bold: true };
  for (const [label, value] of report.filters) {
    filtersSheet.addRow([label, value]);
  }

  return workbook;
}

function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function downloadExcel<T>(report: ExcelReport<T>) {
  const workbook = await buildWorkbook(report);
  const buffer = await workbook.xlsx.writeBuffer();
  saveBlob(new Blob([buffer], { type: XLSX_MIME }), `${report.fileName}.xlsx`);
}
