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

// Sub-ruta `/es/admin/sports-catalog/exercises` — solo la tabla de ejercicios.
// Relación Deporte resuelta a NOMBRE vía sportNameById (lookup del context).
export default function ExercisesTabPage() {
  const t = useDict(sportsCatalogDict);
  const { exercises, sportNameById, openCreate, openEdit } = useCatalog();
  const { rows, loading, error } = exercises;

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
      createLabel={t.create.exercise}
      onCreate={() => openCreate('exercise')}
      head={
        <>
          <Th>{t.columns.name}</Th>
          <Th>{t.columns.sport}</Th>
          <Th align="right">{t.columns.requiredFactors}</Th>
          <Th align="right">{t.columns.actions}</Th>
        </>
      }
    >
      {filtered.map((e) => (
        <tr key={e.id} className="border-t border-[color:var(--color-border-soft)]">
          <NameCell>{e.name}</NameCell>
          <RelationCell>{sportNameById.get(e.sportId) ?? '—'}</RelationCell>
          <td className="px-3 py-2 text-right">
            <CountBadge value={e.requiredFactorIds.length} />
          </td>
          <EditCell label={t.actions.edit} onEdit={() => openEdit('exercise', e)} />
        </tr>
      ))}
    </CatalogTable>
  );
}
