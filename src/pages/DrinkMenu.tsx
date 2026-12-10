import { DataTable, type Column } from '../components/DataTable.component';
import { EditablePriceCell } from '../components/EditablePriceCell.component';
import { Loading } from '../components/Loading.component';
import { Switch } from '../components/Switch.component';
import { useDrinks } from '../hooks/useDrinks';
import { useUpdateDrinkPrice } from '../hooks/useUpdateDrinkPrice';
import type { DrinkItem } from '../types/drinks.dto';

interface DrinkMenuProps {
  cobotId: string;
}

export default function DrinkMenu({ cobotId }: DrinkMenuProps) {
  const { drinks, isLoading, error, pendingNames, toggleDrink, patchDrink } =
    useDrinks(cobotId);

  const priceEditor = useUpdateDrinkPrice({
    cobotId,
    onUpdated: patchDrink,
    blockedNames: pendingNames,
  });

  const columns: Column<DrinkItem>[] = [
    { header: 'Código Modbus', cell: (drink) => drink.codigo_modbus },
    { header: 'Bebida', cell: (drink) => drink.nombre_item },
    {
      header: 'Precio',
      cell: (drink) => (
        <EditablePriceCell
          drinkName={drink.nombre_item}
          price={drink.precio_item}
          isEditing={priceEditor.isEditing(drink.nombre_item)}
          value={priceEditor.editingValue}
          isBusy={priceEditor.isBusy(drink.nombre_item)}
          onStartEdit={() => priceEditor.startEdit(drink)}
          onChange={priceEditor.changeValue}
          onSave={() => priceEditor.savePrice(drink)}
          onCancel={priceEditor.cancelEdit}
        />
      ),
    },
    {
      header: 'Disponibilidad',
      align: 'center',
      cell: (drink) => (
        <Switch
          label={`Disponibilidad de ${drink.nombre_item}`}
          checked={drink.estado}
          disabled={priceEditor.isBusy(drink.nombre_item)}
          onChange={(next) => toggleDrink(drink.nombre_item, next)}
        />
      ),
    },
  ];

  return (
    <section className="w-full">
      {isLoading ? (
        <div className="text-xl text-slate-700">
          <Loading size="lg" centered />
        </div>
      ) : error ? (
        <p role="alert" className="text-lg font-medium text-red-600">
          {error}
        </p>
      ) : (
        <DataTable
          caption="Bebidas del menú"
          columns={columns}
          rows={drinks}
          getRowKey={(drink) => drink.nombre_item}
          emptyMessage="Este cobot todavía no tiene bebidas."
        />
      )}
    </section>
  );
}
