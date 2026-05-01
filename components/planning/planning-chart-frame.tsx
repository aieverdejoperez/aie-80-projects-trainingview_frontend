'use client';

// CMP-R013-INTERACTIVE-CHART
// Marco interactivo con header (toggle minimizar + selector de tipo de gráfica)
// y body colapsable. La primera gráfica disponible es "Volumen / Tiempo":
// muestra la estructura macro/meso en el fondo y los microciclos como columnas
// verticales con altura proporcional al volumen total de sesiones.

import { differenceInDays, format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { BarChart3, ChevronDown, ChevronUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  macroColor,
  mesoColor,
  microColor,
  softColor,
} from '@/lib/data/planning-colors';
import { usePlanningStore } from '@/lib/data/planning-store';
import { cn } from '@/lib/utils/cn';

type ChartType = 'volume_time' | 'distance_time' | 'load_time';

const CHART_OPTIONS: Array<{ value: ChartType; label: string }> = [
  { value: 'volume_time', label: 'Volumen / Tiempo' },
  { value: 'distance_time', label: 'Distancia / Tiempo' },
  { value: 'load_time', label: 'Carga / Tiempo' },
];

export function PlanningChartFrame() {
  const [collapsed, setCollapsed] = useState(false);
  const [chartType, setChartType] = useState<ChartType>('volume_time');

  const activeOption = CHART_OPTIONS.find((o) => o.value === chartType)!;

  return (
    <div
      className="overflow-hidden rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)] transition-shadow duration-200 hover:shadow-[var(--shadow-md)]"
      data-component-id="CMP-R013-INTERACTIVE-CHART"
    >
      <header className="flex items-center gap-3 border-b border-[color:var(--color-border)] px-5 py-3">
        <button
          type="button"
          onClick={() => setCollapsed((v) => !v)}
          aria-label={collapsed ? 'Expandir gráfica' : 'Minimizar gráfica'}
          aria-expanded={!collapsed}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition-colors duration-150 hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
        >
          {collapsed ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronUp className="h-4 w-4" />
          )}
        </button>

        <div className="flex flex-1 items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary)]">
            <BarChart3 className="h-4 w-4" />
          </span>
          <h3 className="text-[13px] font-semibold text-[color:var(--color-text-strong)]">
            {activeOption.label}
          </h3>
        </div>

        <div className="w-[200px]">
          <Select
            value={chartType}
            onValueChange={(v: string) => setChartType(v as ChartType)}
          >
            <SelectTrigger aria-label="Seleccionar tipo de gráfica">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CHART_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </header>

      {!collapsed && (
        <div className="tv-fade-up p-5">
          {chartType === 'volume_time' ? (
            <VolumeTimeChart />
          ) : (
            <PendingChart label={activeOption.label} />
          )}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// VolumeTimeChart — fondo apilado macro/meso + columnas micro por volumen total
// ─────────────────────────────────────────────────────────────────────────────

const CHART_HEIGHT = 240;
const Y_TICKS = 4;

// Offset izquierdo idéntico al SeasonRoadmap. El roadmap usa un span con
// `w-[80px] pr-3` y el track empieza inmediatamente después → 80px exactos.
// Aquí mantenemos esa misma X de inicio para que la gráfica y el roadmap
// estén verticalmente simétricos: mismo punto de inicio del plot area.
const PLOT_LEFT_PX = 80;

function VolumeTimeChart() {
  const planning = usePlanningStore((s) => s.active);

  const seasonStart = useMemo(
    () => parseISO(planning.start_date),
    [planning.start_date],
  );
  const seasonEnd = useMemo(
    () => parseISO(planning.end_date),
    [planning.end_date],
  );
  const seasonDays = Math.max(1, differenceInDays(seasonEnd, seasonStart));

  // Volumen total de cada micro (suma de duration_min de todas sus sesiones)
  // y máximo absoluto para escalar el eje Y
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
          const offsetPct = clampPct(
            (differenceInDays(start, seasonStart) / seasonDays) * 100,
          );
          const widthPct = Math.max(
            0.8,
            clampPct(
              (Math.max(1, differenceInDays(end, start)) / seasonDays) * 100,
            ),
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
    // Mínimo escala 60min (1h) para que no se vea aplastado cuando hay poco
    return Math.max(60, m);
  }, [microVolumes]);

  // Bandas de fondo: macros y mesos
  const macroBands = useMemo(
    () =>
      planning.macrocycles.map((macro, macroIdx) => ({
        id: macro.id,
        macroIdx,
        offsetPct: clampPct(
          (differenceInDays(parseISO(macro.start_date), seasonStart) /
            seasonDays) *
            100,
        ),
        widthPct: clampPct(
          (Math.max(
            1,
            differenceInDays(
              parseISO(macro.end_date),
              parseISO(macro.start_date),
            ),
          ) /
            seasonDays) *
            100,
        ),
      })),
    [planning.macrocycles, seasonStart, seasonDays],
  );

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
            (differenceInDays(parseISO(meso.start_date), seasonStart) /
              seasonDays) *
              100,
          ),
          widthPct: clampPct(
            (Math.max(
              1,
              differenceInDays(
                parseISO(meso.end_date),
                parseISO(meso.start_date),
              ),
            ) /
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
        <p className="max-w-[320px] text-[12px] leading-snug text-[color:var(--color-text-muted)]">
          Crea un macrociclo para ver el volumen de entrenamiento distribuido en
          el tiempo.
        </p>
      </div>
    );
  }

  // Y-ticks distribuidos uniformes (0, ¼, ½, ¾, max)
  const yTicks = Array.from({ length: Y_TICKS + 1 }, (_, i) => {
    const value = (maxVolume / Y_TICKS) * i;
    return { value, pct: (i / Y_TICKS) * 100 };
  });

  const totalVolume = microVolumes.reduce((acc, m) => acc + m.volume, 0);

  return (
    <div className="space-y-3">
      <div
        className="relative w-full"
        style={{ height: `${CHART_HEIGHT}px` }}
      >
        {/* Eje Y — labels y gridlines. Mismo ancho que el label lateral del
            SeasonRoadmap (80px) con pr-3 interno para el espaciado del texto. */}
        <div
          className="absolute inset-y-0 left-0 pr-3"
          style={{ width: `${PLOT_LEFT_PX}px` }}
        >
          {yTicks.map(({ value, pct }) => (
            <div
              key={pct}
              className="absolute right-3 -translate-y-1/2 text-right text-[10px] tabular-nums text-[color:var(--color-text-muted)]"
              style={{ bottom: `${pct}%` }}
            >
              {formatMinutes(value)}
            </div>
          ))}
        </div>

        {/* Plot area — comienza exactamente en la misma X que los carriles del
            roadmap (92px desde el padre) para alineación vertical exacta. */}
        <div
          className="absolute inset-y-0 right-0 overflow-hidden rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)]"
          style={{ left: `${PLOT_LEFT_PX}px` }}
        >
          {/* Capa 0 — bandas de macros (lightness alta, fondo) */}
          {macroBands.map((band) => (
            <div
              key={`macro-bg-${band.id}`}
              className="absolute inset-y-0"
              style={{
                left: `${band.offsetPct}%`,
                width: `${band.widthPct}%`,
                backgroundColor: softColor(band.macroIdx),
              }}
            />
          ))}

          {/* Capa 1 — bandas de mesos (más saturadas, top 30%) */}
          {mesoBands.map((band) => (
            <div
              key={`meso-bg-${band.id}`}
              className="absolute top-0 h-[18%]"
              style={{
                left: `${band.offsetPct}%`,
                width: `${band.widthPct}%`,
                backgroundColor: mesoColor(band.macroIdx, band.mesoIdx),
                opacity: 0.85,
              }}
            />
          ))}

          {/* Capa 2 — separadores verticales entre macros (línea sutil) */}
          {macroBands.slice(1).map((band) => (
            <span
              key={`macro-divider-${band.id}`}
              className="absolute inset-y-0 w-px bg-[color:var(--color-border)]"
              style={{ left: `${band.offsetPct}%` }}
              aria-hidden="true"
            />
          ))}

          {/* Capa 3 — gridlines horizontales */}
          {yTicks.slice(1).map(({ pct }) => (
            <span
              key={`gridline-${pct}`}
              className="pointer-events-none absolute inset-x-0 h-px bg-[color:var(--color-border-soft)]"
              style={{ bottom: `${pct}%` }}
              aria-hidden="true"
            />
          ))}

          {/* Capa 4 — columnas de microciclos por volumen */}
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
                  <span className="self-center px-1 pt-1 text-[9px] font-semibold tabular-nums text-white">
                    {formatMinutes(m.volume)}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Eje X — meses (alineado con plot area, mismo offset que el plot) */}
      <div
        className="relative h-5 overflow-hidden"
        style={{ marginLeft: `${PLOT_LEFT_PX}px` }}
      >
        {buildMonthLabels(seasonStart, seasonEnd).map((m, idx) => (
          <span
            key={`xlabel-${idx}`}
            className="absolute top-0 -translate-x-1/2 text-[9px] font-semibold uppercase tracking-wide text-[color:var(--color-text-muted)]"
            style={{ left: `${m.pct}%` }}
          >
            {m.label}
          </span>
        ))}
      </div>

      {/* Stats bottom */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[color:var(--color-border-soft)] pt-2">
        <span className="text-[11px] text-[color:var(--color-text-muted)]">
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

// ─────────────────────────────────────────────────────────────────────────────
// PendingChart — placeholder genérico para los tipos aún no implementados
// ─────────────────────────────────────────────────────────────────────────────

function PendingChart({ label }: { label: string }) {
  return (
    <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-[var(--radius-md)] border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-4 py-10 text-center">
      <BarChart3 className="h-6 w-6 text-[color:var(--color-text-faint)]" />
      <p className="text-[13px] font-semibold text-[color:var(--color-text-strong)]">
        {label}
      </p>
      <p className="max-w-[320px] text-[12px] leading-snug text-[color:var(--color-text-muted)]">
        Esta gráfica todavía no está disponible. La diseñaremos próximamente
        con la misma lógica jerárquica macro / meso / micro.
      </p>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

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

function buildMonthLabels(
  start: Date,
  end: Date,
): Array<{ label: string; pct: number }> {
  const totalDays = Math.max(1, differenceInDays(end, start));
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
