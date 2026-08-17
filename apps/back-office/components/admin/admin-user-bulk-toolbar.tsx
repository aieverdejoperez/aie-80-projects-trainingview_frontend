'use client';

import { Icon } from '@shared/ui';

// CMP-R025.C02-BulkToolbar — sticky bottom toolbar cuando hay rows seleccionadas.
// Muestra "Suspender" si hay activos seleccionados, "Activar" si hay suspendidos.
// Ambos si la selección es mixta (TV-763).

interface AdminUserBulkToolbarProps {
  selectedCount: number;
  selectedActive: number;
  selectedSuspended: number;
  forceLogoutCount: number;
  onClear: () => void;
  onSuspend: () => void;
  onReactivate: () => void;
  onForceLogout: () => void;
  onBroadcast: () => void;
  onAnonymize: () => void;
  onExport: () => void;
}

export function AdminUserBulkToolbar({
  selectedCount,
  selectedActive,
  selectedSuspended,
  forceLogoutCount,
  onClear,
  onSuspend,
  onReactivate,
  onForceLogout,
  onBroadcast,
  onAnonymize,
  onExport,
}: AdminUserBulkToolbarProps) {
  if (selectedCount === 0) return null;

  return (
    <section
      className="fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2 shadow-[var(--shadow-lg)]"
      aria-label="Acciones bulk"
      data-component-id="CMP-R025.C02-BulkToolbar"
    >
      <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-strong)]">
        {selectedCount} {selectedCount === 1 ? 'usuario' : 'usuarios'}
      </span>
      <div className="h-4 w-px bg-[color:var(--color-border)]" aria-hidden="true" />
      {selectedSuspended > 0 && (
        <BulkButton onClick={onReactivate} icon="check-circle" label="Activar" tone="success" />
      )}
      {selectedActive > 0 && (
        <BulkButton onClick={onSuspend} icon="logout" label="Suspender" tone="warning" />
      )}
      {forceLogoutCount > 0 && (
        <BulkButton onClick={onForceLogout} icon="logout" label="Forzar logout" />
      )}
      <BulkButton onClick={onBroadcast} icon="mail" label="Broadcast email" />
      <BulkButton onClick={onAnonymize} icon="trash" label="Borrar" tone="danger" />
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
    </section>
  );
}

function BulkButton({
  onClick,
  icon,
  label,
  tone = 'default',
}: {
  onClick: () => void;
  icon: 'check' | 'logout' | 'bell' | 'download' | 'check-circle' | 'mail' | 'privacy' | 'trash';
  label: string;
  tone?: 'default' | 'warning' | 'success' | 'danger';
}) {
  const color =
    tone === 'warning'
      ? 'var(--color-primary)'
      : tone === 'success'
        ? 'var(--color-accent)'
        : tone === 'danger'
          ? 'var(--color-primary-deep)'
          : 'var(--color-text)';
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
