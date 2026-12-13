// src/pages/DrinksCatalogTable.tsx
import { DataTable, type Column } from '../components/DataTable.component';
import { Loading } from '../components/Loading.component';
import type { GetItemDetailDto } from '../types/drinks.dto';

interface DrinksCatalogTableProps {
  drinks: GetItemDetailDto[];
  isLoading: boolean;
  deletingId: number | null;
  onDelete: (idItem: number) => void;
}

function TrashIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-6 w-6"
      aria-hidden="true"
    >
      <path d="M3 6h18" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </svg>
  );
}

export default function DrinksCatalogTable({
  drinks,
  isLoading,
  deletingId,
  onDelete,
}: DrinksCatalogTableProps) {
  const columns: Column<GetItemDetailDto>[] = [
    { header: 'Código Modbus', cell: (drink) => drink.codigo_modbus },
    { header: 'Bebida', cell: (drink) => drink.nombre_item },
    { header: 'Ingredientes', cell: (drink) => drink.ingredientes },
    {
      header: 'Acciones',
      align: 'center',
      cell: (drink) => (
        <button
          type="button"
          aria-label={`Eliminar ${drink.nombre_item}`}
          disabled={deletingId === drink.id_item}
          onClick={() => onDelete(drink.id_item)}
          className="rounded-md p-2 text-red-600 transition hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
        >
          <TrashIcon />
        </button>
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className="text-xl text-slate-700">
        <Loading size="lg" centered />
      </div>
    );
  }

  return (
    <DataTable
      caption="Catálogo de bebidas"
      columns={columns}
      rows={drinks}
      getRowKey={(drink) => String(drink.id_item)}
      emptyMessage="Todavía no hay bebidas en el catálogo."
    />
  );
}
