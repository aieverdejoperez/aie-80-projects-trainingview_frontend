'use client';

import { sportsCatalogDict, useDict } from '@/lib/i18n-admin';
import { useCatalog } from '../_components/catalog-context';
import { CatalogTable, EditCell, NameCell, Th } from '../_components/catalog-table';

// Sub-ruta `/es/admin/sports-catalog/sports` — solo la tabla de deportes. Listas +
// lookups + modal create/edit vienen del CatalogProvider (layout del catálogo).
export default function SportsTabPage() {
  const t = useDict(sportsCatalogDict);
  const { sports, openCreate, openEdit } = useCatalog();
  const { rows, loading, error } = sports;

  return (
    <CatalogTable
      t={t}
      count={rows.length}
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
      {rows.map((s) => (
        <tr key={s.id} className="border-t border-[color:var(--color-border-soft)]">
          <NameCell>{s.name}</NameCell>
          <EditCell label={t.actions.edit} onEdit={() => openEdit('sport', s)} />
        </tr>
      ))}
    </CatalogTable>
  );
}
