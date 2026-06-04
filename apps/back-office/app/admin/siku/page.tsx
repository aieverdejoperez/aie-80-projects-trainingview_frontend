'use client';

import { AdminConfirmDestructiveModal } from '@/components/admin/admin-confirm-destructive-modal';
import { AdminShell } from '@/components/admin/admin-shell';
import {
  type SikuConfig,
  type SikuModel,
  fetchSikuConfig,
  patchSikuConfig,
} from '@/features/admin/api/contracts/product-config.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useEffect, useState } from 'react';

// PAGE-R025.C09-siku — Config IA SIKU (modelo, prompts versionados, kill switch, métricas).

const MODELS: Array<{ id: SikuModel; label: string; cost: string }> = [
  { id: 'claude-opus-4-7', label: 'Claude Opus 4.7', cost: '$15/$75 per Mtok' },
  {
    id: 'claude-sonnet-4-6',
    label: 'Claude Sonnet 4.6',
    cost: '$3/$15 per Mtok',
  },
  { id: 'claude-haiku-4-5', label: 'Claude Haiku 4.5', cost: '$1/$5 per Mtok' },
  { id: 'gpt-5', label: 'GPT-5', cost: '$10/$30 per Mtok' },
  { id: 'gpt-5-mini', label: 'GPT-5 mini', cost: '$0.15/$0.6 per Mtok' },
];

