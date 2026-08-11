'use client';

import type { AdminDisputeDetail } from '@/features/admin/api/contracts/disputes.contract';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';

// CMP-R025.C04-DisputeDetail — header + parties + timeline + evidence + resolution.

interface AdminDisputeDetailProps {
  detail: AdminDisputeDetail | null;
  loading?: boolean;
}

export function AdminDisputeDetailView({ detail, loading }: AdminDisputeDetailProps) {
  if (loading) {
    return (
      <div className="flex h-32 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        Cargando detalle…
      </div>
    );
  }
  if (!detail) {
    return (
      <div className="flex h-full items-center justify-center px-6 text-center">
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
          Selecciona una disputa para ver su detalle
        </p>
      </div>
    );
  }

  return (
    <div
      className="flex h-full flex-col overflow-y-auto"
      data-component-id="CMP-R025.C04-DisputeDetail"
    >
      <header className="border-b border-[color:var(--color-border-soft)] px-5 py-3.5">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] text-[color:var(--color-text-muted)]">
            {detail.agreementId}
          </span>
          <span className="ml-auto font-mono text-[14.5px] font-semibold tabular-nums text-[color:var(--color-text-strong)]">
            €{detail.amountEur.toLocaleString('es-ES')}
          </span>
        </div>
        <h3 className="mt-1 font-[family-name:var(--font-display)] text-[15.5px] font-semibold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]">
          {detail.reasonShort}
        </h3>
        <p className="mt-1 text-[12.5px] leading-relaxed text-[color:var(--color-text-muted)]">
          {detail.reasonFull}
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3 border-b border-[color:var(--color-border-soft)] px-5 py-3.5">
        <PartyCard party={detail.client} />
        <PartyCard party={detail.professional} />
      </div>

      <section className="px-5 py-4">
        <h4 className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-muted)]">
          Timeline
        </h4>
        <ol className="flex flex-col gap-3" data-component-id="CMP-R025.C04-DisputeTimeline">
          {detail.timeline.map((entry) => (
            <li
              key={entry.id}
              className="grid grid-cols-[24px_1fr] gap-3"
              data-timeline-kind={entry.kind}
            >
              <span className="relative flex h-6 w-6 items-center justify-center">
                <span
                  className="absolute inset-0 rounded-full"
                  style={{
                    background: `color-mix(in srgb, ${actorColor(entry.actor)} 20%, transparent)`,
                  }}
                />
                <Icon
                  name={kindIcon(entry.kind)}
                  size={11}
                  strokeWidth={2.25}
                  style={{
                    color: actorColor(entry.actor),
                    position: 'relative',
                  }}
                />
              </span>
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[color:var(--color-text-strong)]">
                    {entry.actorName ?? 'Sistema'}
                  </span>
                  <span className="font-mono text-[10px] text-[color:var(--color-text-faint)]">
                    {new Date(entry.at).toLocaleString('es-ES', {
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="text-[12.5px] leading-relaxed text-[color:var(--color-text)]">
                  {entry.body}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t border-[color:var(--color-border-soft)] px-5 py-4">
        <h4 className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-muted)]">
          Evidencia ({detail.evidence.length})
        </h4>
        <ul className="flex flex-col gap-1.5">
          {detail.evidence.map((ev) => (
            <li
              key={ev.id}
              className="flex items-center gap-2 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-2 py-1.5 text-[12px]"
            >
              <Icon
                name="report"
                size={12}
                strokeWidth={2}
                className="text-[color:var(--color-text-muted)]"
              />
              <span className="font-mono">{ev.filename}</span>
              <span className="font-mono text-[10.5px] uppercase text-[color:var(--color-text-faint)]">
                {ev.mime}
              </span>
              <span className="ml-auto font-mono text-[10.5px] tabular-nums text-[color:var(--color-text-muted)]">
                {(ev.sizeKb / 1024).toFixed(1)} MB
              </span>
            </li>
          ))}
        </ul>
      </section>

      {detail.resolution && (
        <section
          className={cn(
            'border-t-2 px-5 py-4',
            detail.status === 'pending_approval'
              ? 'border-[color:var(--color-primary-deep)] bg-[color-mix(in_srgb,var(--color-primary-deep)_4%,transparent)]'
              : 'border-[color:var(--color-accent)] bg-[color-mix(in_srgb,var(--color-accent)_4%,transparent)]',
          )}
          data-component-id="CMP-R025.C04-Resolution"
        >
          <h4 className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-muted)]">
            Resolución {detail.status === 'pending_approval' ? '· pending checker' : ''}
          </h4>
          <div className="flex items-center gap-3 text-[13px]">
            <span className="font-mono font-bold tabular-nums">
              {detail.resolution.compensationPct}%
            </span>
            <span className="font-mono text-[12px] text-[color:var(--color-text-muted)]">
              · €{detail.resolution.compensationAmountEur.toFixed(2)} compensación
            </span>
          </div>
          <p className="mt-1 text-[12.5px] text-[color:var(--color-text)]">
            {detail.resolution.reason}
          </p>
        </section>
      )}
    </div>
  );
}

function PartyCard({ party }: { party: AdminDisputeDetail['client'] }) {
  const isClient = party.role === 'client';
  return (
    <div className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-2">
      <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        {isClient ? 'Cliente' : 'Profesional'}
      </div>
      <div className="text-[13px] font-semibold text-[color:var(--color-text-strong)]">
        {party.name}
      </div>
      <div className="font-mono text-[11px] text-[color:var(--color-text-muted)]">
        {party.email}
      </div>
    </div>
  );
}

function actorColor(actor: 'client' | 'professional' | 'admin' | 'system'): string {
  return {
    client: 'var(--color-primary)',
    professional: 'var(--color-accent)',
    admin: 'var(--color-primary-deep)',
    system: 'var(--color-text-muted)',
  }[actor];
}

function kindIcon(
  kind: 'message' | 'evidence_upload' | 'status_change' | 'admin_action',
): 'message' | 'report' | 'cog' | 'profile' {
  return {
    message: 'message',
    evidence_upload: 'report',
    status_change: 'cog',
    admin_action: 'profile',
  }[kind] as 'message' | 'report' | 'cog' | 'profile';
}
