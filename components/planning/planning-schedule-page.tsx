'use client';

// PAGE-R013-Seasons / CMP-R013-PlanningSchedulePage
// Réplica + adaptación de la pieza CardContent superior de Figma Make.
// Estructura: top controls (selects + date range) → name input → PlanningEditor →
// SeasonRoadmap → action buttons. Tokens TV + theme-aware. Castellanizado.

import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  Calendar as CalendarIcon,
  Edit2,
  FileText,
  Plus,
  Settings,
  Share2,
} from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  type PlanningMode,
  type Sport,
} from '@/lib/api/contracts/r013.contract';
import { usePlanningStore } from '@/lib/data/planning-store';
import { PlanningChartFrame } from './planning-chart-frame';
import { PlanningEditor } from './planning-editor';
import { ReorderablePanel, usePanelOrder } from './reorderable-panel';
import { SeasonRoadmap } from './season-roadmap';

type PanelId = 'roadmap' | 'chart' | 'editor';
const DEFAULT_PANEL_ORDER: ReadonlyArray<PanelId> = ['roadmap', 'chart', 'editor'];

// 8 deportes canónicos TV
const SPORTS: Array<{ value: Sport; label: string }> = [
  { value: 'triathlon', label: 'Triatlón' },
  { value: 'running', label: 'Running' },
  { value: 'cycling', label: 'Ciclismo' },
  { value: 'swimming', label: 'Natación' },
  { value: 'strength', label: 'Fuerza' },
  { value: 'trail', label: 'Trail' },
  { value: 'yoga', label: 'Yoga' },
  { value: 'climbing', label: 'Escalada' },
];

const MODES: Array<{ value: PlanningMode; label: string }> = [
  { value: 'competitions', label: 'Competiciones y eventos' },
  { value: 'training_only', label: 'Solo entrenamientos' },
];

