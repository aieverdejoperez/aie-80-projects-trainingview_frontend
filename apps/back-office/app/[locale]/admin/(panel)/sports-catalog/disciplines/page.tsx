'use client';

import {
  CatalogActiveAction,
  CatalogStatusBadge,
} from '@/components/admin/sports-catalog-active-action';
import { SportsCatalogCsvActions } from '@/components/admin/sports-catalog-csv-actions';
import { SportsCatalogIntensityZonesPanel } from '@/components/admin/sports-catalog-intensity-zones-panel';
import { setDisciplineActive } from '@/features/admin/api/contracts/sports-catalog.contract';
import { sportsCatalogDict, useDict } from '@/lib/i18n-admin';
import { Fragment, useState } from 'react';
import { useCatalog } from '../_components/catalog-context';
import {
  ActionsCell,
  CatalogTable,
  CodeCell,
  CountBadge,
  NameCell,
  RelationCell,
  RowActionButton,
  Th,
} from '../_components/catalog-table';

// Sub-ruta `/es/admin/sports-catalog/disciplines` — solo la tabla de disciplinas.
// Relación Deporte resuelta a NOMBRE vía sportNameById (lookup del context).
export default function DisciplinesTabPage() {
  const t = useDict(sportsCatalogDict);
  const {
    disciplines,
    sportNameById,
    openCreate,
    openEdit,
    openTranslations,
    openIntensityMetrics,
    openIntensityZones,
    intensityZonesModalState,
    closeIntensityZonesModal,
  } = useCatalog();
  const { rows, loading, error, errorMessage } = disciplines;

  // Buscador en cliente: filtra por nombre la lista ya fetchada de esta sección.
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const filtered = q
    ? rows.filter((r) => r.name.toLowerCase().includes(q) || r.code.toLowerCase().includes(q))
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
      createLabel={t.create.discipline}
      toolbarActions={
        <div className="flex flex-col gap-2">
          <SportsCatalogCsvActions
            entity="discipline"
            mode="catalog"
            onCompleted={disciplines.reload}
          />
          <SportsCatalogCsvActions
            entity="discipline"
            mode="translations"
            onCompleted={disciplines.reload}
          />
        </div>
      }
      onCreate={() => openCreate('discipline')}
      head={
        <>
          <Th>{t.columns.code}</Th>
          <Th>{t.columns.name}</Th>
          <Th>{t.columns.sport}</Th>
          <Th align="right">{t.columns.exercises}</Th>
          <Th>{t.columns.status}</Th>
          <Th align="right">{t.columns.actions}</Th>
        </>
      }
    >
      {filtered.map((d) => {
        const isZonesExpanded =
          intensityZonesModalState.target?.id === d.id &&
          intensityZonesModalState.type === 'discipline';

        return (
          <Fragment key={d.id}>
            <tr className="border-t border-[color:var(--color-border-soft)]">
              <CodeCell>{d.code}</CodeCell>
              <NameCell inactive={!d.isActive} onClick={() => openEdit('discipline', d)}>
                {d.name}
              </NameCell>
              <RelationCell>{sportNameById.get(d.sportId) ?? '—'}</RelationCell>
              <td className="px-3 py-2 text-right">
                <CountBadge value={d.exerciseIds.length} />
              </td>
              <td className="px-3 py-2">
                <CatalogStatusBadge isActive={d.isActive} t={t} />
              </td>
              <ActionsCell>
                <div className="flex justify-end gap-2">
                  <RowActionButton
                    onClick={() => openEdit('discipline', d)}
                    label={t.actions.edit}
                  />
                  <RowActionButton
                    onClick={() => openTranslations('discipline', d)}
                    label={t.actions.translations}
                  />
                  <RowActionButton
                    onClick={() => openIntensityMetrics(d)}
                    label={t.actions.metrics}
                  />
                  <RowActionButton
                    onClick={() => {
                      if (isZonesExpanded) {
                        closeIntensityZonesModal();
                      } else {
                        openIntensityZones(d, 'discipline');
                      }
                    }}
                    label={isZonesExpanded ? 'Ocultar zonas' : t.actions.zones}
                  />
                  <CatalogActiveAction
                    name={d.name}
                    isActive={d.isActive}
                    t={t}
                    onToggle={async (next) => {
                      await setDisciplineActive(d.id, next);
                      disciplines.reload();
                    }}
                  />
                </div>
              </ActionsCell>
            </tr>
            {isZonesExpanded && (
              <tr className="border-t border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/20">
                <td colSpan={6} className="p-3 sm:p-5 max-w-0">
                  <div className="w-full max-w-full overflow-hidden">
                    <SportsCatalogIntensityZonesPanel
                      target={d}
                      type="discipline"
                      onClose={closeIntensityZonesModal}
                    />
                  </div>
                </td>
              </tr>
            )}
          </Fragment>
        );
      })}
    </CatalogTable>
  );
}
