'use client';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils/cn';
import { useState } from 'react';
// figma-frame: /season/[seasonSlug]/calendar
// calendar-view.tsx — visual PURO de la pantalla calendar (Figma node 17183-36319).
//
// Recibe CalendarViewProps y emite eventos; NO importa store ni api/ (guard B8). El diseño
// es de dos columnas: grid de MES (cabeceras L M X J V S D + celdas de día con chips de
// sesión) a la izquierda + sidebar de DETALLE del día a la derecha (sesiones, KPIs, zonas,
// estado de forma, resumen de semana). Copy por useDict, tokens var(--*), primitivas
// canónicas. Geometría/colores fieles al frame (sidebar 380px, grid 6×7, chip icono+texto).

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { Button, Heading, Icon, TabBar } from '@/shared/ui';
import type { CalendarViewTab } from './calendar-view-props';

export function CalendarFilter({ onFilterChange }: { onFilterChange?: (filter: string) => void }) {
  const [filter, setFilter] = useState('Todos');
  const [isOpen, setIsOpen] = useState(false);
  const options = ['Todos', 'Programadas', 'Planificadas', 'Realizadas'];

  return (
    <div className="flex items-center gap-3">
      <Button
        eventId="planning.calendar.toggle_sport_filter"
        variant="ghost"
        size="sm"
        className="text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)]"
      >
        <Icon name="filter" size={16} />
      </Button>

      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button
            eventId="planning.calendar.toggle_sport_filter"
            variant="primary"
            size="sm"
            className="rounded-md px-3 py-1.5 text-xs font-semibold bg-[color:var(--color-text-strong)] text-[color:var(--color-bg)] hover:bg-[color:var(--color-text-strong)]/90 flex items-center gap-1.5"
          >
            {filter}
            <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} size={14} />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-40 p-1.5 flex flex-col gap-0.5 rounded-lg" align="end">
          {options.map((opt) => (
            <button
              key={opt}
              onClick={() => {
                setFilter(opt);
                onFilterChange?.(opt);
                setIsOpen(false);
              }}
              className={cn(
                'text-sm font-semibold px-3 py-2 rounded-md text-left transition-colors',
                filter === opt
                  ? 'bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]'
                  : 'text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]',
              )}
            >
              {opt}
            </button>
          ))}
        </PopoverContent>
      </Popover>
    </div>
  );
}

export function CalendarHeader({
  dateRangeLabel,
  activeTab,
  periodLabel,
  onPrevPeriod,
  onNextPeriod,
  onChangeTab,
  onFilterChange,
  rightExtra,
}: {
  dateRangeLabel: string;
  activeTab: CalendarViewTab;
  periodLabel: string;
  onPrevPeriod: () => void;
  onNextPeriod: () => void;
  onChangeTab: (tab: CalendarViewTab) => void;
  onFilterChange?: (filter: string) => void;
  rightExtra?: React.ReactNode;
}) {
  const t = useDict(PLANNING_DICTIONARIES).calendar;
  const tabLabel: Record<CalendarViewTab, string> = {
    schedule: t.tab_schedule,
    week: t.tab_week,
    month: t.tab_month,
  };

  return (
    // LAS PESTAÑAS CENTRADAS SE COMÍAN LA FECHA.
    //
    // Iban `md:absolute md:left-1/2 md:-translate-x-1/2`: centradas respecto a la cabecera
    // ENTERA y fuera del flujo, así que no ocupaban sitio y nadie les hacía hueco. En
    // cuanto los dos lados crecían, el bloque central se les montaba encima. Medido a
    // 820 px: el título decía «10 ago – 1» y el resto quedaba tapado por «Programación ·
    // Semana · Mes». No era un caso raro —a 820 px la cabecera pide 1070 y hay 788—, es
    // que el centrado absoluto no puede provocar el salto de línea que hacía falta.
    //
    // Ahora las tres piezas están EN EL FLUJO y en su orden visual. `grow` con base
    // automática es lo que arregla el salto: con `flex-1` la base sería 0, el navegador
    // creería que las pestañas no ocupan nada, no partiría la fila y volvería a solaparse.
    // Con base = su contenido, la suma se mide de verdad y los controles de la derecha
    // bajan de línea cuando no caben.
    <header className="relative flex flex-wrap items-center gap-x-4 gap-y-3 py-2">
      {/* Left side: Navigation buttons + Date range */}
      <div className="flex items-center gap-4 w-full md:w-auto">
        {/* Control de navegación */}
        <div className="inline-flex items-center rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1">
          <Button
            eventId="planning.calendar.prev_calendar"
            variant="ghost"
            size="sm"
            onClick={onPrevPeriod}
            className="size-8 rounded-md p-0 flex items-center justify-center text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)]"
          >
            <Icon name="chevron" size={16} className="rotate-180" />
          </Button>
          <div className="px-3 py-1 text-xs font-semibold text-[color:var(--color-text-strong)] min-w-[100px] text-center uppercase">
            {periodLabel}
          </div>
          <Button
            eventId="planning.calendar.next_calendar"
            variant="ghost"
            size="sm"
            onClick={onNextPeriod}
            className="size-8 rounded-md p-0 flex items-center justify-center text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)]"
          >
            <Icon name="chevron" size={16} />
          </Button>
        </div>

        {/* Rango de fechas */}
        <Heading
          level={1}
          className="text-xl font-extrabold text-[color:var(--color-text-strong)]"
          size="xl"
        >
          {dateRangeLabel}
        </Heading>
      </div>

      {/* Pestañas de vista — en el flujo, entre los dos lados.
          LA MISMA BARRA QUE EL RESTO DE LA APP. Aquí era una caja con borde y sombra
          propios y cada pestaña arrastraba su icono: tres glifos que no dicen nada que el
          rótulo no diga ya y que se comen ancho justo donde esta cabecera no tiene (a
          820 px pide 1070 px y hay 788). La forma vive ahora en
          `shared/ui/patterns/tab-bar.tsx`; aquí sólo quedan los datos. */}
      <div className="flex w-full justify-center md:w-auto md:grow z-10">
        <TabBar
          id="calendar"
          ariaLabel={t.view_tabs_label}
          eventId="planning.calendar.tab.select"
          value={activeTab}
          onChange={onChangeTab}
          tabs={VIEW_TABS.map((tab) => ({ key: tab, label: tabLabel[tab] }))}
        />
      </div>

      {/* Right side action (filter, etc). `ml-auto` lo pega al canto cuando baja de línea, y
          `flex-wrap` es para el móvil: a 390 px los cuatro mandos suman 380 y hay 362, así
          que sin permiso para partirse desbordaban 2 px y «TODOS» se salía de la pantalla. */}
      <div className="flex flex-wrap items-center gap-2 w-full justify-center md:gap-3 md:w-auto md:ml-auto md:justify-end">
        {rightExtra}
        <CalendarFilter onFilterChange={onFilterChange} />
      </div>
    </header>
  );
}

// ── Grid de mes ───────────────────────────────────────────────────────────────

export const VIEW_TABS: CalendarViewTab[] = ['schedule', 'week', 'month'];
