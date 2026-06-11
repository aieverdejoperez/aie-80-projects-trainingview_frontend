'use client';

// figma-frame: /home
// home-view.tsx — visual PURO del dashboard de inicio. Recibe HomeViewProps; NO importa
// api/ (guard B8). Los datos llegan ya resueltos del container.

import { StatCard } from '@/components/dashboard/stat-card';
import { WidgetCard } from '@/components/dashboard/widget-card';
import { Icon } from '@/components/ui/icon';
import type { HomeViewProps } from './home-view-props';

export function HomeView({ dashboard, loading }: HomeViewProps) {
  const greetingName = dashboard?.userName ?? 'Usuario';
  return (
    <div data-page-id="PAGE-R07-home-default" data-figma-frame="R07">
      <header className="mb-8 flex flex-col gap-3.5">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
            Dashboard
          </span>
          <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-2xs font-medium text-[color:var(--color-text-strong)]">
            R07
          </span>
        </div>
        <h2
          className="font-[family-name:var(--font-display)] text-6xl font-normal leading-none tracking-tight text-[color:var(--color-text-strong)]"
          style={{ textTransform: 'var(--display-transform)' as 'none' }}
        >
          Bienvenido de nuevo, {greetingName}
        </h2>
        <p className="max-w-[640px] text-md leading-relaxed text-[color:var(--color-text-muted)]">
          Tu panel personal. Últimas métricas, sesiones planificadas y notificaciones del equipo.
        </p>
      </header>

      {loading || !dashboard ? (
        <HomeSkeleton />
      ) : (
        <>
          <section className="mb-7 grid grid-cols-4 gap-4">
            {dashboard.stats.map((stat) => (
              <StatCard
                key={stat.key}
                label={stat.label}
                value={stat.value}
                delta={stat.delta ?? undefined}
                deltaTone={stat.deltaTone === 'down' ? 'down' : undefined}
              />
            ))}
          </section>

          <section className="grid grid-cols-3 gap-4">
            {dashboard.nextSession && (
              <WidgetCard
                title="Próxima sesión"
                subtitle={dashboard.nextSession.scheduleLabel}
                icon="calendar"
                className="col-span-2"
              >
                <div className="flex items-center gap-4 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-4">
                  <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)]">
                    <Icon name="perf" size={22} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="text-base font-semibold text-[color:var(--color-text)]">
                      {dashboard.nextSession.title}
                    </div>
                    <div className="text-xs text-[color:var(--color-text-muted)]">
                      {dashboard.nextSession.durationLabel}
                      {dashboard.nextSession.assignedBy
                        ? ` · Asignada por ${dashboard.nextSession.assignedBy}`
                        : ''}
                    </div>
                  </div>
                  <span className="font-mono text-2xs uppercase tracking-widest text-[color:var(--color-text-faint)]">
                    {dashboard.nextSession.status === 'pending'
                      ? 'Pendiente'
                      : dashboard.nextSession.status}
                  </span>
                </div>
                {dashboard.nextSession.detail && (
                  <p className="mt-4 text-xs leading-normal text-[color:var(--color-text-muted)]">
                    {dashboard.nextSession.detail}
                  </p>
                )}
              </WidgetCard>
            )}

            {dashboard.coach && (
              <WidgetCard title="Coach" subtitle={dashboard.coach.name} icon="coach">
                <div className="flex flex-col gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[rgb(16,185,129)] to-[rgb(6,95,70)] text-sm font-bold text-white">
                      {dashboard.coach.initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold">{dashboard.coach.name}</div>
                      <div className="font-mono text-2xs text-[color:var(--color-text-faint)]">
                        {dashboard.coach.online ? 'Online · ' : ''}
                        {dashboard.coach.responseTime}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="h-10 rounded-lg bg-[color:var(--color-primary)] text-sm font-semibold text-[var(--color-on-primary)] hover:bg-[color:var(--color-primary-deep)]"
                  >
                    Escribir mensaje
                  </button>
                </div>
              </WidgetCard>
            )}

            <WidgetCard title="Actividad reciente" subtitle="Últimos 7 días" icon="chart">
              <ul className="flex flex-col gap-3 text-sm">
                {dashboard.recentActivity.map((activity) => (
                  <li key={activity.id} className="flex items-center justify-between">
                    <span>{activity.label}</span>
                    <span className="font-mono text-xs text-[color:var(--color-text-muted)]">
                      {activity.metric}
                    </span>
                  </li>
                ))}
              </ul>
            </WidgetCard>

            {dashboard.groupHighlight && (
              <WidgetCard
                title={`Grupo — ${dashboard.groupHighlight.name}`}
                subtitle={`${dashboard.groupHighlight.activeMembers} miembros activos`}
                icon="group"
                className="col-span-2"
              >
                <div className="flex items-center gap-4">
                  <div className="flex -space-x-2">
                    {dashboard.groupHighlight.memberInitials.map((l, i) => (
                      <div
                        key={`${l}-${i}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[color:var(--color-surface)] bg-[image:linear-gradient(135deg,var(--color-primary),var(--color-primary-deep))] text-2xs font-bold text-white"
                      >
                        {l}
                      </div>
                    ))}
                  </div>
                  <p className="flex-1 text-sm text-[color:var(--color-text-muted)]">
                    {dashboard.groupHighlight.summary}
                  </p>
                  <button
                    type="button"
                    className="h-9 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 text-sm font-semibold text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-muted)]"
                  >
                    Abrir
                  </button>
                </div>
              </WidgetCard>
            )}

            {dashboard.challenges.length > 0 && (
              <WidgetCard title="Retos activos" subtitle="Tu progreso" icon="trophy">
                <ul className="flex flex-col gap-4">
                  {dashboard.challenges.map((challenge) => (
                    <li key={challenge.id} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-semibold text-[color:var(--color-text)]">
                          {challenge.title}
                        </span>
                        <span className="font-mono text-xs text-[color:var(--color-text-muted)]">
                          {challenge.progressLabel}
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]">
                        <div
                          className="h-full rounded-full bg-[color:var(--color-primary)]"
                          style={{ width: `${challenge.progressPct}%` }}
                          role="progressbar"
                          aria-valuenow={challenge.progressPct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${challenge.title}: ${challenge.progressLabel}`}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </WidgetCard>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function HomeSkeleton() {
  return (
    <>
      <section className="mb-7 grid grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-[92px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
          />
        ))}
      </section>
      <section className="grid grid-cols-3 gap-4">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className={`h-[180px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] ${
              i === 0 || i === 3 ? 'col-span-2' : ''
            }`}
          />
        ))}
      </section>
    </>
  );
}
