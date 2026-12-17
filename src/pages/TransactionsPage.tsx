import { useState } from 'react';
import { Button } from '../components/Button.component';
import { DailyIncomeChart } from '../components/charts/DailyIncomeChart.component';
import { DrinksRankingChart } from '../components/charts/DrinksRankingChart.component';
import { HourlyOrdersChart } from '../components/charts/HourlyOrdersChart.component';
import { DataTable, type Column } from '../components/DataTable.component';
import { DateInput } from '../components/DateInput.component';
import { ExportExcelButton } from '../components/ExportExcelButton.component';
import { Loading, Spinner } from '../components/Loading.component';
import { Pagination } from '../components/Pagination.component';
import { SelectList } from '../components/SelectList.component';
import { StatCard } from '../components/Statcard.component.tsx';
import { getAllTransactions } from '../api/transactions.request';
import { useCobots } from '../hooks/useCobot';
import { useExcelExport } from '../hooks/useExcelExport';
import { useTransactionsDashboard } from '../hooks/useTransactionsDashboard';
import { useTransactionsPage } from '../hooks/useTransactionsPage';
import type { TransactionItemDto } from '../types/transactions.dto';
import {
  addDays,
  countDaysInclusive,
  formatDateTime,
  toDateInputValue,
} from '../utils/date';
import { downloadExcel } from '../utils/excel';
import { formatCurrency } from '../utils/format';
import { buildTransactionsReport } from '../utils/reports';
import { fillDays, fillHours, percentChange } from '../utils/transactions';

const PAGE_SIZE = 10;
const DEFAULT_RANGE_DAYS = 7;
const MAX_RANGE_DAYS = 366;

interface TransactionRow extends TransactionItemDto {
  rowKey: string;
}

const COLUMNS: Column<TransactionRow>[] = [
  {
    header: 'Fecha y hora',
    cell: (row) => (
      <span className="whitespace-nowrap">{formatDateTime(row.fecha)}</span>
    ),
  },
  { header: 'Bebida', cell: (row) => row.item },
  {
    header: 'Ingreso',
    cell: (row) => formatCurrency(row.ingreso),
    align: 'right',
  },
];

function getRangeError(dateFrom: string, dateTo: string): string | null {
  if (!dateFrom || !dateTo) return 'Seleccione la fecha inicial y la final.';
  if (dateFrom > dateTo) {
    return 'La fecha inicial no puede ser posterior a la fecha final.';
  }
  if (countDaysInclusive(dateFrom, dateTo) > MAX_RANGE_DAYS) {
    return `El rango máximo es de ${MAX_RANGE_DAYS} días.`;
  }
  return null;
}

