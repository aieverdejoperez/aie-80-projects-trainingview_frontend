'use client';

import { AdminShell } from '@/components/admin/admin-shell';
import {
  type KycAdmin,
  type KycQueueType,
  fetchKycAdmin,
  postKycDecide,
} from '@/features/admin/api/contracts/promo-kyc.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { cn } from '@shared/utils/cn';
import { useEffect, useMemo, useState } from 'react';

// PAGE-R025.C15-kyc — Cola KYC/KYB con SLA timer + Veriff/Sumsub iframe + scorecard riesgo + decisión.
// IDOR-safe: el server enforce ownership · UI solo enseña casos asignados al rol del admin.

const QUEUE_LABEL: Record<KycQueueType, string> = {
  professional: 'Profesionales',
  distributor: 'Distribuidores',
  advertiser: 'Anunciantes',
  kyb_organization: 'KYB Organizaciones',
};

const RISK_TONE: Record<string, { bg: string; label: string }> = {
  low: { bg: 'var(--color-accent)', label: 'LOW' },
  medium: { bg: 'var(--color-primary)', label: 'MEDIUM' },
  high: { bg: 'var(--color-primary-deep)', label: 'HIGH' },
};

export default function AdminKycPage() {
  useRequirePermission('kyc.read');
  const [data, setData] = useState<KycAdmin | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeQueue, setActiveQueue] = useState<KycQueueType>('professional');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [decidingDecision, setDecidingDecision] = useState<
    'approve' | 'reject' | 'request_info' | null
  >(null);
  const [decideReason, setDecideReason] = useState('');

  async function reload() {
    setLoading(true);
    try {
      setData(await fetchKycAdmin());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
  }, []);

  const filteredCases = useMemo(() => {
    if (!data) return [];
    return data.cases.filter((c) => c.queueType === activeQueue);
  }, [data, activeQueue]);

  const selected = useMemo(
    () => data?.cases.find((c) => c.id === selectedId) ?? filteredCases[0] ?? null,
    [data, selectedId, filteredCases],
  );

  async function handleDecide() {
    if (!selected || !decidingDecision || decideReason.trim().length < 20) return;
    await postKycDecide(selected.id, decidingDecision, decideReason.trim());
    await emitAudit({
      action: `admin.kyc.${decidingDecision}`,
      entity: { type: 'kyc_case', id: selected.id },
      severity: decidingDecision === 'reject' ? 'WARN' : 'INFO',
      reason: `KYC ${selected.id} (${selected.queueType}) ${decidingDecision}: ${decideReason.trim()}`,
    });
    setDecidingDecision(null);
    setDecideReason('');
    void reload();
  }

  if (loading || !data) {
    return (
      <AdminShell pageTitle="KYC / KYB" crumb="R025 · C15">
        <div className="flex h-32 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
          Cargando…
        </div>
      </AdminShell>
    );
  }

  const totalCases = data.cases.length;

  return (
    <AdminShell pageTitle="KYC / KYB" crumb="R025 · C15">
      <div className="flex flex-col gap-4">
        {/* Métricas globales */}
        <div className="grid grid-cols-4 gap-3" data-component-id="CMP-R025.C15-Metrics">
          <Metric label="Casos totales" value={`${totalCases}`} />
          <Metric
            label="SLA breach (>72h)"
            value={`${data.slaBreachCount}`}
            tone={data.slaBreachCount > 0 ? 'danger' : 'neutral'}
          />
          <Metric
            label="High risk"
            value={`${data.cases.filter((c) => c.riskScore.level === 'high').length}`}
            tone={
              data.cases.filter((c) => c.riskScore.level === 'high').length > 0
                ? 'danger'
                : 'neutral'
            }
          />
          <Metric
            label="Pending"
            value={`${data.cases.filter((c) => c.status === 'pending').length}`}
          />
        </div>

        {/* Sub-colas tabs */}
        <div
          className="flex flex-wrap items-center gap-1.5 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-1"
          role="tablist"
          data-component-id="CMP-R025.C15-QueueTabs"
        >
          {(Object.keys(QUEUE_LABEL) as KycQueueType[]).map((q) => {
            const count = data.queueCounts[q] ?? 0;
            return (
              <button
                key={q}
                type="button"
                role="tab"
                aria-selected={activeQueue === q}
                onClick={() => {
                  setActiveQueue(q);
                  setSelectedId(null);
                }}
                className={cn(
                  'flex items-center gap-1.5 rounded px-3 py-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.08em] transition-colors',
                  activeQueue === q
                    ? 'bg-[color:var(--color-primary)]'
                    : 'text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)]',
                )}
                style={activeQueue === q ? { color: 'rgb(255 255 255)' } : undefined}
                data-component-id={`CMP-R025.C15-QueueTab-${q}`}
              >
                {QUEUE_LABEL[q]}
                <span
                  className="rounded-sm px-1 font-mono text-[9px] tabular-nums"
                  style={{
                    background:
                      activeQueue === q ? 'rgba(255,255,255,0.2)' : 'var(--color-surface-muted)',
                  }}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-[360px_1fr] gap-4">
          {/* Cola */}
          <ul
            className="flex flex-col gap-1.5 overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-1.5 shadow-[var(--shadow-sm)]"
            data-component-id="CMP-R025.C15-CaseList"
          >
            {filteredCases.length === 0 && (
              <li className="px-3 py-4 text-center font-mono text-[10.5px] uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
                Sin casos en esta cola
              </li>
            )}
            {filteredCases.map((c) => {
              const slaState =
                c.ageMs > 72 * 3600000 ? 'red' : c.ageMs > 24 * 3600000 ? 'yellow' : 'green';
              const isSelected = (selected?.id ?? null) === c.id;
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(c.id)}
                    className={cn(
                      'flex w-full flex-col gap-1 rounded-md border px-2.5 py-2 text-left transition-colors',
                      isSelected
                        ? 'border-[color:var(--color-primary)] bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)]'
                        : 'border-transparent hover:border-[color:var(--color-border)] hover:bg-[color:var(--color-surface-muted)]',
                    )}
                    data-component-id={`CMP-R025.C15-CaseItem-${c.id}`}
                  >
                    <div className="flex items-center gap-2">
                      <SlaTimer state={slaState} ageMs={c.ageMs} />
                      <code className="font-mono text-[11px] font-semibold text-[color:var(--color-text-strong)]">
                        {c.id}
                      </code>
                      <RiskBadge level={c.riskScore.level} score={c.riskScore.score} />
                    </div>
                    <div className="text-[12px] font-medium text-[color:var(--color-text)]">
                      {c.extractedData.fullName}
                    </div>
                    <div className="font-mono text-[10px] text-[color:var(--color-text-muted)]">
                      {c.userEmail}
                    </div>
                    {c.extractedData.orgLegalName && (
                      <div className="font-mono text-[10px] text-[color:var(--color-text-faint)]">
                        🏢 {c.extractedData.orgLegalName}
                      </div>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Detalle caso seleccionado */}
          <div
            className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]"
            data-component-id="CMP-R025.C15-CaseDetail"
          >
            {selected ? (
              <>
                <header className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-[family-name:var(--font-display)] text-[16px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                      {selected.extractedData.fullName}
                    </h3>
                    <p className="font-mono text-[11px] text-[color:var(--color-text-muted)]">
                      {selected.userEmail} · case {selected.id}
                    </p>
                  </div>
                  <RiskBadge
                    level={selected.riskScore.level}
                    score={selected.riskScore.score}
                    large
                  />
                </header>

                {/* Datos extraídos */}
                <div
                  className="grid grid-cols-2 gap-2 rounded-md bg-[color:var(--color-surface-muted)] p-3"
                  data-component-id="CMP-R025.C15-ExtractedData"
                >
                  <Row
                    label="Documento"
                    value={`${selected.extractedData.documentType.toUpperCase()} · ${selected.extractedData.documentNumber}`}
                  />
                  <Row label="País" value={selected.extractedData.country} />
                  <Row label="Fecha nac." value={selected.extractedData.dateOfBirth ?? '—'} />
                  <Row label="Provider" value={selected.provider} />
                  {selected.extractedData.orgLegalName && (
                    <Row label="Org legal" value={selected.extractedData.orgLegalName} />
                  )}
                  {selected.extractedData.vatNumber && (
                    <Row label="VAT/CIF" value={selected.extractedData.vatNumber} />
                  )}
                </div>

                {/* Risk scorecard */}
                <div
                  className="rounded-md border border-[color:var(--color-border-soft)] p-3"
                  data-component-id="CMP-R025.C15-RiskCard"
                >
                  <h4 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
                    Risk scorecard
                  </h4>
                  <div className="mt-2 flex items-center gap-3">
                    <div
                      className="font-[family-name:var(--font-display)] text-[28px] font-bold leading-none tracking-[-0.02em] tabular-nums"
                      style={{ color: RISK_TONE[selected.riskScore.level]?.bg }}
                    >
                      {selected.riskScore.score}
                    </div>
                    <div className="flex-1">
                      <div className="h-1.5 overflow-hidden rounded-md bg-[color:var(--color-surface-muted)]">
                        <div
                          className="h-full rounded-md"
                          style={{
                            width: `${selected.riskScore.score}%`,
                            background: RISK_TONE[selected.riskScore.level]?.bg,
                          }}
                        />
                      </div>
                      {selected.riskScore.flags.length > 0 ? (
                        <ul className="mt-2 flex flex-col gap-0.5">
                          {selected.riskScore.flags.map((f, i) => (
                            <li
                              key={i}
                              className="font-mono text-[10.5px] text-[color:var(--color-primary-deep)]"
                            >
                              ⚠ {f}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1 font-mono text-[10.5px] text-[color:var(--color-accent)]">
                          ✓ Sin flags · clean
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Documentos · placeholder iframe */}
                <div
                  className="rounded-md border border-dashed border-[color:var(--color-border)] p-3 font-mono text-[10.5px] text-[color:var(--color-text-muted)]"
                  data-component-id="CMP-R025.C15-DocsFrame"
                >
                  <div className="font-semibold uppercase tracking-[0.12em]">
                    {selected.documentUrls.length} documento(s) · {selected.provider}
                  </div>
                  <p className="mt-1">
                    Iframe Veriff/Sumsub se monta aquí en producción · solo render mock dev (CSP
                    frame-src restringido).
                  </p>
                  <ul className="mt-1.5 space-y-0.5">
                    {selected.documentUrls.map((u, i) => (
                      <li key={i} className="truncate">
                        🔗 {u}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Acciones */}
                {selected.status === 'pending' || selected.status === 'in_review' ? (
                  <div className="flex flex-col gap-2" data-component-id="CMP-R025.C15-Actions">
                    {decidingDecision ? (
                      <div className="flex flex-col gap-2 rounded-md border border-[color:var(--color-primary)] bg-[color-mix(in_srgb,var(--color-primary)_4%,transparent)] p-3">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
                            Motivo decisión <strong>{decidingDecision}</strong> (≥20 chars)
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setDecidingDecision(null);
                              setDecideReason('');
                            }}
                            className="font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]"
                            data-component-id="CMP-R025.C15-CancelDecideBtn"
                          >
                            Cancelar
                          </button>
                        </div>
                        <textarea
                          value={decideReason}
                          onChange={(e) => setDecideReason(e.target.value)}
                          className="min-h-[80px] resize-y rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1.5 text-[12px] outline-none focus-visible:border-[color:var(--color-primary)]"
                          placeholder="Documentación KYC verificada · score riesgo bajo · documento válido y nítido…"
                          data-component-id="CMP-R025.C15-DecideReasonInput"
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => void handleDecide()}
                          disabled={decideReason.trim().length < 20}
                          className="self-end rounded-md bg-[color:var(--color-primary)] px-3 py-1.5 text-[11.5px] font-semibold transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:opacity-40"
                          style={{ color: 'rgb(255 255 255)' }}
                          data-component-id="CMP-R025.C15-ConfirmDecideBtn"
                        >
                          Confirmar {decidingDecision}
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setDecidingDecision('reject')}
                          className="flex-1 rounded-md border border-[color:var(--color-primary-deep)] px-3 py-2 text-[12px] font-semibold text-[color:var(--color-primary-deep)] transition-colors hover:bg-[color-mix(in_srgb,var(--color-primary-deep)_6%,transparent)]"
                          data-component-id="CMP-R025.C15-RejectBtn"
                        >
                          ✗ Rechazar
                        </button>
                        <button
                          type="button"
                          onClick={() => setDecidingDecision('request_info')}
                          className="flex-1 rounded-md border border-[color:var(--color-border)] px-3 py-2 text-[12px] font-semibold text-[color:var(--color-text)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
                          data-component-id="CMP-R025.C15-RequestInfoBtn"
                        >
                          ? Solicitar info
                        </button>
                        <button
                          type="button"
                          onClick={() => setDecidingDecision('approve')}
                          className="flex-1 rounded-md bg-[color:var(--color-primary)] px-3 py-2 text-[12px] font-semibold transition-colors hover:bg-[color:var(--color-primary-deep)]"
                          style={{ color: 'rgb(255 255 255)' }}
                          data-component-id="CMP-R025.C15-ApproveBtn"
                        >
                          ✓ Aprobar
                          {selected.queueType === 'kyb_organization' && (
                            <span className="ml-1 font-mono text-[9px] opacity-80">
                              + Stripe Connect
                            </span>
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
                    Estado actual: <strong>{selected.status}</strong> · cerrado para nuevas
                    decisiones
                  </div>
                )}
              </>
            ) : (
              <span className="text-[12px] text-[color:var(--color-text-muted)]">
                Sin caso seleccionado
              </span>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

function SlaTimer({ state, ageMs }: { state: 'green' | 'yellow' | 'red'; ageMs: number }) {
  const hours = Math.floor(ageMs / 3600000);
  const days = Math.floor(hours / 24);
  const display = days > 0 ? `${days}d` : `${hours}h`;
  const color =
    state === 'red'
      ? 'var(--color-primary-deep)'
      : state === 'yellow'
        ? 'var(--color-primary)'
        : 'var(--color-accent)';
  return (
    <span
      className="rounded-sm px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.06em]"
      style={{ background: color, color: 'rgb(255 255 255)' }}
      data-sla-state={state}
    >
      {display}
    </span>
  );
}

function RiskBadge({
  level,
  score,
  large = false,
}: {
  level: 'low' | 'medium' | 'high';
  score: number;
  large?: boolean;
}) {
  const tone = RISK_TONE[level];
  return (
    <span
      className={cn(
        'rounded-sm font-mono font-bold uppercase tracking-[0.06em]',
        large ? 'px-2 py-1 text-[11px]' : 'px-1.5 py-0.5 text-[9px]',
      )}
      style={{ background: tone?.bg, color: 'rgb(255 255 255)' }}
    >
      {tone?.label} {score}
    </span>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        {label}
      </span>
      <span className="text-[12px] font-medium text-[color:var(--color-text-strong)]">{value}</span>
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
  tone?: 'neutral' | 'danger';
}) {
  const color = tone === 'danger' ? 'var(--color-primary-deep)' : 'var(--color-text-strong)';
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
