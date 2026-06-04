'use client';

import { AdminShell } from '@/components/admin/admin-shell';
import {
  type EventsAdmin,
  fetchEventsAdmin,
  postEventDecide,
} from '@/features/admin/api/contracts/events-tokens.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { cn } from '@shared/utils/cn';
import { useEffect, useMemo, useState } from 'react';

// PAGE-R025.C18-events — Cola eventos pending review · KYC organizer · capacity · revenue · risk.

const RISK_TONE: Record<string, { bg: string; label: string }> = {
  low: { bg: 'var(--color-accent)', label: 'LOW' },
  medium: { bg: 'var(--color-primary)', label: 'MED' },
  high: { bg: 'var(--color-primary-deep)', label: 'HIGH' },
};

const SPORT_LABEL: Record<string, string> = {
  running: 'Running',
  cycling: 'Cycling',
  swimming: 'Swimming',
  triathlon: 'Triathlon',
  trail: 'Trail',
  mountain: 'Mountain',
  cross_training: 'Cross-training',
  other: 'Otro',
};

export default function AdminEventsPage() {
  useRequirePermission('events.read');
  const [data, setData] = useState<EventsAdmin | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [decision, setDecision] = useState<'approve' | 'reject' | null>(null);
  const [reason, setReason] = useState('');

  async function reload() {
    setLoading(true);
    try {
      const res = await fetchEventsAdmin();
      setData(res);
      const pending = res.events.filter((e) => e.status === 'pending_review');
      if (!selectedId && pending.length > 0) setSelectedId(pending[0]!.id);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pending = useMemo(
    () => data?.events.filter((e) => e.status === 'pending_review') ?? [],
    [data],
  );
  const selected = data?.events.find((e) => e.id === selectedId) ?? null;

  async function handleDecide() {
    if (!selected || !decision || reason.trim().length < 20) return;
    await postEventDecide(selected.id, decision, reason.trim());
    await emitAudit({
      action: `admin.events.${decision}`,
      entity: { type: 'event', id: selected.id },
      severity: decision === 'reject' ? 'WARN' : 'INFO',
      reason: `Event ${selected.name} ${decision}: ${reason.trim()}`,
    });
    setDecision(null);
    setReason('');
    void reload();
  }

  if (loading || !data) {
    return (
      <AdminShell pageTitle="Eventos" crumb="R025 · C18">
        <div className="flex h-32 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
          Cargando…
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminShell pageTitle="Eventos" crumb="R025 · C18">
      <div className="flex flex-col gap-4">
        {/* Métricas */}
        <div className="grid grid-cols-4 gap-3" data-component-id="CMP-R025.C18-Metrics">
          <Metric
            label="Pending review"
            value={`${data.metrics.pendingReview}`}
            tone={data.metrics.pendingReview > 5 ? 'warning' : 'neutral'}
          />
          <Metric label="Live count" value={`${data.metrics.liveCount}`} />
          <Metric
            label="Registrations 30d"
            value={data.metrics.totalRegistrations30d.toLocaleString('es-ES')}
          />
          <Metric label="GMV 30d" value={`€${(data.metrics.totalGmvEur30d / 1000).toFixed(0)}k`} />
        </div>

        <div className="grid grid-cols-[420px_1fr] gap-4">
          {/* Cola */}
          <ul
            className="flex flex-col gap-1.5 overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-1.5 shadow-[var(--shadow-sm)]"
            data-component-id="CMP-R025.C18-Queue"
          >
            <li className="px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
              {pending.length} pending review
            </li>
            {pending.map((e) => {
              const slaState =
                e.ageMs > 72 * 3600000 ? 'red' : e.ageMs > 24 * 3600000 ? 'yellow' : 'green';
              return (
                <li key={e.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(e.id);
                      setDecision(null);
                      setReason('');
                    }}
                    className={cn(
                      'flex w-full flex-col gap-1 rounded-md border px-2.5 py-2 text-left transition-colors',
                      selectedId === e.id
                        ? 'border-[color:var(--color-primary)] bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)]'
                        : 'border-transparent hover:border-[color:var(--color-border)] hover:bg-[color:var(--color-surface-muted)]',
                    )}
                    data-component-id={`CMP-R025.C18-EventItem-${e.id}`}
                  >
                    <div className="flex items-center gap-1.5">
                      <SlaBadge state={slaState} ageMs={e.ageMs} />
                      <RiskBadge level={e.riskLevel} />
                      <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
                        {SPORT_LABEL[e.sport]}
                      </span>
                    </div>
                    <div className="text-[12.5px] font-semibold leading-tight text-[color:var(--color-text-strong)]">
                      {e.name}
                    </div>
                    <div className="font-mono text-[10px] text-[color:var(--color-text-muted)]">
                      {e.organizerName} · {e.location.city}, {e.location.country}
                    </div>
                    <div className="font-mono text-[10px] text-[color:var(--color-text-faint)]">
                      📅 {new Date(e.startDate).toLocaleDateString('es-ES')} · 👥 cap {e.capacity} ·
                      €{e.expectedRevenueEur.toLocaleString('es-ES')}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Detalle */}
          <div
            className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]"
            data-component-id="CMP-R025.C18-EventDetail"
          >
            {selected ? (
              <>
                <header className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <RiskBadge level={selected.riskLevel} large />
                      <code className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
                        {selected.id} · {SPORT_LABEL[selected.sport]}
                      </code>
                    </div>
                    <h3 className="mt-1 font-[family-name:var(--font-display)] text-[16px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                      {selected.name}
                    </h3>
                    <p className="font-mono text-[11px] text-[color:var(--color-text-muted)]">
                      {selected.organizerName} · <KycBadge status={selected.organizerKycStatus} />
                    </p>
                  </div>
                </header>

                {/* Datos clave grid */}
                <div
                  className="grid grid-cols-3 gap-2 rounded-md bg-[color:var(--color-surface-muted)] p-3"
                  data-component-id="CMP-R025.C18-EventFacts"
                >
                  <Fact
                    label="Fecha"
                    value={new Date(selected.startDate).toLocaleDateString('es-ES')}
                  />
                  <Fact
                    label="Lugar"
                    value={`${selected.location.city}, ${selected.location.country}`}
                  />
                  <Fact label="Venue" value={selected.location.venueType} />
                  <Fact label="Capacidad" value={selected.capacity.toLocaleString('es-ES')} />
                  <Fact label="Precio ticket" value={`€${selected.ticketPriceEur}`} />
                  <Fact
                    label="Revenue esperado"
                    value={`€${selected.expectedRevenueEur.toLocaleString('es-ES')}`}
                  />
                  <Fact label="Refund policy" value={selected.refundPolicy} />
                  <Fact
                    label="Seguro"
                    value={selected.hasInsurance ? 'Sí' : '✗ NO'}
                    tone={selected.hasInsurance ? 'ok' : 'danger'}
                  />
                  <Fact label="Documentos" value={`${selected.documentsCount}`} />
                </div>

                {/* Risk hints */}
                {selected.riskLevel === 'high' && (
                  <div
                    className="flex items-start gap-2 rounded-md border border-[color:var(--color-primary-deep)] bg-[color-mix(in_srgb,var(--color-primary-deep)_6%,transparent)] p-3 text-[11.5px] text-[color:var(--color-primary-deep)]"
                    role="alert"
                    data-component-id="CMP-R025.C18-RiskAlert"
                  >
                    <strong className="font-mono text-[10px] uppercase tracking-[0.12em]">
                      ⚠ Alto riesgo
                    </strong>
                    <p>
                      Deporte con alto riesgo (mountain/trail/etc). Verifica seguro responsabilidad
                      civil + permisos federación + plan rescate antes de aprobar.
                    </p>
                  </div>
                )}
                {selected.organizerKycStatus !== 'verified' && (
                  <div
                    className="flex items-start gap-2 rounded-md border border-[color:var(--color-primary)] bg-[color-mix(in_srgb,var(--color-primary)_6%,transparent)] p-3 text-[11.5px] text-[color:var(--color-primary-deep)]"
                    role="alert"
                    data-component-id="CMP-R025.C18-KycAlert"
                  >
                    <strong className="font-mono text-[10px] uppercase tracking-[0.12em]">
                      ⚠ KYC organizer pendiente
                    </strong>
                    <p>
                      El organizador no ha completado KYC. Aprobar este evento antes de KYC
                      contradice política. Considera "Solicitar KYC" o rechazar.
                    </p>
                  </div>
                )}

                {/* Decisión */}
                {decision ? (
                  <div className="flex flex-col gap-2 rounded-md border border-[color:var(--color-primary)] bg-[color-mix(in_srgb,var(--color-primary)_4%,transparent)] p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
                        Motivo decisión <strong>{decision}</strong> (≥20 chars)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setDecision(null);
                          setReason('');
                        }}
                        className="font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]"
                        data-component-id="CMP-R025.C18-CancelDecideBtn"
                      >
                        Cancelar
                      </button>
                    </div>
                    <textarea
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      className="min-h-[80px] resize-y rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1.5 text-[12px] outline-none focus-visible:border-[color:var(--color-primary)]"
                      placeholder="Documentación verificada · seguro RC adjunto · permiso federación válido · capacity razonable…"
                      data-component-id="CMP-R025.C18-DecideReasonInput"
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => void handleDecide()}
                      disabled={reason.trim().length < 20}
                      className="self-end rounded-md bg-[color:var(--color-primary)] px-3 py-1.5 text-[11.5px] font-semibold transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:opacity-40"
                      style={{ color: 'rgb(255 255 255)' }}
                      data-component-id="CMP-R025.C18-ConfirmDecideBtn"
                    >
                      Confirmar {decision}
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2" data-component-id="CMP-R025.C18-Actions">
                    <button
                      type="button"
                      onClick={() => setDecision('reject')}
                      className="flex-1 rounded-md border border-[color:var(--color-primary-deep)] px-3 py-2 text-[12px] font-semibold text-[color:var(--color-primary-deep)] transition-colors hover:bg-[color-mix(in_srgb,var(--color-primary-deep)_6%,transparent)]"
                      data-component-id="CMP-R025.C18-RejectBtn"
                    >
                      ✗ Rechazar
                    </button>
                    <button
                      type="button"
                      onClick={() => setDecision('approve')}
                      className="flex-1 rounded-md bg-[color:var(--color-primary)] px-3 py-2 text-[12px] font-semibold transition-colors hover:bg-[color:var(--color-primary-deep)]"
                      style={{ color: 'rgb(255 255 255)' }}
                      data-component-id="CMP-R025.C18-ApproveBtn"
                    >
                      ✓ Aprobar evento
                    </button>
                  </div>
                )}
              </>
            ) : (
              <span className="text-[12px] text-[color:var(--color-text-muted)]">
                Sin evento seleccionado
              </span>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

function SlaBadge({ state, ageMs }: { state: 'green' | 'yellow' | 'red'; ageMs: number }) {
  const hours = Math.floor(ageMs / 3600000);
  const display = hours >= 24 ? `${Math.floor(hours / 24)}d` : `${hours}h`;
  const color =
    state === 'red'
      ? 'var(--color-primary-deep)'
      : state === 'yellow'
        ? 'var(--color-primary)'
        : 'var(--color-accent)';
  return (
    <span
      className="rounded-sm px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.06em]"
      style={{ background: color, color: 'rgb(255 255 255)' }}
      data-sla-state={state}
    >
      {display}
    </span>
  );
}

function RiskBadge({
  level,
  large = false,
}: { level: 'low' | 'medium' | 'high'; large?: boolean }) {
  const tone = RISK_TONE[level];
  return (
    <span
      className={cn(
        'rounded-sm font-mono font-bold uppercase tracking-[0.06em]',
        large ? 'px-2 py-1 text-[11px]' : 'px-1.5 py-0.5 text-[9px]',
      )}
      style={{ background: tone?.bg, color: 'rgb(255 255 255)' }}
    >
      {tone?.label}
    </span>
  );
}

function KycBadge({ status }: { status: 'verified' | 'pending' | 'failed' }) {
  const color =
    status === 'verified'
      ? 'var(--color-accent)'
      : status === 'pending'
        ? 'var(--color-primary)'
        : 'var(--color-primary-deep)';
  return (
    <span
      className="rounded-sm px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.06em]"
      style={{ background: color, color: 'rgb(255 255 255)' }}
    >
      KYC {status}
    </span>
  );
}

function Fact({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  tone?: 'neutral' | 'ok' | 'danger';
}) {
  const color =
    tone === 'ok'
      ? 'var(--color-accent)'
      : tone === 'danger'
        ? 'var(--color-primary-deep)'
        : 'var(--color-text-strong)';
  return (
    <div className="flex flex-col gap-0.5">
      <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        {label}
      </span>
      <span className="text-[11.5px] font-semibold tabular-nums" style={{ color }}>
        {value}
      </span>
    </div>
  );
}

function Metric({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  tone?: 'neutral' | 'warning';
}) {
  const color = tone === 'warning' ? 'var(--color-primary)' : 'var(--color-text-strong)';
  return (
    <div className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-3 shadow-[var(--shadow-sm)]">
      <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
        {label}
      </div>
      <div
        className="mt-1 font-[family-name:var(--font-display)] text-[18px] font-semibold leading-none tracking-[-0.015em] tabular-nums"
        style={{ color }}
      >
        {value}
      </div>
    </div>
  );
}
