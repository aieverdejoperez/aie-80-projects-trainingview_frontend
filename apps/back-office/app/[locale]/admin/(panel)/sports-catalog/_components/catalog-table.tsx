'use client';

import type { SportsCatalogDict } from '@/lib/i18n-admin';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import type { ReactNode } from 'react';

// Primitivas compartidas de tabla del Catálogo de deportes. Antes vivían inline en
// el `page.tsx` monolítico; ahora las consumen las 4 sub-rutas (sports/disciplines/
// exercises/factors). Solo tokens + primitivas. Sin lógica de datos: la página pasa
// rows/loading/error/onCreate; el chrome de tabla (skeleton/empty/error) es común.

export function Th({
  children,
  align = 'left',
}: { children: ReactNode; align?: 'left' | 'right' }) {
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

export function CatalogTable({
  t,
  count,
  loading,
  error,
  errorMessage,
  createLabel,
  onCreate,
  head,
  children,
  searchValue,
  onSearchChange,
  searchPlaceholder,
  toolbarActions,
}: {
  t: SportsCatalogDict;
  count: number;
  loading: boolean;
  error: boolean;
  errorMessage?: string | null;
  createLabel: string;
  onCreate: () => void;
  head: ReactNode;
  children: ReactNode;
  /** Buscador (izquierda): filtra en cliente los resultados de la sección por nombre. */
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  toolbarActions?: ReactNode;
}) {
  const colSpan = 99;
  return (
    <div className="flex flex-col gap-3">
      {/* Cabecera: buscador a la IZQUIERDA · contador + botón "Nuevo" a la DERECHA. */}
      <div className="flex flex-wrap items-center gap-3">
        {onSearchChange ? (
          <div className="relative w-full max-w-[300px] flex-1">
            <span className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-2.5 text-[color:var(--color-text-faint)]">
              <Icon name="search" size={14} strokeWidth={2} />
            </span>
            <input
              type="search"
              value={searchValue ?? ''}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={searchPlaceholder ?? t.search.placeholder}
              aria-label={searchPlaceholder ?? t.search.placeholder}
              className="h-9 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] pr-3 pl-8 text-[12px] text-[color:var(--color-text-strong)] outline-none transition-colors placeholder:text-[color:var(--color-text-faint)] focus:border-[color:var(--color-primary)]"
              data-component-id="CMP-SportsCatalog-Search"
            />
          </div>
        ) : null}
        <span className="ml-auto font-mono text-[10.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
          {loading ? t.states.loading : t.states.entries(count)}
        </span>
        {toolbarActions ? (
          <div className="flex flex-wrap items-center gap-2">{toolbarActions}</div>
        ) : null}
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
                  {errorMessage ?? t.states.error}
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

// `inactive` tacha y atenúa el nombre de las entradas dadas de baja. Es un refuerzo
// del badge de estado, no la única señal: el estado siempre va también en texto, para
// no depender del color ni de un matiz tipográfico.
export function NameCell({
  children,
  inactive = false,
  onClick,
}: { children: ReactNode; inactive?: boolean; onClick?: () => void }) {
  if (onClick) {
    return (
      <td className="px-3 py-2 font-semibold">
        <button
          type="button"
          onClick={onClick}
          className={cn(
            'text-left transition-colors hover:text-[color:var(--color-primary)] hover:underline cursor-pointer',
            inactive
              ? 'text-[color:var(--color-text-muted)] line-through decoration-[1.5px]'
              : 'text-[color:var(--color-text-strong)]',
          )}
        >
          {children}
        </button>
      </td>
    );
  }
  return (
    <td
      className={cn(
        'px-3 py-2 font-semibold',
        inactive
          ? 'text-[color:var(--color-text-muted)] line-through decoration-[1.5px]'
          : 'text-[color:var(--color-text-strong)]',
      )}
    >
      {children}
    </td>
  );
}

export function CodeCell({ children }: { children: ReactNode }) {
  return (
    <td className="px-3 py-2 font-mono text-[11px] text-[color:var(--color-text-muted)]">
      {children}
    </td>
  );
}

// Celda de columna de relación: muestra el NOMBRE de la entidad referenciada
// (deporte / categoría), resuelto vía lookup id→nombre, no el GUID.
export function RelationCell({ children }: { children: ReactNode }) {
  return <td className="px-3 py-2 text-[color:var(--color-text-muted)]">{children}</td>;
}

export function CountBadge({ value }: { value: number }) {
  return (
    <span
      className="rounded-sm px-1.5 py-0.5 font-mono text-[10px] font-bold"
      style={{
        background: 'color-mix(in srgb, var(--color-primary) 22%, transparent)',
        color: '#1a1c1d',
      }}
    >
      {value}
    </span>
  );
}

export function EditCell({ onEdit, label }: { onEdit: () => void; label: string }) {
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

export function ActionsCell({ children }: { children: ReactNode }) {
  return <td className="px-3 py-2 text-right">{children}</td>;
}

export function RowActionButton({
  onClick,
  label,
}: {
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex h-7 items-center gap-1 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[11px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)]"
    >
      {label}
    </button>
  );
}
