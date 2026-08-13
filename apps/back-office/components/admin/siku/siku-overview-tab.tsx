'use client';

// CMP-R025.C09-SIKU-Overview — Resumen del motor: KPIs de hoy, presupuestos §11,
// pattern cache, memoria y el KILL SWITCH REAL (siku_admin_settings en el Postgres
// de SIKU — /stream y /daily devuelven 503 mientras esté activo).

import { AdminConfirmDestructiveModal } from '@/components/admin/admin-confirm-destructive-modal';
import {
  type SikuAdminOverview,
  type SikuAdminUsageDay,
  type SikuAdminUserUsage,
  fetchSikuAdminOverview,
  fetchSikuAdminUsage,
  fetchSikuAdminUserUsage,
  updateSikuAdminSettings,
} from '@/features/admin/api/contracts/siku-admin.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useHasPermission } from '@/lib/admin/use-require-permission';
import { useState } from 'react';
import {
  SikuCard,
  SikuMetric,
  SikuStateBlock,
  fmtDate,
  fmtTokens,
  resolveUserName,
  useSikuFetch,
  useSikuUserMap,
} from './siku-shared';

interface OverviewData {
  overview: SikuAdminOverview;
  usage: SikuAdminUsageDay[];
  topUsers: SikuAdminUserUsage[];
}

export function SikuOverviewTab() {
  const canKillSwitch = useHasPermission('siku.kill_switch');
  const userMap = useSikuUserMap();
  const { state, reload } = useSikuFetch<OverviewData>(async () => {
    const [overview, usage, topUsers] = await Promise.all([
      fetchSikuAdminOverview(),
      fetchSikuAdminUsage(14),
      fetchSikuAdminUserUsage(7, 10),
    ]);
    return { overview, usage, topUsers };
  }, []);

  if (state.status !== 'ready')
    return <SikuStateBlock state={state} onRetry={() => void reload()} />;

  const { overview, usage, topUsers } = state.data;
  const { today, budgets, patterns, memory } = overview;
  const globalPct =
    budgets.global_limit && budgets.global_limit > 0
      ? (budgets.global_spent_today / budgets.global_limit) * 100
      : null;
  const maxDayTokens = Math.max(1, ...usage.map((d) => d.output_tokens));

  return (
    <div className="flex flex-col gap-4">
      {overview.kill_switch && (
        <div
          role="alert"
          className="rounded-xl border-2 border-[color:var(--color-primary-deep)] bg-[color-mix(in_srgb,var(--color-primary-deep)_8%,transparent)] px-4 py-3"
          data-component-id="CMP-R025.C09-SIKU-KillBanner"
        >
          <strong className="font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-primary-deep)]">
            ⚠ Kill switch activo
          </strong>
          <p className="mt-1 text-[12.5px] text-[color:var(--color-text)]">
            El motor SIKU está apagado: /stream y /daily devuelven 503 a todos los usuarios.
          </p>
        </div>
      )}

      {/* KPIs de hoy */}
      <div className="grid grid-cols-5 gap-3" data-component-id="CMP-R025.C09-SIKU-TodayKpis">
        <SikuMetric label="Turnos hoy" value={today.turns.toLocaleString('es-ES')} />
        <SikuMetric label="Tokens out hoy" value={fmtTokens(today.output_tokens)} />
        <SikuMetric label="Tokens in hoy" value={fmtTokens(today.input_tokens)} />
        <SikuMetric
          label="Cache hits hoy"
          value={String(today.cache_hits)}
          tone={today.cache_hits > 0 ? 'success' : 'neutral'}
          hint="turnos a 0 tokens"
        />
        <SikuMetric label="Usuarios activos" value={String(today.active_users)} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Presupuestos + kill switch */}
        <SikuCard
          title="Presupuestos de coste (§11)"
          subtitle="límites de output tokens/día · se cambian por env en Railway"
          componentId="CMP-R025.C09-SIKU-Budgets"
        >
          <div className="flex flex-col gap-3">
            <div>
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-semibold">Circuit breaker global</span>
                <span className="font-mono text-[10.5px] tabular-nums text-[color:var(--color-text-muted)]">
                  {budgets.global_limit
                    ? `${fmtTokens(budgets.global_spent_today)} / ${fmtTokens(budgets.global_limit)}`
                    : `${fmtTokens(budgets.global_spent_today)} hoy · límite OFF`}
                </span>
              </div>
              {globalPct !== null ? (
                <div className="mt-1.5 h-2 overflow-hidden rounded-md bg-[color:var(--color-surface-muted)]">
                  <div
                    className="h-full rounded-md"
                    style={{
                      width: `${Math.min(100, globalPct)}%`,
                      background:
                        globalPct > 80 ? 'var(--color-primary-deep)' : 'var(--color-accent)',
                    }}
                  />
                </div>
              ) : (
                <p className="mt-1 font-mono text-[10px] text-[color:var(--color-text-faint)]">
                  SIKU_GLOBAL_DAILY_TOKEN_BUDGET sin fijar — fijarlo es parte del checklist de
                  encender la API key.
                </p>
              )}
            </div>
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-semibold">Límite por usuario</span>
              <span className="font-mono text-[10.5px] tabular-nums text-[color:var(--color-text-muted)]">
                {fmtTokens(budgets.per_user_limit)} / día → 429
              </span>
            </div>

            <KillSwitchControl
              active={overview.kill_switch}
              canOperate={canKillSwitch}
              onChanged={() => void reload()}
            />
          </div>
        </SikuCard>

        {/* Autolearning en 1 vistazo */}
        <SikuCard
          title="Autolearning"
          subtitle="pattern cache F3/F5 · memoria por atleta F4"
          componentId="CMP-R025.C09-SIKU-LearningSummary"
        >
          <div className="grid grid-cols-3 gap-3">
            <SikuMetric label="Patrones activos" value={String(patterns.active)} tone="success" />
            <SikuMetric label="Candidatos" value={String(patterns.candidate)} />
            <SikuMetric label="Retirados" value={String(patterns.retired)} />
          </div>
          <div className="mt-3 flex items-center justify-between rounded-md bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12px]">
            <span className="font-semibold">Memoria por atleta (F4)</span>
            <span className="font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
              {memory.enabled ? 'ACTIVA' : 'OFF (gate DPIA/D5)'} · {memory.athletes} atletas con
              datos
            </span>
          </div>
        </SikuCard>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Actividad 14 días */}
        <SikuCard
          title="Actividad · 14 días"
          subtitle="output tokens por día · altura relativa al máximo"
          componentId="CMP-R025.C09-SIKU-UsageChart"
        >
          {usage.length === 0 ? (
            <p className="py-4 text-center text-[12px] text-[color:var(--color-text-muted)]">
              Sin actividad registrada todavía.
            </p>
          ) : (
            <div className="flex h-28 items-end gap-1">
              {usage.map((d) => (
                <div key={d.day} className="group relative flex-1">
                  <div
                    className="w-full rounded-t-sm bg-[color:var(--color-accent)] transition-opacity group-hover:opacity-80"
                    style={{
                      height: `${Math.max(4, (d.output_tokens / maxDayTokens) * 100)}px`,
                    }}
                    title={`${fmtDate(d.day)} · ${fmtTokens(d.output_tokens)} out · ${d.turns} turnos · ${d.cache_hits} cache`}
                  />
                </div>
              ))}
            </div>
          )}
        </SikuCard>

        {/* Top usuarios 7d */}
        <SikuCard
          title="Top usuarios · 7 días"
          subtitle="por output tokens"
          componentId="CMP-R025.C09-SIKU-TopUsers"
        >
          {topUsers.length === 0 ? (
            <p className="py-4 text-center text-[12px] text-[color:var(--color-text-muted)]">
              Sin uso esta semana.
            </p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {topUsers.map((u) => (
                <li
                  key={u.user_id}
                  className="grid grid-cols-[1fr_70px_60px_60px] items-center gap-2 text-[12px]"
                >
                  <code className="font-mono text-[11px]" title={u.user_id}>
                    {resolveUserName(u.user_id, userMap)}
                  </code>
                  <span className="text-right font-mono text-[10.5px] tabular-nums">
                    {fmtTokens(u.output_tokens)} out
                  </span>
                  <span className="text-right font-mono text-[10.5px] tabular-nums text-[color:var(--color-text-muted)]">
                    {u.turns} turnos
                  </span>
                  <span className="text-right font-mono text-[10.5px] tabular-nums text-[color:var(--color-text-muted)]">
                    {u.cache_hits} cache
                  </span>
                </li>
              ))}
            </ul>
          )}
        </SikuCard>
      </div>
    </div>
  );
}

