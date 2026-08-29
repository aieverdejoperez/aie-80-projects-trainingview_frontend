'use client';

// R011 Calendar — panel "Métricas generales" inferior. Replica Figma:
// - Tabs Semana/Mes/Temporada/Personalizado
// - Training Load (Carga por día, barras stacked por deporte)
// - Calorías quemadas (sparkline + total)
// - Zonas de intensidad (Z1-Z5 horizontales)
// - Tendencia 6 semanas (Carga|Distancia|Horas)
// - Progreso temporada (objetivo + 3 deportes)

import { ActivityIcon } from '@/components/ui/sport-icon';
import {
  getCaloriesByDay,
  getSeasonProgress,
  getSeasons,
  getSportLoadByDay,
  getTrend6Weeks,
  getZoneDistribution,
} from '@/lib/data/calendar-mocks';
import { useCalendarStore } from '@/lib/data/calendar-store';
import type { ActivityType, MetricsRange } from '@/lib/data/calendar-types';
import { formatDuration, getActivityMeta, startOfWeek, zoneColor } from '@/lib/data/calendar-utils';
import { cn } from '@/lib/utils/cn';
import { TabBar, tabPanelProps } from '@/shared/ui';
import { Flame, TrendingUp } from 'lucide-react';
import { useMemo } from 'react';

const SPORT_STACK_ORDER: ActivityType[] = ['swimming', 'cycling', 'running', 'strength'];

const RANGE_TABS: ReadonlyArray<{ id: MetricsRange; label: string }> = [
  { id: 'week', label: 'Semana' },
  { id: 'month', label: 'Mes' },
  { id: 'season', label: 'Temporada' },
  { id: 'custom', label: 'Personalizado' },
];