export default function TransactionsPage() {
  const { cobots, isLoading: cobotsLoading, error: cobotsError } = useCobots();
  const [cobotId, setCobotId] = useState('');
  const [dateFrom, setDateFrom] = useState(() =>
    toDateInputValue(addDays(new Date(), -(DEFAULT_RANGE_DAYS - 1))),
  );
  const [dateTo, setDateTo] = useState(() => toDateInputValue(new Date()));
  const [page, setPage] = useState(1);

  const rangeError = getRangeError(dateFrom, dateTo);
  const filters = { cobotId, dateFrom, dateTo };
  const canQuery = cobotId !== '' && rangeError === null;

  const dashboard = useTransactionsDashboard(filters, rangeError === null);
  const table = useTransactionsPage(
    filters,
    page,
    PAGE_SIZE,
    rangeError === null,
  );

  // Cambiar un filtro devuelve la tabla a la primera página.
  const withPageReset =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };

  const handleRefresh = () => {
    setPage(1);
    dashboard.refresh();
    table.refresh();
  };

  const exporter = useExcelExport();
  // El reporte incluye todas las transacciones del filtro, no solo la página visible.
  const handleExport = () =>
    exporter.runExport(async () => {
      const transactions = await getAllTransactions(filters);
      await downloadExcel(
        buildTransactionsReport(transactions, {
          cobotId,
          cobotName: cobots.find((cobot) => cobot.id_cobot === cobotId)
            ?.nombre_cobot,
          dateFrom,
          dateTo,
        }),
      );
    });

  const options = cobots.map((cobot) => ({
    value: cobot.id_cobot,
    label: cobot.nombre_cobot,
  }));

  const isFetching = dashboard.isFetching || table.isFetching;
  const current = dashboard.data?.current;
  const previous = dashboard.data?.previous;
  const topDrink = current?.ranking_bebidas[0];

  const delta = (
    select: (kpis: NonNullable<typeof current>['kpis']) => number,
  ) =>
    current && previous
      ? percentChange(select(current.kpis), select(previous.kpis))
      : null;

  const rows: TransactionRow[] = (table.data?.items ?? []).map(
    (item, index) => ({
      ...item,
      rowKey: `${page}-${index}`,
    }),
  );

  const error = dashboard.error ?? table.error;

  return (
    <section className="w-full">
      <h1 className="text-3xl font-bold text-black sm:text-4xl xl:text-5xl">
        Monitoreo de transacciones
      </h1>

      <div className="mt-8 mb-6 grid gap-6 lg:grid-cols-3 xl:mt-10">
        <SelectList
          label="Cobot"
          options={options}
          value={cobotId}
          onChange={withPageReset(setCobotId)}
          placeholder="Seleccione un cobot"
          searchPlaceholder="Buscar cobot..."
          emptyMessage="No hay cobots que coincidan"
          isLoading={cobotsLoading}
        />
        <DateInput
          label="Desde"
          value={dateFrom}
          max={dateTo || undefined}
          onChange={withPageReset(setDateFrom)}
        />
        <DateInput
          label="Hasta"
          value={dateTo}
          min={dateFrom || undefined}
          onChange={withPageReset(setDateTo)}
        />
      </div>

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <p className="text-base text-slate-600">
          Los días y las horas se calculan en tu zona horaria.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <ExportExcelButton
            onClick={handleExport}
            disabled={!canQuery || isFetching || !table.data?.total}
            isExporting={exporter.isExporting}
          />
          <Button
            variant="outline-neutral"
            size="lg"
            onClick={handleRefresh}
            disabled={!canQuery || isFetching}
          >
            {isFetching && <Spinner className="size-5" />}
            Actualizar
          </Button>
        </div>
      </div>

      {exporter.error && (
        <p role="alert" className="mb-6 text-lg font-medium text-red-600">
          {exporter.error}
        </p>
      )}

      {rangeError && (
        <p role="alert" className="mb-6 text-lg font-medium text-red-600">
          {rangeError}
        </p>
      )}

      {cobotsError ? (
        <p role="alert" className="text-lg font-medium text-red-600">
          {cobotsError}
        </p>
      ) : cobotId === '' ? (
        <p className="text-xl text-slate-700">
          Elija un cobot para ver sus transacciones.
        </p>
      ) : rangeError ? null : (
        <>
          {error && (
            <p role="alert" className="mb-6 text-lg font-medium text-red-600">
              {error}
            </p>
          )}

          {dashboard.isLoading ? (
            <Loading centered />
          ) : (
            current && (
              <div
                className={
                  isFetching
                    ? 'opacity-60 transition-opacity'
                    : 'transition-opacity'
                }
              >
                <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
                  <StatCard
                    label="Ingresos totales"
                    value={formatCurrency(current.kpis.total_ingresos)}
                    delta={delta((k) => k.total_ingresos)}
                  />
                  <StatCard
                    label="Pedidos completados"
                    value={String(current.kpis.total_pedidos)}
                    delta={delta((k) => k.total_pedidos)}
                  />
                  <StatCard
                    label="Ticket promedio"
                    value={formatCurrency(current.kpis.ticket_promedio)}
                    delta={delta((k) => k.ticket_promedio)}
                  />
                  <StatCard
                    label="Bebida más vendida"
                    value={topDrink?.bebida ?? '—'}
                    hint={topDrink ? `${topDrink.pedidos} pedidos` : undefined}
                  />
                </div>

                <div className="mt-6 grid gap-6 xl:grid-cols-2">
                  <DailyIncomeChart
                    className="xl:col-span-2"
                    data={fillDays(current.por_dia, dateFrom, dateTo)}
                    isEmpty={current.kpis.total_pedidos === 0}
                  />
                  <HourlyOrdersChart
                    data={fillHours(current.por_hora)}
                    isEmpty={current.kpis.total_pedidos === 0}
                  />
                  <DrinksRankingChart data={current.ranking_bebidas} />
                </div>
              </div>
            )
          )}

          {table.data && (
            <div
              className={
                isFetching
                  ? 'opacity-60 transition-opacity'
                  : 'transition-opacity'
              }
            >
              <h2 className="mt-10 mb-4 text-2xl font-bold text-black">
                Últimas transacciones
              </h2>
              <DataTable
                caption="Transacciones del cobot seleccionado, de la más reciente a la más antigua"
                columns={COLUMNS}
                rows={rows}
                getRowKey={(row) => row.rowKey}
                emptyMessage="No hay transacciones en este periodo."
              />
              <Pagination
                page={page}
                pageSize={PAGE_SIZE}
                totalItems={table.data.total}
                onPageChange={setPage}
              />
            </div>
          )}
        </>
      )}
    </section>
  );
}
