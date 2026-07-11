'use client';

import { SportsCatalogCsvActions } from '@/components/admin/sports-catalog-csv-actions';
import { sportsCatalogDict, useDict } from '@/lib/i18n-admin';
import { useState } from 'react';
import { useCatalog } from '../_components/catalog-context';
import {
  ActionsCell,
  CatalogTable,
  NameCell,
  RelationCell,
  RowActionButton,
  Th,
} from '../_components/catalog-table';

// Sub-ruta `/es/admin/sports-catalog/factors` — solo la tabla de factores.
// Relación Categoría resuelta a NOMBRE vía categoryNameById (lookup del context).
export default function FactorsTabPage() {
  const t = useDict(sportsCatalogDict);
  const { factors, categoryNameById, openCreate, openEdit, openTranslations } = useCatalog();
  const { rows, loading, error, errorMessage } = factors;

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
      createLabel={t.create.factor}
      toolbarActions={
        <div className="flex flex-col gap-2">
          <SportsCatalogCsvActions entity="factor" mode="catalog" onCompleted={factors.reload} />
          <SportsCatalogCsvActions
            entity="factor"
            mode="translations"
            onCompleted={factors.reload}
          />
        </div>
      }
      onCreate={() => openCreate('factor')}
      head={
        <>
          <Th>{t.columns.name}</Th>
          <Th>{t.columns.category}</Th>
          <Th>{t.columns.scope}</Th>
          <Th align="right">{t.columns.actions}</Th>
        </>
      }
    >
      {filtered.map((f) => (
        <tr key={f.id} className="border-t border-[color:var(--color-border-soft)]">
          <NameCell>{f.name}</NameCell>
          <RelationCell>{categoryNameById.get(f.categoryId) ?? '—'}</RelationCell>
          <td className="px-3 py-2">
            <span
              className="rounded-sm px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.06em]"
              style={{
                background: f.appliesToAllSports
                  ? 'color-mix(in srgb, var(--color-accent) 14%, transparent)'
                  : 'color-mix(in srgb, var(--color-text-muted) 14%, transparent)',
                color: f.appliesToAllSports ? 'var(--color-accent)' : 'var(--color-text-muted)',
              }}
            >
              {f.appliesToAllSports
                ? t.scope.allSports
                : t.scope.someSports(f.applicableSportIds.length)}
            </span>
          </td>
          <ActionsCell>
            <div className="flex justify-end gap-2">
              <RowActionButton onClick={() => openEdit('factor', f)} label={t.actions.edit} />
              <RowActionButton
                onClick={() => openTranslations('factor', f)}
                label={t.actions.translations}
              />
            </div>
          </ActionsCell>
        </tr>
      ))}
    </CatalogTable>
  );
}
