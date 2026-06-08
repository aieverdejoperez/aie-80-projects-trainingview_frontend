'use client';

import { SportsCatalogFormModal } from '@/components/admin/sports-catalog-form-modal';
import {
  type Discipline,
  type Exercise,
  type Factor,
  type FactorCategory,
  type Sport,
  fetchDisciplines,
  fetchExercises,
  fetchFactorCategories,
  fetchFactors,
  fetchSports,
} from '@/features/admin/api/contracts/sports-catalog.contract';
import { type SportsCatalogDict, sportsCatalogDict, useDict } from '@/lib/i18n-admin';
import * as Tabs from '@radix-ui/react-tabs';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';

// Catálogo de deportes (back-office). 4 listas (Sports · Disciplines · Exercises
// · Factors) contra el módulo real BackofficeApi SportsCatalog + CRUD create/edit
// (POST/PUT reales). Solo primitivas + tokens. Textos visibles vía i18n propio
// del back-office (useDict(sportsCatalogDict)).

type TabId = 'sports' | 'disciplines' | 'exercises' | 'factors';

const TAB_IDS: TabId[] = ['sports', 'disciplines', 'exercises', 'factors'];

// Estado compartido: los selects del modal necesitan sports/exercises/factors/
// categories aunque la pestaña activa sea otra. Se cargan a nivel de página.
export default function AdminSportsCatalogPage() {
  const t = useDict(sportsCatalogDict);
  const [tab, setTab] = useState<TabId>('sports');

  const sports = useCatalogList<Sport>(fetchSports);
  const disciplines = useCatalogList<Discipline>(fetchDisciplines);
  const exercises = useCatalogList<Exercise>(fetchExercises);
  const factors = useCatalogList<Factor>(fetchFactors);
  const categories = useCatalogList<FactorCategory>(fetchFactorCategories);

  // Lookups id→nombre para resolver las columnas de relación (Sport/Category) a
  // nombre legible en vez de un GUID truncado. Las listas ya viven en estado de
  // página (las pueblan también los selects del modal), así que reusamos esas.
  const sportNameById = useMemo(
    () => new Map(sports.rows.map((s) => [s.id, s.name])),
    [sports.rows],
  );
  const categoryNameById = useMemo(
    () => new Map(categories.rows.map((c) => [c.id, c.name])),
    [categories.rows],
  );

  // Editor: entidad activa + fila en edición (null = creación).
  const [modalEntity, setModalEntity] = useState<
    'sport' | 'discipline' | 'exercise' | 'factor' | null
  >(null);
  const [editing, setEditing] = useState<Sport | Discipline | Exercise | Factor | null>(null);

  const openCreate = useCallback((entity: 'sport' | 'discipline' | 'exercise' | 'factor') => {
    setEditing(null);
    setModalEntity(entity);
  }, []);
  const openEdit = useCallback(
    (
      entity: 'sport' | 'discipline' | 'exercise' | 'factor',
      row: Sport | Discipline | Exercise | Factor,
    ) => {
      setEditing(row);
      setModalEntity(entity);
    },
    [],
  );

  // Tras crear/editar refrescamos la lista mutada + las que pueblan selects.
  const handleSaved = useCallback(() => {
    sports.reload();
    disciplines.reload();
    exercises.reload();
    factors.reload();
    categories.reload();
  }, [sports, disciplines, exercises, factors, categories]);

  return (
    <>
      <Tabs.Root
        value={tab}
        onValueChange={(v) => setTab(v as TabId)}
        className="flex flex-col gap-4"
      >
        <Tabs.List className="flex flex-wrap gap-1 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-1">
          {TAB_IDS.map((id) => (
            <Tabs.Trigger
              key={id}
              value={id}
              className={cn(
                'rounded-md px-3 py-1.5 text-[11.5px] font-semibold transition-colors',
                'data-[state=active]:bg-[color:var(--color-primary)]',
                'data-[state=inactive]:text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]',
              )}
              style={{ color: tab === id ? 'var(--color-on-primary)' : undefined }}
            >
              {t.tabs[id]}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="sports">
          <SportsTable t={t} list={sports} onCreate={() => openCreate('sport')} onEdit={openEdit} />
        </Tabs.Content>
        <Tabs.Content value="disciplines">
          <DisciplinesTable
            t={t}
            list={disciplines}
            sportNameById={sportNameById}
            onCreate={() => openCreate('discipline')}
            onEdit={openEdit}
          />
        </Tabs.Content>
        <Tabs.Content value="exercises">
          <ExercisesTable
            t={t}
            list={exercises}
            sportNameById={sportNameById}
            onCreate={() => openCreate('exercise')}
            onEdit={openEdit}
          />
        </Tabs.Content>
        <Tabs.Content value="factors">
          <FactorsTable
            t={t}
            list={factors}
            categoryNameById={categoryNameById}
            onCreate={() => openCreate('factor')}
            onEdit={openEdit}
          />
        </Tabs.Content>
      </Tabs.Root>

      {modalEntity && (
        <SportsCatalogFormModal
          entity={modalEntity}
          open={modalEntity !== null}
          onOpenChange={(o) => {
            if (!o) setModalEntity(null);
          }}
          editing={editing}
          onSaved={handleSaved}
          sports={sports.rows}
          exercises={exercises.rows}
          factors={factors.rows}
          categories={categories.rows}
        />
      )}
    </>
  );
}

// ── Shared list primitives ────────────────────────────────────────────────────

interface CatalogList<T> {
  rows: T[];
  loading: boolean;
  error: boolean;
  reload: () => void;
}

function useCatalogList<T>(loader: () => Promise<T[]>): CatalogList<T> {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const reload = useCallback(() => {
    setLoading(true);
    setError(false);
    loader()
      .then((data) => setRows(data))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [loader]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { rows, loading, error, reload };
}

function Th({ children, align = 'left' }: { children: ReactNode; align?: 'left' | 'right' }) {
  return (
    <th
      className={cn(
        'px-3 py-2 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]',
        align === 'right' ? 'text-right' : 'text-left',
      )}
    >
      {children}
    </th>
  );
}

function CatalogTable({
  t,
  count,
  loading,
  error,
  createLabel,
  onCreate,
  head,
  children,
}: {
  t: SportsCatalogDict;
  count: number;
  loading: boolean;
  error: boolean;
  createLabel: string;
  onCreate: () => void;
  head: ReactNode;
  children: ReactNode;
}) {
  const colSpan = 99;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onCreate}
          className="flex h-9 items-center gap-1.5 rounded-md bg-[color:var(--color-primary)] px-3 text-[12px] font-semibold tracking-tight shadow-[var(--shadow-cta)] transition-colors hover:bg-[color:var(--color-primary-deep)]"
          style={{ color: 'var(--color-on-primary)' }}
          data-component-id="CMP-SportsCatalog-Create"
        >
          <Icon name="plus" size={13} strokeWidth={2.5} />
          {createLabel}
        </button>
        <span className="ml-auto font-mono text-[10.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
          {loading ? t.states.loading : t.states.entries(count)}
        </span>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]">
        <table className="w-full min-w-[640px] text-[12px]">
          <thead className="bg-[color:var(--color-surface-muted)]">
            <tr>{head}</tr>
          </thead>
          <tbody>
            {children}
            {!loading && error && (
              <tr>
                <td
                  colSpan={colSpan}
                  className="px-3 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
                >
                  {t.states.error}
                </td>
              </tr>
            )}
            {!loading && !error && count === 0 && (
              <tr>
                <td
                  colSpan={colSpan}
                  className="px-3 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
                >
                  {t.states.empty}
                </td>
              </tr>
            )}
            {loading &&
              Array.from({ length: 5 }).map((_, i) => (
                <tr
                  // eslint-disable-next-line react/no-array-index-key
                  key={i}
                  className="border-t border-[color:var(--color-border-soft)]"
                >
                  <td colSpan={colSpan} className="px-3 py-2.5">
                    <div className="h-3.5 w-full max-w-[420px] animate-pulse rounded-sm bg-[color:var(--color-surface-muted)]" />
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function NameCell({ children }: { children: ReactNode }) {
  return (
    <td className="px-3 py-2 font-semibold text-[color:var(--color-text-strong)]">{children}</td>
  );
}

// Celda de columna de relación: muestra el NOMBRE de la entidad referenciada
// (deporte / categoría), resuelto vía lookup id→nombre, no el GUID.
function RelationCell({ children }: { children: ReactNode }) {
  return <td className="px-3 py-2 text-[color:var(--color-text-muted)]">{children}</td>;
}

function CountBadge({ value }: { value: number }) {
  return (
    <span
      className="rounded-sm px-1.5 py-0.5 font-mono text-[10px] font-bold"
      style={{
        background: 'color-mix(in srgb, var(--color-primary) 12%, transparent)',
        color: 'var(--color-primary)',
      }}
    >
      {value}
    </span>
  );
}

function EditCell({ onEdit, label }: { onEdit: () => void; label: string }) {
  return (
    <td className="px-3 py-2 text-right">
      <button
        type="button"
        onClick={onEdit}
        className="inline-flex h-7 items-center gap-1 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[11px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)]"
        data-component-id="CMP-SportsCatalog-Edit"
      >
        {label}
      </button>
    </td>
  );
}

// ── Per-tab tables ────────────────────────────────────────────────────────────

type EditHandler = (
  entity: 'sport' | 'discipline' | 'exercise' | 'factor',
  row: Sport | Discipline | Exercise | Factor,
) => void;

function SportsTable({
  t,
  list,
  onCreate,
  onEdit,
}: {
  t: SportsCatalogDict;
  list: CatalogList<Sport>;
  onCreate: () => void;
  onEdit: EditHandler;
}) {
  const { rows, loading, error } = list;
  return (
    <CatalogTable
      t={t}
      count={rows.length}
      loading={loading}
      error={error}
      createLabel={t.create.sport}
      onCreate={onCreate}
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
          <EditCell label={t.actions.edit} onEdit={() => onEdit('sport', s)} />
        </tr>
      ))}
    </CatalogTable>
  );
}

function DisciplinesTable({
  t,
  list,
  sportNameById,
  onCreate,
  onEdit,
}: {
  t: SportsCatalogDict;
  list: CatalogList<Discipline>;
  sportNameById: Map<string, string>;
  onCreate: () => void;
  onEdit: EditHandler;
}) {
  const { rows, loading, error } = list;
  return (
    <CatalogTable
      t={t}
      count={rows.length}
      loading={loading}
      error={error}
      createLabel={t.create.discipline}
      onCreate={onCreate}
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
          <EditCell label={t.actions.edit} onEdit={() => onEdit('discipline', d)} />
        </tr>
      ))}
    </CatalogTable>
  );
}

function ExercisesTable({
  t,
  list,
  sportNameById,
  onCreate,
  onEdit,
}: {
  t: SportsCatalogDict;
  list: CatalogList<Exercise>;
  sportNameById: Map<string, string>;
  onCreate: () => void;
  onEdit: EditHandler;
}) {
  const { rows, loading, error } = list;
  return (
    <CatalogTable
      t={t}
      count={rows.length}
      loading={loading}
      error={error}
      createLabel={t.create.exercise}
      onCreate={onCreate}
      head={
        <>
          <Th>{t.columns.name}</Th>
          <Th>{t.columns.sport}</Th>
          <Th align="right">{t.columns.requiredFactors}</Th>
          <Th align="right">{t.columns.actions}</Th>
        </>
      }
    >
      {rows.map((e) => (
        <tr key={e.id} className="border-t border-[color:var(--color-border-soft)]">
          <NameCell>{e.name}</NameCell>
          <RelationCell>{sportNameById.get(e.sportId) ?? '—'}</RelationCell>
          <td className="px-3 py-2 text-right">
            <CountBadge value={e.requiredFactorIds.length} />
          </td>
          <EditCell label={t.actions.edit} onEdit={() => onEdit('exercise', e)} />
        </tr>
      ))}
    </CatalogTable>
  );
}

function FactorsTable({
  t,
  list,
  categoryNameById,
  onCreate,
  onEdit,
}: {
  t: SportsCatalogDict;
  list: CatalogList<Factor>;
  categoryNameById: Map<string, string>;
  onCreate: () => void;
  onEdit: EditHandler;
}) {
  const { rows, loading, error } = list;
  return (
    <CatalogTable
      t={t}
      count={rows.length}
      loading={loading}
      error={error}
      createLabel={t.create.factor}
      onCreate={onCreate}
      head={
        <>
          <Th>{t.columns.name}</Th>
          <Th>{t.columns.category}</Th>
          <Th>{t.columns.scope}</Th>
          <Th align="right">{t.columns.actions}</Th>
        </>
      }
    >
      {rows.map((f) => (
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
          <EditCell label={t.actions.edit} onEdit={() => onEdit('factor', f)} />
        </tr>
      ))}
    </CatalogTable>
  );
}
