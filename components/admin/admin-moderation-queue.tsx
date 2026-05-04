'use client';

import { Icon } from '@/components/ui/icon';
import type { ModerationItem, ModerationSeverity } from '@/lib/api/contracts/admin-moderation.contract';
import { cn } from '@/lib/utils/cn';

// CMP-R025.C03-ModerationQueue — lista izquierda (300px) con items.

interface AdminModerationQueueProps {
  items: ModerationItem[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export function AdminModerationQueue({ items, selectedId, onSelect }: AdminModerationQueueProps) {
  return (
    <ul
      className="flex h-full flex-col overflow-y-auto"
      aria-label="Cola moderación"
      data-component-id="CMP-R025.C03-ModerationQueue"
    >
      {items.length === 0 && (
        <li className="px-4 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
          Cola vacía
        </li>
      )}
      {items.map((item, idx) => {
        const isSelected = item.id === selectedId;
        return (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => onSelect(item.id)}
              className={cn(
                'flex w-full flex-col gap-1 border-b border-[color:var(--color-border-soft)] px-3 py-2.5 text-left transition-colors',
                isSelected
                  ? 'bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)]'
                  : 'hover:bg-[color:var(--color-surface-muted)]',
              )}
              data-component-id={`CMP-R025.C03-QueueItem-${item.id}`}
              data-queue-index={idx}
            >
              <div className="flex items-center gap-1.5">
                <SeverityDot severity={item.severity} />
                <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.1em] text-[color:var(--color-text-muted)]">
                  {labelForType(item.contentType)}
                </span>
                <span className="ml-auto font-mono text-[10.5px] tabular-nums text-[color:var(--color-text-faint)]">
                  {item.reportCount}× {item.reportedReasons[0] ?? 'reporte'}
                </span>
              </div>
              <span className="truncate text-[12px] font-semibold text-[color:var(--color-text-strong)]">
                {bodyPreview(item)}
              </span>
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="font-mono text-[color:var(--color-text-muted)]">
                  {item.authorName}
                </span>
                <SlaBadge seconds={item.slaSecondsRemaining} />
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function SeverityDot({ severity }: { severity: ModerationSeverity }) {
  const color =
    severity === 'critical'
      ? 'var(--color-primary-deep)'
      : severity === 'high'
        ? 'var(--color-primary)'
        : severity === 'medium'
          ? 'var(--color-accent)'
          : 'var(--color-text-faint)';
  return (
    <span
      className="h-2 w-2 shrink-0 rounded-full"
      style={{ background: color }}
      aria-label={`Severidad ${severity}`}
    />
  );
}

function SlaBadge({ seconds }: { seconds: number | null }) {
  if (seconds === null) {
    return (
      <span className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-[color:var(--color-text-faint)]">
        s/SLA
      </span>
    );
  }
  if (seconds < 0) {
    return (
      <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.06em] text-[color:var(--color-primary-deep)]">
        ⚠ Vencido
      </span>
    );
  }
  const h = Math.floor(seconds / 3600);
  const tone =
    h < 24 ? 'text-[color:var(--color-primary)]' : 'text-[color:var(--color-text-muted)]';
  return (
    <span className={cn('font-mono text-[10px] tabular-nums', tone)}>
      {h}h restantes
    </span>
  );
}

function labelForType(t: ModerationItem['contentType']): string {
  return {
    review: 'Reseña',
    post: 'Post',
    chat_message: 'Chat',
    profile: 'Perfil',
    exercise: 'Ejercicio',
  }[t];
}

function bodyPreview(item: ModerationItem): string {
  switch (item.contentType) {
    case 'review':
      return item.title ?? item.body.slice(0, 80);
    case 'post':
      return item.body.slice(0, 80);
    case 'chat_message':
      return item.body.slice(0, 80);
    case 'profile':
      return `${item.displayName} · ${item.bio.slice(0, 60)}`;
    case 'exercise':
      return `${item.exerciseName} · ${item.description.slice(0, 60)}`;
  }
}
