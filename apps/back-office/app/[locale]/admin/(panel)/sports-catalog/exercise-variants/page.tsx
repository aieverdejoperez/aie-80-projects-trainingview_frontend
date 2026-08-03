'use client';

import { SportsCatalogCsvActions } from '@/components/admin/sports-catalog-csv-actions';
import { sportsCatalogDict, useDict } from '@/lib/i18n-admin';
import { useState } from 'react';
import { useCatalog } from '../_components/catalog-context';
import {
  ActionsCell,
  CatalogTable,
  CountBadge,
  NameCell,
  RelationCell,
  RowActionButton,
  Th,
} from '../_components/catalog-table';

// Sub-ruta `/es/admin/sports-catalog/exercise-variants` — la tabla de variantes de ejercicios alineada
// en diseño, comportamiento y estructura con las demás pestañas del catálogo (Deportes, Modalidades, Factores, Métricas).
export default function ExercisesTabPage() {
  const t = useDict(sportsCatalogDict);
  const { exercises, sportNameById, openCreate, openEdit, openTranslations } = useCatalog();
  const { rows, loading, error, errorMessage } = exercises;

  // Buscador en cliente: filtra por nombre de ejercicio o deporte.
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const filtered = q
    ? rows.filter((r) => {
        const sportName = sportNameById.get(r.sportId) ?? '';
        return r.name.toLowerCase().includes(q) || sportName.toLowerCase().includes(q);
      })
    : rows;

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
      createLabel={t.create.exercise}
      toolbarActions={
        <div className="flex flex-col gap-2">
          <SportsCatalogCsvActions
            entity="exercise"
            mode="catalog"
            onCompleted={exercises.reload}
          />
          <SportsCatalogCsvActions
            entity="exercise"
            mode="translations"
            onCompleted={exercises.reload}
          />
        </div>
      }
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
      {filtered.map((ex) => (
        <tr key={ex.id} className="border-t border-[color:var(--color-border-soft)]">
          <NameCell>{ex.name}</NameCell>
          <RelationCell>{sportNameById.get(ex.sportId) ?? '—'}</RelationCell>
          <td className="px-3 py-2 text-right">
            <CountBadge value={ex.requiredFactorIds.length} />
          </td>
          <ActionsCell>
            <div className="flex justify-end gap-2">
              <RowActionButton onClick={() => openEdit('exercise', ex)} label={t.actions.edit} />
              <RowActionButton
                onClick={() => openTranslations('exercise', ex)}
                label={t.actions.translations}
              />
            </div>
          </ActionsCell>
        </tr>
      ))}
    </CatalogTable>
  );
}
