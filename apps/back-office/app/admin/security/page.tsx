'use client';

import { AdminShell } from '@/components/admin/admin-shell';
import {
  type BreachItem,
  type DsrRequest,
  type RateLimitItem,
  type RetentionCategory,
  type SecurityDashboardKpis,
  fetchBreaches,
  fetchDataProcessing,
  fetchDpaProviders,
  fetchDsrRequests,
  fetchRateLimits,
  fetchRetention,
  fetchSecurityDashboard,
  fetchSecurityEvents,
} from '@/features/admin/api/contracts/security.contract';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import * as Tabs from '@radix-ui/react-tabs';
import { cn } from '@shared/utils/cn';
import { useEffect, useState } from 'react';

// PAGE-R025.C06-security-panel — Bloque 18.14 PRD · 10 tabs internos.

const TAB_CONFIG = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'audit', label: 'Audit log' },
  { id: 'events', label: 'Eventos' },
  { id: 'breaches', label: 'Brechas (72h)' },
  { id: 'dsr', label: 'DSR (Art.15-22)' },
  { id: 'retention', label: 'Retención' },
  { id: 'rate-limits', label: 'Rate limits' },
  { id: 'dpa', label: 'DPA Proveedores' },
  { id: 'processing', label: 'Tratamientos (Art.30)' },
  { id: 'config', label: 'Config' },
] as const;

