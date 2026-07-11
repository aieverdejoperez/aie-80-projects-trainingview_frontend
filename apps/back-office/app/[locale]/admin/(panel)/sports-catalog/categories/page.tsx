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

// Sub-ruta `/es/admin/sports-catalog/categories` — CRUD simple de categorías de factor.
// Reusa el contexto del catálogo: listas cargadas una vez y modal compartido.
export default function CategoriesTabPage() {
  const t = useDict(sportsCatalogDict);
  const { categories, openCreate, openEdit, openTranslations } = useCatalog();
  const { rows, loading, error, errorMessage } = categories;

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
      createLabel={t.create.category}
      toolbarActions={
        <div className="flex flex-col gap-2">
          <SportsCatalogCsvActions
            entity="category"
            mode="catalog"
            onCompleted={categories.reload}
          />
          <SportsCatalogCsvActions
            entity="category"
            mode="translations"
            onCompleted={categories.reload}
          />
        </div>
      }
      onCreate={() => openCreate('category')}
      head={
        <>
          <Th>{t.columns.name}</Th>
          <Th align="right">{t.columns.actions}</Th>
        </>
      }
    >
      {filtered.map((c) => (
        <tr key={c.id} className="border-t border-[color:var(--color-border-soft)]">
          <NameCell>{c.name}</NameCell>
          <ActionsCell>
            <div className="flex justify-end gap-2">
              <RowActionButton onClick={() => openEdit('category', c)} label={t.actions.edit} />
              <RowActionButton
                onClick={() => openTranslations('category', c)}
                label={t.actions.translations}
              />
            </div>
          </ActionsCell>
        </tr>
      ))}
    </CatalogTable>
  );
}
