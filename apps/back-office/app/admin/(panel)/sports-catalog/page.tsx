'use client';

import {
  type Discipline,
  type Exercise,
  type Factor,
  type Sport,
  fetchDisciplines,
  fetchExercises,
  fetchFactors,
  fetchSports,
} from '@/features/admin/api/contracts/sports-catalog.contract';
import * as Tabs from '@radix-ui/react-tabs';
import { cn } from '@shared/utils/cn';
import { type ReactNode, useEffect, useState } from 'react';

// Catálogo de deportes (back-office). MVP read-only: 4 listas (Sports · Disciplines
// · Exercises · Factors) contra el módulo real BackofficeApi SportsCatalog.
// Sin CRUD aún (create/edit = follow-up). Solo primitivas + tokens.

type TabId = 'sports' | 'disciplines' | 'exercises' | 'factors';

const TABS: Array<{ id: TabId; label: string }> = [
  { id: 'sports', label: 'Sports' },
  { id: 'disciplines', label: 'Disciplines' },
  { id: 'exercises', label: 'Exercises' },
  { id: 'factors', label: 'Factors' },
];

export default function AdminSportsCatalogPage() {
  const [tab, setTab] = useState<TabId>('sports');

  return (
    <Tabs.Root
      value={tab}
      onValueChange={(v) => setTab(v as TabId)}
      className="flex flex-col gap-4"
    >
      <Tabs.List className="flex flex-wrap gap-1 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-1">
        {TABS.map((t) => (
          <Tabs.Trigger
            key={t.id}
            value={t.id}
            className={cn(
              'rounded-md px-3 py-1.5 text-[11.5px] font-semibold transition-colors',
              'data-[state=active]:bg-[color:var(--color-primary)]',
              'data-[state=inactive]:text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]',
            )}
            style={{ color: tab === t.id ? 'var(--color-text-on-primary)' : undefined }}
          >
            {t.label}
          </Tabs.Trigger>
        ))}
      </Tabs.List>

      <Tabs.Content value="sports">
        <SportsTable />
      </Tabs.Content>
      <Tabs.Content value="disciplines">
        <DisciplinesTable />
      </Tabs.Content>
      <Tabs.Content value="exercises">
        <ExercisesTable />
      </Tabs.Content>
      <Tabs.Content value="factors">
        <FactorsTable />
      </Tabs.Content>
    </Tabs.Root>
  );
}

// ── Shared list primitives ────────────────────────────────────────────────────

function useCatalogList<T>(loader: () => Promise<T[]>) {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    loader()
      .then((data) => {
        if (active) setRows(data);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
    // loader es estable por tab (módulo-level fn); intencional dep vacía.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { rows, loading, error };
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
  count,
  loading,
  error,
  head,
  children,
}: {
  count: number;
  loading: boolean;
  error: boolean;
  head: ReactNode;
  children: ReactNode;
}) {
  const colSpan = 99;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center">
        <span className="ml-auto font-mono text-[10.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
          {loading ? 'Cargando…' : `${count} entradas`}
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
                  Error al cargar el catálogo
                </td>
              </tr>
            )}
            {!loading && !error && count === 0 && (
              <tr>
                <td
                  colSpan={colSpan}
                  className="px-3 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
                >
                  Sin entradas en el catálogo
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

function MonoCell({ children }: { children: ReactNode }) {
  return (
    <td className="px-3 py-2 font-mono text-[11px] text-[color:var(--color-text-muted)]">
      {children}
    </td>
  );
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

function shortId(id: string): string {
  return id.split('-')[0] ?? id;
}

// ── Per-tab tables ────────────────────────────────────────────────────────────

function SportsTable() {
  const { rows, loading, error } = useCatalogList<Sport>(fetchSports);
  return (
    <CatalogTable
      count={rows.length}
      loading={loading}
      error={error}
      head={
        <>
          <Th>Nombre</Th>
          <Th>ID</Th>
        </>
      }
    >
      {rows.map((s) => (
        <tr key={s.id} className="border-t border-[color:var(--color-border-soft)]">
          <NameCell>{s.name}</NameCell>
          <MonoCell>{shortId(s.id)}</MonoCell>
        </tr>
      ))}
    </CatalogTable>
  );
}

function DisciplinesTable() {
  const { rows, loading, error } = useCatalogList<Discipline>(fetchDisciplines);
  return (
    <CatalogTable
      count={rows.length}
      loading={loading}
      error={error}
      head={
        <>
          <Th>Nombre</Th>
          <Th>Deporte</Th>
          <Th align="right">Ejercicios</Th>
        </>
      }
    >
      {rows.map((d) => (
        <tr key={d.id} className="border-t border-[color:var(--color-border-soft)]">
          <NameCell>{d.name}</NameCell>
          <MonoCell>{shortId(d.sportId)}</MonoCell>
          <td className="px-3 py-2 text-right">
            <CountBadge value={d.exerciseIds.length} />
          </td>
        </tr>
      ))}
    </CatalogTable>
  );
}

function ExercisesTable() {
  const { rows, loading, error } = useCatalogList<Exercise>(fetchExercises);
  return (
    <CatalogTable
      count={rows.length}
      loading={loading}
      error={error}
      head={
        <>
          <Th>Nombre</Th>
          <Th>Deporte</Th>
          <Th align="right">Factores req.</Th>
        </>
      }
    >
      {rows.map((e) => (
        <tr key={e.id} className="border-t border-[color:var(--color-border-soft)]">
          <NameCell>{e.name}</NameCell>
          <MonoCell>{shortId(e.sportId)}</MonoCell>
          <td className="px-3 py-2 text-right">
            <CountBadge value={e.requiredFactorIds.length} />
          </td>
        </tr>
      ))}
    </CatalogTable>
  );
}

function FactorsTable() {
  const { rows, loading, error } = useCatalogList<Factor>(fetchFactors);
  return (
    <CatalogTable
      count={rows.length}
      loading={loading}
      error={error}
      head={
        <>
          <Th>Nombre</Th>
          <Th>Categoría</Th>
          <Th>Alcance</Th>
        </>
      }
    >
      {rows.map((f) => (
        <tr key={f.id} className="border-t border-[color:var(--color-border-soft)]">
          <NameCell>{f.name}</NameCell>
          <MonoCell>{shortId(f.categoryId)}</MonoCell>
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
                ? 'Todos los deportes'
                : `${f.applicableSportIds.length} deportes`}
            </span>
          </td>
        </tr>
      ))}
    </CatalogTable>
  );
}
