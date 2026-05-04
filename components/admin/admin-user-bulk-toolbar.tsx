'use client';

import { Icon } from '@/components/ui/icon';

// CMP-R025.C02-BulkToolbar — sticky bottom toolbar cuando hay rows seleccionadas.

interface AdminUserBulkToolbarProps {
  selectedCount: number;
  onClear: () => void;
  onSuspend: () => void;
  onBroadcast: () => void;
  onExport: () => void;
}

export function AdminUserBulkToolbar({
  selectedCount,
  onClear,
  onSuspend,
  onBroadcast,
  onExport,
}: AdminUserBulkToolbarProps) {
  if (selectedCount === 0) return null;

  return (
    <div
      className="fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2 shadow-[var(--shadow-lg)]"
      role="region"
      aria-label="Acciones bulk"
      data-component-id="CMP-R025.C02-BulkToolbar"
    >
      <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-strong)]">
        {selectedCount} {selectedCount === 1 ? 'usuario' : 'usuarios'}
      </span>
      <div className="h-4 w-px bg-[color:var(--color-border)]" aria-hidden="true" />
      <BulkButton onClick={onSuspend} icon="logout" label="Suspender" tone="warning" />
      <BulkButton onClick={onBroadcast} icon="bell" label="Broadcast in-app" />
      <BulkButton onClick={onExport} icon="download" label="Export segmentado" />
      <div className="h-4 w-px bg-[color:var(--color-border)]" aria-hidden="true" />
      <button
        type="button"
        onClick={onClear}
        className="flex items-center gap-1 font-mono text-[10.5px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)] hover:text-[color:var(--color-primary)]"
      >
        <Icon name="x" size={11} strokeWidth={2.25} />
        Limpiar
      </button>
    </div>
  );
}

function BulkButton({
  onClick,
  icon,
  label,
  tone = 'default',
}: {
  onClick: () => void;
  icon: 'logout' | 'bell' | 'download';
  label: string;
  tone?: 'default' | 'warning';
}) {
  const color = tone === 'warning' ? 'var(--color-primary)' : 'var(--color-text)';
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-1.5 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[11.5px] font-semibold transition-colors hover:border-[color:var(--color-primary)]"
      style={{ color }}
    >
      <Icon name={icon} size={12} strokeWidth={2.25} />
      {label}
    </button>
  );
}
