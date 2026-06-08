'use client';

import { useEffect, useState } from 'react';

/**
 * Devuelve una versión retrasada (debounced) de `value`. El valor devuelto solo
 * se actualiza cuando `value` deja de cambiar durante `delayMs` milisegundos.
 *
 * Útil para evitar trabajo en cada pulsación de tecla (p.ej. filtrar una lista
 * grande mientras el usuario escribe en un buscador). El input sigue siendo
 * responsivo; solo el valor consumido aguas abajo se debouncea.
 */
export function useDebounce<T>(value: T, delayMs = 250): T {
  const [debounced, setDebounced] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
