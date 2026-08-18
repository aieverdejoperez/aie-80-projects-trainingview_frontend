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
//
// ICONOS: todos salen del sistema (`components/ui/icon`) o de los wrappers de deporte
// (`SportIcon`). Nada de glifos de lucide importados a mano: la pantalla llegó a tener
// veinte, cada uno con su tamaño, y ninguno pasaba por el mapa de la casa.

import { IntensityZonesPanel } from '@/components/performance/intensity-zones-panel';
import { Icon, type IconName } from '@/components/ui/icon';
import { SportIcon } from '@/components/ui/sport-icon';
import {
  ADHERENCE_DATA,
  BEST_EFFORTS_BY_SPORT,
  INTENSITY_PROFILES,
  KPI_BAND_BY_SPORT,
  PERFORMANCE_PERIODS,
  type PerformancePeriodId,
  SPORT_PROFILE_BY_SPORT,
  STREAK_BEST,
  STREAK_DAYS,
  type SportCode,
  ZONE_DISTRIBUTION_BY_SPORT,
  buildEvolutionSeries,
  buildPMC,
  buildWeeklySeries,
} from '@/lib/data/performance-mocks';
import { cn } from '@/lib/utils/cn';
// CHAPAS: `Pill` del sistema, no el `Badge` de `components/ui`. El `Badge` era la única
// chapa de toda la app que no era `Pill` (28 ficheros lo usan, éste era el único que no) y
// traía variantes que en el sistema no existen —`default`, `secondary`—, así que las chapas
// de Rendimiento tenían padding, radio y peso propios. `secondary` ↦ `outline/neutral`;
// `outline` de un objetivo de plataforma ↦ `outline/primary`, que es lo que ya distingue un
// reto en el resto del producto.
import { Button, KpiStrip, Pill, TabBar, tabPanelProps } from '@/shared/ui';
import { useMemo, useState } from 'react';

import type { Achievement } from '@/features/performance/api/contracts/performance.contract';
import { PERFORMANCE_DICTIONARIES } from '@/lib/i18n/dictionaries/performance';
import { useDict } from '@/lib/i18n/provider';
import type { PerformanceViewProps } from './performance-view-props';

// Los iconos son NOMBRES del sistema (components/ui/icon), no componentes sueltos de
// lucide: así una pestaña nueva no puede colar un glifo que no existe en la casa.
const TABS = [
  { id: 'performance', label: 'Rendimiento', icon: 'trending' },
  { id: 'zones', label: 'Zonas y perfil', icon: 'heart' },
  { id: 'goals', label: 'Objetivos', icon: 'flag' },
  { id: 'achievements', label: 'Logros', icon: 'trophy' },
] as const satisfies readonly { id: string; label: string; icon: IconName }[];

/**
 * Un icono POR TIPO de logro y de objetivo.
 *
 * Las ocho insignias del catálogo se pintaban con el mismo trofeo y los cuatro objetivos
 * con la misma bandera. Un catálogo en el que todo es el mismo dibujo no es un catálogo:
 * es una lista con un adorno repetido ocho veces, y obliga a leerse el título de cada
 * tarjeta para saber de qué va, que es justo lo que un icono existe para ahorrar.
 *
 * Y el dato ya lo sabía. Cada logro trae su `category` y cada objetivo su `type` desde el
 * contrato; la vista los recibía y los tiraba. Aquí sólo se leen.
 */
const ACHIEVEMENT_ICON: Record<string, IconName> = {
  onboarding: 'sparkles',
  training: 'flame',
  competition: 'trophy',
  integration: 'link',
  social: 'users',
};

const GOAL_ICON: Record<string, IconName> = {
  volume: 'perf',
  frequency: 'calendar-check',
  intensity: 'zap',
  personalRecord: 'trophy',
  eventCompletion: 'flag',
};

type TabId = (typeof TABS)[number]['id'];

const SPORTS_WITH_DATA: SportCode[] = [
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

      {/* El PANEL que gobierna la pestaña. Las pestañas ya declaraban
          `aria-controls="performance-panel-…"` pero ese id no existía en el árbol: la
          promesa estaba escrita y no apuntaba a nada, que es peor que no anunciarla.
          `tabPanelProps` escribe el par id ↔ aria-labelledby una sola vez. */}
      <div {...tabPanelProps('performance', tab)} className="flex flex-col gap-4">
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
        {tab === 'goals' && <GoalsTab goals={props.goals || []} />}
        {tab === 'achievements' && <AchievementsTab achievements={props.achievements || []} />}
      </div>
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
  sport: SportCode;
  onSportChange: (s: SportCode) => void;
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
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-strong)]">
          <Icon name="sparkles" size={16} />
        </span>
        {/* El código interno de requisito (R016) NO se le enseña al usuario: es
            trazabilidad nuestra y ya viaja en `data-page-id`. */}
        <span className="text-base font-semibold leading-tight text-[color:var(--color-text-strong)]">
          Tu rendimiento en un vistazo
        </span>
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
          <Icon name="perf" size={14} />
          Comparar período
        </button>
        <Button size="sm" variant="secondary" eventId="performance.export_pdf">
          <Icon name="shield" size={14} /> Exportar PDF
        </Button>
      </div>
    </header>
  );
}