export function PlanningSchedulePage() {
  const planning = usePlanningStore((s) => s.active);
  const availablePlannings = usePlanningStore((s) => s.availablePlannings);
  const setName = usePlanningStore((s) => s.setName);
  const setSport = usePlanningStore((s) => s.setSport);
  const setMode = usePlanningStore((s) => s.setMode);
  const setRange = usePlanningStore((s) => s.setRange);
  const addMacrocycle = usePlanningStore((s) => s.addMacrocycle);

  const [datePopoverOpen, setDatePopoverOpen] = useState(false);
  const [pickingStart, setPickingStart] = useState(true);
  const [draftStart, setDraftStart] = useState<Date | null>(parseISO(planning.start_date));

  const startDate = parseISO(planning.start_date);
  const endDate = parseISO(planning.end_date);

  return (
    <div
      className="tv-fade-up space-y-6"
      data-page-id="PAGE-R013-Seasons"
    >
      <Card className="overflow-hidden" data-component-id="CMP-R013-PlanningSchedulePage">
        <CardContent className="space-y-6 p-6">
          {/* Top Controls Row */}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="primary"
              size="md"
              onClick={addMacrocycle}
              className="h-11 w-11 shrink-0 px-0 shadow-[var(--shadow-cta)] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0"
              aria-label="Crear nuevo macrociclo"
              title="Crear nuevo macrociclo"
            >
              <Plus className="h-[18px] w-[18px]" />
            </Button>

            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {/* Planning selector */}
              <Select defaultValue={availablePlannings[0]?.id ?? ''}>
                <SelectTrigger aria-label="Seleccionar planning">
                  <SelectValue placeholder="Seleccionar planning" />
                </SelectTrigger>
                <SelectContent>
                  {availablePlannings.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Mode selector */}
              <Select
                value={planning.mode}
                onValueChange={(v: string) => setMode(v as PlanningMode)}
              >
                <SelectTrigger aria-label="Tipo de planning">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MODES.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Sport selector */}
              <Select
                value={planning.sport}
                onValueChange={(v: string) => setSport(v as Sport)}
              >
                <SelectTrigger aria-label="Deporte">
                  <SelectValue placeholder="Tipo de actividad" />
                </SelectTrigger>
                <SelectContent>
                  {SPORTS.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Date range picker */}
              <Popover
                open={datePopoverOpen}
                onOpenChange={(open: boolean) => {
                  setDatePopoverOpen(open);
                  if (open) {
                    setPickingStart(true);
                    setDraftStart(startDate);
                  }
                }}
              >
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className="group inline-flex h-11 w-full items-center justify-start gap-2 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3.5 text-left text-[13px] text-[color:var(--color-text)] transition-[border-color,background-color,box-shadow] duration-150 hover:border-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)] data-[state=open]:border-[color:var(--color-primary)] data-[state=open]:ring-2 data-[state=open]:ring-[color:var(--color-primary-soft)]"
                    aria-label="Rango de fechas de la temporada"
                  >
                    <CalendarIcon className="h-4 w-4 shrink-0 text-[color:var(--color-text-muted)] transition-colors group-data-[state=open]:text-[color:var(--color-primary)]" />
                    <span className="truncate tabular-nums">
                      {format(startDate, 'dd/MM/yyyy', { locale: es })}
                      <span className="mx-1 text-[color:var(--color-text-faint)]">→</span>
                      {format(endDate, 'dd/MM/yyyy', { locale: es })}
                    </span>
                  </button>
                </PopoverTrigger>
                <PopoverContent align="start" className="p-0">
                  <div className="space-y-3 p-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[12px] font-semibold text-[color:var(--color-text-strong)]">
                        {pickingStart ? 'Fecha de inicio' : 'Fecha final'}
                      </h4>
                      {!pickingStart && draftStart && (
                        <span className="text-[11px] text-[color:var(--color-text-muted)]">
                          Inicio: {format(draftStart, 'dd/MM/yyyy', { locale: es })}
                        </span>
                      )}
                    </div>
                    <Calendar
                      selected={pickingStart ? (draftStart ?? undefined) : endDate}
                      onSelect={(d) => {
                        if (pickingStart) {
                          setDraftStart(d);
                          setPickingStart(false);
                        } else if (draftStart) {
                          const startISO = format(draftStart, 'yyyy-MM-dd');
                          const endISO = format(d, 'yyyy-MM-dd');
                          setRange(startISO, endISO);
                          setDatePopoverOpen(false);
                        }
                      }}
                      disabled={(d) =>
                        !pickingStart && draftStart ? d < draftStart : false
                      }
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        full
                        onClick={() => {
                          setPickingStart(true);
                          setDraftStart(null);
                        }}
                      >
                        Limpiar
                      </Button>
                      <Button
                        size="sm"
                        variant="primary"
                        full
                        onClick={() => setDatePopoverOpen(false)}
                      >
                        Cerrar
                      </Button>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* Planning Name Input */}
          <div className="group/name flex items-center gap-1 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-3 py-2 transition-[border-color,background-color] duration-150 focus-within:border-[color:var(--color-primary)] focus-within:bg-[color:var(--color-surface)]">
            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
              Planning
            </span>
            <Input
              value={planning.name}
              onChange={(e) => setName(e.target.value)}
              className="h-9 flex-1 border-0 bg-transparent px-2 text-[15px] font-semibold text-[color:var(--color-text-strong)] outline-none focus:ring-0"
              aria-label="Nombre del planning"
              placeholder="Nombre del planning…"
            />
            <button
              type="button"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition-colors duration-150 hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--color-primary)]"
              aria-label="Editar configuración del planning"
              title="Editar configuración del planning"
            >
              <Edit2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition-colors duration-150 hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--color-primary)]"
              aria-label="Configuración avanzada"
              title="Configuración avanzada"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>

          {/* Paneles reordenables — el usuario arrastra desde el grip handle
              (top-center de cada panel) para definir el orden de visualización.
              El orden se persiste en localStorage. Preparado para añadir más
              paneles en el futuro sin tocar la lógica. */}
          <ReorderablePanelsStack />

          {/* Action Buttons — fuera del stack reordenable */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[color:var(--color-border)] pt-4">
            <span className="text-[11px] text-[color:var(--color-text-muted)]">
              Los cambios se guardan automáticamente en este dispositivo.
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                className="transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0"
              >
                <Settings className="h-4 w-4" /> Configurar
              </Button>
              <Button
                variant="secondary"
                size="sm"
                className="transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0"
              >
                <Share2 className="h-4 w-4" /> Compartir
              </Button>
              <Button
                variant="secondary"
                size="sm"
                className="transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0"
              >
                <FileText className="h-4 w-4" /> Exportar
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function ReorderablePanelsStack() {
  const api = usePanelOrder<PanelId>(
    DEFAULT_PANEL_ORDER,
    'tv-planning-panel-order',
  );

  const renderPanel = (id: PanelId) => {
    switch (id) {
      case 'roadmap':
        return (
          <ReorderablePanel
            key={id}
            id={id}
            api={api}
            label="Línea temporal de la temporada"
          >
            <div className="rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-5">
              <SeasonRoadmap />
            </div>
          </ReorderablePanel>
        );
      case 'chart':
        return (
          <ReorderablePanel
            key={id}
            id={id}
            api={api}
            label="Gráfica Volumen / Tiempo"
          >
            <PlanningChartFrame />
          </ReorderablePanel>
        );
      case 'editor':
        return (
          <ReorderablePanel
            key={id}
            id={id}
            api={api}
            label="Editor de periodización"
          >
            <PlanningEditor />
          </ReorderablePanel>
        );
    }
  };

  return <div className="space-y-6">{api.order.map(renderPanel)}</div>;
}
