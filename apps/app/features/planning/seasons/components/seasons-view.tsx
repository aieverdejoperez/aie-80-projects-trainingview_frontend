'use client';
// figma-frame: /planning/seasons

// seasons-view.tsx — visual PURO de la pantalla seasons (temporadas / planning board).
//
// Recibe SeasonsViewProps y emite eventos; NO importa store ni api/ (guard B8).
// Réplica del legacy CMP-R013-PlanningSchedulePage: top controls (selects + date range)
// → PlanningEditor / SeasonRoadmap / Chart en paneles reordenables → action buttons.
//
// Nota: los sub-componentes (SeasonRoadmap, PlanningEditor, PlanningChartFrame) y el
// stack reordenable leen el store/localStorage internamente — su conversión a props es la
// siguiente capa del split (este view ya está limpio; sus hijos aún no). El archivo del
// view cumple B8. Se conserva el `data-page-id` legacy junto al marcador `// figma-frame:`.

import { PlanningChartFrame } from '@/components/planning/planning-chart-frame';
import { PlanningEditor } from '@/components/planning/planning-editor';
import { ReorderablePanel, usePanelOrder } from '@/components/planning/reorderable-panel';
import { SeasonRoadmap } from '@/components/planning/season-roadmap';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Card, CardContent } from '@/components/ui/card';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { PlanningMode, Sport } from '@/features/planning';
import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  Calendar as CalendarIcon,
  Check,
  ChevronDown,
  FileText,
  Pencil,
  Plus,
  Settings,
  Share2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type {
  SeasonsApiSync,
  SeasonsPlanningSummary,
  SeasonsViewProps,
} from './seasons-view-props';

type PanelId = 'roadmap' | 'chart' | 'editor';
const DEFAULT_PANEL_ORDER: ReadonlyArray<PanelId> = ['roadmap', 'chart', 'editor'];

type SeasonsDict = (typeof PLANNING_DICTIONARIES)['es']['seasons'];

// 8 deportes canónicos TV — `value` estable, `label` desde el diccionario i18n.
function buildSports(t: SeasonsDict): Array<{ value: Sport; label: string }> {
  return [
    { value: 'triathlon', label: t.sport_triathlon },
    { value: 'running', label: t.sport_running },
    { value: 'cycling', label: t.sport_cycling },
    { value: 'swimming', label: t.sport_swimming },
    { value: 'strength', label: t.sport_strength },
    { value: 'trail', label: t.sport_trail },
    { value: 'yoga', label: t.sport_yoga },
    { value: 'climbing', label: t.sport_climbing },
  ];
}

function buildModes(t: SeasonsDict): Array<{ value: PlanningMode; label: string }> {
  return [
    { value: 'competitions', label: t.mode_competitions },
    { value: 'training_only', label: t.mode_training_only },
  ];
}

