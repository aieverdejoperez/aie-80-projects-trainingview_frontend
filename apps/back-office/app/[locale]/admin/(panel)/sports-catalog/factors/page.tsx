'use client';

import { SportsCatalogCsvActions } from '@/components/admin/sports-catalog-csv-actions';
import { sportsCatalogDict, useDict } from '@/lib/i18n-admin';
import { Icon } from '@shared/ui';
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
  const { factors, categoryNameById, sportNameById, openCreate, openEdit, openTranslations } =
    useCatalog();
  const { rows, loading, error, errorMessage } = factors;

  // Buscador en cliente: filtra por nombre la lista ya fetchada de esta sección.
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const filtered = q ? rows.filter((r) => r.name.toLowerCase().includes(q)) : rows;

  // Estado para desplegar los deportes de cada alcance
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  function toggleExpand(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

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
      {filtered.map((f) => {
        const isExpanded = expandedIds.has(f.id);
        const sportNames = f.applicableSportIds.map((id) => sportNameById.get(id) ?? id);

        return (
          <tr key={f.id} className="border-t border-[color:var(--color-border-soft)] transition-colors hover:bg-[color:var(--color-surface-muted)]/30">
            <NameCell onClick={() => openEdit('factor', f)}>{f.name}</NameCell>
            <RelationCell>{categoryNameById.get(f.categoryId) ?? '—'}</RelationCell>
            <td className="px-3 py-2">
              {f.appliesToAllSports ? (
                <span
                  className="rounded-sm px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.06em]"
                  style={{
                    background: 'color-mix(in srgb, var(--color-accent) 14%, transparent)',
                    color: 'var(--color-accent)',
                  }}
                >
                  {t.scope.allSports}
                </span>
              ) : (
                <div className="flex flex-col items-start gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleExpand(f.id)}
                    title={sportNames.join(', ')}
                    className="group flex cursor-pointer items-center gap-1 rounded-sm px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.06em] transition-opacity hover:opacity-80"
                    style={{
                      background: 'color-mix(in srgb, var(--color-text-muted) 14%, transparent)',
                      color: 'var(--color-text-muted)',
                    }}
                  >
                    <span>{t.scope.someSports(f.applicableSportIds.length)}</span>
                    <Icon
                      name={isExpanded ? 'chevron-up' : 'chevron-down'}
                      size={10}
                      className="transition-transform"
                    />
                  </button>
                  {isExpanded && (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {sportNames.map((name, i) => (
                        <span
                          key={f.applicableSportIds[i] ?? name}
                          className="inline-flex items-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-1.5 py-0.5 text-[11px] font-semibold text-[color:var(--color-text-strong)] shadow-2xs"
                        >
                          {name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}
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
        );
      })}
    </CatalogTable>
  );
}
