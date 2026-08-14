import { useCallback, useEffect, useState } from 'react';

export interface CatalogList<T> {
  rows: T[];
  loading: boolean;
  error: boolean;
  errorMessage: string | null;
  reload: () => void;
}

export function useCatalogList<T>(loader: () => Promise<T[]>): CatalogList<T> {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const reload = useCallback(() => {
    setLoading(true);
    setError(false);
    setErrorMessage(null);
    loader()
      .then((data) => setRows(data))
      .catch((err) => {
        setError(true);
        setErrorMessage(err instanceof Error ? err.message : null);
      })
      .finally(() => setLoading(false));
  }, [loader]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { rows, loading, error, errorMessage, reload };
}
