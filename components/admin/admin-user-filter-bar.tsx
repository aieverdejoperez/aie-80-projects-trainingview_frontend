'use client';

import { useEffect, useState } from 'react';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils/cn';

// CMP-R025.C02-FilterBar — search fuzzy + chips de filtros aplicados.

export interface UserFilters {
  q: string;
  role: string | null;
  status: string | null;
  country: string | null;
  kyc: string | null;
  twoFA: boolean | null;
}

export const EMPTY_FILTERS: UserFilters = {
  q: '',
  role: null,
  status: null,
  country: null,
  kyc: null,
  twoFA: null,
};

interface FilterBarProps {
  filters: UserFilters;
  onChange: (filters: UserFilters) => void;
  totalCount: number;
}

export function AdminUserFilterBar({ filters, onChange, totalCount }: FilterBarProps) {
  const [searchValue, setSearchValue] = useState(filters.q);

  // Debounce search 300ms
  useEffect(() => {
    const t = setTimeout(() => {
      if (searchValue !== filters.q) onChange({ ...filters, q: searchValue });
    }, 300);
    return () => clearTimeout(t);
  }, [searchValue, filters, onChange]);

  const activeChips: Array<{ key: keyof UserFilters; label: string }> = [];
  if (filters.role) activeChips.push({ key: 'role', label: `Rol: ${filters.role}` });
  if (filters.status) activeChips.push({ key: 'status', label: `Estado: ${filters.status}` });
  if (filters.country) activeChips.push({ key: 'country', label: `País: ${filters.country}` });
  if (filters.kyc) activeChips.push({ key: 'kyc', label: `KYC: ${filters.kyc}` });
  if (filters.twoFA !== null)
    activeChips.push({ key: 'twoFA', label: filters.twoFA ? '2FA: ON' : '2FA: OFF' });

  return (
    <div
      className="flex flex-col gap-2"
      data-component-id="CMP-R025.C02-FilterBar"
    >
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[280px] flex-1">
          <Icon
            name="search"
            size={13}
            strokeWidth={2.25}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[color:var(--color-text-faint)]"
          />
          <input
            type="search"
            placeholder="Buscar por email, nombre o id…"
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            className="h-9 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] pl-8 pr-3 text-[12.5px] text-[color:var(--color-text-strong)] outline-none ring-2 ring-transparent transition-all placeholder:text-[color:var(--color-text-faint)] focus:border-[color:var(--color-primary)] focus:ring-[color:var(--color-primary-soft)]"
            data-component-id="CMP-R025.C02-FilterBar-Search"
          />
        </div>

        <FilterSelect
          label="Rol"
          value={filters.role}
          onChange={(v) => onChange({ ...filters, role: v })}
          options={[
            { value: 'athlete', label: 'Atleta' },
            { value: 'coach', label: 'Coach' },
            { value: 'health_professional', label: 'Health pro' },
            { value: 'org_admin', label: 'Org admin' },
            { value: 'business_owner', label: 'Business owner' },
            { value: 'distributor', label: 'Distribuidor' },
            { value: 'advertiser', label: 'Anunciante' },
          ]}
        />
        <FilterSelect
          label="Estado"
          value={filters.status}
          onChange={(v) => onChange({ ...filters, status: v })}
          options={[
            { value: 'active', label: 'Activo' },
            { value: 'suspended', label: 'Suspendido' },
          ]}
        />
        <FilterSelect
          label="KYC"
          value={filters.kyc}
          onChange={(v) => onChange({ ...filters, kyc: v })}
          options={[
            { value: 'verified', label: 'Verificado' },
            { value: 'pending', label: 'Pendiente' },
            { value: 'rejected', label: 'Rechazado' },
            { value: 'na', label: 'N/A' },
          ]}
        />
        <FilterSelect
          label="2FA"
          value={filters.twoFA === null ? null : String(filters.twoFA)}
          onChange={(v) =>
            onChange({ ...filters, twoFA: v === null ? null : v === 'true' })
          }
          options={[
            { value: 'true', label: 'ON' },
            { value: 'false', label: 'OFF' },
          ]}
        />

        <div className="ml-auto font-mono text-[10.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
          {totalCount.toLocaleString('es-ES')} usuarios
        </div>
      </div>

      {activeChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() =>
                onChange({
                  ...filters,
                  [chip.key]: chip.key === 'twoFA' ? null : null,
                } as UserFilters)
              }
              className="flex items-center gap-1 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-2 py-0.5 font-mono text-[10.5px] uppercase tracking-[0.06em] text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)]"
              data-component-id={`CMP-R025.C02-FilterChip-${chip.key}`}
            >
              {chip.label}
              <Icon name="x" size={10} strokeWidth={2.5} />
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setSearchValue('');
              onChange(EMPTY_FILTERS);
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
