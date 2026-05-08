'use client';

import { StatCard } from '@/components/dashboard/stat-card';
import { WidgetCard } from '@/components/dashboard/widget-card';
import { Icon } from '@/components/ui/icon';
import { getProfileFullName, useMeProfileQuery } from '@/lib/api/queries/me-profile.query';

// PAGE-R007-home-default — Home/Dashboard. Fase 2 migration from bundle.
// Widget data is still placeholder; will be wired to API contracts in Fase 4+.
// Route: /inicio (post-auth). Public landing lives in app/(landing)/page.tsx at /.

export default function HomePage() {
  const { data: profile } = useMeProfileQuery();
  const greetingName = getProfileFullName(profile);

  return (
    <div data-page-id="PAGE-R07-home-default" data-figma-frame="R07">
      <header className="mb-8 flex flex-col gap-3.5">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
            Dashboard
          </span>
          <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-[10px] font-medium text-[color:var(--color-primary)]">
            R07
          </span>
        </div>
        <h2
          className="font-[family-name:var(--font-display)] text-[52px] font-normal leading-[1.02] tracking-[-0.025em] text-[color:var(--color-text-strong)]"
          style={{ textTransform: 'var(--display-transform)' as 'none' }}
        >
          Bienvenido de nuevo, {greetingName}
        </h2>
        <p className="max-w-[640px] text-[15px] leading-[1.6] text-[color:var(--color-text-muted)]">
          Tu panel personal. Últimas métricas, sesiones planificadas y notificaciones del equipo.
        </p>
      </header>

      <section className="mb-7 grid grid-cols-4 gap-4">
        <StatCard label="Distancia esta semana" value="42.8 km" delta="↑ +12% vs. la anterior" />
        <StatCard label="Tiempo total" value="5h 32'" delta="↑ +48 min" />
        <StatCard label="Adherencia al plan" value="92%" delta="↑ +4 pts" />
        <StatCard label="TSS acumulado" value="318" delta="↓ -8%" deltaTone="down" />
      </section>

      <section className="grid grid-cols-3 gap-4">
        <WidgetCard
          title="Próxima sesión"
          subtitle="Hoy · 18:30"
          icon="calendar"
          className="col-span-2"
        >
          <div className="flex items-center gap-4 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-[color:var(--color-surface)] text-[color:var(--color-primary)]">
              <Icon name="perf" size={22} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[14.5px] font-semibold text-[color:var(--color-text)]">
                Intervalos Z4 · 5×4 min
              </div>
              <div className="text-[12.5px] text-[color:var(--color-text-muted)]">
                45 min · Recuperación 2 min · Asignada por coach Sergi
              </div>
            </div>
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
              Pendiente
            </span>
          </div>
          <p className="mt-4 text-[12.5px] leading-[1.5] text-[color:var(--color-text-muted)]">
            Widget completo (TCX, mapa, zonas objetivo) llegará en Fase 3 con la conexión real a{' '}
            <code className="font-mono">API-GET-sessions-next</code>.
          </p>
        </WidgetCard>

        <WidgetCard title="Coach" subtitle="Sergi Martínez" icon="coach">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[rgb(16,185,129)] to-[rgb(6,95,70)] text-[13px] font-bold text-white">
                SM
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold">Sergi Martínez</div>
                <div className="font-mono text-[11px] text-[color:var(--color-text-faint)]">
                  Online · responde en &lt;1h
                </div>
              </div>
            </div>
            <button
              type="button"
              className="h-10 rounded-lg bg-[color:var(--color-primary)] text-[13px] font-semibold text-white hover:bg-[color:var(--color-primary-deep)]"
            >
              Escribir mensaje
            </button>
          </div>
        </WidgetCard>

        <WidgetCard title="Actividad reciente" subtitle="Últimos 7 días" icon="chart">
          <ul className="flex flex-col gap-3 text-[13px]">
            <li className="flex items-center justify-between">
              <span>Ayer · Run Z2 fácil</span>
              <span className="font-mono text-[12px] text-[color:var(--color-text-muted)]">
                8.2 km · 45'
              </span>
            </li>
            <li className="flex items-center justify-between">
              <span>Martes · Bike fondo</span>
              <span className="font-mono text-[12px] text-[color:var(--color-text-muted)]">
                62 km · 2h 18'
              </span>
            </li>
            <li className="flex items-center justify-between">
              <span>Lunes · Fuerza tren inf.</span>
              <span className="font-mono text-[12px] text-[color:var(--color-text-muted)]">
                —
              </span>
            </li>
          </ul>
        </WidgetCard>

        <WidgetCard
          title="Grupo — Running BCN"
          subtitle="5 miembros activos"
          icon="group"
          className="col-span-2"
        >
          <div className="flex items-center gap-4">
            <div className="flex -space-x-2">
              {['M', 'S', 'A', 'L', 'J'].map((l) => (
                <div
                  key={l}
                  className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-[color:var(--color-surface)] bg-[image:linear-gradient(135deg,var(--color-primary),var(--color-primary-deep))] text-[11px] font-bold text-white"
                >
                  {l}
                </div>
              ))}
            </div>
            <p className="flex-1 text-[13px] text-[color:var(--color-text-muted)]">
              Marta ha publicado su ruta del sábado. Álex ha aceptado el reto semanal.
            </p>
            <button
              type="button"
              className="h-9 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 text-[13px] font-semibold text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-muted)]"
            >
              Abrir
            </button>
          </div>
        </WidgetCard>
      </section>

      <p className="mt-8 text-center text-[12px] text-[color:var(--color-text-faint)]">
        Frame <code className="font-mono">R07</code> — migrado del bundle estático. Widgets de Fase
        3 conectarán con la capa api/contracts/dashboard.contract.ts.
      </p>
    </div>
  );
}
