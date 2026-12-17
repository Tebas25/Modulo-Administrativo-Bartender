import { useCallback, useEffect, useRef, useState } from 'react';
import { EXPORT_ERROR_MESSAGES } from '../constants/endpoints.constants';

/** Ejecuta una exportación y expone si está en curso y si falló. */
export function useExcelExport() {
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const runExport = useCallback(async (task: () => Promise<void>) => {
    setIsExporting(true);
    setError(null);
    try {
      await task();
    } catch {
      if (mounted.current) setError(EXPORT_ERROR_MESSAGES.failed);
    } finally {
      if (mounted.current) setIsExporting(false);
    }
  }, []);

  return { isExporting, error, runExport };
}
