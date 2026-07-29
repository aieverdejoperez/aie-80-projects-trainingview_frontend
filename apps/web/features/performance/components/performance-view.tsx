'use client';

// figma-frame: /season/[seasonSlug]/performance
// performance-view.tsx — visual PURO de la pantalla performance (R016).
//
// 4 tabs: Rendimiento · Zonas y perfil · Objetivos · Logros.
// Doctrina: tokens DS, sport-icons via wrappers, SVG charts in-house.
//
// Recibe PerformanceViewProps (estado de UI + handlers) y emite eventos; NO importa
// store ni api/ (guard B8). Los sub-componentes (charts SVG, widgets) siguen leyendo
// los mocks locales `lib/data/performance-mocks` — esa es la fuente de datos vigente
// (capa de dominio del cliente, no api/). El contrato GET performance/summary se
// cablea en el container como capa API-ready; su swap a la UI es trabajo aparte
// (ver nota en performance-container.tsx).

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SportIcon } from '@/components/ui/sport-icon';
import {
  ADHERENCE_DATA,
  BEST_EFFORTS_BY_SPORT,
  INTENSITY_PROFILES,
  KPI_BAND_BY_SPORT,
  MOCK_ACHIEVEMENTS,
  MOCK_GOALS,
  PERFORMANCE_PERIODS,
  type PerformancePeriodId,
  SPORT_PROFILE_BY_SPORT,
  STREAK_BEST,
  STREAK_DAYS,
  type SportSlug,
  ZONE_DISTRIBUTION_BY_SPORT,
  ZONE_MATRIX_BY_SPORT,
  buildEvolutionSeries,
  buildPMC,
  buildWeeklySeries,
} from '@/lib/data/performance-mocks';
import { SPORTS_CATALOG } from '@/lib/onboarding/sports-catalog';
import { cn } from '@/lib/utils/cn';
import {
  Activity,
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronDown,
  Edit3,
  Flag,
  Flame,
  HeartPulse,
  Info,
  Medal,
  Minus,
  Plus,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import { PERFORMANCE_DICTIONARIES } from '@/lib/i18n/dictionaries/performance';
import { useDict } from '@/lib/i18n/provider';
import type { PerformanceApiSync, PerformanceViewProps } from './performance-view-props';

const TABS = [
  { id: 'performance', label: 'Rendimiento', icon: TrendingUp },
  { id: 'zones', label: 'Zonas y perfil', icon: HeartPulse },
  { id: 'goals', label: 'Objetivos', icon: Target },
  { id: 'achievements', label: 'Logros', icon: Trophy },
] as const;

type TabId = (typeof TABS)[number]['id'];

const SPORTS_WITH_DATA: SportSlug[] = [
  'running',
  'cycling',
  'swimming',
  'triathlon',
  'strength',
  'trail',
];

export function PerformanceView(props: PerformanceViewProps) {
  const {
    tab,
    sport,
    period,
    compare,
    apiSync,
    apiKpiCount,
    onTabChange,
    onSportChange,
    onPeriodChange,
    onCompareChange,
  } = props;

  return (
    <div
      className="tv-fade-up flex flex-col gap-4"
      data-page-id="PAGE-R016.C001-performance-overview"
      data-figma-frame="R016.C001"
    >
      <TabsBar tab={tab} onTabChange={onTabChange} />

      {tab === 'performance' && (
        <PerformanceTab
          sport={sport}
          onSportChange={onSportChange}
          period={period}
          onPeriodChange={onPeriodChange}
          compare={compare}
          onCompareChange={onCompareChange}
        />
      )}
      {tab === 'zones' && <ZonesTab sport={sport} onSportChange={onSportChange} />}
      {tab === 'goals' && <GoalsTab />}
      {tab === 'achievements' && <AchievementsTab />}

      <PerformanceApiSyncHint apiSync={apiSync} apiKpiCount={apiKpiCount} />
    </div>
  );
}

function PerformanceApiSyncHint({
  apiSync,
  apiKpiCount,
}: {
  apiSync: PerformanceApiSync;
  apiKpiCount: number;
}) {
  const label =
    apiSync === 'loading'
      ? 'Sincronizando con el contrato…'
      : apiSync === 'error'
        ? 'Contrato performance no disponible'
        : `Contrato performance OK · ${apiKpiCount} KPIs`;
  return (
    <div className="flex justify-center pt-1 pb-3">
      <span
        className="font-mono text-3xs uppercase tracking-widest text-[color:var(--color-text-faint)]"
        title="Estado del endpoint GET performance/summary (MSW en dev)"
      >
        {label}
      </span>
    </div>
  );
}

// ─── Header ────────────────────────────────────────────────────────────────

function PageHeader({
  sport,
  onSportChange,
  period,
  onPeriodChange,
  compare,
  onCompareChange,
}: {
  sport: SportSlug;
  onSportChange: (s: SportSlug) => void;
  period: PerformancePeriodId;
  onPeriodChange: (p: PerformancePeriodId) => void;
  compare: boolean;
  onCompareChange: (v: boolean) => void;
}) {
  return (
    <header
      data-component-id="CMP-R016-Header"
      className="flex flex-wrap items-center gap-3 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3 shadow-[var(--shadow-sm)]"
    >
      <div className="flex items-center gap-2">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]">
          <Sparkles className="h-4 w-4" />
        </span>
        <div className="flex flex-col">
          <span className="text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-muted)]">
            R016 · Performance
          </span>
          <span className="text-base font-semibold leading-tight text-[color:var(--color-text-strong)]">
            Tu rendimiento en un vistazo
          </span>
        </div>
      </div>

      <div className="ml-auto flex flex-wrap items-center gap-2">
        <SportPicker sport={sport} onChange={onSportChange} />
        <PeriodPicker period={period} onChange={onPeriodChange} />
        <button
          type="button"
          onClick={() => onCompareChange(!compare)}
          aria-pressed={compare}
          className={cn(
            'inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-medium transition-colors duration-150',
            compare
              ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
              : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] hover:border-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)]',
          )}
        >
          <Activity className="h-3.5 w-3.5" />
          Comparar período
        </button>
        <Button size="sm" variant="secondary">
          <ShieldCheck className="h-3.5 w-3.5" /> Exportar PDF
        </Button>
      </div>
    </header>
  );
}

