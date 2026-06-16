'use client';

// figma-frame: R005.C001
// home-view.tsx — visual PURO del dashboard del deportista (Figma 11591:2023/2094).
// Construido con los componentes canónicos del design system (Card · Button · Pill ·
// Text · Alert · Icon) — nada de markup ad-hoc. NO importa api/ (guard B8). Colores
// SIEMPRE por token var(--*); el re-export de Figma no cambia colores (DESIGN.md §13-14).

import { Icon } from '@/components/ui/icon';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
import { Button, Card, Pill, Text } from '@/shared/ui';
import type { ReactNode } from 'react';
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

// CTAs de navegación = <Link> estilado (patrón canónico del repo, p.ej. auth-styles).
// `Button asChild` no sirve aquí: Button siempre emite varios hijos y Radix Slot
// exige uno solo. Button se reserva para acciones on-click reales (tabs, SIKU…).
const CTA_BASE =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-pill)] font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]';
const CTA_PRIMARY = `${CTA_BASE} bg-[color:var(--color-primary)] text-[var(--color-on-primary)] hover:opacity-95`;
const CTA_SECONDARY = `${CTA_BASE} border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-muted)]`;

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
      {/* TAB STRIP — centrado, pills con icono (Figma 11591:2063) */}
      <div className="relative flex items-center justify-center">
        <div className="flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {DASHBOARD_TABS.map((tab, i) => {
            const isActive = i === 0;
            return (
              <Button
                key={tab.id}
                variant="ghost"
                size="sm"
                eventId="home.tab.select"
                eventProps={{ tab: tab.id }}
                aria-current={isActive ? 'page' : undefined}
                iconLeft={<Icon name={tab.icon} size={15} strokeWidth={1.75} />}
                className={cn(
                  'gap-1.5 normal-case tracking-normal',
                  isActive
                    ? 'border border-[color:var(--color-primary)] bg-[color:var(--color-surface)] font-semibold text-[color:var(--color-text-strong)]'
                    : 'text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]',
                )}
              >
                {tab.label}
              </Button>
            );
          })}
        </div>
        <Link
          href={ROUTES.app.settings.preferences()}
          className={cn(CTA_PRIMARY, 'absolute right-0 h-8 px-3.5 text-xs')}
        >
          <Icon name="sliders" size={13} />
          Personalizar
        </Link>
      </div>

      {/* CABECERA — saludo + racha */}
      <Card
        padding="lg"
        radius="xl"
        className="flex-row flex-wrap items-center justify-between gap-4"
      >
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
            <Text
              as="h1"
              size="2xl"
              weight="bold"
              tone="strong"
              family="display"
              className="leading-tight"
            >
              {greeting.title}
            </Text>
            <Text size="sm" tone="muted">
              {greeting.dateLabel}
            </Text>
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
            <Text as="span" size="xl" weight="bold" tone="strong" family="display">
              {greeting.streakDays} días
            </Text>
            <Text
              as="span"
              size="xs"
              tone="faint"
              family="mono"
              className="uppercase tracking-widest"
            >
              {greeting.streakLabel}
            </Text>
          </div>
        </div>
      </Card>

      {/* SIKU banner */}
      {siku && (
        <div className="flex flex-wrap items-center gap-3 rounded-[var(--radius-xl)] border border-[color:var(--color-accent)]/25 bg-[color:var(--color-accent-soft)] p-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-accent)] text-[var(--color-on-primary)]">
            <Icon name="bot" size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <Pill variant="ghost" tone="success" className="px-0 text-[color:var(--color-accent)]">
              SIKU AI
            </Pill>
            <Text size="sm" tone="strong" className="leading-snug">
              {siku.message}
            </Text>
            {siku.basis && (
              <Text size="xs" tone="faint" family="mono" className="mt-0.5">
                Basado en: {siku.basis}
              </Text>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              eventId="home.siku.why"
              className="bg-[color:var(--color-surface)] normal-case tracking-normal"
            >
              {siku.ctaWhy}
            </Button>
            <Button
              variant="secondary"
              size="sm"
              eventId="home.siku.apply"
              className="bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)] normal-case tracking-normal hover:opacity-90"
            >
              {siku.ctaApply}
            </Button>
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
        <div className="flex flex-col gap-5 lg:col-span-2">
          {dashboard.todaySession && <TodaySessionCard session={dashboard.todaySession} />}
          {dashboard.trainingLoad && <TrainingLoadCard load={dashboard.trainingLoad} />}
          {dashboard.feed.length > 0 && <FeedCard posts={dashboard.feed} />}
          {dashboard.devices.length > 0 && <DevicesCard devices={dashboard.devices} />}
        </div>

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

// ─── Card base (Card canónica + cabecera título/acción) ───────────────────

function Panel({
  title,
  action,
  actionHref,
  widget,
  children,
  className,
}: {
  title?: string;
  action?: string;
  actionHref?: string;
  widget?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Card padding="lg" radius="xl" className={className}>
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && (
            <Text as="h2" size="base" weight="bold" tone="strong" family="display">
              {title}
            </Text>
          )}
          {action &&
            (actionHref ? (
              <Link
                href={actionHref}
                className="inline-flex items-center gap-0.5 text-xs font-semibold text-[color:var(--color-text-muted)] transition hover:text-[color:var(--color-text-strong)]"
              >
                {action}
                <Icon name="chevron" size={12} />
              </Link>
            ) : (
              <Button
                variant="link"
                size="sm"
                eventId="home.widget.action"
                eventProps={{ widget: widget ?? title }}
                className="gap-0.5 text-[color:var(--color-text-muted)] no-underline hover:text-[color:var(--color-text-strong)]"
                iconRight={<Icon name="chevron" size={12} />}
              >
                {action}
              </Button>
            ))}
        </div>
      )}
      {children}
    </Card>
  );
}

// ─── KPI ──────────────────────────────────────────────────────────────────

function KpiCard({ stat }: { stat: HomeStat }) {
  const down = stat.deltaTone === 'down';
  return (
    <Card padding="md" radius="xl" className="gap-2">
      <div className="flex items-start justify-between gap-2">
        <Text
          as="span"
          size="xs"
          weight="semibold"
          tone="faint"
          family="mono"
          className="uppercase tracking-widest"
        >
          {stat.label}
        </Text>
        {stat.delta && (
          <Pill
            variant="solid"
            tone={down ? 'danger' : 'success'}
            className={cn(
              'gap-0.5 px-1.5 py-0.5',
              down
                ? ''
                : 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]',
            )}
          >
            <Icon name="trending" size={10} className={down ? 'rotate-180' : undefined} />
            {stat.delta}
          </Pill>
        )}
      </div>
      <Text
        as="span"
        size="3xl"
        weight="bold"
        tone="strong"
        family="display"
        className="leading-none"
      >
        {stat.value}
      </Text>
      {typeof stat.progressPct === 'number' && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]">
          <div
            className="h-full rounded-full bg-[color:var(--color-primary)]"
            style={{ width: `${stat.progressPct}%` }}
          />
        </div>
      )}
      {stat.caption && (
        <Text as="span" size="xs" tone="muted">
          {stat.caption}
        </Text>
      )}
    </Card>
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
    <Panel
      title="Sesión de hoy"
      action="Ver plan"
      actionHref={ROUTES.app.planning.calendar()}
      widget="today-session"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <Pill
          variant="solid"
          className="gap-1.5"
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
        </Pill>
        <Text as="span" size="xs" tone="faint" family="mono" className="uppercase tracking-widest">
          {session.timeLabel}
        </Text>
      </div>

      <Text as="h3" size="lg" weight="bold" tone="strong">
        {session.title}
      </Text>
      <Text size="xs" tone="muted" className="mt-0.5">
        {session.planLabel}
      </Text>

      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
        {session.metrics.map((m) => (
          <div key={m.label} className="flex flex-col">
            <Text as="span" size="xl" weight="bold" tone="strong" family="display">
              {m.value}
            </Text>
            <Text
              as="span"
              size="xs"
              tone="faint"
              family="mono"
              className="uppercase tracking-widest"
            >
              {m.label}
            </Text>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-[var(--radius-lg)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3.5">
        <BarChart values={session.structure} className="h-16" />
        <Text size="xs" tone="muted" className="mt-2">
          {session.structureLabel}
        </Text>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <Link
          href={ROUTES.app.planning.sessions()}
          className={cn(CTA_PRIMARY, 'h-10 px-5 text-sm')}
        >
          <Icon name="zap" size={15} />
          Iniciar sesión
        </Link>
        <Link
          href={ROUTES.app.planning.calendar()}
          className={cn(CTA_SECONDARY, 'h-10 px-5 text-sm')}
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
    <Panel title="Carga de entrenamiento" action={load.rangeLabel} widget="training-load">
      <DualLineChart ctl={load.ctl} atl={load.atl} />
      <div className="mt-4 flex items-center gap-3">
        <Text
          as="span"
          size="xs"
          tone="muted"
          family="mono"
          className="inline-flex items-center gap-1.5"
        >
          <span className="h-2 w-2 rounded-full bg-[color:var(--color-primary)]" /> Forma (CTL)
        </Text>
        <Text
          as="span"
          size="xs"
          tone="muted"
          family="mono"
          className="inline-flex items-center gap-1.5"
        >
          <span className="h-2 w-2 rounded-full bg-[color:var(--color-text-faint)]" /> Fatiga (ATL)
        </Text>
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
        <Text as="span" size="xl" weight="bold" tone="strong" family="display">
          {value}
        </Text>
        {tag && (
          <Pill
            variant="solid"
            tone="success"
            className="bg-[color:var(--color-primary-soft)] px-1.5 py-0.5 text-[color:var(--color-text-strong)]"
          >
            {tag}
          </Pill>
        )}
      </span>
      <Text as="span" size="xs" tone="faint" family="mono" className="uppercase tracking-widest">
        {label}
      </Text>
    </div>
  );
}

// ─── Feed ───────────────────────────────────────────────────────────────────

function FeedCard({ posts }: { posts: HomeFeedPost[] }) {
  return (
    <Panel
      title="Feed de entrenamiento"
      action="Ver feed completo"
      actionHref={ROUTES.app.feed()}
      widget="feed"
    >
      <div className="mb-3 flex items-center gap-1">
        {['Siguiendo', 'Club', 'Popular'].map((t, i) => (
          <Button
            key={t}
            variant="ghost"
            size="sm"
            eventId="home.tab.select"
            eventProps={{ tab: t.toLowerCase() }}
            aria-current={i === 0 ? 'page' : undefined}
            className={cn(
              'h-7 normal-case tracking-normal',
              i === 0
                ? 'bg-[color:var(--color-accent-soft)] font-semibold text-[color:var(--color-text-strong)]'
                : 'text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)]',
            )}
          >
            {t}
          </Button>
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
                <Text as="span" size="sm" weight="semibold" tone="strong">
                  {post.author}
                </Text>
                <Text as="span" size="xs" tone="faint" family="mono">
                  {post.meta}
                </Text>
              </div>
            </div>
            <Text size="sm" weight="semibold" tone="strong" className="mt-2.5">
              {post.title}
            </Text>
            <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
              {post.metrics.map((m) => (
                <div key={m.label} className="flex flex-col">
                  <Text as="span" size="sm" weight="bold" tone="strong">
                    {m.value}
                  </Text>
                  <Text
                    as="span"
                    size="xs"
                    tone="faint"
                    family="mono"
                    className="text-3xs uppercase tracking-widest"
                  >
                    {m.label}
                  </Text>
                </div>
              ))}
            </div>
            <Sparkline values={post.series} className="mt-3 h-10" />
            <div className="mt-2.5 flex items-center gap-4">
              <Text as="span" size="xs" tone="muted" className="inline-flex items-center gap-1.5">
                <Icon name="heart" size={13} /> {post.likes}
              </Text>
              <Text as="span" size="xs" tone="muted" className="inline-flex items-center gap-1.5">
                <Icon name="message" size={13} /> {post.comments}
              </Text>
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
    <Panel
      title="Dispositivos"
      action="Gestionar"
      actionHref={ROUTES.app.settings.integrations()}
      widget="devices"
    >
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
              <Text as="div" size="sm" weight="semibold" tone="strong">
                {d.name}
              </Text>
              <Text as="div" size="xs" tone="faint" family="mono">
                {d.detail}
              </Text>
            </div>
            {d.connected && (
              <Text
                as="span"
                size="xs"
                weight="semibold"
                tone="muted"
                className="inline-flex items-center gap-1.5"
              >
                <span className="h-2 w-2 rounded-full bg-[color:var(--color-primary)]" /> Conectado
              </Text>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

// ─── Esta semana ──────────────────────────────────────────────────────────

function WeekCard({ week }: { week: HomeWeek }) {
  return (
    <Panel
      title="Esta semana"
      action="Ver mes"
      actionHref={ROUTES.app.planning.calendar()}
      widget="week"
    >
      <div className="flex justify-between gap-1">
        {week.days.map((d) => (
          <div key={d.num} className="flex flex-1 flex-col items-center gap-1">
            <Text
              as="span"
              size="xs"
              tone="faint"
              family="mono"
              className="text-3xs uppercase tracking-widest"
            >
              {d.label}
            </Text>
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
          <Text
            as="div"
            size="xs"
            tone="faint"
            family="mono"
            className="text-3xs uppercase tracking-widest"
          >
            {week.nextLabel}
          </Text>
          <Text as="div" size="sm" weight="semibold" tone="strong" truncate>
            {week.nextTitle}
          </Text>
        </div>
        <Icon name="chevron" size={14} className="text-[color:var(--color-text-faint)]" />
      </div>

      <Text
        as="p"
        size="xs"
        tone="faint"
        family="mono"
        className="mb-2 mt-4 uppercase tracking-widest"
      >
        Volumen por día
      </Text>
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
        <Text as="span" size="xs" weight="semibold" tone="muted">
          {week.planPct}% del plan
        </Text>
      </div>
    </Panel>
  );
}

// ─── Mensajes ─────────────────────────────────────────────────────────────

function MessagesCard({ messages }: { messages: HomeMessage[] }) {
  return (
    <Panel title="Mensajes" action="Ver todos" actionHref={ROUTES.app.messages()} widget="messages">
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
                <Text as="span" size="sm" weight="semibold" tone="strong" truncate>
                  {m.from}
                </Text>
                <Pill variant="solid" tone="neutral" className="px-1.5 py-0.5 text-3xs normal-case">
                  {m.tag}
                </Pill>
              </div>
              <Text size="xs" tone="muted" truncate>
                {m.preview}
              </Text>
            </div>
            <Text as="span" size="xs" tone="faint" family="mono" className="shrink-0 text-3xs">
              {m.time}
            </Text>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex items-center gap-2 rounded-[var(--radius-pill)] border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] py-1 pl-3.5 pr-1">
        <Text as="span" size="xs" tone="faint" className="flex-1">
          Escribe un mensaje…
        </Text>
        <Button
          variant="primary"
          size="sm"
          eventId="home.message.send"
          aria-label="Enviar mensaje"
          className="h-7 w-7 rounded-full bg-[color:var(--color-text-strong)] px-0 text-[color:var(--color-surface)]"
        >
          <Icon name="chevron" size={13} />
        </Button>
      </div>
    </Panel>
  );
}

// ─── Objetivos ──────────────────────────────────────────────────────────────

function ObjectivesCard({ objectives }: { objectives: HomeObjective[] }) {
  return (
    <Panel title="Objetivos de abril" action="Editar" widget="objectives">
      <div className="grid grid-cols-3 gap-2">
        {objectives.map((o) => (
          <div key={o.id} className="flex flex-col items-center gap-2 text-center">
            <Ring pct={o.pct} />
            <Text as="span" size="xs" weight="semibold" tone="strong">
              {o.label}
            </Text>
            <Text as="span" size="xs" tone="muted" className="text-3xs">
              {o.caption}
            </Text>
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
    <Panel
      title="Reto activo"
      action="Ver todos"
      actionHref={ROUTES.app.socialTraining.challenges()}
      widget="challenge"
    >
      <div className="flex items-center justify-between gap-2">
        <Text as="span" size="sm" weight="semibold" tone="strong">
          {challenge.title}
        </Text>
        {challenge.statusTag && (
          <Pill variant="solid" tone="primary">
            {challenge.statusTag}
          </Pill>
        )}
      </div>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]">
        <div
          className="h-full rounded-full bg-[color:var(--color-primary)]"
          style={{ width: `${challenge.progressPct}%` }}
        />
      </div>
      <div className="mt-2 flex items-center justify-between">
        <Text as="span" size="xs" weight="bold" tone="strong">
          {challenge.progressLabel}
        </Text>
        {challenge.participants && (
          <Text as="span" size="xs" tone="muted">
            {challenge.participants}
          </Text>
        )}
      </div>
    </Panel>
  );
}

// ─── Logros ───────────────────────────────────────────────────────────────

function AchievementsCard({ achievements }: { achievements: HomeAchievement[] }) {
  return (
    <Panel
      title="Logros recientes"
      action="Ver todos"
      actionHref={ROUTES.app.socialTraining.gamification()}
      widget="achievements"
    >
      <ul className="flex flex-col gap-3">
        {achievements.map((a) => (
          <li key={a.id} className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]">
              <Icon name={a.icon} size={15} />
            </span>
            <div className="min-w-0 flex-1">
              <Text as="div" size="sm" weight="semibold" tone="strong">
                {a.title}
              </Text>
              <Text as="div" size="xs" tone="muted" className="text-2xs">
                {a.detail}
              </Text>
            </div>
            <Text as="span" size="xs" tone="faint" family="mono" className="shrink-0 text-3xs">
              {a.timeAgo}
            </Text>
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