export default function AdminSecurityPage() {
  useRequirePermission('security.read');
  const [tab, setTab] = useState<(typeof TAB_CONFIG)[number]['id']>('dashboard');

  return (
    <AdminShell pageTitle="Seguridad y compliance" crumb="R025 · C06">
      <Tabs.Root
        value={tab}
        onValueChange={(v) => setTab(v as never)}
        className="flex flex-col gap-4"
      >
        <Tabs.List
          aria-label="Sub-secciones panel seguridad"
          className="flex gap-1 overflow-x-auto rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-1"
          data-component-id="CMP-R025.C06-TabsList"
        >
          {TAB_CONFIG.map((t) => (
            <Tabs.Trigger
              key={t.id}
              value={t.id}
              className={cn(
                'rounded-md px-3 py-1.5 text-[11.5px] font-semibold transition-colors',
                'data-[state=active]:bg-[color:var(--color-primary)] data-[state=active]:text-white',
                'data-[state=inactive]:text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]',
              )}
              style={{
                color: tab === t.id ? 'rgb(255 255 255)' : undefined,
              }}
              data-component-id={`CMP-R025.C06-Tab-${t.id}`}
            >
              {t.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        <Tabs.Content value="dashboard">
          <DashboardTab />
        </Tabs.Content>
        <Tabs.Content value="audit">
          <AuditPlaceholder />
        </Tabs.Content>
        <Tabs.Content value="events">
          <EventsTab />
        </Tabs.Content>
        <Tabs.Content value="breaches">
          <BreachesTab />
        </Tabs.Content>
        <Tabs.Content value="dsr">
          <DsrTab />
        </Tabs.Content>
        <Tabs.Content value="retention">
          <RetentionTab />
        </Tabs.Content>
        <Tabs.Content value="rate-limits">
          <RateLimitsTab />
        </Tabs.Content>
        <Tabs.Content value="dpa">
          <DpaTab />
        </Tabs.Content>
        <Tabs.Content value="processing">
          <ProcessingTab />
        </Tabs.Content>
        <Tabs.Content value="config">
          <ConfigTab />
        </Tabs.Content>
      </Tabs.Root>
    </AdminShell>
  );
}

// ─── Dashboard tab ─────────────────────────────────────────────

function DashboardTab() {
  const [data, setData] = useState<SecurityDashboardKpis | null>(null);
  useEffect(() => {
    void fetchSecurityDashboard().then(setData);
  }, []);
  if (!data) return <SectionLoading />;
  return (
    <div className="grid grid-cols-4 gap-3" data-component-id="CMP-R025.C06-DashboardTab">
      <Kpi
        label="DSR pendientes"
        value={data.dsrPendingCount}
        hint="Plazo 30d Art.15-22"
        tone={data.dsrSlaCriticalCount > 0 ? 'danger' : 'neutral'}
      />
      <Kpi label="DSR <7d SLA" value={data.dsrSlaCriticalCount} hint="Críticos" tone="danger" />
      <Kpi
        label="Brechas abiertas"
        value={data.breachesOpenCount}
        hint={
          data.breachesWithin72hCount > 0
            ? `${data.breachesWithin72hCount} en plazo 72h AEPD`
            : 'Ninguna en plazo crítico'
        }
        tone={data.breachesOpenCount > 0 ? 'danger' : 'neutral'}
      />
      <Kpi
        label="DPAs <60d"
        value={data.dpaProvidersExpiringSoonCount}
        hint="Vencimiento próximo"
        tone={data.dpaProvidersExpiringSoonCount > 0 ? 'warning' : 'neutral'}
      />
      <Kpi label="Alertas CRITICAL 24h" value={data.alertsCriticalLast24hCount} tone="danger" />
      <Kpi label="Alertas HIGH 24h" value={data.alertsHighLast24hCount} tone="warning" />
      <Kpi
        label="Categorías purga pendiente"
        value={data.retentionPurgePendingCategories}
        tone={data.retentionPurgePendingCategories > 0 ? 'warning' : 'neutral'}
      />
    </div>
  );
}

function Kpi({
  label,
  value,
  hint,
  tone = 'neutral',
}: {
  label: string;
  value: number;
  hint?: string;
  tone?: 'neutral' | 'warning' | 'danger';
}) {
  const color =
    tone === 'danger'
      ? 'var(--color-primary-deep)'
      : tone === 'warning'
        ? 'var(--color-primary)'
        : 'var(--color-text-strong)';
  return (
    <div className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
      <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
        {label}
      </div>
      <div
        className="mt-1 font-[family-name:var(--font-display)] text-[26px] font-semibold leading-none tracking-[-0.025em] tabular-nums"
        style={{ color }}
      >
        {value.toLocaleString('es-ES')}
      </div>
      {hint && (
        <div className="mt-1 text-[10.5px] text-[color:var(--color-text-muted)]">{hint}</div>
      )}
    </div>
  );
}

function AuditPlaceholder() {
  return (
    <SectionPanel title="Audit log" subtitle="Visor completo">
      <p className="text-[12.5px] text-[color:var(--color-text-muted)]">
        El visor completo vive en{' '}
        <a
          href={ADMIN_ROUTES.audit()}
          className="font-mono text-[color:var(--color-primary)] underline-offset-2 hover:underline"
        >
          /admin/audit
        </a>{' '}
        (R025.C05). Esta tab existe en el panel para descubribilidad pero re-usa la misma vista.
      </p>
    </SectionPanel>
  );
}

// ─── Events tab ────────────────────────────────────────────────

function EventsTab() {
  const [data, setData] = useState<Awaited<ReturnType<typeof fetchSecurityEvents>>>([]);
  useEffect(() => {
    void fetchSecurityEvents().then(setData);
  }, []);
  return (
    <SectionPanel title="Eventos de seguridad" subtitle={`${data.length} eventos recientes`}>
      <ul className="flex flex-col gap-2" data-component-id="CMP-R025.C06-EventsList">
        {data.map((e) => (
          <li
            key={e.id}
            className="flex items-start gap-3 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-2"
          >
            <span
              className="rounded-sm px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.06em]"
              style={{
                background:
                  e.severity === 'CRITICAL'
                    ? 'color-mix(in srgb, var(--color-primary-deep) 14%, transparent)'
                    : 'color-mix(in srgb, var(--color-primary) 14%, transparent)',
                color:
                  e.severity === 'CRITICAL' ? 'var(--color-primary-deep)' : 'var(--color-primary)',
              }}
            >
              {e.severity}
            </span>
            <div className="flex-1">
              <div className="text-[12.5px]">{e.description}</div>
              <div className="mt-1 flex gap-3 font-mono text-[10.5px] text-[color:var(--color-text-faint)]">
                <span>{e.category}</span>
                <span>{new Date(e.timestamp).toLocaleString('es-ES')}</span>
                {e.ipAddress && <span>{e.ipAddress}</span>}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </SectionPanel>
  );
}

// ─── Breaches tab (Art.33 RGPD timeline 72h) ───────────────────

function BreachesTab() {
  const [data, setData] = useState<BreachItem[]>([]);
  useEffect(() => {
    void fetchBreaches().then(setData);
  }, []);
  return (
    <SectionPanel
      title="Brechas de seguridad"
      subtitle="Workflow Art.33 RGPD · plazo notificación AEPD 72h"
    >
      <ul className="flex flex-col gap-3" data-component-id="CMP-R025.C06-BreachesList">
        {data.map((b) => (
          <li
            key={b.id}
            className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]"
          >
            <div className="flex items-center justify-between gap-2">
              <h4 className="font-[family-name:var(--font-display)] text-[14.5px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                {b.title}
              </h4>
              <BreachStatusBadge status={b.status} />
            </div>
            <BreachTimeline status={b.status} />
            <div className="mt-2 flex gap-4 font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
              <span>{b.affectedUsersCount} usuarios afectados</span>
              <span>{b.category}</span>
              <SlaBadge seconds={b.hours72RemainingSeconds} />
            </div>
          </li>
        ))}
      </ul>
    </SectionPanel>
  );
}

const BREACH_STAGES = [
  { id: 'detected', label: 'Detectada' },
  { id: 'assessing', label: 'Evaluación' },
  { id: 'aepd_notified', label: 'AEPD notificada' },
  { id: 'users_notified', label: 'Usuarios notificados' },
  { id: 'resolved', label: 'Resuelta' },
] as const;

function BreachTimeline({ status }: { status: BreachItem['status'] }) {
  const idx = BREACH_STAGES.findIndex((s) => s.id === status);
  return (
    <ol className="mt-3 flex items-center gap-1" data-component-id="CMP-R025.C06-BreachTimeline">
      {BREACH_STAGES.map((s, i) => {
        const reached = i <= idx;
        return (
          <li key={s.id} className="flex flex-1 items-center gap-1">
            <div
              className="flex h-5 w-5 items-center justify-center rounded-full font-mono text-[9px] font-bold"
              style={{
                background: reached ? 'var(--color-primary)' : 'var(--color-surface-muted)',
                color: reached ? 'rgb(255 255 255)' : 'var(--color-text-faint)',
              }}
            >
              {i + 1}
            </div>
            <span
              className="hidden font-mono text-[10px] uppercase tracking-[0.06em] md:block"
              style={{
                color: reached ? 'var(--color-text)' : 'var(--color-text-faint)',
              }}
            >
              {s.label}
            </span>
            {i < BREACH_STAGES.length - 1 && (
              <span
                className="h-[2px] flex-1 rounded-full"
                style={{
                  background:
                    reached && i < idx ? 'var(--color-primary)' : 'var(--color-border-soft)',
                }}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}

function BreachStatusBadge({ status }: { status: BreachItem['status'] }) {
  const color = status === 'resolved' ? 'var(--color-accent)' : 'var(--color-primary-deep)';
  return (
    <span
      className="rounded-sm px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.06em]"
      style={{
        background: `color-mix(in srgb, ${color} 14%, transparent)`,
        color,
      }}
    >
      {status}
    </span>
  );
}

function SlaBadge({ seconds }: { seconds: number }) {
  if (seconds < 0) {
    return (
      <span className="font-mono text-[10.5px] font-bold text-[color:var(--color-primary-deep)]">
        ⚠ Plazo 72h superado
      </span>
    );
  }
  const h = Math.floor(seconds / 3600);
  const tone =
    h < 24
      ? 'text-[color:var(--color-primary-deep)] font-bold'
      : 'text-[color:var(--color-text-muted)]';
  return <span className={cn('font-mono text-[10.5px]', tone)}>{h}h restantes plazo AEPD</span>;
}

// ─── DSR tab ───────────────────────────────────────────────────

function DsrTab() {
  const [data, setData] = useState<DsrRequest[]>([]);
  useEffect(() => {
    void fetchDsrRequests().then(setData);
  }, []);
  return (
    <SectionPanel title="Solicitudes DSR" subtitle="Workflow Art.15-22 RGPD · SLA 30 días">
      <ul className="flex flex-col gap-2" data-component-id="CMP-R025.C06-DsrList">
        {data.map((r) => (
          <li
            key={r.id}
            className="grid grid-cols-[80px_1fr_120px_120px] items-center gap-3 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-2"
          >
            <span className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[color:var(--color-primary)]">
              {r.type}
            </span>
            <span className="font-mono text-[11.5px]">{r.requesterEmail}</span>
            <span className="font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
              {r.status}
            </span>
            <DsrSlaBadge seconds={r.slaSecondsRemaining} />
          </li>
        ))}
      </ul>
    </SectionPanel>
  );
}

function DsrSlaBadge({ seconds }: { seconds: number }) {
  if (seconds <= 0) {
    return (
      <span className="font-mono text-[10.5px] font-bold text-[color:var(--color-primary-deep)]">
        SLA vencido
      </span>
    );
  }
  const days = Math.floor(seconds / (24 * 3600));
  const tone =
    days < 7
      ? 'text-[color:var(--color-primary-deep)] font-bold'
      : days < 14
        ? 'text-[color:var(--color-primary)]'
        : 'text-[color:var(--color-text-muted)]';
  return <span className={cn('font-mono text-[10.5px]', tone)}>{days}d restantes</span>;
}

// ─── Retention tab ─────────────────────────────────────────────

function RetentionTab() {
  const [data, setData] = useState<RetentionCategory[]>([]);
  useEffect(() => {
    void fetchRetention().then(setData);
  }, []);
  return (
    <SectionPanel
      title="Retención de datos"
      subtitle="Hot 90d · Cold 7 años · purga manual super_admin"
    >
      <table className="w-full text-[12px]" data-component-id="CMP-R025.C06-RetentionTable">
        <thead className="bg-[color:var(--color-surface-muted)]">
          <tr>
            <th className="px-3 py-2 text-left font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
              Categoría
            </th>
            <th className="px-3 py-2 text-right font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
              Hot
            </th>
            <th className="px-3 py-2 text-right font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
              Cold
            </th>
            <th className="px-3 py-2 text-right font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
              Volumen
            </th>
            <th className="px-3 py-2 text-right font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
              Pendiente purga
            </th>
            <th className="px-3 py-2 text-right font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
              Próxima purga
            </th>
          </tr>
        </thead>
        <tbody>
          {data.map((r) => (
            <tr key={r.category} className="border-t border-[color:var(--color-border-soft)]">
              <td className="px-3 py-2 font-mono text-[12px]">{r.category}</td>
              <td className="px-3 py-2 text-right font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                {r.hotPeriodDays}d
              </td>
              <td className="px-3 py-2 text-right font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                {(r.coldPeriodDays / 365).toFixed(1)}a
              </td>
              <td className="px-3 py-2 text-right font-mono text-[10.5px] tabular-nums">
                {r.currentVolumeRecords.toLocaleString('es-ES')} ({r.currentVolumeMb} MB)
              </td>
              <td
                className="px-3 py-2 text-right font-mono text-[10.5px] tabular-nums"
                style={{
                  color:
                    r.pendingPurgeRecords > 0 ? 'var(--color-primary)' : 'var(--color-text-muted)',
                  fontWeight: r.pendingPurgeRecords > 0 ? 600 : 400,
                }}
              >
                {r.pendingPurgeRecords.toLocaleString('es-ES')}
              </td>
              <td className="px-3 py-2 text-right font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                {r.nextScheduledPurgeAt
                  ? new Date(r.nextScheduledPurgeAt).toLocaleDateString('es-ES')
                  : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </SectionPanel>
  );
}

// ─── Rate limits tab ───────────────────────────────────────────

function RateLimitsTab() {
  const [data, setData] = useState<RateLimitItem[]>([]);
  useEffect(() => {
    void fetchRateLimits().then(setData);
  }, []);
  return (
    <SectionPanel title="Rate limits" subtitle="Configuración endpoints + violaciones 24h">
      <table className="w-full text-[12px]" data-component-id="CMP-R025.C06-RateLimitsTable">
        <thead className="bg-[color:var(--color-surface-muted)]">
          <tr>
            <th className="px-3 py-2 text-left font-mono text-[9.5px] uppercase tracking-[0.12em]">
              Endpoint
            </th>
            <th className="px-3 py-2 text-left font-mono text-[9.5px] uppercase tracking-[0.12em]">
              Method
            </th>
            <th className="px-3 py-2 text-right font-mono text-[9.5px] uppercase tracking-[0.12em]">
              Limit
            </th>
            <th className="px-3 py-2 text-right font-mono text-[9.5px] uppercase tracking-[0.12em]">
              Ventana
            </th>
            <th className="px-3 py-2 text-right font-mono text-[9.5px] uppercase tracking-[0.12em]">
              Violations 24h
            </th>
          </tr>
        </thead>
        <tbody>
          {data.map((r) => (
            <tr
              key={`${r.method}-${r.endpoint}`}
              className="border-t border-[color:var(--color-border-soft)]"
            >
              <td className="px-3 py-2 font-mono text-[11px]">{r.endpoint}</td>
              <td className="px-3 py-2 font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                {r.method}
              </td>
              <td className="px-3 py-2 text-right font-mono text-[10.5px] tabular-nums">
                {r.limit}
              </td>
              <td className="px-3 py-2 text-right font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                {r.windowSeconds}s
              </td>
              <td
                className="px-3 py-2 text-right font-mono text-[10.5px] tabular-nums"
                style={{
                  color:
                    r.violationsLast24h > 5 ? 'var(--color-primary)' : 'var(--color-text-muted)',
                  fontWeight: r.violationsLast24h > 5 ? 600 : 400,
                }}
              >
                {r.violationsLast24h}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </SectionPanel>
  );
}

// ─── DPA Providers tab ─────────────────────────────────────────

function DpaTab() {
  const [data, setData] = useState<Awaited<ReturnType<typeof fetchDpaProviders>>>([]);
  useEffect(() => {
    void fetchDpaProviders().then(setData);
  }, []);
  return (
    <SectionPanel
      title="DPA Proveedores"
      subtitle="Acuerdos Encargados de Tratamiento · alertas <60d"
    >
      <ul className="grid grid-cols-2 gap-2" data-component-id="CMP-R025.C06-DpaList">
        {data.map((d) => (
          <li
            key={d.id}
            className="flex items-center justify-between rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-2"
          >
            <div>
              <div className="font-semibold text-[13px]">{d.name}</div>
              <div className="font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                {d.category}
              </div>
            </div>
            <span
              className="font-mono text-[11px] tabular-nums"
              style={{
                color:
                  d.daysUntilExpiry < 60 ? 'var(--color-primary-deep)' : 'var(--color-text-muted)',
                fontWeight: d.daysUntilExpiry < 60 ? 700 : 400,
              }}
            >
              {d.daysUntilExpiry}d
            </span>
          </li>
        ))}
      </ul>
    </SectionPanel>
  );
}

// ─── Data processing tab (Art.30) ──────────────────────────────

function ProcessingTab() {
  const [data, setData] = useState<Awaited<ReturnType<typeof fetchDataProcessing>>>([]);
  useEffect(() => {
    void fetchDataProcessing().then(setData);
  }, []);
  return (
    <SectionPanel title="Tratamientos" subtitle="Registro Art.30 RGPD">
      <ul className="flex flex-col gap-2" data-component-id="CMP-R025.C06-ProcessingList">
        {data.map((p) => (
          <li
            key={p.id}
            className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-3"
          >
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-semibold">{p.purpose}</span>
              <span className="ml-auto font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                {p.legalBasis}
              </span>
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              {p.dataCategories.map((c) => (
                <span
                  key={c}
                  className="rounded-sm bg-[color:var(--color-surface-muted)] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]"
                >
                  {c}
                </span>
              ))}
            </div>
            <div className="mt-1 font-mono text-[10.5px] text-[color:var(--color-text-faint)]">
              Retención: {p.retention}
            </div>
          </li>
        ))}
      </ul>
    </SectionPanel>
  );
}

// ─── Config tab ────────────────────────────────────────────────

function ConfigTab() {
  return (
    <SectionPanel
      title="Configuración panel seguridad"
      subtitle="super_admin only · gestión rol compliance_officer + DPO contact"
    >
      <div className="rounded-md border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-4 text-[12.5px] text-[color:var(--color-text-muted)]">
        Asignación de rol <strong>compliance_officer</strong>, configuración de umbrales de alertas,
        contacto DPO y políticas de retención. Implementación completa requiere endpoint{' '}
        <code className="font-mono">PUT /admin/security/config</code> que se cabela con backend en
        EJ-18.
      </div>
    </SectionPanel>
  );
}

// ─── Helpers ───────────────────────────────────────────────────

function SectionPanel({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
      <div>
        <h3 className="font-[family-name:var(--font-display)] text-[15px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
          {title}
        </h3>
        {subtitle && (
          <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
            {subtitle}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}

function SectionLoading() {
  return (
    <div
      className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-4 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
      aria-busy="true"
    >
      Cargando…
    </div>
  );
}