function SportPicker({
  sport,
  onChange,
}: {
  sport: SportCode;
  onChange: (s: SportCode) => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="group/sport inline-flex h-9 items-center gap-2 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-xs font-medium text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)]"
      >
        <SportIcon sport={sport} />
        <span className="capitalize">{labelForSport(sport)}</span>
        <Icon
          name="chevron-down"
          size={14}
          className={cn(
            'text-[color:var(--color-text-muted)] transition-transform duration-150',
            open && 'rotate-180',
          )}
        />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden />
          <ul className="absolute right-0 top-[calc(100%+4px)] z-50 flex w-[200px] flex-col gap-0.5 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1 shadow-[var(--shadow-lg)]">
            {SPORTS_WITH_DATA.map((s) => {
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
                    <SportIcon sport={s} />
                    <span className="capitalize">{labelForSport(s)}</span>
                    {isActive && (
                      <Icon
                        name="check-circle"
                        size={14}
                        className="ml-auto text-[color:var(--color-text-strong)]"
                      />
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

/**
 * LAS MISMAS PESTAÑAS QUE EL RESTO DE LA APP — y ahora, literalmente el mismo componente.
 *
 * Esta pantalla se había inventado su propio lenguaje: rótulos en VERSALITAS con icono,
 * solapa de esquinas redondeadas y un subrayado lima sobre una línea divisoria. Se corrigió
 * copiando aquí la forma de Personal, que es exactamente el error que trajo a Laurent a
 * preguntar «¿por qué el diseño del apartado no es el mismo?»: dos copias del mismo criterio
 * son dos criterios en cuanto uno de los dos se toca. La forma vive ahora en
 * `shared/ui/patterns/tab-bar.tsx` y aquí sólo quedan los datos.
 */
export function TabsBar({ tab, onTabChange }: { tab: TabId; onTabChange: (t: TabId) => void }) {
  const dict = useDict(PERFORMANCE_DICTIONARIES);
  return (
    <TabBar
      id="performance"
      ariaLabel={dict.tabs_aria}
      eventId="performance.tab.select"
      value={tab}
      onChange={onTabChange}
      tabs={TABS.map((t) => ({ key: t.id, label: t.label }))}
    />
  );
}

function AlertBanner({ acwr }: { acwr: number }) {
  const dict = useDict(PERFORMANCE_DICTIONARIES);
  // El aviso SALE DEL DATO o no sale. Antes era un cartel fijo con «1.42» escrito a mano
  // mientras el gauge de al lado decía 0.79: dos respuestas a la misma pregunta en la
  // misma pantalla. Un aviso que aparece siempre, diga lo que diga la serie, enseña al
  // usuario a ignorar los avisos — que es lo último que puede permitirse el de carga.
  if (acwr < 1.3) return null;
  return (
    <div
      role="status"
      className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[color:var(--color-warn)]/30 bg-[color:var(--color-warn)]/8 p-3"
    >
      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[color:var(--color-warn)]/15 text-[color:var(--color-warn)]">
        <Icon name="alert-triangle" size={14} />
      </span>
      <div className="flex flex-1 flex-col gap-0.5">
        <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
          {`ACWR ${acwr >= 1.5 ? 'alto' : 'ligeramente alto'} · ${acwr.toFixed(2)}`}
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

export function PerformanceTab({
  sport,
  onSportChange,
  period,
  onPeriodChange,
  compare,
  onCompareChange,
}: {
  sport: SportCode;
  onSportChange: (s: SportCode) => void;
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

      <AlertBanner acwr={weekly[weekly.length - 1]?.acwr ?? 1} />

      {/* LA MISMA BANDA QUE INICIO — y ahora el mismo componente. Aquí había cinco
          tarjetas sueltas, cada una con su borde, su fondo y su sombra, en una rejilla
          `grid-cols-2 md:3 xl:5` que dejaba siempre una fila huérfana (cinco es primo).
          El porqué de la forma está en `shared/ui/patterns/kpi-strip.tsx`; aquí sólo los
          datos. `delta` se formatea en el borde: la banda pinta, no calcula. */}
      <KpiStrip
        ariaLabel="Resumen del período"
        items={kpis.map((kpi) => ({
          key: kpi.label,
          label: kpi.label,
          value: kpi.value,
          unit: kpi.unit,
          hint: kpi.hint,
          delta: kpi.delta === undefined ? undefined : `${kpi.delta > 0 ? '+' : ''}${kpi.delta}%`,
          deltaTone: kpi.trend,
        }))}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="Volumen semanal" subtitle="Distancia (km) · 12 semanas">
          <VolumeChart weekly={weekly} />
        </Card>
        <Card title="Carga · ACWR" subtitle="Load score semanal + ratio agudo:crónico">
          <LoadACWRChart weekly={weekly} />
        </Card>
        <Card title="Distribución por zonas" subtitle="% tiempo en zona · período actual">
          <ZoneBars zones={zones} />
        </Card>
        <Card title="Adherencia y consistencia" subtitle="Plan vs. ejecución">
          <AdherenceWidget />
        </Card>
      </div>

      {/* En cristiano: la jerga «Performance Management Chart» era el único título en
          inglés de toda la pantalla. Los términos técnicos (CTL/ATL/TSB) se quedan en el
          subtítulo, entre paréntesis, que es donde un rótulo enseña sin exigir. */}
      <Card title="Forma y fatiga" subtitle="Fitness (CTL) · Fatiga (ATL) · Forma (TSB) · 90 días">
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

// EL IDIOMA DE LAS GRÁFICAS DE ESTA PANTALLA (rediseño 12-08-2026, pedido por Laurent:
// «esto es muy hortera y no pega con nuestra imagen»). Tres reglas, las mismas seis veces:
//
//  1. FUERA la rejilla de contable. Las líneas punteadas con su columna de números eran
//     lo más visible de cada tarjeta sin ser el dato. La escala la dan una línea base
//     fina y UNA referencia escrita (el máximo), en texto faint.
//  2. El PASADO en onyx tenue (12%), el AHORA en onyx pleno con su valor encima. Una
//     serie donde todas las barras gritan igual no señala nada; la última semana es la
//     pregunta que trae al usuario aquí.
//  3. El color de verdad se gasta UNA vez por tarjeta, y solo como señal: lima = lo tuyo
//     hecho (adherencia, un PR), semántico = un estado que avisa (ACWR). Nunca de relleno.
const PAST_INK = 0.12;

function VolumeChart({ weekly }: { weekly: ReturnType<typeof buildWeeklySeries> }) {
  const dict = useDict(PERFORMANCE_DICTIONARIES);
  const max = Math.max(1, ...weekly.map((w) => w.distance_km));
  const W = 600;
  const H = 180;
  const padL = 8;
  const padR = 8;
  const padT = 26;
  const padB = 22;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const slot = innerW / weekly.length;
  const barW = Math.min(26, slot * 0.55);
  const last = weekly.length - 1;

  return (
    <div className="overflow-hidden">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-[180px] w-full"
        role="img"
        aria-label={dict.weekly_volume_aria}
      >
        {/* La escala, dicha una vez y en voz baja: el techo de la serie. */}
        <text x={padL} y={12} fontSize="9" fill="var(--color-text-faint)">
          {`máx ${max} km`}
        </text>
        <line
          x1={padL}
          x2={W - padR}
          y1={padT + innerH}
          y2={padT + innerH}
          stroke="var(--color-border-soft)"
        />
        {weekly.map((w, i) => {
          const h = (w.distance_km / max) * innerH;
          const x = padL + slot * i + (slot - barW) / 2;
          const y = padT + innerH - h;
          const esAhora = i === last;
          return (
            <g key={w.weekStartISO}>
              <rect
                x={x}
                y={y}
                width={barW}
                height={Math.max(3, h)}
                rx={barW / 2}
                // Onyx siempre —el lima es del CTA—, pero en DOS voces: el pasado tenue,
                // el ahora pleno. Con las doce barras al mismo volumen, la tarjeta era un
                // muro; así la vista aterriza donde está la pregunta.
                fill="var(--color-text-strong)"
                opacity={esAhora ? 1 : PAST_INK}
              >
                <title>{`${w.weekLabel}: ${w.distance_km} km · ${w.sessions} sesiones`}</title>
              </rect>
              {esAhora && (
                <text
                  x={x + barW / 2}
                  y={y - 7}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="var(--color-text-strong)"
                >
                  {`${w.distance_km} km`}
                </text>
              )}
              {(i === 0 || i === last || i % 3 === 0) && (
                <text
                  x={x + barW / 2}
                  y={H - 6}
                  textAnchor="middle"
                  fontSize="9"
                  fill={esAhora ? 'var(--color-text-strong)' : 'var(--color-text-faint)'}
                  fontWeight={esAhora ? 700 : 400}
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
        ? 'var(--color-warn)'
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

  const slot = innerW / weekly.length;
  const slimW = Math.min(18, slot * 0.55);
  const last = weekly.length - 1;

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_140px]">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-[160px] w-full">
        {/* El rótulo «Load score (sRPE × min)» ya lo dice el subtítulo de la tarjeta:
            repetirlo DENTRO del lienzo era ruido flotando sobre los datos. */}
        <line
          x1={padL}
          x2={W - padR}
          y1={H - padB}
          y2={H - padB}
          stroke="var(--color-border-soft)"
        />
        {weekly.map((w, i) => {
          const h = (w.loadScore / max) * innerH;
          const x = padL + slot * i + (slot - slimW) / 2;
          const y = padT + innerH - h;
          const esAhora = i === last;
          return (
            <g key={w.weekStartISO}>
              <rect
                x={x}
                y={y}
                width={slimW}
                height={Math.max(3, h)}
                rx={slimW / 2}
                // Mismo idioma que Volumen: pasado tenue, ahora pleno. (Y onyx, no lima:
                // el lima es del CTA.)
                fill="var(--color-text-strong)"
                opacity={esAhora ? 1 : PAST_INK}
              >
                <title>{`${w.weekLabel}: load ${w.loadScore} · ACWR ${w.acwr}`}</title>
              </rect>
              {esAhora && (
                <text
                  x={x + slimW / 2}
                  y={y - 6}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill="var(--color-text-strong)"
                >
                  {w.loadScore}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <ACWRGauge value={lastAcwr} color={acwrColor} />
    </div>
  );
}

function ACWRGauge({ value, color }: { value: number; color: string }) {
  const clamped = Math.min(2.5, Math.max(0.4, value));
  const pct = (clamped - 0.4) / 2.1;
  // −180° = extremo IZQUIERDO del riel (valor mínimo) · 0° = derecho (máximo). La fórmula
  // anterior (−90 + pct·180) ponía el mínimo en el VÉRTICE del arco: la aguja marcaba
  // siempre medio riel más allá de la verdad. Se vio al dibujar los umbrales con la
  // fórmula buena y no caer donde la aguja.
  const angle = -180 + pct * 180;
  const cx = 70;
  const cy = 90;
  const r = 56;
  const rad = (angle * Math.PI) / 180;
  const px = cx + r * Math.cos(rad);
  const py = cy + r * Math.sin(rad);

  // Las marcas de umbral (1.3 = alerta, 1.5 = riesgo), como rayitas finas en el riel.
  const marca = (v: number) => {
    const p = (Math.min(2.5, Math.max(0.4, v)) - 0.4) / 2.1;
    const a = ((-180 + p * 180) * Math.PI) / 180;
    return {
      x1: cx + (r - 7) * Math.cos(a),
      y1: cy + (r - 7) * Math.sin(a),
      x2: cx + (r + 7) * Math.cos(a),
      y2: cy + (r + 7) * Math.sin(a),
    };
  };

  return (
    <div className="flex flex-col items-center justify-center gap-1 rounded-[var(--radius-md)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/40 p-2">
      <svg viewBox="0 0 140 110" className="h-[100px] w-[140px]">
        {/* Riel NEUTRO con dos marcas de umbral. El arco semáforo verde-ámbar-rojo pintaba
            los tres estados a la vez, siempre, y convertía el widget en una feria: el
            color de estado se gasta UNA vez, en la aguja, que es la que dice dónde estás.
            Los umbrales quedan como rayitas —la geometría informa, el color señala. */}
        <path
          d="M 14 90 A 56 56 0 0 1 126 90"
          fill="none"
          stroke="var(--color-border-soft)"
          strokeWidth="8"
          strokeLinecap="round"
        />
        {[1.3, 1.5].map((v) => {
          const m = marca(v);
          return (
            <line
              key={v}
              x1={m.x1}
              y1={m.y1}
              x2={m.x2}
              y2={m.y2}
              stroke="var(--color-text-faint)"
              strokeWidth="1.5"
            />
          );
        })}
        <circle cx={px} cy={py} r="7" fill={color} stroke="var(--color-surface)" strokeWidth="2" />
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

// FUERA EL DONUT. La casa ya tiene una forma para «tiempo por zonas» —la banda apilada
// que pinta Inicio— y esta tarjeta hablaba otro dialecto: una tarta cuyo centro repetía
// literalmente la primera fila de su propia leyenda (el mismo dato, dos veces, uno al
// lado del otro). Ahora: la banda arriba (la proporción se VE de un golpe) y una fila
// por zona con su riel — la leyenda ES la gráfica, no una tabla junto a un dibujo.
function ZoneBars({
  zones,
}: { zones: { id: string; label: string; pct: number; colorVar: string }[] }) {
  const maxPct = Math.max(1, ...zones.map((z) => z.pct));
  return (
    <div className="flex flex-col gap-4">
      <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden>
        {zones.map((z) => (
          <span
            key={z.id}
            className="h-full rounded-full"
            style={{ width: `${z.pct}%`, backgroundColor: z.colorVar }}
            title={`${z.label} · ${z.pct}%`}
          />
        ))}
      </div>
      <ul className="flex flex-col gap-2">
        {zones.map((z) => (
          <li key={z.id} className="flex items-center gap-2.5 text-xs">
            <span
              className="inline-flex w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] py-0.5 text-2xs font-black text-[color:var(--color-on-zone)]"
              style={{ backgroundColor: z.colorVar }}
            >
              {z.label.split(' ')[0]}
            </span>
            <span className="w-28 shrink-0 truncate text-[color:var(--color-text)]">
              {z.label.split('· ')[1] ?? z.label}
            </span>
            {/* El riel de cada fila va relativo al MÁXIMO, no a 100: con porcentajes
                pequeños (3%, 1%) un riel sobre 100 son cinco líneas casi vacías que no
                comparan nada. Sobre el máximo, la jerarquía se lee de un vistazo. */}
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]">
              <span
                className="block h-full rounded-full"
                style={{
                  width: `${(z.pct / maxPct) * 100}%`,
                  backgroundColor: z.colorVar,
                }}
              />
            </span>
            <span className="w-9 text-right font-mono font-semibold tabular-nums text-[color:var(--color-text-strong)]">
              {z.pct}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ─── Adherence widget ───────────────────────────────────────────────────────

function AdherenceWidget() {
  const dict = useDict(PERFORMANCE_DICTIONARIES);
  const a = ADHERENCE_DATA;
  return (
    <div className="grid grid-cols-2 gap-3">
      {/* Cifra + riel de 4px, la forma de Inicio — fuera los medidores de salpicadero.
          Adherencia en lima (= lo TUYO hecho del plan, como en Inicio); consistencia en
          la tinta de la marca. Dos semánticos aquí (verde + azul) eran dos alarmas sin
          ningún estado que avisar. */}
      <PctTrack label={dict.adherence_label} pct={a.adherencePct} accent="var(--color-primary)" />
      <PctTrack
        label={dict.consistency_label}
        pct={a.consistencyPct}
        accent="var(--color-text-strong)"
      />
      <ul className="col-span-2 grid grid-cols-3 gap-2 text-2xs">
        <Stat label={dict.planned_label} value={a.plannedSessions} />
        <Stat label={dict.completed_label} value={a.completedSessions} accent="success" />
        <Stat label={dict.missed_label} value={a.missedSessions} accent="danger" />
      </ul>
    </div>
  );
}

function PctTrack({ label, pct, accent }: { label: string; pct: number; accent: string }) {
  return (
    <div className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/40 p-3">
      <span className="font-[family-name:var(--font-display)] text-2xl font-bold leading-none text-[color:var(--color-text-strong)]">
        {pct}
        <span className="text-sm font-semibold text-[color:var(--color-text-muted)]">%</span>
      </span>
      <span className="h-1 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]">
        <span
          className="block h-full rounded-full"
          style={{ width: `${pct}%`, backgroundColor: accent }}
        />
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
  // Margen derecho ancho: cada línea termina con su VALOR DE HOY escrito al lado del
  // punto. Es la pregunta con la que se abre esta tarjeta —¿cómo estoy hoy?— y estaba
  // contestada solo en la leyenda de abajo, a un viaje de vista de distancia del dato.
  const padR = 56;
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
    // CTL es la línea de fondo, la que se lee primero: va en la tinta de la marca, no en
    // el lima del CTA. ATL en ámbar sí dice algo —la fatiga avisa—.
    //
    // Y TSB DEJA DE SER VERDE. La forma no es "buena" cuanto más alta: un TSB muy positivo
    // significa que llevas semanas sin cargar, que es exactamente lo que un entrenador no
    // quiere ver antes de una competición. Pintarla de verde afirmaba que subir es mejor,
    // que es falso en las dos direcciones. En azul es un dato, no una nota.
    { key: 'ctl', color: 'var(--color-text-strong)', label: 'CTL · Fitness' },
    { key: 'atl', color: 'var(--color-warn)', label: 'ATL · Fatiga' },
    { key: 'tsb', color: 'var(--color-info)', label: 'TSB · Forma' },
  ];

  // Etiquetas de cierre sin pisarse: si dos valores de hoy caen cerca (fitness y fatiga
  // suelen), se separan a un mínimo de 13px manteniendo el orden vertical.
  const finales = series
    .map((s) => ({ ...s, vy: y(points[points.length - 1]![s.key]) }))
    .sort((a, b) => a.vy - b.vy);
  for (let i = 1; i < finales.length; i++) {
    const prev = finales[i - 1]!;
    const cur = finales[i]!;
    if (cur.vy - prev.vy < 13) cur.vy = prev.vy + 13;
  }

  const hoy = points[points.length - 1]!;

  return (
    <div className="flex flex-col gap-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-[220px] w-full">
        <defs>
          {/* El suelo bajo el fitness se DESVANECE. La versión anterior era un bloque
              plano hasta el fondo del lienzo: con el mínimo en negativo, media tarjeta
              quedaba pintada de gris — un muro, no una sombra. El mismo degradado que ya
              usa Evolución: una familia, un truco. */}
          <linearGradient id="pmc-suelo" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-text-strong)" stopOpacity="0.1" />
            <stop offset="100%" stopColor="var(--color-text-strong)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {/* Tres referencias y basta: el CERO (la única línea con significado — encima
            hay forma, debajo fatiga), y el techo/suelo escritos en voz baja. */}
        <line
          x1={padL}
          x2={W - padR}
          y1={y(0)}
          y2={y(0)}
          stroke="var(--color-text-faint)"
          strokeWidth={1}
          opacity={0.5}
        />
        {[min, max].map((v) => (
          <text
            key={v}
            x={padL - 6}
            y={y(v) + 3}
            fontSize="9"
            textAnchor="end"
            fill="var(--color-text-faint)"
          >
            {v.toFixed(0)}
          </text>
        ))}
        <text
          x={padL - 6}
          y={y(0) + 3}
          fontSize="9"
          textAnchor="end"
          fill="var(--color-text-muted)"
        >
          0
        </text>
        <path
          d={`${points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(p.ctl)}`).join(' ')} L ${x(points.length - 1)} ${y(min)} L ${x(0)} ${y(min)} Z`}
          fill="url(#pmc-suelo)"
        />
        {series.map((s) => {
          const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(p[s.key])}`).join(' ');
          return (
            <g key={s.key}>
              {/* La fatiga va PUNTEADA: tres líneas que solo se distinguen por el color
                  dejan fuera a quien no distingue ese color, y ésta es la que avisa. */}
              <path
                d={d}
                fill="none"
                stroke={s.color}
                strokeWidth={2}
                strokeDasharray={s.key === 'atl' ? '6 4' : undefined}
              />
              <circle cx={x(points.length - 1)} cy={y(hoy[s.key])} r={3.5} fill={s.color} />
            </g>
          );
        })}
        {/* El valor de HOY, escrito donde termina cada línea. Es la pregunta con la que
            se abre la tarjeta y estaba contestada solo en la leyenda, a un viaje de vista
            del dato. La tinta va en onyx —el color ya lo pone el punto de al lado— y las
            etiquetas se separan si dos valores caen juntos. */}
        {finales.map((s) => (
          <text
            key={s.key}
            x={W - padR + 8}
            y={s.vy + 3}
            fontSize="10"
            fontWeight="700"
            fill="var(--color-text-strong)"
          >
            {hoy[s.key].toFixed(0)}
          </text>
        ))}
        {[0, Math.floor(points.length / 2), points.length - 1].map((i) => (
          <text
            key={i}
            x={x(i)}
            y={H - 6}
            fontSize="9"
            textAnchor="middle"
            fill={i === points.length - 1 ? 'var(--color-text-strong)' : 'var(--color-text-faint)'}
            fontWeight={i === points.length - 1 ? 700 : 400}
          >
            {points[i]?.date.slice(5)}
          </text>
        ))}
      </svg>
      <div className="flex flex-wrap gap-3 text-2xs">
        {series.map((s) => (
          <div key={s.key} className="flex items-center gap-1.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: s.color }}
              aria-hidden
            />
            <span className="text-[color:var(--color-text-muted)]">{s.label}</span>
            <span className="font-mono font-semibold tabular-nums text-[color:var(--color-text-strong)]">
              {hoy[s.key].toFixed(1)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Evolution chart ────────────────────────────────────────────────────────

function EvolutionChartCard({ sport }: { sport: SportCode }) {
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
          <stop offset="0%" stopColor="var(--color-text-strong)" stopOpacity="0.14" />
          <stop offset="100%" stopColor="var(--color-text-strong)" stopOpacity="0" />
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
      <path d={path} fill="none" stroke="var(--color-text-strong)" strokeWidth={2} />
      {points.map((p, i) =>
        p.isPR ? (
          <g key={i}>
            {/* Un récord es LO TUYO LOGRADO: la señal de la casa, lima con canto onyx.
                En ámbar parecía una advertencia — un PR avisando de peligro. */}
            <circle
              cx={x(i)}
              cy={y(p.value)}
              r={5}
              fill="var(--color-primary)"
              stroke="var(--color-text-strong)"
              strokeWidth={1.5}
            />
            <text
              x={x(i)}
              y={y(p.value) - 8}
              fontSize="9"
              textAnchor="middle"
              fill="var(--color-text-strong)"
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
          {points[i]?.date.slice(2)}
        </text>
      ))}
      {[min, (min + max) / 2, max].map((v, i) => (
        <text
          key={i}
          x={padL - 4}
          y={y(v) + 3}
          fontSize="9"
          textAnchor="end"
          fill="var(--color-text-faint)"
        >
          {fmtPace(v)}
        </text>
      ))}
    </svg>
  );
}

/**
 * Un ritmo se escribe m:ss, no en segundos con decimal: «209.2» en el eje no se lo lee
 * nadie que entrene — «3:29» sí. El dato de la serie son segundos por km/100m.
 */
function fmtPace(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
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
            <Icon name="star" size={14} />
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
                {e.distance}
              </span>
              {e.source === 'activity' ? (
                <Icon
                  name="shield"
                  size={12}
                  className="text-[color:var(--color-success)]"
                  aria-label={dict.verified_aria}
                  aria-hidden={false}
                />
              ) : (
                <Icon
                  name="sliders"
                  size={12}
                  className="text-[color:var(--color-text-faint)]"
                  aria-label={dict.manual_aria}
                  aria-hidden={false}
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
  currentSport: SportCode;
  onSportChange: (s: SportCode) => void;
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
          <Icon name="heart" size={16} />
        </span>

        {/* `basis-[220px]` y NO `min-w-0`: con base 0 este bloque decía medir nada, la fila
            nunca se partía y el selector de perfil —que no baja de 212 px— se salía 48 px
            por la derecha a 390 px. Con la base puesta en lo que mide de verdad, es el botón
            «Nuevo perfil» el que baja de línea. */}
        <div className="flex flex-1 basis-[220px] flex-col gap-0.5">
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
          <Button size="sm" eventId="performance.zones.profile.new">
            <Icon name="plus" size={14} /> Nuevo perfil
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
                  <SportIcon sport={s} />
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
        <Icon
          name="chevron-down"
          size={14}
          className={cn(
            'text-[color:var(--color-text-muted)] transition-transform duration-150',
            open && 'rotate-180',
          )}
        />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden />
          <ul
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
                      <Icon
                        name="check-circle"
                        size={14}
                        className={
                          isActive ? 'text-[color:var(--color-text-strong)]' : 'text-transparent'
                        }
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
                        <Pill variant="outline" tone="neutral">
                          {dict.profile_default_badge}
                        </Pill>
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
                <Icon name="plus" size={14} />
                Nuevo perfil de intensidad
              </button>
            </li>
          </ul>
        </>
      )}
    </div>
  );
}

export function ZonesTab({
  sport,
  onSportChange,
}: { sport: SportCode; onSportChange: (s: SportCode) => void }) {
  const dict = useDict(PERFORMANCE_DICTIONARIES);
  const profile = SPORT_PROFILE_BY_SPORT[sport] ?? [];
  const [profileId, setProfileId] = useState<string>(
    INTENSITY_PROFILES.find((p) => p.isDefault)?.id ?? INTENSITY_PROFILES[0]?.id ?? '',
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
      {/* Zonas REALES: el panel vive en components/ porque los datos son de
          features/user-profile y B1 prohíbe el import cruzado entre features.
          El diseño (Figma 19742:38) lo dibuja como OVERLAY de 1120 px con su propia
          cabecera, su regla y su pie, no como una tarjeta más de esta pestaña: aquí
          solo queda su disparador. Incrustarlo obligaba a duplicar el título y dejaba
          una tabla de 32 filas empujando hacia abajo todo lo demás. */}
      <IntensityZonesPanel />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.4fr]">
        <Card
          title="Perfil del deporte"
          subtitle={`Valores de referencia · ${labelForSport(sport)}`}
          action={
            <Button size="sm" variant="ghost" eventId="performance.zones.edit_all">
              <Icon name="sliders" size={14} /> Editar todo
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
            <TestRow icon="zap" title="FTP test 20’" date="2026-04-04" value="282 W" delta="+4 W" />
            <TestRow
              icon="perf"
              title="Cooper 12’"
              date="2026-03-21"
              value="3 240 m"
              delta="+120 m"
            />
            <TestRow
              icon="perf"
              title="Test CSS 400+200"
              date="2026-03-28"
              value="1:32 /100m"
              delta="-2 s"
            />
            <TestRow icon="perf" title="Squat 1RM" date="2026-02-08" value="142 kg" delta="+6 kg" />
          </ul>
          <button
            type="button"
            className="mt-2 inline-flex items-center gap-1.5 self-start rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-xs font-medium text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)]"
          >
            <Icon name="plus" size={14} /> Registrar test
          </button>
        </Card>
      </div>
    </IntensityProfileHeader>
  );
}

function TestRow({
  icon,
  title,
  date,
  value,
  delta,
}: {
  icon: IconName;
  title: string;
  date: string;
  value: string;
  delta: string;
}) {
  return (
    <li className="flex items-center gap-2 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-2">
      <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]">
        <Icon name={icon} size={14} />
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
      <Icon name="help" size={14} />
      <span>{message}</span>
    </div>
  );
}

// ─── Tab 3: Goals ───────────────────────────────────────────────────────────

// biome-ignore lint/suspicious/noExplicitAny: Temporary fix for TS error
export function GoalsTab({ goals }: { goals: any[] }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-[color:var(--color-text-strong)]">
            Objetivos activos
          </span>
          <Pill variant="outline" tone="neutral">
            {goals.filter((g) => g.status === 'active').length} activos
          </Pill>
        </div>
        <Button size="sm" eventId="performance.goal.create">
          <Icon name="plus" size={14} /> Crear objetivo
        </Button>
      </div>

      <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {goals.map((g) => (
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

// biome-ignore lint/suspicious/noExplicitAny: Temporary fix for TS error
function GoalCard({ goal }: { goal: any }) {
  return (
    <li className="group flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)] transition-shadow duration-150 hover:shadow-[var(--shadow-md)]">
      <div className="flex items-start gap-2">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-md bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-strong)]">
          <Icon name={GOAL_ICON[goal.type] ?? 'flag'} size={16} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-1.5">
            <span className="text-base font-semibold leading-tight text-[color:var(--color-text-strong)]">
              {goal.title}
            </span>
            <SportIcon sport={goal.sport as SportCode} />
          </div>
          <span className="text-2xs text-[color:var(--color-text-muted)]">{goal.description}</span>
        </div>
        <Pill variant="outline" tone={goal.source === 'platform' ? 'primary' : 'neutral'}>
          {goal.source === 'platform' ? 'Reto' : goal.source === 'coach' ? 'Coach' : 'Personal'}
        </Pill>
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
            className="absolute inset-y-0 left-0 rounded-full bg-[color:var(--color-text-strong)]"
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
}: { title: string; sport: SportCode; period: string }) {
  return (
    <li className="flex flex-col gap-2 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/40 p-3 transition-colors hover:bg-[color:var(--color-surface)]">
      <div className="flex items-center gap-1.5">
        <SportIcon sport={sport} />
        <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">{title}</span>
      </div>
      <span className="text-2xs text-[color:var(--color-text-muted)]">{period}</span>
      <button
        type="button"
        className="mt-auto self-start rounded-md border border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] px-2.5 py-1 text-2xs font-semibold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-primary)] hover:text-[color:var(--color-on-primary)] hover:text-[color:var(--color-text-on-primary,white)]"
      >
        Suscribirme
      </button>
    </li>
  );
}

// ─── Tab 4: Achievements ────────────────────────────────────────────────────

/**
 * Nivel y XP. Estaban escritos a pelo dentro del JSX —un 12, un `w-3/4` y un «240 XP»
 * sueltos— así que el porcentaje de la barra y el texto podían dejar de cuadrar sin que
 * nada avisara. Siguen siendo mock, pero al menos en un solo sitio y con nombre.
 */
const LEVEL = 12;
const LEVEL_PCT = 75;
const LEVEL_XP_LEFT = 240;

/**
 * LOGROS. La pantalla contestaba «¿qué insignias existen?» —un catálogo— cuando la
 * pregunta que se hace quien entra es «¿dónde estoy y qué me falta?».
 *
 * Tres cosas cambian de raíz:
 *
 * 1. UNA BANDA, NO TRES CAJAS. Racha, desbloqueados y nivel eran tres tarjetas del mismo
 *    tamaño, o sea sin jerarquía: la vista no sabía dónde empezar. El NIVEL es la espina
 *    —es lo único que acumula y no se pierde—, así que manda; racha y logros lo acompañan
 *    como cifras de apoyo, separadas por un filete. Y el 23 de la racha deja de ir en
 *    naranja a 48 px: era lo más grande de la pantalla sin ser lo más importante.
 *
 * 2. PRIMERO LO QUE FALTA. El catálogo mezclaba conseguidas y pendientes en una rejilla
 *    de ocho cuadrados iguales, ordenados por nada. Lo accionable es lo que está a medias,
 *    así que va arriba y ordenado por lo cerca que está de caer. Lo conseguido va después:
 *    ya no se puede hacer nada con ello, sólo mirarlo.
 *
 * 3. EL TIER, ARO EN VEZ DE DISCO. Cinco discos saturados —oro, plata, bronce, diamante,
 *    único— convertían la rejilla en un bodegón de colores donde el rango dejaba de leerse
 *    porque todo gritaba igual. Ahora el disco es neutro y el tier es el aro: se distingue
 *    igual de bien y la rejilla vuelve a ser legible.
 */
export function AchievementsTab({ achievements }: { achievements: Achievement[] }) {
  const dict = useDict(PERFORMANCE_DICTIONARIES);
  const unlocked = achievements.filter((a) => a.unlocked);
  // Las pendientes, de la que está a punto de caer a la que ni se ha empezado. Una
  // insignia al 76 % es un empujón; una al 0 % es información de catálogo.
  const pending = achievements
    .filter((a) => !a.unlocked)
    .sort((a, b) => (b.progressPct ?? 0) - (a.progressPct ?? 0));

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-sm)] md:flex-row md:items-center md:gap-6">
        {/* El nivel manda: es lo único que acumula y no se pierde. */}
        <div className="flex min-w-0 max-w-md flex-1 flex-col gap-2">
          <div className="flex items-baseline gap-2.5">
            <span className="font-[family-name:var(--font-display)] text-[44px] font-extrabold leading-none tracking-tight text-[color:var(--color-text-strong)]">
              {LEVEL}
            </span>
            <div className="flex min-w-0 flex-col">
              <span className="text-2xs font-bold uppercase tracking-widest text-[color:var(--color-label)]">
                Nivel
              </span>
              <span className="truncate text-sm font-bold text-[color:var(--color-text-strong)]">
                {dict.level_veteran_athlete}
              </span>
            </div>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]">
            <div
              className="h-full rounded-full bg-[color:var(--color-text-strong)]"
              style={{ width: `${LEVEL_PCT}%` }}
            />
          </div>
          <span className="text-2xs text-[color:var(--color-label)]">
            ~ {LEVEL_XP_LEFT} XP para subir a nivel {LEVEL + 1}
          </span>
        </div>

        <span
          aria-hidden
          className="hidden w-px self-stretch bg-[color:var(--color-border)] md:block"
        />

        <div className="flex shrink-0 gap-6">
          <HeroFigure
            value={String(STREAK_DAYS)}
            unit={dict.streak_days_unit}
            label={dict.streak_label}
            foot={`${dict.streak_best} · ${STREAK_BEST} ${dict.streak_days_unit}`}
          />
          <HeroFigure
            value={String(unlocked.length)}
            unit={`/ ${achievements.length}`}
            label={dict.badges_label}
            foot={`${pending.length} ${dict.badges_pending}`}
          />
        </div>
      </section>

      {pending.length > 0 && (
        <Card title="Lo que tienes a medias" subtitle="Ordenado por lo cerca que está">
          <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {pending.map((a) => (
              <AchievementBadge key={a.id} achievement={a} />
            ))}
          </ul>
        </Card>
      )}

      <Card title="Conseguidas" subtitle={`${unlocked.length} insignias`}>
        <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {unlocked.map((a) => (
            <AchievementBadge key={a.id} achievement={a} />
          ))}
        </ul>
      </Card>

      <Card title="Leaderboards" subtitle="Tu posición en distintos contextos">
        <ul className="flex flex-col">
          <LeaderRow scope="Club" rank={3} total={142} />
          <LeaderRow scope="Edad 35-44" rank={48} total={1248} />
          <LeaderRow scope="Running global" rank={2044} total={38612} />
        </ul>
      </Card>
    </div>
  );
}

/** Una cifra de apoyo de la banda. Rótulo arriba, cifra, y el contexto debajo. */
function HeroFigure({
  value,
  unit,
  label,
  foot,
}: {
  value: string;
  unit: string;
  label: string;
  foot: string;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-2xs font-bold uppercase tracking-widest text-[color:var(--color-label)]">
        {label}
      </span>
      <span className="flex items-baseline gap-1">
        <span className="font-[family-name:var(--font-display)] text-[26px] font-extrabold leading-none tabular-nums text-[color:var(--color-text-strong)]">
          {value}
        </span>
        <span className="text-2xs text-[color:var(--color-text-muted)]">{unit}</span>
      </span>
      <span className="text-2xs text-[color:var(--color-label)]">{foot}</span>
    </div>
  );
}

/**
 * Colores de tier de insignia. Antes eran cinco `oklch(...)` escritos a mano dentro
 * del componente: cinco colores del producto que no existían en ningún sitio más y
 * que nadie podía cambiar desde el tema. Ahora son tokens (`--color-tier-*`,
 * declarados en app/theme.css) y aquí solo queda su nombre.
 */
const TIER_TOKENS: Record<string, { bg: string; text: string; ring: string }> = {
  unique: {
    bg: 'var(--color-tier-unique)',
    text: 'var(--color-surface)',
    ring: 'var(--color-tier-unique-ring)',
  },
  bronze: {
    bg: 'var(--color-tier-bronze)',
    text: 'var(--color-surface)',
    ring: 'var(--color-tier-bronze-ring)',
  },
  silver: {
    bg: 'var(--color-tier-silver)',
    text: 'var(--color-surface)',
    ring: 'var(--color-tier-silver-ring)',
  },
  gold: {
    bg: 'var(--color-tier-gold)',
    text: 'var(--color-surface)',
    ring: 'var(--color-tier-gold-ring)',
  },
  diamond: {
    bg: 'var(--color-tier-diamond)',
    text: 'var(--color-surface)',
    ring: 'var(--color-tier-diamond-ring)',
  },
};

function AchievementBadge({ achievement }: { achievement: Achievement }) {
  const tier = TIER_TOKENS[achievement.tier] ?? TIER_TOKENS.bronze!;
  const locked = !achievement.unlocked;
  return (
    <li
      className={cn(
        'group flex items-center gap-3 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3 transition-colors duration-150 hover:border-[color:var(--color-text-faint)]',
      )}
    >
      {/*
        Disco NEUTRO y aro de tier. Antes el disco iba relleno del color del rango, y con
        cinco rangos —único, oro, plata, bronce, diamante— la rejilla era un bodegón donde
        el rango dejaba de leerse porque los ocho círculos gritaban a la vez. Como aro se
        distingue igual y el icono, que es lo que dice DE QUÉ es la insignia, recupera el
        protagonismo.
      */}
      <span
        className={cn(
          'inline-flex size-11 shrink-0 items-center justify-center rounded-full',
          locked
            ? 'bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-faint)]'
            : 'bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-strong)]',
        )}
        style={locked ? undefined : { boxShadow: `inset 0 0 0 2px ${tier.bg}` }}
      >
        <Icon name={ACHIEVEMENT_ICON[achievement.category] ?? 'trophy'} size={22} />
      </span>

      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span
          className={cn(
            'truncate text-[13px] font-bold leading-tight',
            locked
              ? 'text-[color:var(--color-text-muted)]'
              : 'text-[color:var(--color-text-strong)]',
          )}
        >
          {achievement.title}
        </span>
        <span className="text-2xs leading-snug text-[color:var(--color-label)]">
          {achievement.description}
        </span>
        {locked && typeof achievement.progressPct === 'number' && (
          <span className="mt-1 flex items-center gap-1.5">
            <span className="h-1 flex-1 overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]">
              <span
                className="block h-full rounded-full bg-[color:var(--color-text-strong)]"
                style={{ width: `${achievement.progressPct}%` }}
              />
            </span>
            <span className="shrink-0 text-2xs font-bold tabular-nums text-[color:var(--color-text-muted)]">
              {achievement.progressPct}%
            </span>
          </span>
        )}
      </div>
    </li>
  );
}

/**
 * Una fila de clasificación. Eran tres chapas grises sueltas con el puesto y poco más:
 * «2 044.º de 38 612» no dice si eso es bueno. El percentil sí, y la barra lo enseña sin
 * leer — que es lo que convierte un número en una posición.
 */
function LeaderRow({ scope, rank, total }: { scope: string; rank: number; total: number }) {
  const topPct = Math.max(1, Math.round((rank / total) * 100));
  const fmt = new Intl.NumberFormat('es-ES');

  return (
    // TRES ANCHOS FIJOS Y UNA BARRA QUE NO PUEDE ENCOGER MÁS.
    //
    // La fila iba `flex` sin permiso para partirse, con `w-32 + w-20 + w-40` en `shrink-0`:
    // 322 px de anchos fijos más 36 de huecos = 358, y en móvil la tarjeta da 336. La barra
    // llevaba `flex-1 min-w-0`, así que era la única que cedía —hasta 0— y aun así faltaban
    // 22 px: la fila desbordaba y «de 38.612» se salía de la tarjeta.
    //
    // La barra es lo único de esta fila que no es un dato sino una imagen del dato, así que
    // es lo que baja de línea: en estrecho ocupa su propio renglón a lo ancho (que además
    // es donde mejor se lee una proporción) y desde 640 px vuelve a su sitio entre la
    // posición y el contexto.
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-[color:var(--color-border-soft)] py-2.5 last:border-b-0">
      <span className="w-32 shrink-0 truncate text-2xs font-bold uppercase tracking-widest text-[color:var(--color-label)]">
        {scope}
      </span>
      <span className="flex w-20 shrink-0 items-baseline gap-0.5">
        <span className="font-[family-name:var(--font-display)] text-lg font-extrabold leading-none tabular-nums text-[color:var(--color-text-strong)]">
          {fmt.format(rank)}
        </span>
        <span className="text-2xs text-[color:var(--color-text-muted)]">.º</span>
      </span>
      <span className="order-last h-1 w-full min-w-0 basis-full overflow-hidden rounded-full bg-[color:var(--color-surface-inset)] sm:order-none sm:w-auto sm:flex-1 sm:basis-0">
        <span
          className="block h-full rounded-full bg-[color:var(--color-text-strong)]"
          style={{ width: `${Math.max(2, 100 - topPct)}%` }}
        />
      </span>
      <span className="ml-auto shrink-0 text-right text-2xs text-[color:var(--color-text-muted)] sm:ml-0 sm:w-40">
        Top {topPct}% de {fmt.format(total)}
      </span>
    </li>
  );
}

// ─── Helpers ────────────────────────────────────────────────────────────────

const SPORT_LABELS: Record<SportCode, string> = {
  swimming: 'Natación',
  cycling: 'Ciclismo',
  running: 'Carrera',
  triathlon: 'Triatlón',
  strength: 'Fuerza',
  trail: 'Trail',
  kayak: 'Kayak',
  hiking: 'Senderismo',
};

function labelForSport(s: SportCode): string {
  return SPORT_LABELS[s] ?? s;
}
