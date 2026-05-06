'use client';

import Link from 'next/link';
import { cn } from '@/lib/utils/cn';

// CMP-R025.C01-DashboardKpiCard — KPI card con sparkline SVG inline + delta % + drill-down click.

interface AdminKpiCardProps {
  label: string;
  value: number;
  /** Formato display: 'number' (48230), 'currency' (€184.500), 'percent' (2.4%), 'minutes' (47 min). */
  format?: 'number' | 'currency' | 'percent' | 'minutes';
  /** % delta vs periodo anterior · positivo verde · negativo (positivo en churn/fraud) ámbar/rojo. */
  deltaPct: number | null;
  /** True si delta negativo es bueno (churn, fraud, time-to-approve, review backlog). */
  invertDeltaTone?: boolean;
  sparkline: number[];
  /** Drill-down path opcional. */
  href?: string;
  /** Subtítulo opcional · ej. "este mes". */
  hint?: string;
}

export function AdminKpiCard({
  label,
  value,
  format = 'number',
  deltaPct,
  invertDeltaTone = false,
  sparkline,
  href,
  hint,
}: AdminKpiCardProps) {
  const Wrapper = href ? Link : 'div';
  const wrapperProps = href ? { href } : {};

  const positiveTone =
    deltaPct === null
      ? 'neutral'
      : invertDeltaTone
        ? deltaPct < 0
          ? 'good'
          : deltaPct > 0
            ? 'bad'
            : 'neutral'
        : deltaPct > 0
          ? 'good'
          : deltaPct < 0
            ? 'bad'
            : 'neutral';

  return (
    <Wrapper
      {...(wrapperProps as { href: string })}
      className={cn(
        'group flex flex-col gap-2 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)] transition-all',
        href && 'cursor-pointer hover:border-[color:var(--color-primary)] hover:shadow-[var(--shadow-md)]',
      )}
      data-component-id="CMP-R025.C01-KpiCard"
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
          {label}
        </span>
        {deltaPct !== null && (
          <DeltaBadge deltaPct={deltaPct} tone={positiveTone} />
        )}
      </div>

      <div className="flex items-baseline gap-1.5">
        <span className="font-[family-name:var(--font-display)] text-[26px] font-semibold leading-none tracking-[-0.025em] text-[color:var(--color-text-strong)] tabular-nums">
          {formatValue(value, format)}
        </span>
        {hint && (
          <span className="text-[11px] text-[color:var(--color-text-faint)]">{hint}</span>
        )}
      </div>

      <Sparkline data={sparkline} tone={positiveTone} />
    </Wrapper>
  );
}

function DeltaBadge({
  deltaPct,
  tone,
}: {
  deltaPct: number;
  tone: 'good' | 'bad' | 'neutral';
}) {
  const sign = deltaPct > 0 ? '+' : '';
  const color =
    tone === 'good'
      ? 'var(--color-accent)'
      : tone === 'bad'
        ? 'var(--color-primary-deep)'
        : 'var(--color-text-muted)';
  return (
    <span
      className="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums"
      style={{
        background: `color-mix(in srgb, ${color} 12%, transparent)`,
        color,
      }}
    >
      {sign}
      {deltaPct.toFixed(1)}%
    </span>
  );
}

function Sparkline({ data, tone }: { data: number[]; tone: 'good' | 'bad' | 'neutral' }) {
  const W = 200;
  const H = 36;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const points = data.map((v, i) => {
    const x = (i / (data.length - 1)) * W;
    const y = H - ((v - min) / range) * H;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const path = `M ${points.join(' L ')}`;
  const fillPath = `${path} L ${W},${H} L 0,${H} Z`;
  const stroke =
    tone === 'good'
      ? 'var(--color-accent)'
      : tone === 'bad'
        ? 'var(--color-primary-deep)'
        : 'var(--color-text-muted)';
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="h-9 w-full"
      preserveAspectRatio="none"
      aria-hidden="true"
      data-component-id="CMP-R025.C01-Sparkline"
    >
      <path d={fillPath} fill={stroke} fillOpacity={0.08} />
      <path d={path} fill="none" stroke={stroke} strokeWidth={1.5} strokeLinecap="round" />
    </svg>
  );
}

function formatValue(v: number, format: 'number' | 'currency' | 'percent' | 'minutes'): string {
  if (format === 'currency') {
    return `€${v.toLocaleString('es-ES', { maximumFractionDigits: 0 })}`;
  }
  if (format === 'percent') {
    return `${v.toFixed(v < 1 ? 2 : 1)}%`;
  }
  if (format === 'minutes') {
    return `${Math.round(v)} min`;
  }
  return v.toLocaleString('es-ES', { maximumFractionDigits: 0 });
}
