'use client';

// figma-frame: R005.C001
// home-view.tsx — visual PURO del dashboard del deportista (Figma 11591:2023/2094).
// Construido con los componentes canónicos del design system (Card · Button · Pill ·
// Text · Alert · Icon) — nada de markup ad-hoc. NO importa api/ (guard B8). Colores
// SIEMPRE por token var(--*); el re-export de Figma no cambia colores (DESIGN.md §13-14).

import { Icon } from '@/components/ui/icon';
import { HOME_DICTIONARIES } from '@/lib/i18n/dictionaries/home';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';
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

export function HomeView({ dashboard, loading, onSikuApply }: HomeViewProps) {
  const dict = useDict(HOME_DICTIONARIES);

  if (loading || !dashboard) {
    return (
      <div className="w-full">
        <HomeSkeleton />
      </div>
    );
  }

  const { greeting, siku } = dashboard;

  return (
    <div
      className="flex w-full flex-col gap-5"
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
                    ? // Figma 11591:2347: pastilla activa = fondo lima claro (#f8ffd6 → token) + borde lima 1.5px.
                      'border-[1.5px] border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] font-semibold text-[color:var(--color-text-strong)]'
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
        className="flex-row flex-wrap items-center justify-between gap-4 border-[color:var(--color-card-border)] shadow-[var(--shadow-card)]"
      >
        <div className="flex items-center gap-3.5">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] font-display text-base font-extrabold text-[color:var(--color-surface)]">
            {dashboard.initials}
          </span>
          <div className="flex flex-col gap-0.5">
            <Text
              as="h1"
              size="3xl"
              weight="bold"
              tone="strong"
              family="display"
              className="leading-tight tracking-[-0.52px]"
            >
              {greeting.title}
            </Text>
            <Text size="base" className="text-[color:var(--color-label)]">
              {greeting.dateLabel}
            </Text>
          </div>
        </div>
        {/* Calorías gastadas hoy (Figma 11710:2844) */}
        {greeting.caloriesToday && (
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
              <Icon name="zap" size={16} />
            </span>
            <div className="flex flex-col leading-tight">
              <span className="flex items-baseline gap-1">
                <Text as="span" size="xl" weight="bold" tone="strong" family="display">
                  {greeting.caloriesToday.value}
                </Text>
                <Text
                  as="span"
                  size="sm"
                  weight="semibold"
                  className="text-[color:var(--color-label)]"
                >
                  {greeting.caloriesToday.unit}
                </Text>
              </span>
              <Text as="span" size="xs" className="text-[color:var(--color-label)]">
                {greeting.caloriesToday.label}
              </Text>
            </div>
          </div>
        )}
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
              weight="medium"
              family="body"
              className="uppercase tracking-[1px] text-[color:var(--color-label)]"
            >
              {greeting.streakLabel}
            </Text>
          </div>
        </div>
      </Card>

      {/* SIKU bar — barra neutra horizontal (Figma 11710:2880) */}
      {siku && (
        <div className="flex flex-wrap items-center gap-3 rounded-[var(--radius-lg)] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface-muted)] py-3 pl-3.5 pr-4">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)]">
            <Icon name="bot" size={16} />
          </span>
          <Text as="span" size="sm" weight="semibold" tone="strong">
            SIKU
          </Text>
          <span
            className="h-[3px] w-[3px] shrink-0 rounded-full bg-[color:var(--color-label)]"
            aria-hidden="true"
          />
          <div className="flex min-w-0 flex-1 flex-col">
            <Text size="base" className="text-[color:var(--color-text-muted)]">
              {siku.message}
            </Text>
            {siku.basis && (
              <Text size="xs" className="text-[color:var(--color-label)]">
                {dict.siku_basis_prefix} {siku.basis}
              </Text>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              eventId="home.siku.why"
              className="rounded-[var(--radius-pill)] border-[color:var(--color-border)] bg-[color:var(--color-surface)] normal-case tracking-normal"
            >
              {siku.ctaWhy}
            </Button>
            {siku.ctaApply && (
              <Button
                variant="secondary"
                size="sm"
                eventId="home.siku.apply"
                onClick={onSikuApply}
                className="rounded-[var(--radius-pill)] bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)] normal-case tracking-normal hover:opacity-90"
              >
                {siku.ctaApply}
              </Button>
            )}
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
          {dashboard.objectives.length > 0 && (
            <ObjectivesCard
              objectives={dashboard.objectives}
              note={dashboard.objectivesNote}
              globalPct={dashboard.objectivesGlobalPct}
            />
          )}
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
    <Card
      padding="lg"
      radius="xl"
      className={cn(
        'border-[color:var(--color-card-border)] shadow-[var(--shadow-card)]',
        className,
      )}
    >
      {(title || action) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && (
            <Text as="h2" size="lg" weight="semibold" tone="strong" family="display">
              {title}
            </Text>
          )}
          {action &&
            (actionHref ? (
              <Link
                href={actionHref}
                className="inline-flex items-center gap-0.5 text-xs font-semibold text-[color:var(--color-label)] transition hover:text-[color:var(--color-text-strong)]"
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
                className="gap-0.5 text-[color:var(--color-label)] no-underline hover:text-[color:var(--color-text-strong)]"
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
    <Card
      padding="md"
      radius="xl"
      className="gap-[7px] border-[color:var(--color-card-border)] px-5 py-[15px] shadow-[var(--shadow-card)]"
    >
      {/* Fila superior: icono (caja) + pill de variación (Figma 11710:2894) */}
      <div className="flex items-center justify-between gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-icon)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
          <Icon name={stat.icon ?? 'zap'} size={18} />
        </span>
        {stat.delta && (
          <Pill
            variant="solid"
            tone={down ? 'danger' : 'neutral'}
            className={cn(
              'gap-0.5 px-1.5 py-0.5',
              // Figma 11710:2898: pill gris (surface-muted) + texto onyx, también
              // para las variaciones positivas (no lima).
              down
                ? ''
                : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]',
            )}
          >
            <Icon name="trending" size={10} className={down ? 'rotate-180' : undefined} />
            {stat.delta}
          </Pill>
        )}
      </div>
      <Text
        as="span"
        size="xs"
        weight="medium"
        family="body"
        className="uppercase tracking-[0.8px] text-[color:var(--color-label)]"
      >
        {stat.label}
      </Text>
      <Text
        as="span"
        size="3xl"
        weight="bold"
        tone="strong"
        family="display"
        className="leading-none tracking-[-0.6px]"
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
        <Text as="span" size="xs" className="text-[color:var(--color-label)]">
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
      actionHref={ROUTES.app.season.calendar()}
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
        <Text
          as="span"
          size="xs"
          weight="medium"
          family="body"
          className="uppercase tracking-[0.5px] text-[color:var(--color-label)]"
        >
          {session.timeLabel}
        </Text>
      </div>

      <Text
        as="h3"
        size="xl"
        weight="semibold"
        tone="strong"
        family="display"
        className="tracking-[-0.21px]"
      >
        {session.title}
      </Text>
      <Text size="sm" className="mt-0.5 text-[color:var(--color-text-muted)]">
        {session.planLabel}
      </Text>

      <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
        {session.metrics.map((m) => (
          <div key={m.label} className="flex flex-col gap-0.5">
            <Text as="span" size="lg" weight="bold" tone="strong" family="display">
              {m.value}
            </Text>
            <Text
              as="span"
              size="xs"
              weight="medium"
              family="body"
              className="text-[color:var(--color-label)]"
            >
              {m.label}
            </Text>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-[var(--radius-xl)] bg-[color:var(--color-surface-muted)] p-4">
        <BarChart values={session.structure} className="h-16" />
        <Text size="xs" className="mt-2 text-[color:var(--color-label)]">
          {session.structureLabel}
        </Text>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <Link href={ROUTES.app.season.sessions()} className={cn(CTA_PRIMARY, 'h-10 px-5 text-sm')}>
          <Icon name="zap" size={15} />
          Iniciar sesión
        </Link>
        <Link
          href={ROUTES.app.season.calendar()}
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
  const t = useDict(HOME_DICTIONARIES);
  return (
    <Panel title="Carga de entrenamiento" action={load.rangeLabel} widget="training-load">
      <div className="mb-4 flex items-center gap-[18px]">
        <Text
          as="span"
          size="xs"
          weight="medium"
          family="body"
          className="inline-flex items-center gap-1.5 text-[color:var(--color-text-muted)]"
        >
          <span className="h-2 w-2 rounded-full bg-[color:var(--color-primary)]" /> {t.load_forma}
        </Text>
        <Text
          as="span"
          size="xs"
          weight="medium"
          family="body"
          className="inline-flex items-center gap-1.5 text-[color:var(--color-text-muted)]"
        >
          <span className="h-2 w-2 rounded-full bg-[color:var(--color-text-faint)]" />{' '}
          {t.load_fatiga}
        </Text>
      </div>
      <div className="rounded-[var(--radius-xl)] bg-[color:var(--color-surface-muted)] p-4">
        <DualLineChart ctl={load.ctl} atl={load.atl} />
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3 border-t border-[color:var(--color-card-border)] pt-4">
        <LoadStat value={load.forma} label={t.load_forma} />
        <LoadStat value={load.fatiga} label={t.load_fatiga} />
        <LoadStat value={load.estado} label={t.load_estado} tag={load.estadoTag} />
      </div>
    </Panel>
  );
}

function LoadStat({ value, label, tag }: { value: string; label: string; tag?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="flex items-center gap-1.5">
        <Text as="span" size="xl" weight="bold" tone="strong" family="display">
          {value}
        </Text>
        {tag && (
          <Pill
            variant="solid"
            tone="success"
            className="bg-[color:var(--color-primary-soft)] px-2 py-0.5 text-[color:var(--color-olive)]"
          >
            {tag}
          </Pill>
        )}
      </span>
      <Text
        as="span"
        size="xs"
        weight="medium"
        family="body"
        className="text-[color:var(--color-label)]"
      >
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
            className="rounded-[var(--radius-lg)] border border-[color:var(--color-card-border)] p-4"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-2xs font-bold text-[color:var(--color-text-strong)]">
                {post.initials}
              </span>
              <div className="flex flex-col leading-tight">
                <Text as="span" size="sm" weight="semibold" tone="strong">
                  {post.author}
                </Text>
                <Text as="span" size="xs" className="text-[color:var(--color-label)]">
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
                  <Text as="span" size="sm" weight="bold" tone="strong" family="display">
                    {m.value}
                  </Text>
                  <Text
                    as="span"
                    size="xs"
                    weight="medium"
                    family="body"
                    className="text-[color:var(--color-label)]"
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
      {/* Figma: chips horizontales (icono + nombre + punto de estado) + Añadir. */}
      <div className="flex flex-wrap items-center gap-2">
        {devices.map((d) => (
          <span
            key={d.id}
            title={d.detail}
            className="inline-flex items-center gap-2 rounded-[var(--radius-pill)] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] py-1.5 pl-2.5 pr-3"
          >
            <Icon name={d.icon} size={15} className="text-[color:var(--color-text-strong)]" />
            <Text as="span" size="xs" weight="semibold" tone="strong">
              {d.name}
            </Text>
            <span
              className={cn(
                'h-1.5 w-1.5 rounded-full',
                d.connected
                  ? 'bg-[color:var(--color-primary)]'
                  : 'bg-[color:var(--color-text-faint)]',
              )}
              aria-hidden="true"
            />
          </span>
        ))}
        <Link
          href={ROUTES.app.settings.integrations()}
          className="inline-flex items-center gap-1 rounded-[var(--radius-pill)] border border-dashed border-[color:var(--color-border)] py-1.5 pl-2.5 pr-3 text-xs font-semibold text-[color:var(--color-text-muted)] transition hover:text-[color:var(--color-text-strong)]"
        >
          <Icon name="plus" size={13} /> Añadir
        </Link>
      </div>
    </Panel>
  );
}

// ─── Esta semana ──────────────────────────────────────────────────────────

function WeekCard({ week }: { week: HomeWeek }) {
  const t = useDict(HOME_DICTIONARIES);
  return (
    <Panel
      title="Esta semana"
      action="Ver mes"
      actionHref={ROUTES.app.season.calendar()}
      widget="week"
    >
      <div className="flex justify-between gap-1">
        {week.days.map((d) => (
          <div key={d.num} className="flex flex-1 flex-col items-center gap-1">
            <span className="flex h-4 items-center justify-center" aria-hidden="true">
              {d.sportIcon && (
                <Icon
                  name={d.sportIcon}
                  size={14}
                  className="text-[color:var(--color-text-muted)]"
                />
              )}
            </span>
            <Text
              as="span"
              size="xs"
              weight="medium"
              family="body"
              className="uppercase text-[color:var(--color-label)]"
            >
              {d.label}
            </Text>
            <span
              className={cn(
                'flex h-8 w-8 items-center justify-center rounded-full font-display text-sm font-semibold transition',
                d.today
                  ? 'bg-[color:var(--color-primary)] font-extrabold text-[var(--color-on-primary)]'
                  : d.done
                    ? 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
                    : 'text-[color:var(--color-label)]',
              )}
            >
              {d.num}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-4 flex items-center gap-3 rounded-[var(--radius-xl)] bg-[color:var(--color-surface-muted)] p-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]">
          <Icon name="session" size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <Text
            as="div"
            size="xs"
            weight="medium"
            family="body"
            className="uppercase tracking-[1px] text-[color:var(--color-label)]"
          >
            {week.nextLabel}
          </Text>
          <Text as="div" size="sm" weight="semibold" tone="strong" family="display" truncate>
            {week.nextTitle}
          </Text>
        </div>
        <Icon name="chevron" size={16} className="text-[color:var(--color-label)]" />
      </div>

      <Text
        as="p"
        size="xs"
        weight="medium"
        family="body"
        className="mb-2 mt-4 uppercase tracking-[1px] text-[color:var(--color-label)]"
      >
        Volumen por día
      </Text>
      <BarChart values={week.volume} className="h-12" />

      <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[color:var(--color-card-border)] pt-3">
        <LoadStat value={week.sessions} label={t.week_sessions} />
        <LoadStat value={week.time} label={t.week_time} />
        <LoadStat value={week.load} label={t.week_load} />
      </div>
      <div className="mt-3 flex items-center gap-2 border-t border-[color:var(--color-card-border)] pt-3">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]">
          <div
            className="h-full rounded-full bg-[color:var(--color-primary)]"
            style={{ width: `${week.planPct}%` }}
          />
        </div>
        <Text as="span" size="xs" weight="semibold" className="text-[color:var(--color-label)]">
          {week.planPct}% del plan
        </Text>
      </div>
    </Panel>
  );
}

// ─── Mensajes ─────────────────────────────────────────────────────────────

function MessagesCard({ messages }: { messages: HomeMessage[] }) {
  const t = useDict(HOME_DICTIONARIES);
  return (
    <Panel title="Mensajes" action="Ver todos" actionHref={ROUTES.app.messages()} widget="messages">
      <div className="mb-3 flex items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {['Todos', 'Coach', 'Clubs', 'Sistema'].map((f, i) => (
          <Button
            key={f}
            variant="ghost"
            size="sm"
            eventId="home.tab.select"
            eventProps={{ tab: f.toLowerCase() }}
            aria-current={i === 0 ? 'page' : undefined}
            className={cn(
              'h-7 normal-case tracking-normal',
              i === 0
                ? 'bg-[color:var(--color-accent-soft)] font-semibold text-[color:var(--color-text-strong)]'
                : 'text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)]',
            )}
          >
            {f}
          </Button>
        ))}
      </div>
      <ul className="flex flex-col gap-2">
        {messages.map((m) => (
          <li
            key={m.id}
            className={cn(
              'flex items-start gap-3 rounded-[var(--radius-lg)] p-2.5 transition',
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
              {m.attachment && (
                <span className="mt-1 inline-flex items-center gap-1 rounded-[var(--radius-sm)] bg-[color:var(--color-surface-muted)] px-1.5 py-0.5 text-3xs font-medium text-[color:var(--color-text-muted)]">
                  <Icon name="report" size={10} />
                  {m.attachment}
                </span>
              )}
            </div>
            <Text as="span" size="xs" className="shrink-0 text-3xs text-[color:var(--color-label)]">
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
          aria-label={t.msg_send_aria}
          className="h-7 w-7 rounded-full bg-[color:var(--color-text-strong)] px-0 text-[color:var(--color-surface)]"
        >
          <Icon name="chevron" size={13} />
        </Button>
      </div>
    </Panel>
  );
}

// ─── Objetivos ──────────────────────────────────────────────────────────────

function ObjectivesCard({
  objectives,
  note,
  globalPct,
}: {
  objectives: HomeObjective[];
  note?: string;
  globalPct?: number;
}) {
  return (
    <Panel title="Objetivos de abril" action="Editar" widget="objectives">
      {(note || typeof globalPct === 'number') && (
        <div className="mb-4 flex items-center justify-between">
          {note && (
            <Text as="span" size="xs" weight="medium" className="text-[color:var(--color-label)]">
              {note}
            </Text>
          )}
          {typeof globalPct === 'number' && (
            <Text
              as="span"
              size="xs"
              weight="semibold"
              tone="strong"
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] bg-[color:var(--color-surface-muted)] py-1 pl-2 pr-2.5"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--color-primary)]" />
              {globalPct}% global
            </Text>
          )}
        </div>
      )}
      <ul className="flex flex-col gap-4">
        {objectives.map((o) => (
          <li key={o.id} className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between">
              <Text as="span" size="base" weight="semibold" tone="strong">
                {o.label}
              </Text>
              <Text as="span" size="base" weight="bold" tone="strong" family="display">
                {o.pct}%
              </Text>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]">
              <div
                className="h-full rounded-full bg-[color:var(--color-primary)]"
                style={{ width: `${o.pct}%` }}
              />
            </div>
            <Text as="span" size="xs" weight="medium" className="text-[color:var(--color-label)]">
              {o.caption}
            </Text>
          </li>
        ))}
      </ul>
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
      {/* Figma: fila compacta de badges (icono) + contador "+N". */}
      <div className="flex items-center gap-2.5">
        {achievements.map((a) => (
          <span
            key={a.id}
            title={`${a.title} · ${a.detail}`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]"
          >
            <Icon name={a.icon} size={18} />
          </span>
        ))}
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-xs font-bold text-[color:var(--color-text-muted)]">
          +5
        </span>
      </div>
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
