'use client';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils/cn';
import { useState } from 'react';
// figma-frame: /season/[seasonSlug]/programming
// programming-view.tsx — visual PURO de la pantalla programming (Figma node 17183-36319).
//
// Recibe ProgrammingViewProps y emite eventos; NO importa store ni api/ (guard B8). El diseño
// es de dos columnas: grid de MES (cabeceras L M X J V S D + celdas de día con chips de
// sesión) a la izquierda + sidebar de DETALLE del día a la derecha (sesiones, KPIs, zonas,
// estado de forma, resumen de semana). Copy por useDict, tokens var(--*), primitivas
// canónicas. Geometría/colores fieles al frame (sidebar 380px, grid 6×7, chip icono+texto).

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { Button, Heading, Icon, TabBar } from '@/shared/ui';
import type { ProgrammingViewTab } from './programming-view-props';

export function ProgrammingFilter({
  onFilterChange,
}: { onFilterChange?: (filter: string) => void }) {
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

export function ProgrammingHeader({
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
  activeTab: ProgrammingViewTab;
  periodLabel: string;
  onPrevPeriod: () => void;
  onNextPeriod: () => void;
  onChangeTab: (tab: ProgrammingViewTab) => void;
  onFilterChange?: (filter: string) => void;
  rightExtra?: React.ReactNode;
}) {
  const t = useDict(PLANNING_DICTIONARIES).calendar;
  const tabLabel: Record<ProgrammingViewTab, string> = {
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
    <header className="relative flex flex-wrap items-center gap-x-4 gap-y-3 py-2 md:grid md:grid-cols-[1fr_auto_1fr] md:items-center">
      {/* Left side: Navigation buttons + Date range */}
      <div className="flex items-center gap-4 w-full md:w-auto md:justify-start min-w-0">
        {/* Control de navegación */}
        <div className="inline-flex items-center rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1 shrink-0">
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
          className="text-xl font-extrabold text-[color:var(--color-text-strong)] whitespace-nowrap"
          size="xl"
        >
          {dateRangeLabel}
        </Heading>
      </div>

      {/* Pestañas de vista — en el flujo mediante Grid de 3 columnas (1fr - auto - 1fr).
          Ambos laterales ocupan 1fr simétrico, garantizando que el bloque central esté
          matemáticamente centrado sin importar el ancho de las opciones de la derecha. */}
      <div className="flex w-full justify-center md:w-auto md:justify-center z-10 min-w-0">
        <TabBar
          id="programming"
          ariaLabel={t.view_tabs_label}
          eventId="planning.calendar.tab.select"
          value={activeTab}
          onChange={onChangeTab}
          tabs={VIEW_TABS.map((tab) => ({ key: tab, label: tabLabel[tab] }))}
        />
      </div>

      {/* Right side action (filter, etc). `md:justify-end` alinea las acciones a la derecha del último 1fr */}
      <div className="flex flex-wrap items-center gap-2 w-full justify-center md:gap-3 md:w-auto md:justify-end min-w-0">
        <ProgrammingFilter onFilterChange={onFilterChange} />
        {rightExtra}
      </div>
    </header>
  );
}

// ── Grid de mes ───────────────────────────────────────────────────────────────

export const VIEW_TABS: ProgrammingViewTab[] = ['month', 'week'];
