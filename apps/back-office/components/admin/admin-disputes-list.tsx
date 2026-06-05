'use client';

import type {
  AdminDisputeListItem,
  DisputeStatus,
} from '@/features/admin/api/contracts/disputes.contract';
import { cn } from '@shared/utils/cn';

// CMP-R025.C04-DisputesList — lista lateral con item compacto.

interface AdminDisputesListProps {
  items: AdminDisputeListItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function AdminDisputesList({ items, selectedId, onSelect }: AdminDisputesListProps) {
  return (
    <ul
      className="flex h-full flex-col overflow-y-auto"
      aria-label="Disputas activas"
      data-component-id="CMP-R025.C04-DisputesList"
    >
      {items.length === 0 && (
        <li className="px-4 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
          Sin disputas con los filtros aplicados
        </li>
      )}
      {items.map((d) => {
        const isSelected = d.id === selectedId;
        return (
          <li key={d.id}>
            <button
              type="button"
              onClick={() => onSelect(d.id)}
              className={cn(
                'flex w-full flex-col gap-1 border-b border-[color:var(--color-border-soft)] px-3 py-2.5 text-left transition-colors',
                isSelected
                  ? 'bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)]'
                  : 'hover:bg-[color:var(--color-surface-muted)]',
              )}
              data-component-id={`CMP-R025.C04-DisputeItem-${d.id}`}
            >
              <div className="flex items-center gap-1.5">
                <StatusBadge status={d.status} />
                <span className="ml-auto font-mono text-[10.5px] font-semibold tabular-nums text-[color:var(--color-text-strong)]">
                  €{d.amountEur.toLocaleString('es-ES')}
                </span>
              </div>
              <span className="truncate text-[12px] font-semibold text-[color:var(--color-text)]">
                {d.reasonShort}
              </span>
              <div className="flex items-center justify-between font-mono text-[10px] text-[color:var(--color-text-muted)]">
                <span>
                  {d.client.name} ↔ {d.professional.name}
                </span>
                <AgingBadge days={d.ageDays} />
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

const STATUS_TONE: Record<DisputeStatus, { label: string; color: string }> = {
  open: { label: 'Abierta', color: 'var(--color-primary)' },
  in_review: { label: 'En revisión', color: 'var(--color-accent)' },
  pending_approval: {
    label: 'Pending checker',
    color: 'var(--color-primary-deep)',
  },
  resolved: { label: 'Resuelta', color: 'var(--color-text-muted)' },
  escalated: { label: 'Escalada', color: 'var(--color-primary-deep)' },
};

function StatusBadge({ status }: { status: DisputeStatus }) {
  const t = STATUS_TONE[status];
  return (
    <span
      className="rounded-sm px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.06em]"
      style={{
        background: `color-mix(in srgb, ${t.color} 14%, transparent)`,
        color: t.color,
      }}
    >
      {t.label}
    </span>
  );
}

function AgingBadge({ days }: { days: number }) {
  if (days <= 7) {
    return (
      <span className="font-mono text-[10px] text-[color:var(--color-text-muted)]">{days}d</span>
    );
  }
  if (days <= 30) {
    return (
      <span className="font-mono text-[10px] font-semibold text-[color:var(--color-primary)]">
        {days}d ⚠
      </span>
    );
  }
  return (
    <span className="font-mono text-[10px] font-bold text-[color:var(--color-primary-deep)]">
      {days}d ✕
    </span>
  );
}
