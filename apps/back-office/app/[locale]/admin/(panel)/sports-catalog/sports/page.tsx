'use client';

import {
  CatalogActiveAction,
  CatalogStatusBadge,
} from '@/components/admin/sports-catalog-active-action';
import { SportsCatalogCsvActions } from '@/components/admin/sports-catalog-csv-actions';
import { setSportActive } from '@/features/admin/api/contracts/sports-catalog.contract';
import { type SportsCatalogDict, sportsCatalogDict, useDict } from '@/lib/i18n-admin';
import { useState } from 'react';
import { useCatalog } from '../_components/catalog-context';
import {
  ActionsCell,
  CatalogTable,
  CodeCell,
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
          <Th>{t.columns.code}</Th>
          <Th>{t.columns.name}</Th>
          <Th>{t.columns.color}</Th>
          <Th>{t.columns.status}</Th>
          <Th align="right">{t.columns.actions}</Th>
        </>
      }
    >
      {filtered.map((s) => (
        <tr key={s.id} className="border-t border-[color:var(--color-border-soft)]">
          <CodeCell>{s.code}</CodeCell>
          <NameCell inactive={!s.isActive} onClick={() => openEdit('sport', s)}>
            {s.name}
          </NameCell>
          <td className="px-3 py-2">
            <SportColorCell colorHex={s.colorHex} t={t} />
          </td>
          <td className="px-3 py-2">
            <CatalogStatusBadge isActive={s.isActive} t={t} />
          </td>
          <ActionsCell>
            <div className="flex justify-end gap-2">
              <RowActionButton onClick={() => openEdit('sport', s)} label={t.actions.edit} />
              <RowActionButton
                onClick={() => openTranslations('sport', s)}
                label={t.actions.translations}
              />
              <CatalogActiveAction
                name={s.name}
                isActive={s.isActive}
                t={t}
                onToggle={async (next) => {
                  // Sin optimista: si el PUT falla, `CatalogActiveAction` enseña el
                  // error y la fila se queda como estaba. El estado bueno lo relee
                  // el listado.
                  await setSportActive(s.id, next);
                  sports.reload();
                }}
              />
            </div>
          </ActionsCell>
        </tr>
      ))}
    </CatalogTable>
  );
}

// Muestra del color del deporte. "Sin color" NO se pinta de gris: se dibuja un hueco
// punteado y se dice con palabras, porque el gris es un color legítimo y confundir
// ambos estados es justo lo que impide ver de un vistazo a qué deportes les falta.
function SportColorCell({ colorHex, t }: { colorHex: string | null; t: SportsCatalogDict }) {
  if (colorHex === null) {
    return (
      <span
        title={t.sportColor.noneTitle}
        className="inline-flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.1em] text-[color:var(--color-text-faint)]"
      >
        <span
          aria-hidden="true"
          className="h-4 w-4 shrink-0 rounded-sm border border-[color:var(--color-border)] border-dashed"
        />
        {t.sportColor.none}
      </span>
    );
  }

  return (
    <span
      title={t.sportColor.swatchTitle(colorHex)}
      className="inline-flex items-center gap-2 font-mono text-[11px] uppercase text-[color:var(--color-text-muted)]"
    >
      <span
        aria-hidden="true"
        className="h-4 w-4 shrink-0 rounded-sm border border-[color:var(--color-border)]"
        style={{ background: colorHex }}
      />
      {colorHex}
    </span>
  );
}