export default function AdminSikuPage() {
  useRequirePermission('siku.read');
  const [config, setConfig] = useState<SikuConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [killModalOpen, setKillModalOpen] = useState(false);
  const [selectedPromptKey, setSelectedPromptKey] = useState<string | null>(null);

  async function reload() {
    setLoading(true);
    try {
      const data = await fetchSikuConfig();
      setConfig(data);
      if (!selectedPromptKey && data.prompts.length > 0) {
        setSelectedPromptKey(data.prompts[0]!.key);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleKillSwitch() {
    await patchSikuConfig({ killSwitchActive: true });
    await emitAudit({
      action: 'admin.siku.kill_switch',
      entity: { type: 'siku_config', id: 'global' },
      severity: 'CRITICAL',
      reason: 'Kill switch SIKU activado · servicio offline para todos los usuarios',
    });
    void reload();
  }

  async function handleResume() {
    await patchSikuConfig({ killSwitchActive: false });
    await emitAudit({
      action: 'admin.siku.resume',
      entity: { type: 'siku_config', id: 'global' },
      severity: 'WARN',
      reason: 'Kill switch SIKU desactivado · servicio reanudado',
    });
    void reload();
  }

  async function handleModelChange(model: SikuModel) {
    if (!config || model === config.defaultModel) return;
    await patchSikuConfig({ defaultModel: model });
    await emitAudit({
      action: 'admin.siku.change_model',
      entity: { type: 'siku_config', id: 'global' },
      severity: 'WARN',
      reason: `Modelo default: ${config.defaultModel} → ${model}`,
    });
    void reload();
  }

  if (loading || !config) {
    return (
      <AdminShell pageTitle="SIKU AI" crumb="R025 · C09">
        <div className="flex h-32 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
          Cargando…
        </div>
      </AdminShell>
    );
  }

  const usagePct = (config.globalUsageTodayTokens / config.globalDailyLimitTokens) * 100;
  const selectedPrompt = config.prompts.find((p) => p.key === selectedPromptKey);

  return (
    <AdminShell pageTitle="SIKU AI" crumb="R025 · C09">
      <div className="flex flex-col gap-4">
        {/* Kill switch banner */}
        {config.killSwitchActive && (
          <div
            className="flex items-center justify-between rounded-md border-2 border-[color:var(--color-primary-deep)] bg-[color-mix(in_srgb,var(--color-primary-deep)_8%,transparent)] px-4 py-3"
            role="alert"
            data-component-id="CMP-R025.C09-KillBanner"
          >
            <div>
              <strong className="font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-primary-deep)]">
                ⚠ Kill switch activo
              </strong>
              <p className="mt-1 text-[12.5px] text-[color:var(--color-text)]">
                SIKU está desactivado para todos los usuarios. Las requests devuelven 503.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleResume()}
              className="rounded-md bg-[color:var(--color-primary)] px-3 py-1.5 text-[11.5px] font-semibold transition-colors hover:bg-[color:var(--color-primary-deep)]"
              style={{ color: 'rgb(255 255 255)' }}
              data-component-id="CMP-R025.C09-ResumeBtn"
            >
              Reanudar servicio
            </button>
          </div>
        )}

        {/* Métricas 24h */}
        <div className="grid grid-cols-5 gap-3" data-component-id="CMP-R025.C09-Metrics">
          <Metric
            label="Requests 24h"
            value={config.metrics24h.requestsTotal.toLocaleString('es-ES')}
          />
          <Metric label="Latency avg" value={`${config.metrics24h.avgLatencyMs} ms`} />
          <Metric
            label="Latency p95"
            value={`${config.metrics24h.p95LatencyMs} ms`}
            tone={config.metrics24h.p95LatencyMs > 3000 ? 'warning' : 'neutral'}
          />
          <Metric
            label="Error rate"
            value={`${(config.metrics24h.errorRate * 100).toFixed(2)}%`}
            tone={config.metrics24h.errorRate > 0.02 ? 'danger' : 'neutral'}
          />
          <Metric label="Coste/request" value={`$${config.metrics24h.avgCostUsd.toFixed(4)}`} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* Modelo + límites */}
          <div className="flex flex-col gap-4 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
            <div>
              <h3 className="font-[family-name:var(--font-display)] text-[14.5px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                Modelo LLM por defecto
              </h3>
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                Aplica cuando user no especifica modelo en plan elite
              </p>
            </div>
            <div className="flex flex-col gap-1.5" data-component-id="CMP-R025.C09-ModelSelector">
              {MODELS.map((m) => (
                <label
                  key={m.id}
                  className={cn(
                    'flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 transition-colors',
                    config.defaultModel === m.id
                      ? 'border-[color:var(--color-primary)] bg-[color-mix(in_srgb,var(--color-primary)_6%,transparent)]'
                      : 'border-[color:var(--color-border)] hover:border-[color:var(--color-text-muted)]',
                  )}
                  data-component-id={`CMP-R025.C09-Model-${m.id}`}
                >
                  <input
                    type="radio"
                    name="default-model"
                    value={m.id}
                    checked={config.defaultModel === m.id}
                    onChange={() => void handleModelChange(m.id)}
                    className="accent-[color:var(--color-primary)]"
                  />
                  <span className="text-[12.5px] font-semibold">{m.label}</span>
                  <span className="ml-auto font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                    {m.cost}
                  </span>
                </label>
              ))}
            </div>

            <div>
              <h4 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-muted)]">
                Uso global hoy
              </h4>
              <div className="mt-2 flex items-center gap-2">
                <div className="h-2 flex-1 overflow-hidden rounded-md bg-[color:var(--color-surface-muted)]">
                  <div
                    className="h-full rounded-md"
                    style={{
                      width: `${Math.min(100, usagePct)}%`,
                      background:
                        usagePct > 80 ? 'var(--color-primary-deep)' : 'var(--color-accent)',
                    }}
                  />
                </div>
                <span className="font-mono text-[11px] tabular-nums">
                  {(config.globalUsageTodayTokens / 1e6).toFixed(1)}M /{' '}
                  {(config.globalDailyLimitTokens / 1e6).toFixed(0)}M
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[12.5px] font-semibold">Kill switch global</div>
                <div className="font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                  Desactiva SIKU al instante para todos los usuarios
                </div>
              </div>
              <button
                type="button"
                onClick={() => setKillModalOpen(true)}
                disabled={config.killSwitchActive}
                className="rounded-md border border-[color:var(--color-primary-deep)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[11.5px] font-semibold text-[color:var(--color-primary-deep)] transition-colors hover:bg-[color-mix(in_srgb,var(--color-primary-deep)_8%,transparent)] disabled:opacity-40"
                data-component-id="CMP-R025.C09-KillSwitchBtn"
              >
                Activar kill switch
              </button>
            </div>
          </div>

          {/* Per plan limits */}
          <div className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
            <h3 className="font-[family-name:var(--font-display)] text-[14.5px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
              Límites tokens por plan (24h)
            </h3>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
              Cuotas plan-tier · ratio uso/límite
            </p>
            <ul className="mt-3 flex flex-col gap-1.5" data-component-id="CMP-R025.C09-PlanLimits">
              {config.perPlanLimits.map((l) => {
                const pct =
                  l.dailyLimitTokens > 0 ? (l.currentUsageTokens / l.dailyLimitTokens) * 100 : 0;
                return (
                  <li
                    key={l.plan}
                    className="grid grid-cols-[120px_1fr_120px] items-center gap-2 text-[12px]"
                  >
                    <span className="font-mono text-[10.5px] uppercase tracking-[0.06em]">
                      {l.plan}
                    </span>
                    <div className="h-2 overflow-hidden rounded-md bg-[color:var(--color-surface-muted)]">
                      <div
                        className="h-full rounded-md"
                        style={{
                          width: `${Math.min(100, pct)}%`,
                          background:
                            pct > 90
                              ? 'var(--color-primary-deep)'
                              : pct > 70
                                ? 'var(--color-primary)'
                                : 'var(--color-accent)',
                        }}
                      />
                    </div>
                    <span className="text-right font-mono text-[10.5px] tabular-nums text-[color:var(--color-text-muted)]">
                      {(l.currentUsageTokens / 1000).toFixed(0)}k/
                      {(l.dailyLimitTokens / 1000).toFixed(0)}k
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Prompts versionados */}
        <div className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]">
          <div className="border-b border-[color:var(--color-border-soft)] px-4 py-3">
            <h3 className="font-[family-name:var(--font-display)] text-[14.5px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
              Prompts versionados
            </h3>
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
              A/B testing por prompt key · solo una versión activa en prod
            </p>
          </div>
          <div className="grid grid-cols-[280px_1fr]" data-component-id="CMP-R025.C09-Prompts">
            <ul className="border-r border-[color:var(--color-border-soft)]">
              {config.prompts.map((p) => (
                <li key={p.key}>
                  <button
                    type="button"
                    onClick={() => setSelectedPromptKey(p.key)}
                    className={cn(
                      'flex w-full flex-col gap-0.5 border-b border-[color:var(--color-border-soft)] px-3 py-2 text-left transition-colors',
                      selectedPromptKey === p.key
                        ? 'bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)]'
                        : 'hover:bg-[color:var(--color-surface-muted)]',
                    )}
                    data-component-id={`CMP-R025.C09-PromptItem-${p.key}`}
                  >
                    <code className="font-mono text-[11.5px] font-semibold">{p.key}</code>
                    <span className="text-[11px] text-[color:var(--color-text-muted)]">
                      {p.versions.length} versiones
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="p-4">
              {selectedPrompt && (
                <ul className="flex flex-col gap-3" data-component-id="CMP-R025.C09-PromptVersions">
                  {selectedPrompt.versions.map((v) => (
                    <li
                      key={v.id}
                      className={cn(
                        'rounded-md border px-3 py-2',
                        v.isActive
                          ? 'border-[color:var(--color-primary)] bg-[color-mix(in_srgb,var(--color-primary)_4%,transparent)]'
                          : 'border-[color:var(--color-border-soft)]',
                      )}
                    >
                      <div className="flex items-center gap-2">
                        <code className="font-mono text-[12px] font-semibold">{v.version}</code>
                        {v.isActive && (
                          <span
                            className="rounded-sm bg-[color:var(--color-accent)] px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.06em]"
                            style={{ color: 'rgb(255 255 255)' }}
                          >
                            ACTIVO
                          </span>
                        )}
                        {v.isAbTesting && (
                          <span
                            className="rounded-sm bg-[color:var(--color-primary)] px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.06em]"
                            style={{ color: 'rgb(255 255 255)' }}
                          >
                            A/B {v.trafficPct}%
                          </span>
                        )}
                        <span className="ml-auto font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                          {new Date(v.createdAt).toLocaleDateString('es-ES')} ·{' '}
                          {v.createdBy.split('@')[0]}
                        </span>
                      </div>
                      <pre className="mt-2 max-h-32 overflow-auto rounded-md bg-[color:var(--color-surface-muted)] p-2 font-mono text-[10.5px] leading-relaxed text-[color:var(--color-text)]">
                        {v.body}
                      </pre>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-md border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
          <Icon name="link" size={11} strokeWidth={2} className="mr-1 inline-block align-middle" />
          Tracing detallado disponible en{' '}
          <a
            className="text-[color:var(--color-primary)] underline-offset-2 hover:underline"
            href="https://langfuse.example.com"
            target="_blank"
            rel="noopener noreferrer"
          >
            Langfuse dashboard ↗
          </a>
        </div>
      </div>

      <AdminConfirmDestructiveModal
        open={killModalOpen}
        onOpenChange={setKillModalOpen}
        title="Activar kill switch SIKU"
        description="SIKU dejará de responder a TODOS los usuarios al instante. Acción reversible (botón Reanudar) pero queda registrada en audit_log con severity CRITICAL. Solo activar si hay incidente confirmado."
        confirmWord="KILLSIKU"
        confirmLabel="Activar kill switch"
        tone="danger"
        onConfirm={handleKillSwitch}
      />
    </AdminShell>
  );
}

function Metric({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  tone?: 'neutral' | 'warning' | 'danger';
}) {
  const color =
    tone === 'danger'
      ? 'var(--color-primary-deep)'
      : tone === 'warning'
        ? 'var(--color-primary)'
        : 'var(--color-text-strong)';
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
