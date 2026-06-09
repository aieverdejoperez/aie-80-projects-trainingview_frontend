'use client';

import { sportsCatalogDict, useDict } from '@/lib/i18n-admin';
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

  return (
    <CatalogTable
      t={t}
      count={rows.length}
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
      {rows.map((d) => (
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
