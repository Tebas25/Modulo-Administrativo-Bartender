import { useState, type ReactNode } from 'react';
import { Button } from '../Button.component';
import { DataTable, type Column } from '../DataTable.component';
import { cn } from '../../utils/cn';

interface ChartCardProps<T> {
  title: string;
  description?: string;
  actions?: ReactNode;
  isEmpty: boolean;
  emptyMessage: string;
  columns: Column<T>[];
  rows: T[];
  getRowKey: (row: T) => string;
  className?: string;
  children: ReactNode;
}

export function ChartCard<T>({
  title,
  description,
  actions,
  isEmpty,
  emptyMessage,
  columns,
  rows,
  getRowKey,
  className,
  children,
}: ChartCardProps<T>) {
  const [showTable, setShowTable] = useState(false);

  return (
    <section
      className={cn(
        'rounded-2xl border border-slate-200 bg-white p-6 shadow-sm',
        className,
      )}
    >
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-black">{title}</h2>
          {description && (
            <p className="mt-1 text-base text-slate-600">{description}</p>
          )}
        </div>
        <div className="flex items-center gap-3">
          {actions}
          {!isEmpty && (
            <Button
              variant="outline-neutral"
              size="sm"
              aria-pressed={showTable}
              onClick={() => setShowTable((value) => !value)}
            >
              {showTable ? 'Ver gráfico' : 'Ver tabla'}
            </Button>
          )}
        </div>
      </header>

      {isEmpty ? (
        <p className="py-12 text-center text-lg text-slate-500">
          {emptyMessage}
        </p>
      ) : showTable ? (
        <div className="max-h-96 overflow-y-auto">
          <DataTable
            caption={title}
            columns={columns}
            rows={rows}
            getRowKey={getRowKey}
          />
        </div>
      ) : (
        children
      )}
    </section>
  );
}
