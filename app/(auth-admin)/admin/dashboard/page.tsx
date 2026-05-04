'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AdminShell } from '@/components/admin/admin-shell';
import { useAdminSessionStore } from '@/lib/admin/session-store';

// PAGE-R025.C01-dashboard-default — stub EJECUCIÓN 01.
// Dashboard real con KPIs + Recharts + alertas: EJECUCIÓN 05.

export default function AdminDashboardPage() {
  const router = useRouter();
  const user = useAdminSessionStore((s) => s.user);
  const isHydrated = useAdminSessionStore((s) => s.isHydrated);

  // Defensa client-side: middleware ya redirige sin cookie, pero por si acaso.
  useEffect(() => {
    if (isHydrated && !user) router.replace('/admin/login');
  }, [isHydrated, user, router]);

  return (
    <AdminShell pageTitle="Dashboard plataforma" crumb="R025 · C01">
      <div className="flex flex-col gap-4">
        <div
          className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-6 shadow-[var(--shadow-sm)]"
          data-component-id="CMP-R025.C01-DashboardStub"
        >
          <div className="mb-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-accent)]">
            EJECUCIÓN 01 · Foundation
          </div>
          <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
            Backoffice operativo · stub dashboard
          </h2>
          <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-[color:var(--color-text-muted)]">
            Foundation verificada: middleware redirige <code className="rounded bg-[color:var(--color-surface-muted)] px-1 py-0.5 font-mono text-[12px]">/admin/*</code>{' '}
            sin sesión a <code className="rounded bg-[color:var(--color-surface-muted)] px-1 py-0.5 font-mono text-[12px]">/admin/login</code>. Theme{' '}
            <strong>data-executive</strong> aplicado. AdminShell + Sidebar (19 items) + TopHeader OK.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Tag>Theme: data-executive</Tag>
            <Tag>Routing: path-based dev / subdomain staging</Tag>
            <Tag>Auth: mocks MSW (Spike TV-276 deferred)</Tag>
            <Tag>Charts: Recharts (EJ 05)</Tag>
            <Tag>i18n: next-intl es/en (EJ 02+)</Tag>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {STUB_KPIS.map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-sm)]"
            >
              <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
                {kpi.label}
              </div>
              <div className="mt-1 font-[family-name:var(--font-display)] text-[28px] font-semibold tracking-[-0.025em] text-[color:var(--color-text-strong)]">
                —
              </div>
              <div className="mt-1 text-[11.5px] text-[color:var(--color-text-muted)]">
                {kpi.note}
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-5">
          <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
            Próximas EJECUCIONES
          </div>
          <ul className="mt-2 grid grid-cols-2 gap-x-6 gap-y-1 text-[12.5px] text-[color:var(--color-text-muted)]">
            <li>EJ 02 · Login estricto anti-enum (R-admin.C001)</li>
            <li>EJ 03 · 2FA TOTP + recovery + step-up</li>
            <li>EJ 04 · Permission sys + audit emitter + impersonate</li>
            <li>EJ 05 · R25.C01 Dashboard real (Recharts + 8 KPIs)</li>
            <li>EJ 06 · R25.C02 Users (tabla virtualizada + drawer)</li>
            <li>EJ 07–15 · R25.C03–C19 (13 sesiones)</li>
            <li>EJ 16 · E2E + visual regression + a11y</li>
            <li>EJ 17 · Audit security + RGPD + perf</li>
            <li>EJ 18 · Docs + Jira bulk + PR + Excel</li>
          </ul>
        </div>
      </div>
    </AdminShell>
  );
}

const STUB_KPIS: ReadonlyArray<{ label: string; note: string }> = [
  { label: 'MAU', note: 'Pendiente API GET /api/v1/admin/metrics/dashboard' },
  { label: 'MRR €', note: 'Pendiente integración Billing' },
  { label: 'Review backlog', note: 'Pendiente cola moderación' },
];

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
      {children}
    </span>
  );
}
