import { Button } from './Button.component';
import { Spinner } from './Loading.component';

interface ExportExcelButtonProps {
  onClick: () => void;
  disabled?: boolean;
  isExporting: boolean;
}

export function ExportExcelButton({
  onClick,
  disabled = false,
  isExporting,
}: ExportExcelButtonProps) {
  return (
    <Button
      variant="outline-success"
      size="lg"
      onClick={onClick}
      disabled={disabled || isExporting}
    >
      {isExporting && <Spinner className="size-5" />}
      Exportar a Excel
    </Button>
  );
}
