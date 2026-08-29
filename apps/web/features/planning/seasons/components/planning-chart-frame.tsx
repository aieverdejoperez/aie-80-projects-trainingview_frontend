'use client';

import { LOAD_METRIC_COLORS } from '@/lib/planning-palette';
import { TabBar, tabPanelProps } from '@/shared/ui';
import { differenceInDays, format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { BarChart3 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { mesoColor, microColor } from '../lib/planning-colors';
import { usePlanningCreatorStore } from '../store';

type ChartType = 'volume_time' | 'zone_intensity' | 'metrics';

const CHART_TABS: Array<{ key: ChartType; label: string }> = [
  { key: 'volume_time', label: 'Volumen × Tiempo' },
  { key: 'zone_intensity', label: 'Zona × Intensidad' },
  { key: 'metrics', label: '+ Métrica' },
];

const LOAD_LEGEND = [
  { color: LOAD_METRIC_COLORS.neuromuscular, label: 'Neuromuscular' },
  { color: LOAD_METRIC_COLORS.cardiovascular, label: 'Cardiovascular' },
  { color: LOAD_METRIC_COLORS.metabolic, label: 'Metabólico' },
];

export function PlanningChartFrame() {
  const [chartType, setChartType] = useState<ChartType>('volume_time');

  const activeTab = CHART_TABS.find((t) => t.key === chartType)!;

  return (
    <div
      className="overflow-hidden rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)] transition-shadow duration-200 hover:shadow-[var(--shadow-md)]"
      data-component-id="CMP-R013-INTERACTIVE-CHART"
    >
      <header className="flex flex-wrap items-center gap-3 border-b border-[color:var(--color-border)] px-4 py-2">
        <span className="shrink-0 text-xs font-bold uppercase tracking-wide text-[color:var(--color-text-strong)]">
          CARGA · BLOQUE HASTA META
        </span>

        {/* QUÉ GRÁFICO SE VE. La activa sólo cambiaba el COLOR DEL BORDE —lima frente a
            gris, 1 px de diferencia—: sobre una cabecera que ya tiene tres líneas de
            leyenda de colores, ese borde es indistinguible, y el chart de debajo cambiaba
            entero sin que se viera de dónde. Además no había ni `role="tab"` ni
            `aria-selected`: para un lector de pantalla eran tres botones cualesquiera y el
            cambio del panel no se anunciaba. La cápsula marca el activo por relieve, que se
            ve aunque la cabecera esté llena de color. */}
        <div className="flex flex-1 items-center justify-center">
          <TabBar
            id="planning-chart"
            ariaLabel="Gráfico de carga"
            eventId="planning.chart.tab.select"
            value={chartType}
            onChange={setChartType}
            tabs={CHART_TABS}
          />
        </div>

        <div className="flex shrink-0 items-center gap-3">
          {LOAD_LEGEND.map((item) => (
            <span
              key={item.label}
              className="flex items-center gap-1.5 text-3xs text-[color:var(--color-text-muted)]"
            >
              <span
                className="inline-block h-[2px] w-5 rounded-full"
                style={{ backgroundColor: item.color }}
                aria-hidden
              />
              {item.label}
            </span>
          ))}
        </div>
      </header>

      <div {...tabPanelProps('planning-chart', chartType)} className="tv-fade-up p-5">
        {chartType === 'volume_time' ? (
          <VolumeTimeChart />
        ) : (
          <PendingChart label={activeTab.label} />
        )}
      </div>
    </div>
  );
}

const CHART_HEIGHT = 240;
const Y_TICKS = 4;
const PLOT_LEFT_PX = 80;

function VolumeTimeChart() {
  const planning = usePlanningCreatorStore((s) => s.active);

  const seasonStart = useMemo(
    () => parseISO(planning.start_date ?? new Date().toISOString()),
    [planning.start_date],
  );
  const seasonEnd = useMemo(() => {
    const start = parseISO(planning.start_date ?? new Date().toISOString());
    const end = parseISO(planning.end_date ?? new Date().toISOString());
    if (end < start) {
      const fallback = new Date(start);
      fallback.setFullYear(fallback.getFullYear() + 1);
      return fallback;
    }
    return end;
  }, [planning.start_date, planning.end_date]);
  const seasonDays = Math.max(1, differenceInDays(seasonEnd, seasonStart) + 1);

  const microVolumes = useMemo(() => {
    const all: Array<{
      microId: string;
      macroIdx: number;
      mesoIdx: number;
      microIdx: number;
      offsetPct: number;
      widthPct: number;
      volume: number;
      label: string;
    }> = [];
    planning.macrocycles.forEach((macro, macroIdx) => {
      macro.mesocycles.forEach((meso, mesoIdx) => {
        meso.microcycles.forEach((micro, microIdx) => {
          const start = parseISO(micro.start_date);
          const end = parseISO(micro.end_date);
          const offsetPct = clampPct((differenceInDays(start, seasonStart) / seasonDays) * 100);
          const widthPct = Math.max(
            0.8,
            clampPct((Math.max(1, differenceInDays(end, start) + 1) / seasonDays) * 100),
          );
          const volume = micro.days.reduce(
            (acc, d) => acc + d.sessions.reduce((a, s) => a + s.duration_min, 0),
            0,
          );
          all.push({
            microId: micro.id,
            macroIdx,
            mesoIdx,
            microIdx,
            offsetPct,
            widthPct,
            volume,
            label: micro.name,
          });
        });
      });
    });
    return all;
  }, [planning.macrocycles, seasonStart, seasonDays]);

  const maxVolume = useMemo(() => {
    const m = microVolumes.reduce((acc, v) => Math.max(acc, v.volume), 0);
    return Math.max(60, m);
  }, [microVolumes]);

  const mesoBands = useMemo(() => {
    const out: Array<{
      id: string;
      macroIdx: number;
      mesoIdx: number;
      offsetPct: number;
      widthPct: number;
    }> = [];
    planning.macrocycles.forEach((macro, macroIdx) => {
      macro.mesocycles.forEach((meso, mesoIdx) => {
        out.push({
          id: meso.id,
          macroIdx,
          mesoIdx,
          offsetPct: clampPct(
            (differenceInDays(parseISO(meso.start_date), seasonStart) / seasonDays) * 100,
          ),
          widthPct: clampPct(
            (Math.max(1, differenceInDays(parseISO(meso.end_date), parseISO(meso.start_date)) + 1) /
              seasonDays) *
              100,
          ),
        });
      });
    });
    return out;
  }, [planning.macrocycles, seasonStart, seasonDays]);

  if (planning.macrocycles.length === 0) {
    return (
      <div className="flex min-h-[180px] items-center justify-center rounded-[var(--radius-md)] border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-4 py-8 text-center">
        <p className="max-w-[320px] text-xs leading-snug text-[color:var(--color-text-muted)]">
          Crea un macrociclo para ver el volumen de entrenamiento distribuido en el tiempo.
        </p>
      </div>
    );
  }

  const yTicks = Array.from({ length: Y_TICKS + 1 }, (_, i) => {
    const value = (maxVolume / Y_TICKS) * i;
    return { value, pct: (i / Y_TICKS) * 100 };
  });

  const totalVolume = microVolumes.reduce((acc, m) => acc + m.volume, 0);

  return (
    <div className="space-y-3">
      <div className="relative w-full" style={{ height: `${CHART_HEIGHT}px` }}>
        <div className="absolute inset-y-0 left-0 pr-3" style={{ width: `${PLOT_LEFT_PX}px` }}>
          {yTicks.map(({ value, pct }) => (
            <div
              key={pct}
              className="absolute right-3 -translate-y-1/2 text-right text-2xs tabular-nums text-[color:var(--color-text-muted)]"
              style={{ bottom: `${pct}%` }}
            >
              {formatMinutes(value)}
            </div>
          ))}
        </div>

        <div
          className="absolute inset-y-0 right-0 overflow-hidden rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)]"
          style={{ left: `${PLOT_LEFT_PX}px` }}
        >
          {mesoBands.map((band) => (
            <div
              key={`meso-fade-${band.id}`}
              className="absolute inset-y-0"
              style={{
                left: `${band.offsetPct}%`,
                width: `${band.widthPct}%`,
                backgroundColor: mesoColor(band.macroIdx, band.mesoIdx),
                opacity: 0.12,
              }}
              aria-hidden="true"
            />
          ))}

          {yTicks.slice(1).map(({ pct }) => (
            <span
              key={`gridline-${pct}`}
              className="pointer-events-none absolute inset-x-0 h-px bg-[color:var(--color-border-soft)]"
              style={{ bottom: `${pct}%` }}
              aria-hidden="true"
            />
          ))}

          {microVolumes.map((m) => {
            const heightPct = (m.volume / maxVolume) * 100;
            return (
              <div
                key={m.microId}
                className="group absolute bottom-0 flex flex-col items-stretch overflow-hidden rounded-t-sm shadow-[var(--shadow-sm)] transition-all duration-150 hover:shadow-[var(--shadow-md)]"
                style={{
                  left: `${m.offsetPct}%`,
                  width: `${m.widthPct}%`,
                  height: `${Math.max(0.5, heightPct)}%`,
                  backgroundColor: microColor(m.macroIdx, m.mesoIdx, m.microIdx),
                }}
                title={`${m.label} · ${formatMinutes(m.volume)}`}
                aria-label={`${m.label}, ${formatMinutes(m.volume)} de volumen`}
              >
                {heightPct > 12 && (
                  <span className="self-center px-1 pt-1 text-3xs font-semibold tabular-nums text-[color:var(--color-on-zone)]">
                    {formatMinutes(m.volume)}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="relative h-5 overflow-hidden" style={{ marginLeft: `${PLOT_LEFT_PX}px` }}>
        {buildMonthLabels(seasonStart, seasonEnd).map((m, idx) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: Fixed labels, array index is safe here
          <span
            key={`xlabel-${idx}`}
            className="absolute top-0 -translate-x-1/2 text-3xs font-semibold uppercase tracking-wide text-[color:var(--color-text-muted)]"
            style={{ left: `${m.pct}%` }}
          >
            {m.label}
          </span>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[color:var(--color-border-soft)] pt-2">
        <span className="text-2xs text-[color:var(--color-text-muted)]">
          <strong className="font-semibold text-[color:var(--color-text)]">
            {microVolumes.length}
          </strong>{' '}
          microciclos
          <span className="mx-1.5 text-[color:var(--color-border)]">·</span>
          volumen total{' '}
          <strong className="font-semibold text-[color:var(--color-text)]">
            {formatMinutes(totalVolume)}
          </strong>
          <span className="mx-1.5 text-[color:var(--color-border)]">·</span>
          pico{' '}
          <strong className="font-semibold text-[color:var(--color-text)]">
            {formatMinutes(maxVolume)}
          </strong>{' '}
          / micro
        </span>
      </div>
    </div>
  );
}

function PendingChart({ label }: { label: string }) {
  return (
    <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-[var(--radius-md)] border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-4 py-10 text-center">
      <BarChart3 className="h-6 w-6 text-[color:var(--color-text-faint)]" />
      <p className="text-sm font-semibold text-[color:var(--color-text-strong)]">{label}</p>
      <p className="max-w-[320px] text-xs leading-snug text-[color:var(--color-text-muted)]">
        Esta gráfica todavía no está disponible. La diseñaremos próximamente con la misma lógica
        jerárquica macro / meso / micro.
      </p>
    </div>
  );
}

function clampPct(p: number): number {
  if (Number.isNaN(p) || !Number.isFinite(p)) return 0;
  return Math.min(100, Math.max(0, p));
}

function formatMinutes(min: number): string {
  if (min === 0) return '0';
  const hours = Math.floor(min / 60);
  const remM = Math.round(min % 60);
  if (hours === 0) return `${remM}m`;
  if (remM === 0) return `${hours}h`;
  return `${hours}h${remM}m`;
}

function buildMonthLabels(start: Date, end: Date): Array<{ label: string; pct: number }> {
  const totalDays = Math.max(1, differenceInDays(end, start) + 1);
  const out: Array<{ label: string; pct: number }> = [];
  const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
  while (cursor <= end) {
    const offsetDays = Math.max(0, differenceInDays(cursor, start));
    out.push({
      label: format(cursor, 'MMM', { locale: es }),
      pct: (offsetDays / totalDays) * 100,
    });
    cursor.setMonth(cursor.getMonth() + 1);
  }
  return out;
}