// ─── Kill switch (siku.kill_switch) ────────────────────────────────────────

function KillSwitchControl({
  active,
  canOperate,
  onChanged,
}: {
  active: boolean;
  canOperate: boolean;
  onChanged: () => void;
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const next = !active;

  async function handleConfirm(reason?: string) {
    setError(null);
    try {
      await updateSikuAdminSettings(next, reason ?? '');
      await emitAudit({
        action: next ? 'admin.siku.kill_switch' : 'admin.siku.resume',
        entity: { type: 'siku_settings', id: 'global' },
        severity: next ? 'CRITICAL' : 'WARN',
        reason: `${next ? 'Kill switch SIKU ACTIVADO' : 'Kill switch desactivado · servicio reanudado'} · ${reason ?? ''}`,
      });
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      throw err;
    }
  }

  return (
    <div className="border-t border-[color:var(--color-border-soft)] pt-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-[12.5px] font-semibold">Kill switch global</div>
          <div className="font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
            Apaga el motor al instante (/stream y /daily → 503) · reversible
          </div>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          disabled={!canOperate}
          title={canOperate ? undefined : 'Requiere permiso siku.kill_switch'}
          className="rounded-md border border-[color:var(--color-primary-deep)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[11.5px] font-semibold text-[color:var(--color-primary-deep)] transition-colors hover:bg-[color-mix(in_srgb,var(--color-primary-deep)_8%,transparent)] disabled:opacity-40"
          data-component-id="CMP-R025.C09-SIKU-KillSwitchBtn"
        >
          {active ? 'Reanudar servicio' : 'Activar kill switch'}
        </button>
      </div>
      {error && (
        <p role="alert" className="mt-2 text-[11.5px] text-[color:var(--color-primary-deep)]">
          No se pudo cambiar el kill switch: {error}
        </p>
      )}
      <AdminConfirmDestructiveModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title={next ? 'Activar kill switch SIKU' : 'Reanudar el motor SIKU'}
        description={
          next
            ? 'SIKU dejará de responder a TODOS los usuarios al instante (503). Reversible, pero queda registrado en audit_log con severity CRITICAL. Solo activar ante incidente confirmado (coste desbocado, output dañino, degradación del proveedor).'
            : 'El motor volverá a servir peticiones a todos los usuarios. Queda registrado en audit_log.'
        }
        confirmWord={next ? 'KILLSIKU' : 'REANUDAR'}
        confirmLabel={next ? 'Activar kill switch' : 'Reanudar servicio'}
        tone={next ? 'danger' : 'warning'}
        requireReason
        onConfirm={handleConfirm}
      />
    </div>
  );
}
