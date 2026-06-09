'use client';

import { sportsCatalogDict, useDict } from '@/lib/i18n-admin';
import { useState } from 'react';
import { useCatalog } from '../_components/catalog-context';
import {
  CatalogTable,
  CountBadge,
  EditCell,
  NameCell,
  RelationCell,
  Th,
} from '../_components/catalog-table';

// Sub-ruta `/es/admin/sports-catalog/disciplines` — solo la tabla de disciplinas.
// Relación Deporte resuelta a NOMBRE vía sportNameById (lookup del context).
export default function DisciplinesTabPage() {
  const t = useDict(sportsCatalogDict);
  const { disciplines, sportNameById, openCreate, openEdit } = useCatalog();
  const { rows, loading, error } = disciplines;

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
      createLabel={t.create.discipline}
      onCreate={() => openCreate('discipline')}
      head={
        <>
          <Th>{t.columns.name}</Th>
          <Th>{t.columns.sport}</Th>
          <Th align="right">{t.columns.exercises}</Th>
          <Th align="right">{t.columns.actions}</Th>
        </>
      }
    >
      {filtered.map((d) => (
        <tr key={d.id} className="border-t border-[color:var(--color-border-soft)]">
          <NameCell>{d.name}</NameCell>
          <RelationCell>{sportNameById.get(d.sportId) ?? '—'}</RelationCell>
          <td className="px-3 py-2 text-right">
            <CountBadge value={d.exerciseIds.length} />
          </td>
          <EditCell label={t.actions.edit} onEdit={() => openEdit('discipline', d)} />
        </tr>
      ))}
    </CatalogTable>
  );
}
