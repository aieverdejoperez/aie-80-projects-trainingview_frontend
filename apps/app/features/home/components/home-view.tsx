'use client';

// figma-frame: R005.C001
// home-view.tsx — visual PURO del dashboard de inicio del deportista (Figma 11591:2023).
// Recibe HomeViewProps; NO importa api/ (guard B8). Los datos llegan resueltos del container.
// Layout 2 columnas: principal (sesión de hoy · carga · feed · dispositivos) + lateral
// (esta semana · mensajes · objetivos · reto · logros). Charts inline (SVG/CSS), tokens.

import { Icon } from '@/components/ui/icon';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
import type {
  HomeAchievement,
  HomeDevice,
  HomeFeedPost,
  HomeMessage,
  HomeObjective,
  HomeStat,
  HomeTrainingLoad,
  HomeViewProps,
  HomeWeek,
} from './home-view-props';

const DASHBOARD_TABS = [
  { id: 'resumen', label: 'Resumen', icon: 'dashboard' },
  { id: 'hoy', label: 'Hoy', icon: 'calendar-check' },
  { id: 'semana', label: 'Esta semana', icon: 'calendar' },
  { id: 'logros', label: 'Logros', icon: 'trophy' },
] as const;

export function HomeView({ dashboard, loading }: HomeViewProps) {
  if (loading || !dashboard) {
    return (
      <div className="mx-auto w-full max-w-[1280px]">
        <HomeSkeleton />
      </div>
    );
  }

  const { greeting, siku } = dashboard;

  return (
    <div
      className="mx-auto flex w-full max-w-[1280px] flex-col gap-5"
      data-page-id="PAGE-R005.C001-home-dashboard"
      data-figma-frame="R005.C001"
    >
      {/* TAB STRIP del dashboard — centrado (Figma 11591:2063) */}
      <div className="relative flex items-center justify-center">
        <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {DASHBOARD_TABS.map((tab, i) => {
            const isActive = i === 0;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-pill)] px-3.5 text-sm transition',
                  isActive
                    ? 'border border-[color:var(--color-primary)] bg-[color:var(--color-surface)] font-semibold text-[color:var(--color-text-strong)]'
                    : 'font-medium text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]',
                )}
              >
                <Icon name={tab.icon} size={15} strokeWidth={1.75} />
                {tab.label}
              </button>
            );
          })}
        </div>
        <Link
          href={ROUTES.app.settings.preferences()}
          className="absolute right-0 inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-pill)] bg-[color:var(--color-primary)] px-3.5 text-xs font-bold uppercase tracking-wide text-[color:var(--color-text-strong)] transition hover:bg-[color:var(--color-primary-deep)]"
        >
          <Icon name="sliders" size={13} />
          Personalizar
        </Link>
      </div>

      {/* CABECERA — saludo + racha */}
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-[var(--radius-xl)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-sm)]">
        <div className="flex items-center gap-4">
          <span
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold text-[var(--color-on-primary)]"
            style={{
              background:
                'linear-gradient(135deg, var(--color-primary), var(--color-primary-deep))',
            }}
          >
            {dashboard.initials}
          </span>
          <div className="flex flex-col">
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-bold leading-tight tracking-tight text-[color:var(--color-text-strong)]">
              {greeting.title}
            </h1>
            <p className="text-sm text-[color:var(--color-text-muted)]">{greeting.dateLabel}</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-[var(--radius-lg)] bg-[color:var(--color-surface-muted)] px-4 py-2.5">
          <div className="flex items-end gap-0.5" aria-hidden="true">
            {[40, 65, 50, 80, 60, 90, 70].map((h, i) => (
              <span
                key={i}
                className="w-1.5 rounded-full bg-[color:var(--color-primary)]"
                style={{ height: `${(h / 100) * 28 + 6}px` }}
              />
            ))}
          </div>
          <div className="flex flex-col leading-tight">
            <span className="font-[family-name:var(--font-display)] text-xl font-bold text-[color:var(--color-text-strong)]">
              {greeting.streakDays} días
            </span>
            <span className="font-mono text-2xs uppercase tracking-widest text-[color:var(--color-text-faint)]">
              {greeting.streakLabel}
            </span>
          </div>
        </div>
      </header>

      {/* SIKU banner */}
      {siku && (
        <div className="flex flex-wrap items-center gap-3 rounded-[var(--radius-xl)] border border-[color:var(--color-accent)]/25 bg-[color:var(--color-accent-soft)] p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-accent)] text-[var(--color-on-primary)]">
            <Icon name="bot" size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-accent)]">
              SIKU AI
            </span>
            <p className="text-sm leading-snug text-[color:var(--color-text)]">{siku.message}</p>
            {siku.basis && (
              <p className="mt-0.5 font-mono text-2xs text-[color:var(--color-text-faint)]">
                Basado en: {siku.basis}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="h-9 rounded-[var(--radius-pill)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3.5 text-xs font-semibold text-[color:var(--color-text)] transition hover:bg-[color:var(--color-surface-muted)]"
            >
              {siku.ctaWhy}
            </button>
            <button
              type="button"
              className="h-9 rounded-[var(--radius-pill)] bg-[color:var(--color-text-strong)] px-3.5 text-xs font-bold text-[color:var(--color-surface)] transition hover:opacity-90"
            >
              {siku.ctaApply}
            </button>
          </div>
        </div>
      )}

      {/* KPIs */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {dashboard.stats.map((stat) => (
          <KpiCard key={stat.key} stat={stat} />
        ))}
      </section>

      {/* 2 columnas */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Principal */}
        <div className="flex flex-col gap-5 lg:col-span-2">
          {dashboard.todaySession && <TodaySessionCard session={dashboard.todaySession} />}
          {dashboard.trainingLoad && <TrainingLoadCard load={dashboard.trainingLoad} />}
          {dashboard.feed.length > 0 && <FeedCard posts={dashboard.feed} />}
          {dashboard.devices.length > 0 && <DevicesCard devices={dashboard.devices} />}
        </div>

        {/* Lateral */}
        <div className="flex flex-col gap-5">
          {dashboard.week && <WeekCard week={dashboard.week} />}
          {dashboard.messages.length > 0 && <MessagesCard messages={dashboard.messages} />}
          {dashboard.objectives.length > 0 && <ObjectivesCard objectives={dashboard.objectives} />}
          {dashboard.challenge && <ChallengeCard challenge={dashboard.challenge} />}
          {dashboard.achievements.length > 0 && (
            <AchievementsCard achievements={dashboard.achievements} />
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Card base ──────────────────────────────────────────────────────────────

function Panel({
  title,
  action,
  children,
  className,
}: {
  title?: string;
  action?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'rounded-[var(--radius-xl)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-sm)]',
        className,
      )}
    >
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && (
            <h2 className="text-base font-bold text-[color:var(--color-text-strong)]">{title}</h2>
          )}
          {action && (
            <button
              type="button"
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-[color:var(--color-text-muted)] transition hover:text-[color:var(--color-text-strong)]"
            >
              {action}
              <Icon name="chevron" size={12} />
            </button>
          )}
        </div>
      )}
      {children}
    </section>
  );
}

