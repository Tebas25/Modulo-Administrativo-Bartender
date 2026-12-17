import { useState } from 'react';
import { Button } from '../components/Button.component';
import { DataTable, type Column } from '../components/DataTable.component';
import { DateInput } from '../components/DateInput.component';
import { EventTypeBadge } from '../components/EventTypeBadge.component';
import { ExportExcelButton } from '../components/ExportExcelButton.component';
import { Loading, Spinner } from '../components/Loading.component';
import { Pagination } from '../components/Pagination.component.tsx';
import { SelectList } from '../components/SelectList.component';
import { Switch } from '../components/Switch.component';
import { ToggleChips } from '../components/ToggleChips.component';
import { EVENT_TYPE_OPTIONS } from '../constants/events.constants';
import { useCobots } from '../hooks/useCobot';
import { useEvents } from '../hooks/useEvents';
import { useExcelExport } from '../hooks/useExcelExport';
import type { EventDto, EventType } from '../types/events.dto';
import { formatDateTime } from '../utils/date';
import { downloadExcel } from '../utils/excel';
import { buildEventsReport } from '../utils/reports';

const PAGE_SIZE = 15;
const AUTO_REFRESH_MS = 15_000;

interface EventRow extends EventDto {
  rowKey: string;
}

const COLUMNS: Column<EventRow>[] = [
  {
    header: 'Fecha y hora',
    cell: (row) => (
      <span className="whitespace-nowrap">{formatDateTime(row.fecha)}</span>
    ),
  },
  { header: 'Tipo', cell: (row) => <EventTypeBadge type={row.tipo_evento} /> },
  { header: 'ID evento', cell: (row) => row.evento_id },
  { header: 'Descripción', cell: (row) => row.descripcion },
];

export default function EventsPage() {
  const { cobots, isLoading: cobotsLoading, error: cobotsError } = useCobots();
  const [cobotId, setCobotId] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [types, setTypes] = useState<EventType[]>([]);
  const [page, setPage] = useState(1);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const invalidRange = dateFrom !== '' && dateTo !== '' && dateFrom > dateTo;

  const { events, error, isLoading, isRefreshing, refresh } = useEvents(
    { cobotId, dateFrom, dateTo, types },
    {
      enabled: !invalidRange,
      autoRefreshMs: autoRefresh ? AUTO_REFRESH_MS : 0,
    },
  );

  // Cambiar un filtro devuelve la tabla a la primera página.
  const withPageReset =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPage(1);
    };

  const options = cobots.map((cobot) => ({
    value: cobot.id_cobot,
    label: cobot.nombre_cobot,
  }));

  const pageCount = Math.max(1, Math.ceil(events.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * PAGE_SIZE;
  const rows: EventRow[] = events
    .slice(start, start + PAGE_SIZE)
    .map((event, index) => ({ ...event, rowKey: String(start + index) }));

  const canQuery = cobotId !== '' && !invalidRange;

  const exporter = useExcelExport();
  const handleExport = () =>
    exporter.runExport(() =>
      downloadExcel(
        buildEventsReport(events, {
          cobotId,
          cobotName: cobots.find((cobot) => cobot.id_cobot === cobotId)
            ?.nombre_cobot,
          dateFrom,
          dateTo,
          types,
        }),
      ),
    );

  return (
    <section className="w-full">
      <h1 className="text-3xl font-bold text-black sm:text-4xl xl:text-5xl">
        Monitoreo de eventos
      </h1>

      <div className="mt-8 mb-8 grid gap-6 lg:grid-cols-3 xl:mt-10">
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

      {invalidRange && (
        <p role="alert" className="mb-6 text-lg font-medium text-red-600">
          La fecha inicial no puede ser posterior a la fecha final.
        </p>
      )}

      <div className="mb-8">
        <ToggleChips
          label="Tipo de evento"
          options={EVENT_TYPE_OPTIONS}
          selected={types}
          onChange={withPageReset(setTypes)}
        />
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <label className="flex items-center gap-3 text-lg font-medium text-slate-800">
          <Switch
            checked={autoRefresh}
            onChange={setAutoRefresh}
            label="Actualizar automáticamente cada 15 segundos"
            disabled={!canQuery}
          />
          Actualizar automáticamente
        </label>

        <div className="flex flex-wrap items-center gap-4">
          <ExportExcelButton
            onClick={handleExport}
            disabled={!canQuery || isLoading || events.length === 0}
            isExporting={exporter.isExporting}
          />
          <Button
            variant="outline-neutral"
            size="lg"
            onClick={refresh}
            disabled={!canQuery || isLoading || isRefreshing}
          >
            {isRefreshing && <Spinner className="size-5" />}
            Actualizar
          </Button>
        </div>
      </div>

      {exporter.error && (
        <p role="alert" className="mb-6 text-lg font-medium text-red-600">
          {exporter.error}
        </p>
      )}

      {cobotsError ? (
        <p role="alert" className="text-lg font-medium text-red-600">
          {cobotsError}
        </p>
      ) : cobotId === '' ? (
        <p className="text-xl text-slate-700">
          Elija un cobot para ver sus eventos.
        </p>
      ) : invalidRange ? null : isLoading ? (
        <Loading centered />
      ) : (
        <>
          {error && (
            <p role="alert" className="mb-4 text-lg font-medium text-red-600">
              {error}
            </p>
          )}
          {(events.length > 0 || !error) && (
            <DataTable
              caption="Eventos registrados por el cobot seleccionado"
              columns={COLUMNS}
              rows={rows}
              getRowKey={(row) => row.rowKey}
              emptyMessage="No hay eventos que coincidan con los filtros."
            />
          )}
          <Pagination
            page={currentPage}
            pageSize={PAGE_SIZE}
            totalItems={events.length}
            onPageChange={setPage}
          />
        </>
      )}
    </section>
  );
}