export function MetricsPanel() {
  const currentDate = useCalendarStore((s) => s.currentDate);
  const range = useCalendarStore((s) => s.metricsRange);
  const setRange = useCalendarStore((s) => s.setMetricsRange);
  const seasonId = useCalendarStore((s) => s.seasonId);

  const weekStart = useMemo(() => startOfWeek(currentDate), [currentDate]);
  const sportLoad = useMemo(() => getSportLoadByDay(weekStart), [weekStart]);
  const calories = useMemo(() => getCaloriesByDay(weekStart), [weekStart]);
  const zones = useMemo(() => getZoneDistribution(), []);
  const trend = useMemo(() => getTrend6Weeks(weekStart), [weekStart]);
  const progress = useMemo(() => getSeasonProgress(), []);
  const totalTss = sportLoad.reduce((acc, d) => acc + d.load?.cardiovascular, 0);
  const totalKcal = calories.reduce((acc, d) => acc + d.kcal, 0);
  const seasonGoal = getSeasons().find((s) => s.id === seasonId)?.goal;

  return (
    <section
      className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6"
      data-component-id="CMP-R011.C001-CAL-MetricsPanel"
      aria-label="Métricas generales"
    >
      <header className="mb-5 flex flex-wrap items-center gap-3">
        <h2 className="font-[family-name:var(--font-display)] text-xl font-bold tracking-normal text-[color:var(--color-text-strong)]">
          Métricas generales
        </h2>
        {/* Semana · Mes · Temporada · Personalizado. ERA una tercera versión de la cápsula
            gris —`rounded-md`, `gap-0.5`, pastilla de 28 px—, distinta a la de la barra del
            calendario que está tres centímetros más arriba en la misma pantalla. Dos cápsulas
            casi iguales en la misma vista es lo que hace que la app parezca dos productos.
            Y anunciaba `role="tablist"` sin responder a las flechas; `TabBar` sí. */}
        <TabBar
          className="ml-auto"
          id="metrics"
          ariaLabel="Rango de métricas"
          eventId="planning.calendar.tab.select"
          value={range}
          onChange={setRange}
          tabs={RANGE_TABS.map((t) => ({ key: t.id, label: t.label }))}
        />
      </header>

      {/* La rejilla de gráficos ES el panel del rango: al cambiar de pestaña cambia entera.
          `tabPanelProps` escribe el par id ↔ `aria-labelledby` una sola vez, que es la parte
          que faltaba aquí: las pestañas se anunciaban sin decir qué región gobiernan. */}
      <div {...tabPanelProps('metrics', range)} className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Training Load */}
        <article className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4">
          <header className="mb-3 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
              Training Load
            </span>
            <span className="font-mono text-xs font-semibold text-[color:var(--color-text-strong)]">
              {totalTss} Carga
            </span>
          </header>
          <p className="mb-3 text-2xs text-[color:var(--color-text-muted)]">
            Carga por día · Últimos 7 días (apilado por deporte)
          </p>
          <SportStackedChart data={sportLoad} />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            {SPORT_STACK_ORDER.map((sport) => {
              const meta = getActivityMeta(sport);
              return (
                <div key={sport} className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-sm" style={{ background: meta.color }} />
                  <span className="text-2xs text-[color:var(--color-text-muted)]">
                    {meta.short}
                  </span>
                </div>
              );
            })}
          </div>
        </article>

        {/* Calorías */}
        <article className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4">
          <header className="mb-3 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
              Calorías quemadas
            </span>
            <span className="flex items-center gap-1 rounded-full bg-[color:var(--color-accent-soft)] px-1.5 py-0.5 font-mono text-2xs font-semibold text-[color:var(--color-olive)]">
              <TrendingUp size={10} strokeWidth={2.5} />
              +5.3%
            </span>
          </header>
          <div className="mb-1 flex items-baseline gap-2">
            <span className="font-[family-name:var(--font-display)] text-3xl font-bold leading-none text-[color:var(--color-text-strong)]">
              {totalKcal.toLocaleString('es-ES')}
            </span>
            <span className="font-mono text-2xs text-[color:var(--color-text-muted)]">
              kcal · 7 días
            </span>
          </div>
          <CaloriesSparkline data={calories} />
        </article>

        {/* Zonas */}
        <article className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4">
          <header className="mb-3 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
              Zonas de intensidad
            </span>
            <span className="font-mono text-2xs text-[color:var(--color-text-muted)]">
              {Math.round(zones.reduce((s, z) => s + z.pct, 0))}%
            </span>
          </header>
          <div className="flex flex-col gap-2.5">
            {zones.map((z) => (
              <div key={z.zone} className="flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2 text-2xs">
                  <span className="text-[color:var(--color-text)]">
                    <span
                      className="mr-1.5 inline-block h-2 w-2 rounded-sm"
                      style={{ background: zoneColor(z.zone) }}
                    />
                    {z.zone} · {z.label}
                  </span>
                  <div className="flex items-baseline gap-2">
                    <span className="font-mono text-2xs text-[color:var(--color-text-muted)]">
                      {formatDuration(z.durationMin)}
                    </span>
                    <span className="font-mono text-2xs font-semibold text-[color:var(--color-text-strong)]">
                      {z.pct}%
                    </span>
                  </div>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]">
                  <div
                    className="h-full rounded-full tv-bar-grow"
                    style={{
                      width: `${z.pct * 2.5}%`,
                      background: zoneColor(z.zone),
                      maxWidth: '100%',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </article>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Tendencia 6 semanas */}
        <article className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4">
          <header className="mb-3 flex items-center gap-2">
            <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
              Tendencia — Últimas 6 semanas
            </span>
          </header>
          <TrendBars data={trend} />
          <div className="mt-3 grid grid-cols-4 gap-2">
            <KpiPill label="Ramp 4W" value="+12%" tone="up" />
            <KpiPill label="Carga NM" value="68" tone="up" hint="↗ +4" />
            <KpiPill label="Carga CV" value="82" tone="warn" hint="↗ +6" />
            <KpiPill label="Carga MET" value="-14" tone="warn" hint="en carga" />
          </div>
        </article>

        {/* Progreso temporada */}
        <article className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4">
          <header className="mb-3 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
              Progreso temporada
            </span>
            <span className="rounded-full bg-[color:var(--color-accent-soft)] px-2 py-0.5 font-mono text-2xs font-semibold text-[color:var(--color-olive)]">
              En ritmo
            </span>
          </header>
          {seasonGoal && (
            <div className="mb-4 flex flex-col gap-2 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
                  <Flame size={11} strokeWidth={2} className="mr-1 inline" />
                  Objetivo · {seasonGoal.name}
                </span>
                <span className="font-mono text-2xs text-[color:var(--color-text-muted)]">
                  {new Date(seasonGoal.date).toLocaleDateString('es-ES', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]">
                <div
                  className="h-full rounded-full tv-bar-grow"
                  style={{
                    width: '52%',
                    background: 'linear-gradient(90deg, var(--color-primary), var(--color-accent))',
                  }}
                />
              </div>
              <div className="flex items-center justify-between font-mono text-2xs text-[color:var(--color-text-muted)]">
                <span>Semana 8 de 15</span>
                <span>52% completado</span>
              </div>
            </div>
          )}
          <div className="flex flex-col gap-3">
            {progress.map((p) => {
              const meta = getActivityMeta(p.type);
              const pct = Math.min(100, (p.done / p.goal) * 100);
              return (
                <div key={p.type} className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <span
                      className="flex h-6 w-6 items-center justify-center rounded-md"
                      style={{ background: meta.surface, color: meta.color }}
                    >
                      <ActivityIcon
                        icon={meta.icon}
                        customSportIcon={meta.customSportIcon}
                        size={11}
                        strokeWidth={2}
                      />
                    </span>
                    <span className="text-xs font-medium text-[color:var(--color-text-strong)]">
                      {p.label}
                    </span>
                    <span className="ml-auto font-mono text-2xs text-[color:var(--color-text-muted)]">
                      <span className="text-[color:var(--color-text-strong)] font-semibold">
                        {p.done.toLocaleString('es-ES')}
                      </span>{' '}
                      / {p.goal.toLocaleString('es-ES')} {p.unit}
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]">
                    <div
                      className="h-full rounded-full tv-bar-grow"
                      style={{
                        width: `${pct}%`,
                        background: meta.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </article>
      </div>
    </section>
  );
}

// === Charts ===

function SportStackedChart({
  data,
}: {
  data: ReturnType<typeof getSportLoadByDay>;
}) {
  const max = Math.max(...data.map((d) => d.load?.cardiovascular), 1);
  return (
    <div className="flex h-[110px] items-end gap-2">
      {data.map((d) => {
        const sportSegments = SPORT_STACK_ORDER.map((sport) => ({
          sport,
          load: {
            cardiovascular: d.bySport[sport] ?? 0,
            neuromuscular: 0,
            metabolic: 0,
          },
        })).filter((s) => s.load?.cardiovascular > 0);
        const totalH = (d.load?.cardiovascular / max) * 90;
        return (
          <div key={d.day} className="flex flex-1 flex-col items-center gap-1">
            <span className="font-mono text-3xs font-semibold text-[color:var(--color-text-strong)]">
              {d.load?.cardiovascular}
            </span>
            <div
              className="relative flex w-full flex-col-reverse overflow-hidden rounded-t-md tv-bar-grow"
              style={{
                height: `${Math.max(8, totalH)}px`,
                background: d.load?.cardiovascular === 0 ? 'var(--color-surface-inset)' : undefined,
              }}
              title={`${d.load?.cardiovascular} Carga`}
            >
              {sportSegments.map((seg) => {
                const meta = getActivityMeta(seg.sport);
                const segH = (seg.load?.cardiovascular / d.load?.cardiovascular) * 100;
                return (
                  <div
                    key={seg.sport}
                    style={{
                      height: `${segH}%`,
                      background: meta.color,
                    }}
                  />
                );
              })}
            </div>
            <span className="font-mono text-3xs uppercase text-[color:var(--color-text-faint)]">
              {d.day}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function CaloriesSparkline({
  data,
}: {
  data: ReturnType<typeof getCaloriesByDay>;
}) {
  const max = Math.max(...data.map((d) => d.kcal), 1);
  const points = data.map((d, i) => {
    const x = (i / (data.length - 1)) * 100;
    const y = 100 - (d.kcal / max) * 90;
    return `${x},${y}`;
  });
  return (
    <div className="mt-2">
      <svg
        viewBox="0 0 100 60"
        preserveAspectRatio="none"
        className="h-[60px] w-full"
        role="img"
        aria-label="Tendencia de calorías últimos 7 días"
      >
        <title>Tendencia de calorías últimos 7 días</title>
        <defs>
          <linearGradient id="cal-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-accent)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--color-accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polyline points={`0,60 ${points.join(' ')} 100,60`} fill="url(#cal-grad)" stroke="none" />
        <polyline
          points={points.join(' ')}
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="mt-1 flex items-center justify-between">
        {data.map((d) => (
          <span
            key={d.day}
            className="font-mono text-3xs uppercase text-[color:var(--color-text-faint)]"
          >
            {d.day}
          </span>
        ))}
      </div>
    </div>
  );
}

function TrendBars({
  data,
}: {
  data: ReturnType<typeof getTrend6Weeks>;
}) {
  const max = Math.max(...data.map((d) => d.load?.cardiovascular), 1);
  return (
    <div className="flex h-[100px] items-end gap-2">
      {data.map((d, i) => (
        <div key={d.weekLabel} className="flex flex-1 flex-col items-center gap-1">
          <span className="font-mono text-2xs font-semibold text-[color:var(--color-text-strong)]">
            {d.load?.cardiovascular}
          </span>
          <div
            className="w-full rounded-t-md tv-bar-grow"
            style={{
              height: `${Math.max(8, (d.load?.cardiovascular / max) * 75)}px`,
              background:
                i === data.length - 1
                  ? 'linear-gradient(180deg, var(--color-primary), var(--color-primary-deep))'
                  : 'color-mix(in oklch, var(--color-primary) 35%, transparent)',
            }}
          />
          <span className="font-mono text-3xs uppercase text-[color:var(--color-text-faint)]">
            {d.weekLabel}
          </span>
        </div>
      ))}
    </div>
  );
}

function KpiPill({
  label,
  value,
  tone,
  hint,
}: {
  label: string;
  value: string;
  tone: 'up' | 'down' | 'warn' | 'neutral';
  hint?: string;
}) {
  const TONE = {
    up: 'text-[color:var(--color-success)]',
    down: 'text-[color:var(--color-danger)]',
    warn: 'text-[color:var(--color-warn)]',
    neutral: 'text-[color:var(--color-text-muted)]',
  };
  return (
    <div className="flex flex-col gap-0.5 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 p-2">
      <span className="font-mono text-3xs uppercase tracking-widest text-[color:var(--color-text-faint)]">
        {label}
      </span>
      <div className="flex items-baseline gap-1">
        <span className={cn('font-mono text-base font-bold', TONE[tone])}>{value}</span>
        {hint && (
          <span className="font-mono text-2xs text-[color:var(--color-text-muted)]">{hint}</span>
        )}
      </div>
    </div>
  );
}
