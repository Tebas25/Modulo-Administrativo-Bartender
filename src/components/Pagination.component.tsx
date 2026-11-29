import { Button } from './Button.component';

interface PaginationProps {
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
}

export function Pagination({
  page,
  pageSize,
  totalItems,
  onPageChange,
}: PaginationProps) {
  if (totalItems === 0) return null;

  const pageCount = Math.max(1, Math.ceil(totalItems / pageSize));
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalItems);

  return (
    <nav
      aria-label="Paginación"
      className="mt-6 flex flex-wrap items-center justify-between gap-4"
    >
      <p className="text-lg text-slate-700">
        Mostrando {from}–{to} de {totalItems}
      </p>

      <div className="flex items-center gap-4">
        <Button
          variant="outline-neutral"
          size="lg"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Anterior
        </Button>
        <span className="text-lg font-medium text-slate-700">
          Página {page} de {pageCount}
        </span>
        <Button
          variant="outline-neutral"
          size="lg"
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
        >
          Siguiente
        </Button>
      </div>
    </nav>
  );
}
