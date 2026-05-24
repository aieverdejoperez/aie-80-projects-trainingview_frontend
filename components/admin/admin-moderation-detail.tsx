'use client';

import { Icon } from '@/components/ui/icon';
import type { ModerationItem } from '@/features/admin/api/contracts/moderation.contract';

// CMP-R025.C03-ModerationDetail — preview detalle del item seleccionado.

interface AdminModerationDetailProps {
  item: ModerationItem | null;
}

export function AdminModerationDetail({ item }: AdminModerationDetailProps) {
  if (!item) {
    return (
      <div className="flex h-full items-center justify-center px-6 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
          Selecciona un item de la cola para ver detalle
        </p>
      </div>
    );
  }

  return (
    <div
      className="flex h-full flex-col overflow-y-auto"
      data-component-id="CMP-R025.C03-ModerationDetail"
    >
      <header className="flex flex-col gap-1 border-b border-[color:var(--color-border-soft)] px-5 py-3.5">
        <div className="flex items-center gap-2">
          <span
            className="rounded-sm px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.08em]"
            style={{
              background: 'color-mix(in srgb, var(--color-primary-deep) 14%, transparent)',
              color: 'var(--color-primary-deep)',
            }}
          >
            {item.severity}
          </span>
          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
            {item.contentType.replace('_', ' ')}
          </span>
          <span className="ml-auto font-mono text-[10.5px] text-[color:var(--color-text-faint)]">
            {item.reportCount} reportes
          </span>
        </div>
        <h3 className="font-[family-name:var(--font-display)] text-[15.5px] font-semibold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]">
          Reportado por {item.reportedReasons.join(', ')}
        </h3>
        <div className="flex items-center gap-3 font-mono text-[11px] text-[color:var(--color-text-muted)]">
          <span>autor: {item.authorEmail}</span>
          <span>·</span>
          <span>creado {new Date(item.createdAt).toLocaleString('es-ES')}</span>
        </div>
      </header>

      <div className="flex-1 px-5 py-4">
        <ContentPreview item={item} />
      </div>
    </div>
  );
}

function ContentPreview({ item }: { item: ModerationItem }) {
  switch (item.contentType) {
    case 'review':
      return (
        <div className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-4">
          <div className="mb-2 flex items-center gap-2">
            <Stars n={item.rating} />
            <span className="text-[13px] font-semibold">{item.title ?? '(sin título)'}</span>
          </div>
          <p className="text-[13px] leading-relaxed text-[color:var(--color-text)]">{item.body}</p>
        </div>
      );
    case 'post':
      return (
        <div className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-4">
          <p className="text-[13px] leading-relaxed text-[color:var(--color-text)]">{item.body}</p>
          {item.attachments.length > 0 && (
            <div className="mt-2 font-mono text-[11px] text-[color:var(--color-text-muted)]">
              {item.attachments.length} adjunto(s)
            </div>
          )}
        </div>
      );
    case 'chat_message':
      return (
        <div className="flex flex-col gap-2">
          <div className="rounded-lg border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-3 font-mono text-[11.5px] text-[color:var(--color-text-muted)]">
            <div className="mb-1 font-semibold uppercase tracking-[0.06em] text-[color:var(--color-text-faint)]">
              Contexto thread
            </div>
            {item.threadContextSnippet}
          </div>
          <div className="rounded-lg border border-[color:var(--color-primary-deep)] bg-[color-mix(in_srgb,var(--color-primary-deep)_4%,transparent)] p-3">
            <div className="mb-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-primary-deep)]">
              Mensaje reportado
            </div>
            <p className="text-[13px]">{item.body}</p>
          </div>
        </div>
      );
    case 'profile':
      return (
        <div className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-4">
          <div className="mb-1 text-[14px] font-semibold">{item.displayName}</div>
          <p className="text-[12.5px] text-[color:var(--color-text)]">{item.bio}</p>
          <div className="mt-2 font-mono text-[10.5px] uppercase tracking-[0.06em] text-[color:var(--color-primary-deep)]">
            Campos flagged: {item.flaggedFields.join(', ')}
          </div>
        </div>
      );
    case 'exercise':
      return (
        <div className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-4">
          <div className="mb-1 text-[14px] font-semibold">{item.exerciseName}</div>
          <p className="text-[12.5px] leading-relaxed text-[color:var(--color-text)]">
            {item.description}
          </p>
        </div>
      );
  }
}

function Stars({ n }: { n: number }) {
  return (
    <span aria-label={`${n} estrellas`} className="flex gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Icon
          // biome-ignore lint/suspicious/noArrayIndexKey: stars index estable
          key={i}
          name="star"
          size={11}
          strokeWidth={2}
          className={
            i < n ? 'text-[color:var(--color-accent)]' : 'text-[color:var(--color-border)]'
          }
        />
      ))}
    </span>
  );
}
