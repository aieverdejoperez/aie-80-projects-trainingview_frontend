'use client';

import type { AdminUserRoleFilter } from '@/features/admin/api/contracts/users.contract';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';

export interface UserFilters {
  q: string;
}

export interface UserQueryForm {
  role: AdminUserRoleFilter | null;
  status: 'active' | 'suspended' | null;
  take: number;
}

export const EMPTY_FILTERS: UserFilters = {
  q: '',
};

export const DEFAULT_QUERY_FORM: UserQueryForm = {
  role: null,
  status: null,
  take: 50,
};

interface FilterBarProps {
  localFilters: UserFilters;
  queryForm: UserQueryForm;
  onLocalFiltersChange: (filters: UserFilters) => void;
  onQueryFormChange: (filters: UserQueryForm) => void;
  onSubmit: () => void;
  loading?: boolean;
  totalCount: number;
  roleOptions: string[];
}

export function AdminUserFilterBar({
  localFilters,
  queryForm,
  onLocalFiltersChange,
  onQueryFormChange,
  onSubmit,
  loading,
  totalCount,
  roleOptions,
}: FilterBarProps) {
  const activeChips: Array<{ key: 'q' | 'role' | 'status'; label: string }> = [];
  if (localFilters.q.trim())
    activeChips.push({ key: 'q', label: `Texto: ${localFilters.q.trim()}` });
  if (queryForm.role) activeChips.push({ key: 'role', label: `Rol: ${queryForm.role}` });
  if (queryForm.status) {
    activeChips.push({
      key: 'status',
      label: `Estado: ${queryForm.status === 'active' ? 'Activo' : 'Suspendido'}`,
    });
  }

  return (
    <div className="flex flex-col gap-2" data-component-id="CMP-R025.C02-FilterBar">
      <div className="grid gap-2 lg:grid-cols-[minmax(280px,1fr)_auto_auto_auto_auto] lg:items-end">
        <label className="flex flex-col gap-1">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
            Filtro local
          </span>
          <div className="relative min-w-[280px] flex-1">
            <Icon
              name="search"
              size={13}
              strokeWidth={2.25}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[color:var(--color-text-faint)]"
            />
            <input
              type="search"
              placeholder="Buscar en la página cargada…"
              value={localFilters.q}
              onChange={(e) => onLocalFiltersChange({ q: e.target.value })}
              className="h-9 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] pl-8 pr-3 text-[12.5px] text-[color:var(--color-text-strong)] outline-none ring-2 ring-transparent transition-all placeholder:text-[color:var(--color-text-faint)] focus:border-[color:var(--color-primary)] focus:ring-[color:var(--color-primary-soft)]"
              data-component-id="CMP-R025.C02-FilterBar-Search"
            />
          </div>
        </label>

        <FilterSelect
          label="Rol API"
          value={queryForm.role}
          onChange={(v) =>
            onQueryFormChange({ ...queryForm, role: v as AdminUserRoleFilter | null })
          }
          options={roleOptions.map((r) => ({ value: r, label: r }))}
        />
        <FilterSelect
          label="Estado API"
          value={queryForm.status}
          onChange={(v) =>
            onQueryFormChange({
              ...queryForm,
              status: v as UserQueryForm['status'],
            })
          }
          options={[
            { value: 'active', label: 'Activo' },
            { value: 'suspended', label: 'Suspendido' },
          ]}
        />
        <FilterSelect
          label="Tamaño"
          value={String(queryForm.take)}
          onChange={(v) => onQueryFormChange({ ...queryForm, take: Number(v ?? '50') })}
          options={[
            { value: '25', label: '25' },
            { value: '50', label: '50' },
            { value: '100', label: '100' },
          ]}
        />
        <button
          type="button"
          onClick={onSubmit}
          disabled={loading}
          className="inline-flex h-9 items-center justify-center rounded-md border border-[color:var(--color-primary)] bg-[color:var(--color-primary)] px-4 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          data-component-id="CMP-R025.C02-FilterBar-Submit"
        >
          Buscar
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
          {totalCount.toLocaleString('es-ES')} usuarios visibles
        </div>
      </div>

      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => {
                if (chip.key === 'q') onLocalFiltersChange({ q: '' });
                if (chip.key === 'role') onQueryFormChange({ ...queryForm, role: null });
                if (chip.key === 'status') onQueryFormChange({ ...queryForm, status: null });
              }}
              className="flex items-center gap-1 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-2 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)]"
            >
              {chip.label}
              <Icon name="x" size={10} strokeWidth={2.5} />
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              onLocalFiltersChange(EMPTY_FILTERS);
              onQueryFormChange(DEFAULT_QUERY_FORM);
            }}
            className="ml-1 font-mono text-[10.5px] uppercase tracking-[0.06em] text-[color:var(--color-text-muted)] underline-offset-2 hover:text-[color:var(--color-primary)] hover:underline"
          >
            Limpiar todo
          </button>
        </div>
      )}
    </div>
  );
}

interface FilterSelectProps {
  label: string;
  value: string | null;
  onChange: (v: string | null) => void;
  options: Array<{ value: string; label: string }>;
}

function FilterSelect({ label, value, onChange, options }: FilterSelectProps) {
  return (
    <label className="inline-flex items-center gap-1.5">
      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
        {label}
      </span>
      <select
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value === '' ? null : e.target.value)}
        className={cn(
          'h-7 rounded-md border bg-[color:var(--color-surface)] px-2 text-[11.5px] text-[color:var(--color-text)] outline-none transition-colors focus:border-[color:var(--color-primary)]',
          value ? 'border-[color:var(--color-primary)]' : 'border-[color:var(--color-border)]',
        )}
      >
        <option value="">Todos</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