// ─── KPI ──────────────────────────────────────────────────────────────────

function KpiCard({ stat }: { stat: HomeStat }) {
  const down = stat.deltaTone === 'down';
  return (
    <div className="flex flex-col gap-2 rounded-[var(--radius-xl)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
      <div className="flex items-start justify-between gap-2">
        <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
          {stat.label}
        </span>
        {stat.delta && (
          <span
            className={cn(
              'inline-flex items-center gap-0.5 rounded-[var(--radius-pill)] px-1.5 py-0.5 text-2xs font-bold',
              down
                ? 'bg-[color:var(--color-danger)]/12 text-[color:var(--color-danger)]'
                : 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]',
            )}
          >
            <Icon name="trending" size={10} className={down ? 'rotate-180' : undefined} />
            {stat.delta}
          </span>
        )}
      </div>
      <span className="font-[family-name:var(--font-display)] text-3xl font-bold leading-none text-[color:var(--color-text-strong)]">
        {stat.value}
      </span>
      {typeof stat.progressPct === 'number' && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]">
          <div
            className="h-full rounded-full bg-[color:var(--color-primary)]"
            style={{ width: `${stat.progressPct}%` }}
          />
        </div>
      )}
      {stat.caption && (
        <span className="text-2xs text-[color:var(--color-text-muted)]">{stat.caption}</span>
      )}
    </div>
  );
}

