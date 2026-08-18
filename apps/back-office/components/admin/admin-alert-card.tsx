'use client';

import type { AdminDashboardAlertSeverity } from '@/features/admin/api/contracts/dashboard.contract';
import { Icon } from '@shared/ui';
import Link from 'next/link';
import { useEffect, useState } from 'react';

// CMP-R025.C01-AlertCard — alert con severity badge + countdown opcional + drill-down click.

interface AdminAlertCardProps {
  id: string;
  severity: AdminDashboardAlertSeverity;
  title: string;
  countdownSeconds: number | null;
  href: string;
}

export function AdminAlertCard({
  id,
  severity,
  title,
  countdownSeconds,
  href,
}: AdminAlertCardProps) {
  const [seconds, setSeconds] = useState(countdownSeconds);

  useEffect(() => {
    if (countdownSeconds === null) return;
    const interval = setInterval(() => {
      setSeconds((prev) => (prev !== null && prev > 0 ? prev - 1 : prev));
    }, 1000);
    return () => clearInterval(interval);
  }, [countdownSeconds]);

  const tone = SEVERITY_TONE[severity];
  const isWarning = seconds !== null && seconds < 24 * 3600;

  return (
    <Link
      href={href}
      className="group flex items-start gap-3 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-2.5 shadow-[var(--shadow-sm)] transition-colors hover:border-[color:var(--color-primary)]"
      data-component-id="CMP-R025.C01-AlertCard"
      data-alert-id={id}
    >
      <span
        className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
        style={{
          background: `color-mix(in srgb, ${tone.color} 14%, transparent)`,
          color: tone.color,
        }}
        aria-hidden="true"
      >
        <Icon name={tone.icon as 'privacy' | 'bell' | 'profile'} size={12} strokeWidth={2.25} />
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center gap-2">
          <span
            className="rounded-sm px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.08em]"
            style={{
              background: `color-mix(in srgb, ${tone.color} 12%, transparent)`,
              color: tone.color,
            }}
          >
            {severity}
          </span>
          {seconds !== null && (
            <span
              className="font-mono text-[10.5px] font-semibold tabular-nums"
              style={{
                color: isWarning ? 'var(--color-primary-deep)' : 'var(--color-text-muted)',
              }}
            >
              {formatCountdown(seconds)}
            </span>
          )}
        </div>
        <span className="text-[12.5px] leading-snug text-[color:var(--color-text)]">{title}</span>
      </div>
      <Icon
        name="chevron"
        size={12}
        strokeWidth={2}
        className="mt-1 shrink-0 text-[color:var(--color-text-faint)] transition-transform group-hover:translate-x-0.5"
      />
    </Link>
  );
}

const SEVERITY_TONE: Record<AdminDashboardAlertSeverity, { color: string; icon: string }> = {
  CRITICAL: { color: 'var(--color-primary-deep)', icon: 'privacy' },
  HIGH: { color: 'var(--color-primary)', icon: 'bell' },
  MEDIUM: { color: 'var(--color-accent)', icon: 'bell' },
  LOW: { color: 'var(--color-text-muted)', icon: 'bell' },
};

function formatCountdown(seconds: number): string {
  if (seconds <= 0) return 'Vencido';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}
