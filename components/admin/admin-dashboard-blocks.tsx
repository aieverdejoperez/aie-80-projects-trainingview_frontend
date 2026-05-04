'use client';

import type {
  AdminDashboardMetricsResponse,
} from '@/lib/api/contracts/admin-dashboard.contract';

// Bloques visuales ad-hoc del dashboard R025.C01:
//  · AdminTopAdvertisers (tabla compact top 10)
//  · AdminPartnerPipeline (funnel horizontal)
//  · AdminPayoutAging (bar chart 4 buckets)
//  · AdminSystemHealth (3 stats inline)
// Todos consumen el response del contract sin abstracciones extra.

type Metrics = AdminDashboardMetricsResponse;

// ─── Top Advertisers ────────────────────────────────────────────────

export function AdminTopAdvertisers({ items }: { items: Metrics['topAdvertisers'] }) {
  const max = Math.max(...items.map((i) => i.revenue30d), 1);
  return (
    <BlockCard title="Top advertisers (30d)" subtitle="Revenue ads · €">
      <ol className="flex flex-col gap-1.5" data-component-id="CMP-R025.C01-TopAdvertisers">
        {items.slice(0, 10).map((adv, idx) => {
          const pct = (adv.revenue30d / max) * 100;
          return (
            <li
              key={adv.id}
              className="grid grid-cols-[20px_1fr_80px] items-center gap-2 text-[12.5px]"
            >
              <span className="font-mono text-[10.5px] font-semibold text-[color:var(--color-text-faint)]">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <div className="relative">
                <div
                  className="absolute inset-y-0 left-0 rounded-sm opacity-50"
                  style={{
                    width: `${pct}%`,
                    background: 'color-mix(in srgb, var(--color-accent) 28%, transparent)',
                  }}
                  aria-hidden="true"
                />
                <span className="relative px-1.5 py-1 text-[color:var(--color-text)]">
                  {adv.name}
                </span>
              </div>
              <span className="text-right font-mono text-[12px] font-semibold tabular-nums text-[color:var(--color-text-strong)]">
                €{adv.revenue30d.toLocaleString('es-ES')}
              </span>
            </li>
          );
        })}
      </ol>
    </BlockCard>
  );
}

// ─── Partner Pipeline (funnel horizontal) ───────────────────────────

export function AdminPartnerPipeline({ stages }: { stages: Metrics['partnerPipeline'] }) {
  const max = Math.max(...stages.map((s) => s.count), 1);
  return (
    <BlockCard title="Partner pipeline" subtitle="Distribuidores por estado">
      <div className="flex flex-col gap-1.5" data-component-id="CMP-R025.C01-PartnerPipeline">
        {stages.map((s) => {
          const pct = (s.count / max) * 100;
          const isChurn = s.stage === 'Churned';
          return (
            <div key={s.stage} className="flex items-center gap-2.5 text-[12.5px]">
              <span className="w-28 shrink-0 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
                {s.stage}
              </span>
              <div className="relative h-5 flex-1 overflow-hidden rounded-md bg-[color:var(--color-surface-muted)]">
                <div
                  className="absolute inset-y-0 left-0 rounded-md"
                  style={{
                    width: `${Math.max(pct, 2)}%`,
                    background: isChurn
                      ? 'color-mix(in srgb, var(--color-primary-deep) 35%, transparent)'
                      : 'color-mix(in srgb, var(--color-primary) 35%, transparent)',
                  }}
                  aria-hidden="true"
                />
              </div>
              <span className="w-10 text-right font-mono text-[12px] font-semibold tabular-nums text-[color:var(--color-text-strong)]">
                {s.count}
              </span>
            </div>
          );
        })}
      </div>
    </BlockCard>
  );
}

// ─── Payout Aging (4 buckets bars) ──────────────────────────────────

export function AdminPayoutAging({ buckets }: { buckets: Metrics['payoutAging'] }) {
  const max = Math.max(...buckets.map((b) => b.amountEur), 1);
  return (
    <BlockCard title="Payout aging" subtitle="€ pendientes liquidar por antigüedad">
      <div
        className="flex h-24 items-end justify-between gap-2 px-2"
        data-component-id="CMP-R025.C01-PayoutAging"
      >
        {buckets.map((b) => {
          const heightPct = (b.amountEur / max) * 100;
          const isOverdue = b.bucket === '60-90d' || b.bucket === '>90d';
          return (
            <div key={b.bucket} className="flex flex-1 flex-col items-center gap-1.5">
              <span className="font-mono text-[10.5px] font-semibold tabular-nums text-[color:var(--color-text-strong)]">
                €{(b.amountEur / 1000).toFixed(1)}k
              </span>
              <div
                className="w-full rounded-t-sm"
                style={{
                  height: `${heightPct}%`,
                  minHeight: '4px',
                  background: isOverdue
                    ? 'color-mix(in srgb, var(--color-primary-deep) 50%, transparent)'
                    : 'color-mix(in srgb, var(--color-accent) 50%, transparent)',
                }}
                aria-label={`${b.bucket}: €${b.amountEur}`}
              />
              <span className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-[color:var(--color-text-faint)]">
                {b.bucket}
              </span>
            </div>
          );
        })}
      </div>
    </BlockCard>
  );
}

// ─── System Health (3 stats inline) ─────────────────────────────────

export function AdminSystemHealth({ health }: { health: Metrics['systemHealth'] }) {
  return (
    <BlockCard title="Salud del sistema" subtitle="Últimas 24h">
      <div
        className="grid grid-cols-3 gap-3"
        data-component-id="CMP-R025.C01-SystemHealth"
      >
        <Stat
          label="Uptime"
          value={`${health.uptimePct.toFixed(2)}%`}
          tone={health.uptimePct >= 99.9 ? 'good' : 'bad'}
        />
        <Stat
          label="Error 5xx"
          value={`${(health.error5xxRate * 100).toFixed(2)}%`}
          tone={health.error5xxRate < 0.005 ? 'good' : 'bad'}
        />
        <Stat
          label="Latencia p95"
          value={`${health.latencyP95Ms} ms`}
          tone={health.latencyP95Ms < 250 ? 'good' : 'bad'}
        />
      </div>
    </BlockCard>
  );
}

// ─── Reusable shells ────────────────────────────────────────────────

function BlockCard({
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
        <h3 className="font-[family-name:var(--font-display)] text-[14.5px] font-semibold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]">
          {title}
        </h3>
        {subtitle && (
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
            {subtitle}
          </p>
        )}
      </div>
      {children}
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone: 'good' | 'bad';
}) {
  const color = tone === 'good' ? 'var(--color-accent)' : 'var(--color-primary-deep)';
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-2.5">
      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        {label}
      </span>
      <span
        className="font-mono text-[14.5px] font-semibold tabular-nums"
        style={{ color }}
      >
        {value}
      </span>
    </div>
  );
}