// ─── Sesión de hoy ──────────────────────────────────────────────────────────

function TodaySessionCard({
  session,
}: {
  session: NonNullable<HomeViewProps['dashboard']>['todaySession'];
}) {
  if (!session) return null;
  return (
    <Panel title="Sesión de hoy" action="Ver plan">
      <div className="mb-3 flex items-center justify-between gap-3">
        <span
          className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] px-2.5 py-1 text-2xs font-bold uppercase tracking-wide"
          style={{
            background: `color-mix(in oklch, ${session.sportColor} 14%, transparent)`,
            color: session.sportColor,
          }}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: session.sportColor }}
            aria-hidden="true"
          />
          {session.sport}
        </span>
        <span className="font-mono text-2xs uppercase tracking-widest text-[color:var(--color-text-faint)]">
          {session.timeLabel}
        </span>
      </div>

      <h3 className="text-lg font-bold text-[color:var(--color-text-strong)]">{session.title}</h3>
      <p className="mt-0.5 text-xs text-[color:var(--color-text-muted)]">{session.planLabel}</p>

      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
        {session.metrics.map((m) => (
          <div key={m.label} className="flex flex-col">
            <span className="font-[family-name:var(--font-display)] text-xl font-bold text-[color:var(--color-text-strong)]">
              {m.value}
            </span>
            <span className="font-mono text-2xs uppercase tracking-widest text-[color:var(--color-text-faint)]">
              {m.label}
            </span>
          </div>
        ))}
      </div>

      {/* Estructura */}
      <div className="mt-4 rounded-[var(--radius-lg)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3.5">
        <BarChart values={session.structure} className="h-16" />
        <p className="mt-2 text-2xs text-[color:var(--color-text-muted)]">
          {session.structureLabel}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <Link
          href={ROUTES.app.planning.sessions()}
          className="inline-flex h-10 items-center gap-2 rounded-[var(--radius-pill)] bg-[color:var(--color-primary)] px-5 text-sm font-bold text-[color:var(--color-text-strong)] transition hover:bg-[color:var(--color-primary-deep)]"
        >
          <Icon name="zap" size={15} />
          Iniciar sesión
        </Link>
        <Link
          href={ROUTES.app.planning.calendar()}
          className="inline-flex h-10 items-center rounded-[var(--radius-pill)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-5 text-sm font-semibold text-[color:var(--color-text)] transition hover:bg-[color:var(--color-surface-muted)]"
        >
          Ver detalles
        </Link>
      </div>
    </Panel>
  );
}

// ─── Carga de entrenamiento ───────────────────────────────────────────────

function TrainingLoadCard({ load }: { load: HomeTrainingLoad }) {
  return (
    <Panel title="Carga de entrenamiento" action={load.rangeLabel}>
      <DualLineChart ctl={load.ctl} atl={load.atl} />
      <div className="mt-4 flex items-center gap-3 font-mono text-2xs text-[color:var(--color-text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[color:var(--color-primary)]" /> Forma (CTL)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[color:var(--color-text-faint)]" /> Fatiga (ATL)
        </span>
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3 border-t border-[color:var(--color-border-soft)] pt-4">
        <LoadStat value={load.forma} label="Forma (CTL)" />
        <LoadStat value={load.fatiga} label="Fatiga (ATL)" />
        <LoadStat value={load.estado} label="Estado (TSB)" tag={load.estadoTag} />
      </div>
    </Panel>
  );
}

function LoadStat({ value, label, tag }: { value: string; label: string; tag?: string }) {
  return (
    <div className="flex flex-col">
      <span className="flex items-center gap-1.5">
        <span className="font-[family-name:var(--font-display)] text-xl font-bold text-[color:var(--color-text-strong)]">
          {value}
        </span>
        {tag && (
          <span className="rounded-[var(--radius-pill)] bg-[color:var(--color-primary-soft)] px-1.5 py-0.5 text-3xs font-bold uppercase text-[color:var(--color-text-strong)]">
            {tag}
          </span>
        )}
      </span>
      <span className="font-mono text-2xs uppercase tracking-widest text-[color:var(--color-text-faint)]">
        {label}
      </span>
    </div>
  );
}

