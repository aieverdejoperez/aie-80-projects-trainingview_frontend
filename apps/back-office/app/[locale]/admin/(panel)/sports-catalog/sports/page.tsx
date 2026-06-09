'use client';

import { sportsCatalogDict, useDict } from '@/lib/i18n-admin';
import { useState } from 'react';
import { useCatalog } from '../_components/catalog-context';
import { CatalogTable, EditCell, NameCell, Th } from '../_components/catalog-table';

// Sub-ruta `/es/admin/sports-catalog/sports` — solo la tabla de deportes. Listas +
// lookups + modal create/edit vienen del CatalogProvider (layout del catálogo).
export default function SportsTabPage() {
  const t = useDict(sportsCatalogDict);
  const { sports, openCreate, openEdit } = useCatalog();
  const { rows, loading, error } = sports;

  // Buscador en cliente: filtra por nombre la lista ya fetchada de esta sección.
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const filtered = q ? rows.filter((r) => r.name.toLowerCase().includes(q)) : rows;

  return (
    <CatalogTable
      t={t}
      count={filtered.length}
      searchValue={query}
      onSearchChange={setQuery}
      searchPlaceholder={t.search.placeholder}
      loading={loading}
      error={error}
      createLabel={t.create.sport}
      onCreate={() => openCreate('sport')}
      head={
        <>
          <Th>{t.columns.name}</Th>
          <Th align="right">{t.columns.actions}</Th>
        </>
      }
    >
      {filtered.map((s) => (
        <tr key={s.id} className="border-t border-[color:var(--color-border-soft)]">
          <NameCell>{s.name}</NameCell>
          <EditCell label={t.actions.edit} onEdit={() => openEdit('sport', s)} />
        </tr>
      ))}
    </CatalogTable>
  );
}
