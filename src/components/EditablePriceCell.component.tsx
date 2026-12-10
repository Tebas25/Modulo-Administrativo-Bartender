import type { KeyboardEvent } from 'react';
import { validatePrice } from '../hooks/useUpdateDrinkPrice';
import { CheckIcon, PencilIcon, XIcon } from 'lucide-react';

interface EditablePriceCellProps {
  drinkName: string;
  price: number;
  isEditing: boolean;
  value: string;
  isBusy: boolean;
  onStartEdit: () => void;
  onChange: (value: string) => void;
  onSave: () => void;
  onCancel: () => void;
}

// Reemplaza #ad7b3c por el token/color de tus botones si lo tienes definido
const iconButtonClass =
  'rounded-md p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ad7b3c] disabled:cursor-not-allowed disabled:opacity-40';

export const EditablePriceCell = ({
  drinkName,
  price,
  isEditing,
  value,
  isBusy,
  onStartEdit,
  onChange,
  onSave,
  onCancel,
}: EditablePriceCellProps) => {
  // ── Modo lectura ──
  if (!isEditing) {
    return (
      <div className="flex w-56 items-center gap-3 xl:w-64">
        <span className="tabular-nums">${price.toFixed(2)}</span>
        <button
          type="button"
          onClick={onStartEdit}
          disabled={isBusy}
          aria-label={`Editar precio de ${drinkName}`}
          title="Editar precio"
          className={`${iconButtonClass} text-slate-500 hover:bg-amber-50 hover:text-[#ad7b3c]`}
        >
          <PencilIcon className="h-5 w-5" />
        </button>
      </div>
    );
  }

  // ── Modo edición ──
  const validation = validatePrice(value);
  const showError = value.trim() !== '' && !validation.ok;

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!isBusy) onSave(); // si es inválido, el hook muestra el toast explicando por qué
    } else if (e.key === 'Escape') {
      e.preventDefault();
      if (!isBusy) onCancel();
    }
  };

  return (
    <div className="flex w-56 items-center gap-2 xl:w-64">
      <div
        className={`flex items-center rounded-md border px-2 py-1 focus-within:ring-2 ${
          showError
            ? 'border-red-500 focus-within:ring-red-300'
            : 'border-slate-300 focus-within:ring-[#ad7b3c]/40'
        }`}
      >
        <span className="text-slate-500" aria-hidden="true">
          $
        </span>
        <input
          type="text"
          inputMode="decimal"
          autoFocus
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={(e) => e.target.select()}
          onKeyDown={handleKeyDown}
          readOnly={isBusy}
          aria-label={`Nuevo precio de ${drinkName}`}
          aria-invalid={showError}
          title={!validation.ok ? validation.body : undefined}
          className="w-20 bg-transparent pl-1 tabular-nums outline-none"
        />
      </div>

      <button
        type="button"
        onClick={onSave}
        disabled={isBusy || !validation.ok}
        aria-label={`Guardar precio de ${drinkName}`}
        title={isBusy ? 'Guardando…' : 'Guardar'}
        className={`${iconButtonClass} text-[#ad7b3c] hover:bg-amber-50`}
      >
        <CheckIcon className="h-5 w-5" />
      </button>

      <button
        type="button"
        onClick={onCancel}
        disabled={isBusy}
        aria-label={`Cancelar edición de ${drinkName}`}
        title="Cancelar"
        className={`${iconButtonClass} text-slate-500 hover:bg-slate-100`}
      >
        <XIcon className="h-5 w-5" />
      </button>
    </div>
  );
};