// ─── Feed ───────────────────────────────────────────────────────────────────

function FeedCard({ posts }: { posts: HomeFeedPost[] }) {
  return (
    <Panel title="Feed de entrenamiento" action="Ver feed completo">
      <div className="mb-3 flex items-center gap-1">
        {['Siguiendo', 'Club', 'Popular'].map((t, i) => (
          <button
            key={t}
            type="button"
            aria-current={i === 0 ? 'page' : undefined}
            className={cn(
              'inline-flex h-7 items-center rounded-[var(--radius-pill)] px-3 text-xs transition',
              i === 0
                ? 'bg-[color:var(--color-accent-soft)] font-semibold text-[color:var(--color-text-strong)]'
                : 'font-medium text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)]',
            )}
          >
            {t}
          </button>
        ))}
      </div>
      <ul className="flex flex-col gap-4">
        {posts.map((post) => (
          <li
            key={post.id}
            className="rounded-[var(--radius-lg)] border border-[color:var(--color-border-soft)] p-4"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-2xs font-bold text-[color:var(--color-text-strong)]">
                {post.initials}
              </span>
              <div className="flex flex-col leading-tight">
                <span className="text-sm font-semibold text-[color:var(--color-text-strong)]">
                  {post.author}
                </span>
                <span className="font-mono text-2xs text-[color:var(--color-text-faint)]">
                  {post.meta}
                </span>
              </div>
            </div>
            <p className="mt-2.5 text-sm font-semibold text-[color:var(--color-text)]">
              {post.title}
            </p>
            <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
              {post.metrics.map((m) => (
                <div key={m.label} className="flex flex-col">
                  <span className="text-sm font-bold text-[color:var(--color-text-strong)]">
                    {m.value}
                  </span>
                  <span className="font-mono text-3xs uppercase tracking-widest text-[color:var(--color-text-faint)]">
                    {m.label}
                  </span>
                </div>
              ))}
            </div>
            <Sparkline values={post.series} className="mt-3 h-10" />
            <div className="mt-2.5 flex items-center gap-4 text-xs text-[color:var(--color-text-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Icon name="heart" size={13} /> {post.likes}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Icon name="message" size={13} /> {post.comments}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

// ─── Dispositivos ─────────────────────────────────────────────────────────

function DevicesCard({ devices }: { devices: HomeDevice[] }) {
  return (
    <Panel title="Dispositivos" action="Gestionar">
      <ul className="flex flex-col gap-2">
        {devices.map((d) => (
          <li
            key={d.id}
            className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-[color:var(--color-border-soft)] p-3"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
              <Icon name={d.icon} size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-[color:var(--color-text-strong)]">
                {d.name}
              </div>
              <div className="font-mono text-2xs text-[color:var(--color-text-faint)]">
                {d.detail}
              </div>
            </div>
            {d.connected && (
              <span className="inline-flex items-center gap-1.5 text-2xs font-semibold text-[color:var(--color-text-muted)]">
                <span className="h-2 w-2 rounded-full bg-[color:var(--color-primary)]" /> Conectado
              </span>
            )}
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[color:var(--color-text-muted)] transition hover:text-[color:var(--color-text-strong)]"
      >
        <Icon name="plus" size={13} /> Añadir dispositivo
      </button>
    </Panel>
  );
}

// ─── Esta semana ──────────────────────────────────────────────────────────

function WeekCard({ week }: { week: HomeWeek }) {
  return (
    <Panel title="Esta semana" action="Ver mes">
      <div className="flex justify-between gap-1">
        {week.days.map((d) => (
          <div key={d.num} className="flex flex-1 flex-col items-center gap-1">
            <span className="font-mono text-3xs uppercase tracking-widest text-[color:var(--color-text-faint)]">
              {d.label}
            </span>
            <span
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold transition',
                d.today
                  ? 'bg-[color:var(--color-primary)] text-[var(--color-on-primary)]'
                  : d.done
                    ? 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
                    : 'text-[color:var(--color-text-muted)]',
              )}
            >
              {d.num}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center gap-3 rounded-[var(--radius-lg)] bg-[color:var(--color-surface-muted)] p-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)]">
          <Icon name="session" size={16} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="font-mono text-3xs uppercase tracking-widest text-[color:var(--color-text-faint)]">
            {week.nextLabel}
          </div>
          <div className="truncate text-sm font-semibold text-[color:var(--color-text-strong)]">
            {week.nextTitle}
          </div>
        </div>
        <Icon name="chevron" size={14} className="text-[color:var(--color-text-faint)]" />
      </div>

      <p className="mb-2 mt-4 font-mono text-2xs uppercase tracking-widest text-[color:var(--color-text-faint)]">
        Volumen por día
      </p>
      <BarChart values={week.volume} className="h-12" />

      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[color:var(--color-border-soft)] pt-3">
        <LoadStat value={week.sessions} label="Sesiones" />
        <LoadStat value={week.time} label="Tiempo" />
        <LoadStat value={week.load} label="Carga TSS" />
      </div>
      <div className="mt-3 flex items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]">
          <div
            className="h-full rounded-full bg-[color:var(--color-primary)]"
            style={{ width: `${week.planPct}%` }}
          />
        </div>
        <span className="text-2xs font-semibold text-[color:var(--color-text-muted)]">
          {week.planPct}% del plan
        </span>
      </div>
    </Panel>
  );
}

// ─── Mensajes ─────────────────────────────────────────────────────────────

function MessagesCard({ messages }: { messages: HomeMessage[] }) {
  return (
    <Panel title="Mensajes" action="Ver todos">
      <ul className="flex flex-col gap-2">
        {messages.map((m) => (
          <li
            key={m.id}
            className={cn(
              'flex items-center gap-3 rounded-[var(--radius-lg)] p-2.5 transition',
              m.unread
                ? 'bg-[color:var(--color-accent-soft)]'
                : 'hover:bg-[color:var(--color-surface-muted)]',
            )}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-2xs font-bold text-[color:var(--color-text-strong)]">
              {m.initials}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-semibold text-[color:var(--color-text-strong)]">
                  {m.from}
                </span>
                <span className="rounded-[var(--radius-pill)] bg-[color:var(--color-surface-muted)] px-1.5 py-0.5 text-3xs font-semibold text-[color:var(--color-text-muted)]">
                  {m.tag}
                </span>
              </div>
              <p className="truncate text-xs text-[color:var(--color-text-muted)]">{m.preview}</p>
            </div>
            <span className="shrink-0 font-mono text-3xs text-[color:var(--color-text-faint)]">
              {m.time}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex items-center gap-2 rounded-[var(--radius-pill)] border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] py-1 pl-3.5 pr-1">
        <span className="flex-1 text-xs text-[color:var(--color-text-faint)]">
          Escribe un mensaje…
        </span>
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]">
          <Icon name="chevron" size={13} />
        </span>
      </div>
    </Panel>
  );
}

// ─── Objetivos ──────────────────────────────────────────────────────────────

function ObjectivesCard({ objectives }: { objectives: HomeObjective[] }) {
  return (
    <Panel title="Objetivos de abril" action="Editar">
      <div className="grid grid-cols-3 gap-2">
        {objectives.map((o) => (
          <div key={o.id} className="flex flex-col items-center gap-2 text-center">
            <Ring pct={o.pct} />
            <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
              {o.label}
            </span>
            <span className="text-3xs text-[color:var(--color-text-muted)]">{o.caption}</span>
          </div>
        ))}
      </div>
    </Panel>
  );
}

// ─── Reto ─────────────────────────────────────────────────────────────────

function ChallengeCard({
  challenge,
}: {
  challenge: NonNullable<HomeViewProps['dashboard']>['challenge'];
}) {
  if (!challenge) return null;
  return (
    <Panel title="Reto activo" action="Ver todos">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-[color:var(--color-text-strong)]">
          {challenge.title}
        </span>
        {challenge.statusTag && (
          <span className="rounded-[var(--radius-pill)] bg-[color:var(--color-primary)] px-2 py-0.5 text-3xs font-bold uppercase text-[var(--color-on-primary)]">
            {challenge.statusTag}
          </span>
        )}
      </div>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]">
        <div
          className="h-full rounded-full bg-[color:var(--color-primary)]"
          style={{ width: `${challenge.progressPct}%` }}
        />
      </div>
      <div className="mt-2 flex items-center justify-between text-2xs">
        <span className="font-bold text-[color:var(--color-text-strong)]">
          {challenge.progressLabel}
        </span>
        {challenge.participants && (
          <span className="text-[color:var(--color-text-muted)]">{challenge.participants}</span>
        )}
      </div>
    </Panel>
  );
}

// ─── Logros ───────────────────────────────────────────────────────────────

function AchievementsCard({ achievements }: { achievements: HomeAchievement[] }) {
  return (
    <Panel title="Logros recientes" action="Ver todos">
      <ul className="flex flex-col gap-3">
        {achievements.map((a) => (
          <li key={a.id} className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]">
              <Icon name={a.icon} size={15} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-[color:var(--color-text-strong)]">
                {a.title}
              </div>
              <div className="text-2xs text-[color:var(--color-text-muted)]">{a.detail}</div>
            </div>
            <span className="shrink-0 font-mono text-3xs text-[color:var(--color-text-faint)]">
              {a.timeAgo}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

// ─── Charts (inline, sin dependencias) ────────────────────────────────────

function BarChart({ values, className }: { values: number[]; className?: string }) {
  const max = Math.max(...values, 1);
  return (
    <div className={cn('flex items-end gap-1', className)} aria-hidden="true">
      {values.map((v, i) => {
        const peak = v >= max * 0.85;
        return (
          <span
            key={i}
            className={cn(
              'flex-1 rounded-t-sm',
              peak ? 'bg-[color:var(--color-primary)]' : 'bg-[color:var(--color-text-strong)]/75',
            )}
            style={{ height: `${Math.max(8, (v / max) * 100)}%` }}
          />
        );
      })}
    </div>
  );
}

function Sparkline({ values, className }: { values: number[]; className?: string }) {
  const pts = toPoints(values);
  return (
    <svg
      className={cn('w-full', className)}
      viewBox="0 0 100 30"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <polyline
        points={`0,30 ${pts} 100,30`}
        fill="var(--color-primary)"
        fillOpacity="0.12"
        stroke="none"
      />
      <polyline
        points={pts}
        fill="none"
        stroke="var(--color-primary)"
        strokeWidth="1.5"
        strokeLinejoin="round"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

function DualLineChart({ ctl, atl }: { ctl: number[]; atl: number[] }) {
  const all = [...ctl, ...atl];
  const min = Math.min(...all);
  const max = Math.max(...all, min + 1);
  const map = (vals: number[]) =>
    vals
      .map((v, i) => {
        const x = (i / (vals.length - 1)) * 100;
        const y = 30 - ((v - min) / (max - min)) * 26 - 2;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  const ctlPts = map(ctl);
  return (
    <svg className="h-28 w-full" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true">
      <polyline
        points={`0,30 ${ctlPts} 100,30`}
        fill="var(--color-primary)"
        fillOpacity="0.1"
        stroke="none"
      />
      <polyline
        points={map(atl)}
        fill="none"
        stroke="var(--color-text-faint)"
        strokeWidth="1.25"
        strokeDasharray="2 2"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
      />
      <polyline
        points={ctlPts}
        fill="none"
        stroke="var(--color-primary)"
        strokeWidth="1.75"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Ring({ pct }: { pct: number }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  const off = c - (pct / 100) * c;
  return (
    <div className="relative h-16 w-16">
      <svg className="h-full w-full -rotate-90" viewBox="0 0 56 56" aria-hidden="true">
        <circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          stroke="var(--color-surface-muted)"
          strokeWidth="6"
        />
        <circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          stroke="var(--color-primary)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={off}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-[color:var(--color-text-strong)]">
        {pct}%
      </span>
    </div>
  );
}

function toPoints(values: number[]): string {
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  return values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * 100;
      const y = 28 - ((v - min) / (max - min || 1)) * 24;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
}

// ─── Skeleton ───────────────────────────────────────────────────────────────

function HomeSkeleton() {
  return (
    <div className="flex flex-col gap-5">
      <div className="h-20 animate-pulse rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]" />
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
          />
        ))}
      </section>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="flex flex-col gap-5 lg:col-span-2">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-56 animate-pulse rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
            />
          ))}
        </div>
        <div className="flex flex-col gap-5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-56 animate-pulse rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
