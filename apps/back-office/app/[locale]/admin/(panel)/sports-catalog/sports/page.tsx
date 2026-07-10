'use client';

import { SportsCatalogCsvActions } from '@/components/admin/sports-catalog-csv-actions';
import { sportsCatalogDict, useDict } from '@/lib/i18n-admin';
import { useState } from 'react';
import { useCatalog } from '../_components/catalog-context';
import {
  ActionsCell,
  CatalogTable,
  NameCell,
  RowActionButton,
  Th,
} from '../_components/catalog-table';

// Sub-ruta `/es/admin/sports-catalog/sports` — solo la tabla de deportes. Listas +
// lookups + modal create/edit vienen del CatalogProvider (layout del catálogo).
export default function SportsTabPage() {
  const t = useDict(sportsCatalogDict);
  const { sports, openCreate, openEdit, openTranslations } = useCatalog();
  const { rows, loading, error, errorMessage } = sports;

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
      errorMessage={errorMessage}
      createLabel={t.create.sport}
      toolbarActions={
        <div className="flex flex-col gap-2">
          <SportsCatalogCsvActions entity="sport" mode="catalog" onCompleted={sports.reload} />
          <SportsCatalogCsvActions entity="sport" mode="translations" onCompleted={sports.reload} />
        </div>
      }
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
          <ActionsCell>
            <div className="flex justify-end gap-2">
              <RowActionButton onClick={() => openEdit('sport', s)} label={t.actions.edit} />
              <RowActionButton
                onClick={() => openTranslations('sport', s)}
                label={t.actions.translations}
              />
            </div>
          </ActionsCell>
        </tr>
      ))}
    </CatalogTable>
  );
}