export function SeasonsView(props: SeasonsViewProps) {
  const {
    activeId,
    activeName,
    sport,
    mode,
    startDate: startISO,
    endDate: endISO,
    availablePlannings,
    apiSync,
    onAddMacrocycle,
    onRenamePlanning,
    onSportChange,
    onModeChange,
    onRangeChange,
  } = props;

  const t = useDict(PLANNING_DICTIONARIES).seasons;
  const sports = buildSports(t);
  const modes = buildModes(t);

  const [datePopoverOpen, setDatePopoverOpen] = useState(false);
  const [pickingStart, setPickingStart] = useState(true);
  const [draftStart, setDraftStart] = useState<Date | null>(parseISO(startISO));

  const startDate = parseISO(startISO);
  const endDate = parseISO(endISO);

  return (
    <div className="tv-fade-up space-y-6" data-page-id="PAGE-R013-Seasons">
      <Card className="overflow-hidden" data-component-id="CMP-R013-PlanningSchedulePage">
        <CardContent className="space-y-6 p-6">
          {/* Top Controls Row */}
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="primary"
              size="md"
              onClick={onAddMacrocycle}
              className="h-11 w-11 shrink-0 px-0 shadow-[var(--shadow-cta)] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0"
              aria-label={t.add_macrocycle}
              title={t.add_macrocycle}
            >
              <Plus className="h-[18px] w-[18px]" />
            </Button>

            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {/* Planning selector — popover custom con acciones por item
                  (renombrar inline · configuración) y filas espaciadas. */}
              <PlanningSelector
                items={availablePlannings}
                activeId={activeId}
                activeName={activeName}
                onRename={onRenamePlanning}
              />

              {/* Mode selector */}
              <Select value={mode} onValueChange={(v: string) => onModeChange(v as PlanningMode)}>
                <SelectTrigger aria-label={t.mode_label}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {modes.map((m) => (
                    <SelectItem key={m.value} value={m.value}>
                      {m.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Sport selector */}
              <Select value={sport} onValueChange={(v: string) => onSportChange(v as Sport)}>
                <SelectTrigger aria-label={t.sport_label}>
                  <SelectValue placeholder={t.sport_placeholder} />
                </SelectTrigger>
                <SelectContent>
                  {sports.map((s) => (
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
                    className="group inline-flex h-11 w-full items-center justify-start gap-2 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3.5 text-left text-sm text-[color:var(--color-text)] transition-[border-color,background-color,box-shadow] duration-150 hover:border-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)] data-[state=open]:border-[color:var(--color-primary)] data-[state=open]:ring-2 data-[state=open]:ring-[color:var(--color-primary-soft)]"
                    aria-label={t.date_range_label}
                  >
                    <CalendarIcon className="h-4 w-4 shrink-0 text-[color:var(--color-text-muted)] transition-colors group-data-[state=open]:text-[color:var(--color-text-strong)]" />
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
                      <h4 className="text-xs font-semibold text-[color:var(--color-text-strong)]">
                        {pickingStart ? t.date_start_title : t.date_end_title}
                      </h4>
                      {!pickingStart && draftStart && (
                        <span className="text-2xs text-[color:var(--color-text-muted)]">
                          {t.date_start_prefix} {format(draftStart, 'dd/MM/yyyy', { locale: es })}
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
                          const startSel = format(draftStart, 'yyyy-MM-dd');
                          const endSel = format(d, 'yyyy-MM-dd');
                          onRangeChange(startSel, endSel);
                          setDatePopoverOpen(false);
                        }
                      }}
                      disabled={(d) => {
                        if (pickingStart || !draftStart) return false;
                        return d.getTime() < draftStart.getTime();
                      }}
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
                        {t.clear}
                      </Button>
                      <Button
                        size="sm"
                        variant="primary"
                        full
                        onClick={() => setDatePopoverOpen(false)}
                      >
                        {t.close}
                      </Button>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* Paneles reordenables — el usuario arrastra desde el grip handle
              (top-center de cada panel) para definir el orden de visualización.
              El orden se persiste en localStorage. Preparado para añadir más
              paneles en el futuro sin tocar la lógica. */}
          <ReorderablePanelsStack />

          {/* Action Buttons — fuera del stack reordenable */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[color:var(--color-border)] pt-4">
            <span className="text-2xs text-[color:var(--color-text-muted)]">{t.autosave_hint}</span>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                className="transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0"
              >
                <Settings className="h-4 w-4" /> {t.configure}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                className="transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0"
              >
                <Share2 className="h-4 w-4" /> {t.share}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                className="transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0"
              >
                <FileText className="h-4 w-4" /> {t.export}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <SeasonsApiSyncHint apiSync={apiSync} />
    </div>
  );
}

function SeasonsApiSyncHint({ apiSync }: { apiSync: SeasonsApiSync }) {
  const t = useDict(PLANNING_DICTIONARIES).seasons;
  const label =
    apiSync === 'loading'
      ? t.hint_loading
      : apiSync === 'error'
        ? t.hint_error
        : apiSync === 'ready'
          ? t.hint_ok
          : t.hint_none;
  return (
    <div className="flex justify-center pb-2">
      <span className="font-mono text-3xs uppercase tracking-widest text-[color:var(--color-text-faint)]">
        {label}
      </span>
    </div>
  );
}

function ReorderablePanelsStack() {
  const t = useDict(PLANNING_DICTIONARIES).seasons;
  const api = usePanelOrder<PanelId>(DEFAULT_PANEL_ORDER, 'tv-planning-panel-order');

  const renderPanel = (id: PanelId) => {
    switch (id) {
      case 'roadmap':
        return (
          <ReorderablePanel key={id} id={id} api={api} label={t.panel_roadmap}>
            <div className="rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-5">
              <SeasonRoadmap />
            </div>
          </ReorderablePanel>
        );
      case 'chart':
        return (
          <ReorderablePanel key={id} id={id} api={api} label={t.panel_chart}>
            <PlanningChartFrame />
          </ReorderablePanel>
        );
      case 'editor':
        return (
          <ReorderablePanel key={id} id={id} api={api} label={t.panel_editor}>
            <PlanningEditor />
          </ReorderablePanel>
        );
    }
  };

  return <div className="space-y-6">{api.order.map(renderPanel)}</div>;
}

// ─────────────────────────────────────────────────────────────────────────────
// PlanningSelector — popover con lista de plannings + acciones por item.
// Sustituye al Select genérico para tener filas espaciadas y dos botones-icono
// (renombrar inline, configuración) accesibles directamente desde el dropdown.
// ─────────────────────────────────────────────────────────────────────────────

function PlanningSelector({
  items,
  activeId,
  activeName,
  onRename,
}: {
  items: ReadonlyArray<SeasonsPlanningSummary>;
  activeId: string;
  activeName: string;
  onRename: (planningId: string, next: string) => void;
}) {
  const t = useDict(PLANNING_DICTIONARIES).seasons;
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingId) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editingId]);

  const startEdit = (id: string, currentName: string) => {
    setDraft(currentName);
    setEditingId(id);
  };

  const commit = () => {
    const next = draft.trim();
    const id = editingId;
    setEditingId(null);
    if (!id || next.length === 0) return;
    const original = items.find((p) => p.id === id)?.name ?? '';
    if (next !== original) onRename(id, next);
  };

  const cancel = () => {
    setEditingId(null);
    setDraft('');
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        // Si se cierra el popover, resetea cualquier edición en curso
        // (el onBlur del input ya habrá disparado commit antes).
        if (!next) setEditingId(null);
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={t.select_planning}
          className="group/trigger flex h-11 w-full items-center justify-between gap-2 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3.5 text-base text-[color:var(--color-text)] outline-none transition-[border-color,background-color,box-shadow] duration-150 hover:border-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)] focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)] data-[state=open]:border-[color:var(--color-primary)] data-[state=open]:ring-2 data-[state=open]:ring-[color:var(--color-primary-soft)]"
        >
          <span className="truncate">{activeName}</span>
          <ChevronDown
            className="h-4 w-4 shrink-0 text-[color:var(--color-text-muted)] transition-transform duration-150 group-data-[state=open]/trigger:rotate-180"
            aria-hidden
          />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        sideOffset={6}
        className="w-[var(--radix-popover-trigger-width)] min-w-[280px] p-1.5"
      >
        <ul role="listbox" aria-label={t.plannings_available} className="flex flex-col gap-0.5">
          {items.map((p) => {
            const isActive = p.id === activeId;
            const isEditing = editingId === p.id;
            return (
              <li key={p.id} role="option" aria-selected={isActive}>
                <div
                  className={cn(
                    'group/row flex items-center gap-2 rounded-md px-2.5 py-2.5 transition-colors',
                    isActive
                      ? 'bg-[color:var(--color-primary-soft)]'
                      : 'hover:bg-[color:var(--color-surface-muted)]',
                  )}
                >
                  <Check
                    className={cn(
                      'h-3.5 w-3.5 shrink-0',
                      isActive ? 'text-[color:var(--color-text-strong)]' : 'text-transparent',
                    )}
                    aria-hidden
                  />
                  {isEditing ? (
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
                      aria-label={t.rename_planning}
                      className="min-w-0 flex-1 rounded-sm border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-1.5 py-0.5 text-sm font-medium text-[color:var(--color-text-strong)] outline-none focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      className="min-w-0 flex-1 truncate text-left text-sm font-medium text-[color:var(--color-text-strong)] outline-none focus-visible:underline"
                    >
                      {p.name}
                    </button>
                  )}
                  {!isEditing && (
                    <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover/row:opacity-100 focus-within:opacity-100">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          startEdit(p.id, p.name);
                        }}
                        aria-label={`${t.rename} ${p.name}`}
                        title={t.rename}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[color:var(--color-text-muted)] outline-none transition-colors hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-text)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--color-primary)]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                        }}
                        aria-label={`${t.configure} ${p.name}`}
                        title={t.settings}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[color:var(--color-text-muted)] outline-none transition-colors hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-text)] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--color-primary)]"
                      >
                        <Settings className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </PopoverContent>
    </Popover>
  );
}
