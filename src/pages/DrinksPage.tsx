// src/pages/DrinksCatalogPage.tsx
import { useState } from 'react';
import { Button } from '../components/Button.component';
import { useDrinksCatalog } from '../hooks/useDrinksCatalog';
import DrinksCatalogTable from './DrinkCatalogTable';
import { useCobots } from '../hooks/useCobot';
import { CreateDrinkModal } from './CreateDrinkPage';
import type { GetItemDetailDto } from '../types/drinks.dto';
import { ConfirmDeleteDrinkModal } from './ConfirmDeleteDrinkModal';

export default function DrinksPage() {
  const { cobots, error } = useCobots();
  const { drinks, isLoading, deletingId, deleteDrink, reload } =
    useDrinksCatalog();
  const [isOpen, setOpen] = useState(false);
  const [drinkToDelete, setDrinkToDelete] = useState<GetItemDetailDto | null>(
    null,
  );

  const options = cobots.map((cobot) => ({
    value: cobot.id_cobot,
    label: cobot.nombre_cobot,
  }));

  const handleConfirmDelete = async () => {
    if (!drinkToDelete) return;
    await deleteDrink(drinkToDelete.id_item);
    setDrinkToDelete(null);
  };

  return (
    <section className="w-full">
      <h1 className="mb-8 text-3xl font-bold text-black sm:text-4xl xl:mb-10 xl:text-5xl">
        Catálogo de bebidas
      </h1>

      <div className="mt-8 mb-10 flex flex-col gap-4 lg:flex-row lg:items-end lg:gap-6 xl:mt-10 xl:mb-12">
        <div className="flex flex-col gap-3 sm:flex-row sm:gap-4 lg:ml-auto xl:gap-6">
          <Button
            variant="primary"
            size="xl"
            className="h-16 w-full px-8 whitespace-nowrap sm:w-auto"
            disabled={isLoading || !!error || options.length === 0}
            onClick={() => setOpen(true)}
          >
            Crear nueva bebida
          </Button>
        </div>
      </div>

      <DrinksCatalogTable
        drinks={drinks}
        isLoading={isLoading}
        deletingId={deletingId}
        onDelete={(idItem) =>
          setDrinkToDelete(drinks.find((d) => d.id_item === idItem) ?? null)
        }
      />

      {isOpen && (
        <CreateDrinkModal
          cobotOptions={options}
          onClose={() => setOpen(false)}
          onSuccess={() => {
            setOpen(false);
            reload();
          }}
        />
      )}

      {drinkToDelete && (
        <ConfirmDeleteDrinkModal
          drink={drinkToDelete}
          isDeleting={deletingId === drinkToDelete.id_item}
          onConfirm={handleConfirmDelete}
          onClose={() => setDrinkToDelete(null)}
        />
      )}
    </section>
  );
}
