// src/pages/ConfirmDeleteDrinkModal.tsx
import { Button } from '../components/Button.component';
import { Modal } from '../components/Modal.component';
import type { GetItemDetailDto } from '../types/drinks.dto';

interface ConfirmDeleteDrinkModalProps {
  drink: GetItemDetailDto;
  isDeleting: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmDeleteDrinkModal({
  drink,
  isDeleting,
  onConfirm,
  onClose,
}: ConfirmDeleteDrinkModalProps) {
  return (
    <Modal
      title="Eliminar bebida"
      size="sm"
      onClose={onClose}
      isBusy={isDeleting}
      footer={
        <>
          <Button variant="destructive" onClick={onClose} disabled={isDeleting}>
            Cancelar
          </Button>
          <Button variant="primary" onClick={onConfirm} disabled={isDeleting}>
            {isDeleting ? 'Eliminando...' : 'Eliminar'}
          </Button>
        </>
      }
    >
      <p>
        ¿Seguro que deseas eliminar{' '}
        <span className="font-semibold text-black">{drink.nombre_item}</span>{' '}
        del catálogo? Esta acción no se puede deshacer.
      </p>
    </Modal>
  );
}
