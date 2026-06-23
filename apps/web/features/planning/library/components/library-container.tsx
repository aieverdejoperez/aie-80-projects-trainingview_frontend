'use client';

// library-container.tsx — wiring de planning/library. Cablea useLibraryQuery con
// el filtro de búsqueda (estado local) y renderiza <LibraryView/>. El término `q`
// se pasa al contrato (el backend/MSW filtra) — sin lógica de presentación aquí.

import { useState } from 'react';
import type { LibraryItem } from '../api/contracts/library.contract';
import { useLibraryQuery } from '../api/queries';
import { LibraryView } from './library-view';

export function LibraryContainer() {
  const [query, setQuery] = useState('');
  const trimmed = query.trim();
  const { data, isPending, isError } = useLibraryQuery(trimmed ? { q: trimmed } : undefined);

  const handleOpen = (_item: LibraryItem) => {
    // v0 estructura-antes-de-mockup: la navegación al detalle se cableará cuando
    // exista el frame de detalle. El evento ya se emite desde el <Button>.
  };

  return (
    <LibraryView
      items={data?.items ?? []}
      loading={isPending}
      error={isError}
      query={query}
      onQueryChange={setQuery}
      onOpen={handleOpen}
    />
  );
}