function SportPicker({
  sport,
  onChange,
}: {
  sport: SportSlug;
  onChange: (s: SportSlug) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = SPORTS_CATALOG.find((s) => s.slug === sport);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="group/sport inline-flex h-9 items-center gap-2 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-xs font-medium text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)]"
      >
        {current ? <SportIcon sport={current.slug} /> : <Activity className="h-3.5 w-3.5" />}
        <span className="capitalize">{labelForSport(sport)}</span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 text-[color:var(--color-text-muted)] transition-transform duration-150',
            open && 'rotate-180',
          )}
        />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden />
          <ul
            role="listbox"
            className="absolute right-0 top-[calc(100%+4px)] z-50 flex w-[200px] flex-col gap-0.5 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1 shadow-[var(--shadow-lg)]"
          >
            {SPORTS_WITH_DATA.map((s) => {
              const entry = SPORTS_CATALOG.find((e) => e.slug === s);
              const isActive = s === sport;
              return (
                <li key={s}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(s);
                      setOpen(false);
                    }}
                    className={cn(
                      'flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-xs font-medium transition-colors',
                      isActive
                        ? 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
                        : 'text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-muted)]',
                    )}
                  >
                    {entry && <SportIcon sport={entry.slug} />}
                    <span className="capitalize">{labelForSport(s)}</span>
                    {isActive && (
                      <CheckCircle2 className="ml-auto h-3.5 w-3.5 text-[color:var(--color-text-strong)]" />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

function PeriodPicker({
  period,
  onChange,
}: {
  period: PerformancePeriodId;
  onChange: (p: PerformancePeriodId) => void;
}) {
  return (
    <div className="inline-flex h-9 items-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-0.5">
      {PERFORMANCE_PERIODS.map((p) => {
        const isActive = p.id === period;
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => onChange(p.id)}
            className={cn(
              'h-8 rounded-sm px-2.5 text-xs font-medium transition-colors',
              isActive
                ? 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
                : 'text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)]',
            )}
          >
            {p.label}
          </button>
        );
      })}
    </div>
  );
}

// ─── Tabs ───────────────────────────────────────────────────────────────────

function TabsBar({ tab, onTabChange }: { tab: TabId; onTabChange: (t: TabId) => void }) {
  const dict = useDict(PERFORMANCE_DICTIONARIES);
  return (
    <nav
      role="tablist"
      aria-label={dict.tabs_aria}
      className="flex items-end border-b border-[color:var(--color-border)]"
    >
      {TABS.map((t) => {
        const Icon = t.icon;
        const isActive = t.id === tab;
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={isActive}
            type="button"
            onClick={() => onTabChange(t.id)}
            className={cn(
              'group relative flex items-center gap-1.5 rounded-t-[var(--radius-md)] px-4 py-2.5 text-xs font-semibold uppercase tracking-wider outline-none transition-colors',
              isActive
                ? 'text-[color:var(--color-text-strong)]'
                : 'text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)]/40 hover:text-[color:var(--color-text)]',
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{t.label}</span>
            <span
              aria-hidden
              className={cn(
                'pointer-events-none absolute inset-x-3 -bottom-px h-[2px] rounded-full bg-[color:var(--color-primary)] transition-opacity duration-200',
                isActive ? 'opacity-100' : 'opacity-0',
              )}
            />
          </button>
        );
      })}
    </nav>
  );
}

function AlertBanner() {
  const dict = useDict(PERFORMANCE_DICTIONARIES);
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[color:var(--color-warning)]/30 bg-[color:var(--color-warning)]/8 p-3"
    >
      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[color:var(--color-warning)]/15 text-[color:var(--color-warning)]">
        <AlertTriangle className="h-3.5 w-3.5" />
      </span>
      <div className="flex flex-1 flex-col gap-0.5">
        <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
          ACWR ligeramente alto · 1.42
        </span>
        <span className="text-xs leading-snug text-[color:var(--color-text-muted)]">
          La carga de la última semana supera el promedio de las 4 anteriores. Considera reducir
          intensidad mañana o añadir un día de recuperación.
        </span>
      </div>
      <button
        type="button"
        aria-label={dict.dismiss_notice_aria}
        className="ml-auto inline-flex h-7 items-center rounded-md px-2 text-2xs text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-text)]"
      >
        Descartar
      </button>
    </div>
  );
}

// ─── Tab 1: Rendimiento ─────────────────────────────────────────────────────

function PerformanceTab({
  sport,
  onSportChange,
  period,
  onPeriodChange,
  compare,
  onCompareChange,
}: {
  sport: SportSlug;
  onSportChange: (s: SportSlug) => void;
  period: PerformancePeriodId;
  onPeriodChange: (p: PerformancePeriodId) => void;
  compare: boolean;
  onCompareChange: (v: boolean) => void;
}) {
  const weekly = useMemo(() => buildWeeklySeries(sport), [sport]);
  const pmc = useMemo(() => buildPMC(), []);
  const kpis = KPI_BAND_BY_SPORT[sport] ?? KPI_BAND_BY_SPORT.running!;
  const zones = ZONE_DISTRIBUTION_BY_SPORT[sport] ?? ZONE_DISTRIBUTION_BY_SPORT.running!;
  const efforts = BEST_EFFORTS_BY_SPORT[sport] ?? BEST_EFFORTS_BY_SPORT.running ?? [];

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        sport={sport}
        onSportChange={onSportChange}
        period={period}
        onPeriodChange={onPeriodChange}
        compare={compare}
        onCompareChange={onCompareChange}
      />

      <AlertBanner />

      <KPIBand kpis={kpis} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="Volumen semanal" subtitle="Distancia (km) · 12 semanas">
          <VolumeChart weekly={weekly} />
        </Card>
        <Card title="Carga · ACWR" subtitle="Load score semanal + ratio agudo:crónico">
          <LoadACWRChart weekly={weekly} />
        </Card>
        <Card title="Distribución por zonas" subtitle="% tiempo en zona · período actual">
          <ZoneDonut zones={zones} />
        </Card>
        <Card title="Adherencia y consistencia" subtitle="Plan vs. ejecución">
          <AdherenceWidget />
        </Card>
      </div>

      <Card
        title="Performance Management Chart"
        subtitle="CTL (fitness) · ATL (fatiga) · TSB (forma) · 90 días"
      >
        <PMCChart points={pmc} />
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card
            title="Evolución por distancia"
            subtitle="Mejor esfuerzo continuo en cada actividad"
          >
            <EvolutionChartCard sport={sport} />
          </Card>
        </div>
        <Card title="Récords personales" subtitle="Verificados desde actividad · manuales">
          <PRWidget efforts={efforts} />
        </Card>
      </div>
    </div>
  );
}

function KPIBand({
  kpis,
}: {
  kpis: {
    label: string;
    value: string;
    unit?: string;
    delta?: number;
    trend?: 'up' | 'down' | 'flat';
    hint?: string;
  }[];
}) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
      {kpis.map((kpi) => {
        const isUp = kpi.trend === 'up';
        const isDown = kpi.trend === 'down';
        const TrendIcon = isUp ? TrendingUp : isDown ? TrendingDown : Minus;
        return (
          <div
            key={kpi.label}
            className="group flex flex-col gap-1 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3 transition-shadow duration-150 hover:shadow-[var(--shadow-md)]"
          >
            <span className="text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-muted)]">
              {kpi.label}
            </span>
            <div className="flex items-baseline gap-1">
              <span className="font-[family-name:var(--font-display)] text-2xl font-bold leading-none text-[color:var(--color-text-strong)]">
                {kpi.value}
              </span>
              {kpi.unit && (
                <span className="text-xs font-medium text-[color:var(--color-text-muted)]">
                  {kpi.unit}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5 text-2xs">
              {kpi.delta !== undefined && (
                <span
                  className={cn(
                    'inline-flex items-center gap-0.5 font-semibold',
                    isUp && 'text-[color:var(--color-success)]',
                    isDown && 'text-[color:var(--color-danger)]',
                    !isUp && !isDown && 'text-[color:var(--color-text-muted)]',
                  )}
                >
                  <TrendIcon className="h-3 w-3" />
                  {kpi.delta > 0 ? '+' : ''}
                  {kpi.delta}%
                </span>
              )}
              {kpi.hint && <span className="text-[color:var(--color-text-faint)]">{kpi.hint}</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Card({
  title,
  subtitle,
  children,
  action,
}: {
  title: React.ReactNode;
  subtitle?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
      <header className="flex items-center justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <h3 className="text-sm font-semibold leading-tight text-[color:var(--color-text-strong)]">
            {title}
          </h3>
          {subtitle && (
            <span className="text-2xs text-[color:var(--color-text-muted)]">{subtitle}</span>
          )}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

// ─── Volume chart ───────────────────────────────────────────────────────────

function VolumeChart({ weekly }: { weekly: ReturnType<typeof buildWeeklySeries> }) {
  const dict = useDict(PERFORMANCE_DICTIONARIES);
  const max = Math.max(1, ...weekly.map((w) => w.distance_km));
  const W = 600;
  const H = 180;
  const padL = 32;
  const padR = 8;
  const padT = 12;
  const padB = 22;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const barW = innerW / weekly.length - 6;

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(max * t));

  return (
    <div className="overflow-hidden">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-[180px] w-full"
        role="img"
        aria-label={dict.weekly_volume_aria}
      >
        {ticks.map((tick, i) => {
          const y = padT + innerH - (tick / max) * innerH;
          return (
            <g key={i}>
              <line
                x1={padL}
                x2={W - padR}
                y1={y}
                y2={y}
                stroke="var(--color-border-soft)"
                strokeDasharray={i === 0 ? undefined : '2 3'}
              />
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                fontSize="9"
                fill="var(--color-text-muted)"
              >
                {tick}
              </text>
            </g>
          );
        })}
        {weekly.map((w, i) => {
          const h = (w.distance_km / max) * innerH;
          const x = padL + (innerW / weekly.length) * i + 3;
          const y = padT + innerH - h;
          return (
            <g key={w.weekStartISO}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={Math.max(2, h)}
                rx={3}
                fill="var(--color-primary)"
                opacity={0.85}
              >
                <title>{`${w.weekLabel}: ${w.distance_km} km · ${w.sessions} sesiones`}</title>
              </rect>
              {(i === 0 || i === weekly.length - 1 || i % 3 === 0) && (
                <text
                  x={x + barW / 2}
                  y={H - 6}
                  textAnchor="middle"
                  fontSize="9"
                  fill="var(--color-text-muted)"
                >
                  {w.weekLabel}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ─── Load + ACWR ────────────────────────────────────────────────────────────

function LoadACWRChart({ weekly }: { weekly: ReturnType<typeof buildWeeklySeries> }) {
  const lastAcwr = weekly[weekly.length - 1]?.acwr ?? 1;
  const acwrColor =
    lastAcwr >= 1.5
      ? 'var(--color-danger)'
      : lastAcwr >= 1.3
        ? 'var(--color-warning)'
        : 'var(--color-success)';
  const max = Math.max(1, ...weekly.map((w) => w.loadScore));
  const W = 360;
  const H = 160;
  const padL = 28;
  const padR = 4;
  const padT = 8;
  const padB = 20;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const barW = innerW / weekly.length - 4;

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_140px]">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-[160px] w-full">
        <line x1={padL} x2={W - padR} y1={H - padB} y2={H - padB} stroke="var(--color-border)" />
        {weekly.map((w, i) => {
          const h = (w.loadScore / max) * innerH;
          const x = padL + (innerW / weekly.length) * i + 2;
          const y = padT + innerH - h;
          return (
            <rect
              key={w.weekStartISO}
              x={x}
              y={y}
              width={barW}
              height={Math.max(2, h)}
              rx={2}
              fill="var(--color-accent)"
              opacity={i === weekly.length - 1 ? 1 : 0.55}
            >
              <title>{`${w.weekLabel}: load ${w.loadScore} · ACWR ${w.acwr}`}</title>
            </rect>
          );
        })}
        <text x={padL} y={padT + 8} fontSize="9" fill="var(--color-text-muted)">
          Load score (sRPE × min)
        </text>
      </svg>
      <ACWRGauge value={lastAcwr} color={acwrColor} />
    </div>
  );
}

function ACWRGauge({ value, color }: { value: number; color: string }) {
  const clamped = Math.min(2.5, Math.max(0.4, value));
  const pct = (clamped - 0.4) / 2.1;
  const angle = -90 + pct * 180;
  const cx = 70;
  const cy = 90;
  const r = 56;
  const rad = (angle * Math.PI) / 180;
  const px = cx + r * Math.cos(rad);
  const py = cy + r * Math.sin(rad);

  return (
    <div className="flex flex-col items-center justify-center gap-1 rounded-[var(--radius-md)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/40 p-2">
      <svg viewBox="0 0 140 110" className="h-[100px] w-[140px]">
        <path
          d="M 14 90 A 56 56 0 0 1 126 90"
          fill="none"
          stroke="var(--color-border)"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M 14 90 A 56 56 0 0 1 70 34"
          fill="none"
          stroke="var(--color-success)"
          strokeWidth="10"
          strokeLinecap="round"
          opacity="0.5"
        />
        <path
          d="M 70 34 A 56 56 0 0 1 100 44"
          fill="none"
          stroke="var(--color-warning)"
          strokeWidth="10"
          strokeLinecap="round"
          opacity="0.6"
        />
        <path
          d="M 100 44 A 56 56 0 0 1 126 90"
          fill="none"
          stroke="var(--color-danger)"
          strokeWidth="10"
          strokeLinecap="round"
          opacity="0.6"
        />
        <circle cx={px} cy={py} r="6" fill={color} stroke="var(--color-surface)" strokeWidth="2" />
      </svg>
      <span className="font-[family-name:var(--font-display)] text-xl font-bold leading-none text-[color:var(--color-text-strong)]">
        {value.toFixed(2)}
      </span>
      <span className="text-2xs uppercase tracking-widest text-[color:var(--color-text-muted)]">
        ACWR
      </span>
    </div>
  );
}

// ─── Zone distribution donut ────────────────────────────────────────────────

function ZoneDonut({
  zones,
}: { zones: { id: string; label: string; pct: number; colorVar: string }[] }) {
  const cx = 80;
  const cy = 80;
  const r = 60;
  const stroke = 22;
  let cumulative = 0;
  const arcs = zones.map((z) => {
    const startPct = cumulative;
    cumulative += z.pct;
    return { ...z, startPct, endPct: cumulative };
  });

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-[160px_1fr]">
      <div className="flex items-center justify-center">
        <svg viewBox="0 0 160 160" className="h-[160px] w-[160px]">
          {arcs.map((a) => (
            <path
              key={a.id}
              d={describeArc(cx, cy, r, (a.startPct / 100) * 360, (a.endPct / 100) * 360)}
              fill="none"
              stroke={a.colorVar}
              strokeWidth={stroke}
            />
          ))}
          <text x={cx} y={cy - 4} textAnchor="middle" fontSize="11" fill="var(--color-text-muted)">
            tiempo
          </text>
          <text
            x={cx}
            y={cy + 14}
            textAnchor="middle"
            fontSize="20"
            fontWeight="700"
            fill="var(--color-text-strong)"
          >
            100%
          </text>
        </svg>
      </div>
      <ul className="flex flex-col gap-1.5">
        {zones.map((z) => (
          <li key={z.id} className="flex items-center gap-2 text-xs">
            <span
              className="inline-block h-3 w-3 shrink-0 rounded-sm"
              style={{ backgroundColor: z.colorVar }}
              aria-hidden
            />
            <span className="flex-1 text-[color:var(--color-text)]">{z.label}</span>
            <span className="font-mono font-semibold tabular-nums text-[color:var(--color-text-strong)]">
              {z.pct}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function describeArc(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  // SVG arc path. startAngle/endAngle in degrees, 0 = top.
  const startRad = ((startAngle - 90) * Math.PI) / 180;
  const endRad = ((endAngle - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(startRad);
  const y1 = cy + r * Math.sin(startRad);
  const x2 = cx + r * Math.cos(endRad);
  const y2 = cy + r * Math.sin(endRad);
  const large = endAngle - startAngle <= 180 ? 0 : 1;
  return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`;
}

// ─── Adherence widget ───────────────────────────────────────────────────────

function AdherenceWidget() {
  const dict = useDict(PERFORMANCE_DICTIONARIES);
  const a = ADHERENCE_DATA;
  return (
    <div className="grid grid-cols-2 gap-3">
      <SemiGauge label={dict.adherence_label} pct={a.adherencePct} accent="var(--color-success)" />
      <SemiGauge label={dict.consistency_label} pct={a.consistencyPct} accent="var(--color-info)" />
      <ul className="col-span-2 grid grid-cols-3 gap-2 text-2xs">
        <Stat label={dict.planned_label} value={a.plannedSessions} />
        <Stat label={dict.completed_label} value={a.completedSessions} accent="success" />
        <Stat label={dict.missed_label} value={a.missedSessions} accent="danger" />
      </ul>
    </div>
  );
}

function SemiGauge({ label, pct, accent }: { label: string; pct: number; accent: string }) {
  const radius = 50;
  const circ = Math.PI * radius;
  const offset = circ * (1 - pct / 100);
  return (
    <div className="flex flex-col items-center gap-1 rounded-[var(--radius-md)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/40 p-2">
      <svg viewBox="0 0 120 70" className="h-[70px] w-[120px]">
        <path
          d="M 10 60 A 50 50 0 0 1 110 60"
          fill="none"
          stroke="var(--color-border)"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M 10 60 A 50 50 0 0 1 110 60"
          fill="none"
          stroke={accent}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="font-[family-name:var(--font-display)] text-lg font-bold leading-none text-[color:var(--color-text-strong)]">
        {pct}%
      </span>
      <span className="text-2xs uppercase tracking-widest text-[color:var(--color-text-muted)]">
        {label}
      </span>
    </div>
  );
}

function Stat({
  label,
  value,
  accent,
}: { label: string; value: number | string; accent?: 'success' | 'danger' }) {
  return (
    <li className="flex flex-col gap-0.5 rounded-sm border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-2">
      <span className="text-2xs uppercase tracking-wider text-[color:var(--color-text-muted)]">
        {label}
      </span>
      <span
        className={cn(
          'font-mono text-sm font-bold tabular-nums',
          accent === 'success' && 'text-[color:var(--color-success)]',
          accent === 'danger' && 'text-[color:var(--color-danger)]',
          !accent && 'text-[color:var(--color-text-strong)]',
        )}
      >
        {value}
      </span>
    </li>
  );
}

// ─── PMC Chart ──────────────────────────────────────────────────────────────

function PMCChart({ points }: { points: ReturnType<typeof buildPMC> }) {
  const W = 900;
  const H = 220;
  const padL = 36;
  const padR = 12;
  const padT = 12;
  const padB = 24;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const allValues = points.flatMap((p) => [p.ctl, p.atl, p.tsb]);
  const min = Math.min(...allValues, 0);
  const max = Math.max(...allValues, 0) + 5;
  const range = max - min;

  const x = (i: number) => padL + (i / (points.length - 1)) * innerW;
  const y = (v: number) => padT + innerH - ((v - min) / range) * innerH;

  const series: { key: 'ctl' | 'atl' | 'tsb'; color: string; label: string }[] = [
    { key: 'ctl', color: 'var(--color-primary)', label: 'CTL · Fitness' },
    { key: 'atl', color: 'var(--color-warning)', label: 'ATL · Fatiga' },
    { key: 'tsb', color: 'var(--color-success)', label: 'TSB · Forma' },
  ];

  const yTicks = 5;

  return (
    <div className="flex flex-col gap-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-[220px] w-full">
        {Array.from({ length: yTicks + 1 }).map((_, i) => {
          const v = min + (range * i) / yTicks;
          const yy = y(v);
          return (
            <g key={i}>
              <line
                x1={padL}
                x2={W - padR}
                y1={yy}
                y2={yy}
                stroke="var(--color-border-soft)"
                strokeDasharray={v === 0 ? undefined : '2 4'}
              />
              <text
                x={padL - 6}
                y={yy + 3}
                fontSize="9"
                textAnchor="end"
                fill="var(--color-text-muted)"
              >
                {v.toFixed(0)}
              </text>
            </g>
          );
        })}
        {series.map((s) => {
          const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(p[s.key])}`).join(' ');
          return (
            <g key={s.key}>
              <path d={d} fill="none" stroke={s.color} strokeWidth={2} />
              <circle
                cx={x(points.length - 1)}
                cy={y(points[points.length - 1]![s.key])}
                r={3.5}
                fill={s.color}
              />
            </g>
          );
        })}
        {[0, Math.floor(points.length / 2), points.length - 1].map((i) => (
          <text
            key={i}
            x={x(i)}
            y={H - 6}
            fontSize="9"
            textAnchor="middle"
            fill="var(--color-text-muted)"
          >
            {points[i]!.date.slice(5)}
          </text>
        ))}
      </svg>
      <div className="flex flex-wrap gap-3 text-2xs">
        {series.map((s) => {
          const last = points[points.length - 1]!;
          const value = last[s.key];
          return (
            <div key={s.key} className="flex items-center gap-1.5">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: s.color }}
                aria-hidden
              />
              <span className="text-[color:var(--color-text-muted)]">{s.label}</span>
              <span className="font-mono font-semibold tabular-nums text-[color:var(--color-text-strong)]">
                {value.toFixed(1)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Evolution chart ────────────────────────────────────────────────────────

function EvolutionChartCard({ sport }: { sport: SportSlug }) {
  const efforts = BEST_EFFORTS_BY_SPORT[sport] ?? BEST_EFFORTS_BY_SPORT.running ?? [];
  const [selected, setSelected] = useState<string>(efforts[0]?.distance ?? '5K');
  const points = useMemo(() => buildEvolutionSeries(selected), [selected]);

  if (efforts.length === 0) {
    return (
      <div className="flex h-[200px] items-center justify-center text-xs text-[color:var(--color-text-muted)]">
        Sin datos de evolución para este deporte.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5">
        {efforts.map((e) => {
          const isActive = e.distance === selected;
          return (
            <button
              key={e.id}
              type="button"
              onClick={() => setSelected(e.distance)}
              className={cn(
                'rounded-sm px-2.5 py-1 text-xs font-medium transition-colors',
                isActive
                  ? 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
                  : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-text)]',
              )}
            >
              {e.distance}
            </button>
          );
        })}
      </div>
      <EvolutionLineChart points={points} />
    </div>
  );
}

function EvolutionLineChart({
  points,
}: { points: { date: string; value: number; isPR?: boolean }[] }) {
  const W = 600;
  const H = 200;
  const padL = 36;
  const padR = 12;
  const padT = 12;
  const padB = 22;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const min = Math.min(...points.map((p) => p.value)) - 1;
  const max = Math.max(...points.map((p) => p.value)) + 1;
  const range = max - min;
  const x = (i: number) => padL + (i / (points.length - 1)) * innerW;
  // Eje Y invertido (menor = mejor pace)
  const y = (v: number) => padT + ((v - min) / range) * innerH;

  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(p.value)}`).join(' ');
  const area = `${path} L ${x(points.length - 1)} ${H - padB} L ${x(0)} ${H - padB} Z`;

  // Línea de tendencia (regresión lineal)
  const n = points.length;
  const sumX = points.reduce((acc, _, i) => acc + i, 0);
  const sumY = points.reduce((acc, p) => acc + p.value, 0);
  const sumXY = points.reduce((acc, p, i) => acc + i * p.value, 0);
  const sumXX = points.reduce((acc, _, i) => acc + i * i, 0);
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  const trendStart = intercept;
  const trendEnd = intercept + slope * (n - 1);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-[200px] w-full">
      <defs>
        <linearGradient id="evo-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="var(--color-primary)" stopOpacity="0.18" />
          <stop offset="100%" stopColor="var(--color-primary)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#evo-grad)" />
      <line
        x1={padL}
        x2={W - padR}
        y1={y(trendStart)}
        y2={y(trendEnd)}
        stroke="var(--color-text-faint)"
        strokeWidth={1}
        strokeDasharray="4 3"
      />
      <path d={path} fill="none" stroke="var(--color-primary)" strokeWidth={2} />
      {points.map((p, i) =>
        p.isPR ? (
          <g key={i}>
            <circle
              cx={x(i)}
              cy={y(p.value)}
              r={5}
              fill="var(--color-warning)"
              stroke="var(--color-surface)"
              strokeWidth={2}
            />
            <text
              x={x(i)}
              y={y(p.value) - 8}
              fontSize="9"
              textAnchor="middle"
              fill="var(--color-warning)"
              fontWeight="700"
            >
              PR
            </text>
          </g>
        ) : null,
      )}
      {[0, Math.floor(points.length / 2), points.length - 1].map((i) => (
        <text
          key={i}
          x={x(i)}
          y={H - 6}
          fontSize="9"
          textAnchor="middle"
          fill="var(--color-text-muted)"
        >
          {points[i]!.date.slice(2)}
        </text>
      ))}
      {[min, (min + max) / 2, max].map((v, i) => (
        <text
          key={i}
          x={padL - 4}
          y={y(v) + 3}
          fontSize="9"
          textAnchor="end"
          fill="var(--color-text-muted)"
        >
          {v.toFixed(1)}
        </text>
      ))}
    </svg>
  );
}

// ─── PR widget ──────────────────────────────────────────────────────────────

function PRWidget({
  efforts,
}: {
  efforts: {
    id: string;
    distance: string;
    bestTime: string;
    bestPace?: string;
    date: string;
    source: 'activity' | 'manual';
    delta?: number;
  }[];
}) {
  const dict = useDict(PERFORMANCE_DICTIONARIES);
  if (efforts.length === 0) {
    return (
      <div className="flex h-[180px] items-center justify-center text-xs text-[color:var(--color-text-muted)]">
        Aún sin récords. Completa una actividad y aparecerán aquí.
      </div>
    );
  }
  return (
    <ul className="flex flex-col gap-1.5">
      {efforts.map((e) => (
        <li
          key={e.id}
          className="group flex items-center gap-2 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-2 transition-colors hover:bg-[color:var(--color-surface-muted)]/60"
        >
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]">
            <Award className="h-3.5 w-3.5" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
                {e.distance}
              </span>
              {e.source === 'activity' ? (
                <ShieldCheck
                  className="h-3 w-3 text-[color:var(--color-success)]"
                  aria-label={dict.verified_aria}
                />
              ) : (
                <Edit3
                  className="h-3 w-3 text-[color:var(--color-text-faint)]"
                  aria-label={dict.manual_aria}
                />
              )}
            </div>
            <span className="text-2xs text-[color:var(--color-text-muted)]">
              {e.date}
              {e.bestPace && ` · ${e.bestPace}`}
            </span>
          </div>
          <span className="font-mono text-base font-bold tabular-nums text-[color:var(--color-text-strong)]">
            {e.bestTime}
          </span>
          {typeof e.delta === 'number' && e.delta !== 0 && (
            <span
              className={cn(
                'inline-flex h-5 items-center rounded-sm px-1.5 font-mono text-2xs font-semibold tabular-nums',
                e.delta < 0
                  ? 'bg-[color:var(--color-success)]/12 text-[color:var(--color-success)]'
                  : 'bg-[color:var(--color-danger)]/12 text-[color:var(--color-danger)]',
              )}
            >
              {e.delta > 0 ? '+' : ''}
              {e.delta}s
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

// ─── Tab 2: Zones & profile ─────────────────────────────────────────────────

function IntensityProfileHeader({
  profileId,
  onProfileChange,
  currentSport,
  onSportChange,
  children,
}: {
  profileId: string;
  onProfileChange: (id: string) => void;
  currentSport: SportSlug;
  onSportChange: (s: SportSlug) => void;
  children?: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const active = INTENSITY_PROFILES.find((p) => p.id === profileId) ?? INTENSITY_PROFILES[0]!;

  return (
    <section
      data-component-id="CMP-R016-IntensityProfileHeader"
      className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 p-4 shadow-[var(--shadow-sm)]"
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]">
          <HeartPulse className="h-4 w-4" />
        </span>

        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-muted)]">
            Perfil de intensidad activo
          </span>
          <div className="flex items-center gap-2">
            <ProfileDropdown
              profileId={profileId}
              onProfileChange={(id) => {
                onProfileChange(id);
                setOpen(false);
              }}
              open={open}
              setOpen={setOpen}
            />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Button size="sm" variant="primary">
            <Plus className="h-3.5 w-3.5" /> Nuevo perfil
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-2 border-t border-[color:var(--color-border-soft)] pt-3">
        <span className="text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-muted)]">
          Deporte
        </span>
        <ul className="flex flex-wrap gap-1.5">
          {active.sportsConfigured.map((s) => {
            const isActive = s === currentSport;
            const entry = SPORTS_CATALOG.find((e) => e.slug === s);
            return (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => onSportChange(s)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                    isActive
                      ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
                      : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] hover:border-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)]',
                  )}
                >
                  {entry && <SportIcon sport={entry.slug} />}
                  <span className="capitalize">{labelForSport(s)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {children && (
        <div className="flex flex-col gap-4 border-t border-[color:var(--color-border-soft)] pt-4">
          {children}
        </div>
      )}
    </section>
  );
}

function ProfileDropdown({
  profileId,
  onProfileChange,
  open,
  setOpen,
}: {
  profileId: string;
  onProfileChange: (id: string) => void;
  open: boolean;
  setOpen: (v: boolean) => void;
}) {
  const dict = useDict(PERFORMANCE_DICTIONARIES);
  const active = INTENSITY_PROFILES.find((p) => p.id === profileId) ?? INTENSITY_PROFILES[0]!;
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="group/profile inline-flex h-9 min-w-[220px] items-center justify-between gap-2 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-sm font-semibold text-[color:var(--color-text-strong)] outline-none transition-colors hover:border-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)] data-[state=open]:border-[color:var(--color-primary)]"
        data-state={open ? 'open' : 'closed'}
      >
        <span className="truncate">{active.name}</span>
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 shrink-0 text-[color:var(--color-text-muted)] transition-transform duration-150',
            open && 'rotate-180',
          )}
        />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden />
          <ul
            role="listbox"
            aria-label={dict.intensity_profiles_aria}
            className="absolute left-0 top-[calc(100%+4px)] z-50 flex w-[320px] flex-col gap-0.5 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1 shadow-[var(--shadow-lg)]"
          >
            <li
              role="presentation"
              className="px-2.5 pt-1.5 pb-1 text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-muted)]"
            >
              Perfiles de intensidad
            </li>
            {INTENSITY_PROFILES.map((p) => {
              const isActive = p.id === profileId;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => onProfileChange(p.id)}
                    className={cn(
                      'flex w-full flex-col gap-0.5 rounded-sm px-2.5 py-2 text-left transition-colors',
                      isActive
                        ? 'bg-[color:var(--color-primary-soft)]'
                        : 'hover:bg-[color:var(--color-surface-muted)]',
                    )}
                  >
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2
                        className={cn(
                          'h-3.5 w-3.5 shrink-0',
                          isActive ? 'text-[color:var(--color-text-strong)]' : 'text-transparent',
                        )}
                      />
                      <span
                        className={cn(
                          'flex-1 text-xs font-semibold',
                          isActive
                            ? 'text-[color:var(--color-text-strong)]'
                            : 'text-[color:var(--color-text-strong)]',
                        )}
                      >
                        {p.name}
                      </span>
                      {p.isDefault && (
                        <Badge variant="secondary">{dict.profile_default_badge}</Badge>
                      )}
                    </div>
                    {p.description && (
                      <span className="ml-5 text-2xs text-[color:var(--color-text-muted)]">
                        {p.description}
                      </span>
                    )}
                    <span className="ml-5 text-2xs font-mono tabular-nums text-[color:var(--color-text-faint)]">
                      {p.sportsConfigured.length} deporte
                      {p.sportsConfigured.length !== 1 ? 's' : ''} · editado {p.updatedAt}
                    </span>
                  </button>
                </li>
              );
            })}
            <li className="mt-1 border-t border-[color:var(--color-border-soft)] pt-1">
              <button
                type="button"
                className="flex w-full items-center gap-1.5 rounded-sm px-2.5 py-2 text-left text-xs font-semibold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-primary-soft)]"
              >
                <Plus className="h-3.5 w-3.5" />
                Nuevo perfil de intensidad
              </button>
            </li>
          </ul>
        </>
      )}
    </div>
  );
}

function ZonesTab({
  sport,
  onSportChange,
}: { sport: SportSlug; onSportChange: (s: SportSlug) => void }) {
  const dict = useDict(PERFORMANCE_DICTIONARIES);
  const profile = SPORT_PROFILE_BY_SPORT[sport] ?? [];
  const zoneMatrix = ZONE_MATRIX_BY_SPORT[sport];
  const [profileId, setProfileId] = useState<string>(
    INTENSITY_PROFILES.find((p) => p.isDefault)?.id ?? INTENSITY_PROFILES[0]!.id,
  );
  const activeProfile =
    INTENSITY_PROFILES.find((p) => p.id === profileId) ?? INTENSITY_PROFILES[0]!;
  const profileSports = activeProfile.sportsConfigured;
  // Si el deporte actual no está configurado en este perfil, salta al primero del perfil.
  const effectiveSport = profileSports.includes(sport) ? sport : (profileSports[0] ?? sport);

  return (
    <IntensityProfileHeader
      profileId={profileId}
      onProfileChange={(id) => {
        setProfileId(id);
        // si el deporte activo no está en el nuevo perfil, sincroniza
        const target = INTENSITY_PROFILES.find((p) => p.id === id);
        if (target && !target.sportsConfigured.includes(sport)) {
          const fallback = target.sportsConfigured[0];
          if (fallback) onSportChange(fallback);
        }
      }}
      currentSport={effectiveSport}
      onSportChange={onSportChange}
    >
      {!zoneMatrix ? (
        <Card title="Zonas de intensidad" subtitle="Sin zonas para este deporte">
          <EmptyHint message="Este deporte usa RPE / RIR como referencia (no zonas aerobicas)." />
        </Card>
      ) : (
        <Card
          title={
            <span className="flex items-center gap-2">
              <span>{dict.intensity_zones_title}</span>
              <span className="text-[color:var(--color-text-faint)]">—</span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/60 px-2 py-0.5 text-xs font-medium text-[color:var(--color-text)]">
                {(() => {
                  const entry = SPORTS_CATALOG.find((e) => e.slug === sport);
                  return entry ? <SportIcon sport={entry.slug} /> : null;
                })()}
                <span className="capitalize">{labelForSport(sport)}</span>
              </span>
            </span>
          }
          action={
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label={dict.reset_template_aria}
                title={dict.reset_template_aria}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <Button size="sm" variant="secondary">
                <Edit3 className="h-3.5 w-3.5" /> Editar
              </Button>
            </div>
          }
        >
          <ZoneMatrixTable matrix={zoneMatrix} />
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.4fr]">
        <Card
          title="Perfil del deporte"
          subtitle={`Valores de referencia · ${labelForSport(sport)}`}
          action={
            <Button size="sm" variant="ghost">
              <Edit3 className="h-3.5 w-3.5" /> Editar todo
            </Button>
          }
        >
          {profile.length === 0 ? (
            <EmptyHint message="Este deporte no requiere perfil aerobico (RPE/RIR como referencia)." />
          ) : (
            <ul className="grid grid-cols-2 gap-2 md:grid-cols-3">
              {profile.map((f) => (
                <li
                  key={f.key}
                  className="flex flex-col gap-0.5 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/40 p-2"
                >
                  <span className="text-2xs uppercase tracking-widest text-[color:var(--color-text-muted)]">
                    {f.label}
                  </span>
                  <div className="flex items-baseline gap-1">
                    <span className="font-mono text-md font-bold tabular-nums text-[color:var(--color-text-strong)]">
                      {f.value}
                    </span>
                    {f.unit && (
                      <span className="text-2xs text-[color:var(--color-text-muted)]">
                        {f.unit}
                      </span>
                    )}
                  </div>
                  {f.hint && (
                    <span className="text-2xs text-[color:var(--color-text-faint)]">{f.hint}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Tests recientes" subtitle="Cooper · FTP · CSS · 1RM">
          <ul className="flex flex-col gap-1.5">
            <TestRow icon={Zap} title="FTP test 20’" date="2026-04-04" value="282 W" delta="+4 W" />
            <TestRow
              icon={Activity}
              title="Cooper 12’"
              date="2026-03-21"
              value="3 240 m"
              delta="+120 m"
            />
            <TestRow
              icon={Activity}
              title="Test CSS 400+200"
              date="2026-03-28"
              value="1:32 /100m"
              delta="-2 s"
            />
            <TestRow
              icon={Activity}
              title="Squat 1RM"
              date="2026-02-08"
              value="142 kg"
              delta="+6 kg"
            />
          </ul>
          <button
            type="button"
            className="mt-2 inline-flex items-center gap-1.5 self-start rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)]"
          >
            <Plus className="h-3.5 w-3.5" /> Registrar test
          </button>
        </Card>
      </div>
    </IntensityProfileHeader>
  );
}

function ZoneMatrixTable({
  matrix,
}: {
  matrix: {
    sport: string;
    metrics: { key: string; label: string; unit?: string; anchor?: string }[];
    rows: {
      id: string;
      shortLabel: string;
      label: string;
      colorVar: string;
      description?: string;
      values: Record<string, string>;
    }[];
  };
}) {
  // Estado local con la copia editable de la matriz. Reset cuando el deporte
  // cambia (la prop `matrix` cambia de identidad cada render porque viene de
  // un objeto literal aguas arriba, así que dependemos de `sport` que sí es
  // un primitivo estable).
  const dict = useDict(PERFORMANCE_DICTIONARIES);
  const [editable, setEditable] = useState(() =>
    matrix.rows.map((r) => ({ ...r, values: { ...r.values } })),
  );

  useEffect(() => {
    setEditable(matrix.rows.map((r) => ({ ...r, values: { ...r.values } })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matrix.sport]);

  const updateValue = (rowId: string, metricKey: string, next: string) => {
    setEditable((prev) =>
      prev.map((row) =>
        row.id === rowId ? { ...row, values: { ...row.values, [metricKey]: next } } : row,
      ),
    );
  };

  const metricWidth = 'minmax(96px, 1fr)';
  const gridTemplate = `28px minmax(160px, 220px) ${matrix.metrics
    .map(() => metricWidth)
    .join(' ')} auto`;

  return (
    <div className="flex flex-col gap-1.5">
      <div
        className="grid items-end gap-0 border border-transparent px-2 pb-1 text-2xs font-semibold uppercase tracking-wider text-[color:var(--color-text-muted)]"
        style={{ gridTemplateColumns: gridTemplate }}
      >
        <span aria-hidden />
        <span>{dict.zone_column}</span>
        {matrix.metrics.map((m) => (
          <span
            key={m.key}
            className="flex flex-col items-center gap-0.5 border-l border-[color:var(--color-border-soft)] px-1.5 text-center"
            title={m.anchor}
          >
            <span className="text-2xs text-[color:var(--color-text)]">{m.label}</span>
            {m.unit && (
              <span className="font-mono text-3xs normal-case tracking-normal text-[color:var(--color-text-faint)]">
                {m.unit}
              </span>
            )}
          </span>
        ))}
        <span aria-hidden className="inline-block h-0 w-7" />
      </div>
      <ul className="flex flex-col gap-1">
        {editable.map((row) => (
          <li
            key={row.id}
            className="grid items-center gap-0 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] py-1.5 pl-2 pr-2"
            style={{ gridTemplateColumns: gridTemplate }}
          >
            <span
              className="inline-flex h-6 w-6 items-center justify-center rounded-sm text-2xs font-bold text-white"
              style={{ backgroundColor: row.colorVar }}
            >
              {row.shortLabel}
            </span>
            <div className="flex flex-col pr-2">
              <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
                {row.label}
              </span>
              {row.description && (
                <span className="text-2xs text-[color:var(--color-text-muted)]">
                  {row.description}
                </span>
              )}
            </div>
            {matrix.metrics.map((m) => (
              <div key={m.key} className="border-l border-[color:var(--color-border-soft)] px-1.5">
                <EditableCell
                  value={row.values[m.key] ?? '—'}
                  ariaLabel={`${row.label} · ${m.label}${m.unit ? ` (${m.unit})` : ''}`}
                  onCommit={(next) => updateValue(row.id, m.key, next)}
                />
              </div>
            ))}
            <button
              type="button"
              aria-label={`Editar ${row.label}`}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)]"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function parseRangeValue(raw: string): {
  min: string;
  max: string;
  sep: ' → ' | '-';
} {
  const v = (raw ?? '').trim();
  if (!v || v === '—') return { min: '', max: '', sep: ' → ' };
  const gt = v.match(/^>\s*(.+)$/);
  if (gt?.[1]) return { min: gt[1].trim(), max: '', sep: ' → ' };
  const lt = v.match(/^<\s*(.+)$/);
  if (lt?.[1]) return { min: '', max: lt[1].trim(), sep: ' → ' };
  if (v.includes('→')) {
    const [a, b] = v.split('→');
    return { min: (a ?? '').trim(), max: (b ?? '').trim(), sep: ' → ' };
  }
  const dashRange = v.match(/^([0-9]+(?:[.,][0-9]+)?)\s*-\s*([0-9]+(?:[.,][0-9]+)?)$/);
  if (dashRange?.[1] && dashRange[2]) {
    return { min: dashRange[1], max: dashRange[2], sep: '-' };
  }
  const tokens = v.split(/\s+/);
  if (tokens.length === 2 && tokens[0] && tokens[1]) {
    return { min: tokens[0], max: tokens[1], sep: ' → ' };
  }
  return { min: v, max: '', sep: ' → ' };
}

function composeRangeValue(min: string, max: string, sep: ' → ' | '-'): string {
  const m = (min ?? '').trim();
  const M = (max ?? '').trim();
  if (!m && !M) return '—';
  if (!m) return `< ${M}`;
  if (!M) return `> ${m}`;
  return `${m}${sep}${M}`;
}

function EditableCell({
  value,
  ariaLabel,
  onCommit,
}: {
  value: string;
  ariaLabel: string;
  onCommit: (next: string) => void;
}) {
  const parsed = parseRangeValue(value);

  const commitMin = (nextMin: string) => {
    const composed = composeRangeValue(nextMin, parsed.max, parsed.sep);
    if (composed !== value) onCommit(composed);
  };
  const commitMax = (nextMax: string) => {
    const composed = composeRangeValue(parsed.min, nextMax, parsed.sep);
    if (composed !== value) onCommit(composed);
  };

  return (
    <div className="flex min-w-0 items-center justify-center gap-0">
      <EditablePart value={parsed.min} ariaLabel={`${ariaLabel} · mínimo`} onCommit={commitMin} />
      <span aria-hidden className="select-none text-2xs text-[color:var(--color-text-faint)]">
        {parsed.sep === '-' ? '–' : '→'}
      </span>
      <EditablePart value={parsed.max} ariaLabel={`${ariaLabel} · máximo`} onCommit={commitMax} />
    </div>
  );
}

function EditablePart({
  value,
  ariaLabel,
  onCommit,
}: {
  value: string;
  ariaLabel: string;
  onCommit: (next: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!editing) setDraft(value);
  }, [value, editing]);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const commit = () => {
    const next = draft.trim();
    setEditing(false);
    if (next === value) return;
    onCommit(next);
  };

  const cancel = () => {
    setDraft(value);
    setEditing(false);
  };

  if (editing) {
    return (
      <input
        ref={inputRef}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commit();
          } else if (e.key === 'Escape') {
            e.preventDefault();
            cancel();
          }
        }}
        aria-label={`Editar ${ariaLabel}`}
        className="h-7 w-full min-w-0 flex-1 rounded-sm border border-[color:var(--color-primary)] bg-[color:var(--color-surface)] px-1.5 text-center font-mono text-xs tabular-nums text-[color:var(--color-text-strong)] outline-none ring-2 ring-[color:var(--color-primary-soft)]"
      />
    );
  }

  const display = value.trim() === '' ? '—' : value;
  const isEmpty = value.trim() === '';

  return (
    <button
      type="button"
      onClick={() => setEditing(true)}
      aria-label={`Editar ${ariaLabel}: valor actual ${isEmpty ? 'vacío' : value}`}
      title="Click para editar"
      className={`group/cell flex h-7 min-w-[2.25rem] items-center justify-center rounded-sm border border-transparent px-1 text-center font-mono text-xs tabular-nums transition-colors hover:border-[color:var(--color-border)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] focus-visible:border-[color:var(--color-primary)] focus-visible:bg-[color:var(--color-primary-soft)] focus-visible:text-[color:var(--color-text-strong)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary-soft)] ${
        isEmpty ? 'text-[color:var(--color-text-faint)]' : 'text-[color:var(--color-text-muted)]'
      }`}
    >
      <span className="truncate">{display}</span>
    </button>
  );
}

function TestRow({
  icon: Icon,
  title,
  date,
  value,
  delta,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  date: string;
  value: string;
  delta: string;
}) {
  return (
    <li className="flex items-center gap-2 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-2">
      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">{title}</span>
        <span className="text-2xs text-[color:var(--color-text-muted)]">{date}</span>
      </div>
      <span className="font-mono text-sm font-bold tabular-nums text-[color:var(--color-text-strong)]">
        {value}
      </span>
      <span className="rounded-sm bg-[color:var(--color-success)]/12 px-1.5 py-0.5 font-mono text-2xs font-semibold text-[color:var(--color-success)]">
        {delta}
      </span>
    </li>
  );
}

function EmptyHint({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-2 rounded-md border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 p-4 text-xs text-[color:var(--color-text-muted)]">
      <Info className="h-3.5 w-3.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}

// ─── Tab 3: Goals ───────────────────────────────────────────────────────────

function GoalsTab() {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-[color:var(--color-text-strong)]">
            Objetivos activos
          </span>
          <Badge variant="secondary">
            {MOCK_GOALS.filter((g) => g.status === 'active').length} activos
          </Badge>
        </div>
        <Button size="sm" variant="primary">
          <Plus className="h-3.5 w-3.5" /> Crear objetivo
        </Button>
      </div>

      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {MOCK_GOALS.map((g) => (
          <GoalCard key={g.id} goal={g} />
        ))}
      </ul>

      <Card title="Retos disponibles" subtitle="Suscríbete a retos públicos de la plataforma">
        <ul className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
          <ChallengeCard title="Mayo de 100K running" sport="running" period="Mayo 2026" />
          <ChallengeCard title="200 km bici en 7 días" sport="cycling" period="Cualquier semana" />
          <ChallengeCard title="Streak natación 30d" sport="swimming" period="30 días seguidos" />
        </ul>
      </Card>
    </div>
  );
}

function GoalCard({ goal }: { goal: (typeof MOCK_GOALS)[number] }) {
  const entry = SPORTS_CATALOG.find((e) => e.slug === goal.sport);
  return (
    <li className="group flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)] transition-shadow duration-150 hover:shadow-[var(--shadow-md)]">
      <div className="flex items-start gap-2">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]">
          <Flag className="h-4 w-4" />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-1.5">
            <span className="text-base font-semibold leading-tight text-[color:var(--color-text-strong)]">
              {goal.title}
            </span>
            {entry && <SportIcon sport={entry.slug} />}
          </div>
          <span className="text-2xs text-[color:var(--color-text-muted)]">{goal.description}</span>
        </div>
        <Badge variant={goal.source === 'platform' ? 'outline' : 'secondary'}>
          {goal.source === 'platform' ? 'Reto' : goal.source === 'coach' ? 'Coach' : 'Personal'}
        </Badge>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-end justify-between gap-2">
          <span className="font-mono text-lg font-bold tabular-nums text-[color:var(--color-text-strong)]">
            {goal.currentValue}
          </span>
          <span className="text-xs text-[color:var(--color-text-muted)]">
            de <strong className="text-[color:var(--color-text)]">{goal.targetValue}</strong> ·{' '}
            {goal.deadline}
          </span>
        </div>
        <div className="relative h-2 overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-[color:var(--color-primary)]"
            style={{ width: `${goal.progressPct}%` }}
          />
        </div>
        <span className="text-2xs font-mono tabular-nums text-[color:var(--color-text-muted)]">
          {goal.progressPct}% completado
        </span>
      </div>
    </li>
  );
}

function ChallengeCard({
  title,
  sport,
  period,
}: { title: string; sport: SportSlug; period: string }) {
  const entry = SPORTS_CATALOG.find((e) => e.slug === sport);
  return (
    <li className="flex flex-col gap-2 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/40 p-3 transition-colors hover:bg-[color:var(--color-surface)]">
      <div className="flex items-center gap-1.5">
        {entry && <SportIcon sport={entry.slug} />}
        <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">{title}</span>
      </div>
      <span className="text-2xs text-[color:var(--color-text-muted)]">{period}</span>
      <button
        type="button"
        className="mt-auto self-start rounded-md border border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] px-2.5 py-1 text-2xs font-semibold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-primary)] hover:text-[color:var(--color-text-on-primary,white)]"
      >
        Suscribirme
      </button>
    </li>
  );
}

// ─── Tab 4: Achievements ────────────────────────────────────────────────────

function AchievementsTab() {
  const dict = useDict(PERFORMANCE_DICTIONARIES);
  const unlocked = MOCK_ACHIEVEMENTS.filter((a) => a.unlocked);
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <StreakCard />
        <Card title="Logros desbloqueados" subtitle="Total acumulado">
          <div className="flex items-baseline gap-2">
            <span className="font-[family-name:var(--font-display)] text-4xl font-bold leading-none text-[color:var(--color-text-strong)]">
              {unlocked.length}
            </span>
            <span className="text-xs text-[color:var(--color-text-muted)]">
              / {MOCK_ACHIEVEMENTS.length}
            </span>
          </div>
          <span className="text-2xs text-[color:var(--color-text-muted)]">
            Sigue entrenando para desbloquear más insignias.
          </span>
        </Card>
        <Card title="Tu nivel" subtitle="XP acumulada">
          <div className="flex items-baseline gap-2">
            <span className="font-[family-name:var(--font-display)] text-4xl font-bold leading-none text-[color:var(--color-text-strong)]">
              12
            </span>
            <span className="text-xs text-[color:var(--color-text-muted)]">
              {dict.level_veteran_athlete}
            </span>
          </div>
          <div className="mt-1 h-2 overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]">
            <div className="h-full w-3/4 bg-[color:var(--color-primary)]" />
          </div>
          <span className="text-2xs text-[color:var(--color-text-muted)]">
            ~ 240 XP para subir a nivel 13
          </span>
        </Card>
      </div>

      <Card
        title="Catálogo de logros"
        subtitle={`${MOCK_ACHIEVEMENTS.length} insignias · filtra por categoría`}
      >
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {MOCK_ACHIEVEMENTS.map((a) => (
            <AchievementBadge key={a.id} achievement={a} />
          ))}
        </ul>
      </Card>

      <Card title="Leaderboards" subtitle="Tu posición en distintos contextos">
        <div className="flex flex-wrap gap-2">
          <LeaderRow scope="Club" rank="3.º" total="142 atletas" />
          <LeaderRow scope="Edad 35-44" rank="48.º" total="1 248 atletas" />
          <LeaderRow scope="Running global" rank="2 044.º" total="38 612 atletas" />
        </div>
      </Card>
    </div>
  );
}

function StreakCard() {
  const dict = useDict(PERFORMANCE_DICTIONARIES);
  return (
    <div className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
      <div className="flex items-center gap-2">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-[color:var(--color-warning)]/12 text-[color:var(--color-warning)]">
          <Flame className="h-4 w-4" />
        </span>
        <div className="flex flex-col">
          <span className="text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-muted)]">
            Racha actual
          </span>
          <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
            Días consecutivos entrenando
          </span>
        </div>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="font-[family-name:var(--font-display)] text-5xl font-bold leading-none text-[color:var(--color-warning)]">
          {STREAK_DAYS}
        </span>
        <span className="text-xs text-[color:var(--color-text-muted)]">
          {dict.streak_days_unit}
        </span>
      </div>
      <span className="text-2xs text-[color:var(--color-text-muted)]">
        Mejor racha histórica ·{' '}
        <strong className="text-[color:var(--color-text)]">{STREAK_BEST} días</strong>
      </span>
    </div>
  );
}

const TIER_TOKENS: Record<string, { bg: string; text: string; ring: string }> = {
  unique: {
    bg: 'oklch(70% 0.12 250)',
    text: 'white',
    ring: 'oklch(70% 0.12 250 / 0.3)',
  },
  bronze: {
    bg: 'oklch(58% 0.10 50)',
    text: 'white',
    ring: 'oklch(58% 0.10 50 / 0.3)',
  },
  silver: {
    bg: 'oklch(75% 0.02 250)',
    text: 'white',
    ring: 'oklch(75% 0.02 250 / 0.3)',
  },
  gold: {
    bg: 'oklch(78% 0.13 90)',
    text: 'white',
    ring: 'oklch(78% 0.13 90 / 0.3)',
  },
  diamond: {
    bg: 'oklch(75% 0.10 200)',
    text: 'white',
    ring: 'oklch(75% 0.10 200 / 0.3)',
  },
};

function AchievementBadge({ achievement }: { achievement: (typeof MOCK_ACHIEVEMENTS)[number] }) {
  const tier = TIER_TOKENS[achievement.tier] ?? TIER_TOKENS.bronze!;
  const locked = !achievement.unlocked;
  return (
    <li
      className={cn(
        'group flex flex-col items-center gap-2 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3 text-center transition-shadow duration-150 hover:shadow-[var(--shadow-md)]',
        locked && 'opacity-65',
      )}
    >
      <span
        className="inline-flex h-12 w-12 items-center justify-center rounded-full"
        style={{
          backgroundColor: locked ? 'var(--color-surface-muted)' : tier.bg,
          color: locked ? 'var(--color-text-faint)' : tier.text,
          boxShadow: locked ? 'none' : `0 0 0 4px ${tier.ring}`,
        }}
      >
        <Medal className="h-5 w-5" />
      </span>
      <div className="flex flex-col gap-0.5">
        <span className="text-xs font-semibold leading-tight text-[color:var(--color-text-strong)]">
          {achievement.title}
        </span>
        <span className="text-2xs leading-snug text-[color:var(--color-text-muted)]">
          {achievement.description}
        </span>
      </div>
      {locked && typeof achievement.progressPct === 'number' && (
        <div className="w-full">
          <div className="h-1.5 overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]">
            <div
              className="h-full bg-[color:var(--color-warning)]"
              style={{ width: `${achievement.progressPct}%` }}
            />
          </div>
          <span className="mt-0.5 block text-2xs font-mono tabular-nums text-[color:var(--color-text-muted)]">
            {achievement.progressPct}%
          </span>
        </div>
      )}
    </li>
  );
}

function LeaderRow({ scope, rank, total }: { scope: string; rank: string; total: string }) {
  return (
    <div className="flex items-center gap-3 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/40 px-3 py-2">
      <span className="text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-muted)]">
        {scope}
      </span>
      <span className="font-[family-name:var(--font-display)] text-lg font-bold leading-none text-[color:var(--color-text-strong)]">
        {rank}
      </span>
      <span className="text-2xs text-[color:var(--color-text-muted)]">de {total}</span>
    </div>
  );
}

// ─── Helpers ────────────────────────────────────────────────────────────────

const SPORT_LABELS: Record<SportSlug, string> = {
  swimming: 'Natación',
  cycling: 'Ciclismo',
  running: 'Carrera',
  triathlon: 'Triatlón',
  strength: 'Fuerza',
  trail: 'Trail',
  kayak: 'Kayak',
  hiking: 'Senderismo',
};

function labelForSport(s: SportSlug): string {
  return SPORT_LABELS[s] ?? s;
}
