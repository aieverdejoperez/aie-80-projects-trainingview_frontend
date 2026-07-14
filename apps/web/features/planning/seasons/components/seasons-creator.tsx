'use client';

import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils/cn';
import { Icon, Spinner, Text } from '@/shared/ui';
import { Check, ChevronDown, FileText, Pencil, Plus, Settings, Share2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { PlanUpdateRequest } from '../api/contracts/plan-detail.contract';
import type { PlanningMode, Sport } from '../api/contracts/planning-creator.contract';
import {
  useActivatePlanMutation,
  useCreatePlanMutation,
  usePlanVersionsQuery,
  useUpdatePlanMutation,
} from '../api/queries';
import { useActiveSeason } from '../season-store';
import { usePlanningCreatorStore } from '../store';
import { PlanningChartFrame } from './planning-chart-frame';
import { PlanningEditor } from './planning-editor';
import { ReorderablePanel, usePanelOrder } from './reorderable-panel';
import { SeasonRoadmap } from './season-roadmap';
import { VolumeTimeSheet } from './volume-time-sheet';

type PanelId = 'roadmap' | 'chart' | 'editor' | 'sheet';
const DEFAULT_PANEL_ORDER: ReadonlyArray<PanelId> = ['roadmap', 'editor', 'chart', 'sheet'];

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

export function SeasonsCreatorView() {
  const planning = usePlanningCreatorStore((s) => s.active);
  const renamePlanning = usePlanningCreatorStore((s) => s.renamePlanning);
  const setSport = usePlanningCreatorStore((s) => s.setSport);
  const setMode = usePlanningCreatorStore((s) => s.setMode);
  const setRange = usePlanningCreatorStore((s) => s.setRange);
  const addMacrocycle = usePlanningCreatorStore((s) => s.addMacrocycle);

  const activeSeason = useActiveSeason();

  // Obtener planificaciones (versiones) de la temporada activa
  const { data: versionsData, isLoading } = usePlanVersionsQuery(activeSeason.id);
  const plannings = versionsData?.plannings || [];

  const activePlan = plannings.find((p) => p.is_active);

  // Sincronizar el árbol de periodización activo con la versión activa del servidor
  useEffect(() => {
    if (activePlan) {
      const storeState = usePlanningCreatorStore.getState();
      if (storeState.active.id !== activePlan.id || storeState.active.name !== activePlan.name) {
        storeState.setActivePlanning({
          id: activePlan.id,
          name: activePlan.name,
          sport: activeSeason.sport,
        });
      }
    }
  }, [activePlan, activeSeason.sport]);

  // Elementos del selector: fallback al activo si la query aún no ha resuelto
  const selectorItems =
    plannings.length > 0
      ? plannings.map((p) => ({ id: p.id, name: p.name }))
      : [{ id: planning.id, name: planning.name }];

  // Mutación para renombrar un plan
  const updatePlanMutation = useUpdatePlanMutation();
  const onRenamePlan = (planId: string, nextName: string) => {
    const target = plannings.find((p) => p.id === planId);
    const body: PlanUpdateRequest = {
      name: nextName,
      sport: activeSeason.sport,
      mode: planning.mode,
      start_date: target?.start_date ?? planning.start_date,
      end_date: target?.end_date ?? planning.end_date,
      macrocycles: planId === planning.id ? planning.macrocycles : [],
      version_kind: target?.version_kind ?? 'replan',
      is_active: target?.is_active ?? planId === planning.id,
    };
    updatePlanMutation.mutate({ planId, body });
    renamePlanning(planId, nextName);
  };

  // Mutación para activar un plan
  const activatePlanMutation = useActivatePlanMutation({
    seasonId: activeSeason.id,
    onSuccess: (activated) => {
      usePlanningCreatorStore.getState().setActivePlanning({
        id: activated.id,
        name: activated.name,
        sport: activeSeason.sport,
      });
    },
  });
  const onSelectPlan = (planId: string) => {
    if (planId === planning.id) return;
    activatePlanMutation.mutate(planId);
  };

  // Mutación para crear un plan nuevo
  const createPlanMutation = useCreatePlanMutation({
    seasonId: activeSeason.id,
    onSuccess: (created) => {
      usePlanningCreatorStore.getState().setActivePlanning({
        id: created.id,
        name: created.name,
        sport: activeSeason.sport,
      });
    },
  });
  const onNewPlan = () => {
    const nextIdx = plannings.length + 1;
    createPlanMutation.mutate({
      name: `Planificación v${nextIdx}`,
      version_kind: 'replan',
      copy_from_plan_id: plannings.length > 0 ? planning.id : undefined, // No copiar si no hay
    });
  };

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] items-center justify-center" role="status">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="-mx-4 -my-5 min-h-full bg-[color:var(--color-surface-muted)] px-4 py-5 lg:-mx-6 lg:px-6">
      <div className="tv-fade-up flex flex-col gap-4" data-page-id="PAGE-R013-Creator">
        {/* Controls row */}
        <div className="rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={addMacrocycle}
              disabled={plannings.length === 0}
              className={cn(
                'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)] shadow-[var(--shadow-cta)] transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0',
                plannings.length === 0 && 'opacity-50 cursor-not-allowed hover:translate-y-0',
              )}
              aria-label="Crear nuevo macrociclo"
            >
              <Plus className="h-[18px] w-[18px]" />
            </button>

            <div className="grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <PlanningSelector
                items={plannings.length > 0 ? selectorItems : []}
                activeId={activePlan ? planning.id : ''}
                activeName={activePlan ? planning.name : ''}
                onRename={onRenamePlan}
                onSelect={onSelectPlan}
                onNewPlan={onNewPlan}
              />
              <Select
                value={plannings.length > 0 ? planning.mode : 'competitions'}
                disabled={plannings.length === 0}
                onValueChange={(v: string) => setMode(v as PlanningMode)}
              >
                <SelectTrigger
                  aria-label="Tipo de planning"
                  className="disabled:opacity-50 disabled:cursor-not-allowed"
                >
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
              <Select
                value={plannings.length > 0 ? planning.sport : 'running'}
                disabled={plannings.length === 0}
                onValueChange={(v: string) => setSport(v as Sport)}
              >
                <SelectTrigger
                  aria-label="Deporte"
                  className="disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <SelectValue placeholder="Deporte" />
                </SelectTrigger>
                <SelectContent>
                  {SPORTS.map((s) => (
                    <SelectItem key={s.value} value={s.value}>
                      {s.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  value={plannings.length > 0 ? planning.start_date : ''}
                  disabled={plannings.length === 0}
                  onChange={(e) => setRange(e.target.value, planning.end_date)}
                  className="flex-1 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-sm text-[color:var(--color-text)] outline-none transition-colors focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)] disabled:opacity-50 disabled:cursor-not-allowed"
                />
                <span className="text-2xs text-[color:var(--color-text-faint)]">→</span>
                <input
                  type="date"
                  value={plannings.length > 0 ? planning.end_date : ''}
                  min={plannings.length > 0 ? planning.start_date : undefined}
                  disabled={plannings.length === 0}
                  onChange={(e) => setRange(planning.start_date, e.target.value)}
                  className="flex-1 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-sm text-[color:var(--color-text)] outline-none transition-colors focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)] disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>
            </div>
          </div>
        </div>

        {plannings.length === 0 ? (
          <div className="flex flex-col items-center gap-4 rounded-[var(--radius-lg)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-6 pb-20 pt-[72px] text-center shadow-[var(--shadow-sm)]">
            <span className="flex size-24 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]">
              <Icon name="calendar" size={38} className="text-[color:var(--color-text-muted)]" />
            </span>
            <Text as="h2" family="display" size="lg" weight="bold" tone="strong">
              Aún no hay planificaciones
            </Text>
            <Text as="p" size="sm" tone="muted" className="max-w-md">
              Crea la primera planificación para comenzar a estructurar la temporada: macrociclos,
              mesociclos y microciclos con su distribución de carga.
            </Text>
            <Button variant="primary" size="md" onClick={onNewPlan} className="mt-1">
              <Plus className="mr-2 h-4 w-4" />
              Nueva planificación
            </Button>
          </div>
        ) : (
          <>
            <ReorderablePanelsStack />

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-3 shadow-[var(--shadow-sm)]">
              <span className="text-2xs text-[color:var(--color-text-muted)]">
                Los cambios se guardan automáticamente en este dispositivo.
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="secondary" size="sm">
                  <Settings className="h-4 w-4" /> Configurar
                </Button>
                <Button variant="secondary" size="sm">
                  <Share2 className="h-4 w-4" /> Compartir
                </Button>
                <Button variant="secondary" size="sm">
                  <FileText className="h-4 w-4" /> Exportar
                </Button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function ReorderablePanelsStack() {
  const api = usePanelOrder<PanelId>(DEFAULT_PANEL_ORDER, 'tv-planning-creator-panel-order');
  const renderPanel = (id: PanelId) => {
    switch (id) {
      case 'roadmap':
        return (
          <ReorderablePanel key={id} id={id} api={api} label="Línea temporal de la temporada">
            <div className="rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-sm)]">
              <SeasonRoadmap />
            </div>
          </ReorderablePanel>
        );
      case 'chart':
        return (
          <ReorderablePanel key={id} id={id} api={api} label="Gráfica Volumen / Tiempo">
            <PlanningChartFrame />
          </ReorderablePanel>
        );
      case 'editor':
        return (
          <ReorderablePanel key={id} id={id} api={api} label="Editor de periodización">
            <PlanningEditor />
          </ReorderablePanel>
        );
      case 'sheet':
        return (
          <ReorderablePanel key={id} id={id} api={api} label="Volumen / Tiempo (hoja)">
            <VolumeTimeSheet />
          </ReorderablePanel>
        );
    }
  };
  return <div className="flex flex-col gap-4">{api.order.map(renderPanel)}</div>;
}

function PlanningSelector({
  items,
  activeId,
  activeName,
  onRename,
  onSelect,
  onNewPlan,
}: {
  items: ReadonlyArray<{ id: string; name: string }>;
  activeId: string;
  activeName: string;
  onRename: (planningId: string, next: string) => void;
  onSelect?: (id: string) => void;
  onNewPlan?: () => void;
}) {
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

  const commit = () => {
    const next = draft.trim();
    const id = editingId;
    setEditingId(null);
    if (!id || next.length === 0) return;
    const original = items.find((p) => p.id === id)?.name ?? '';
    if (next !== original) onRename(id, next);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        if (!next) setEditingId(null);
        setOpen(next);
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Seleccionar planning"
          className="group/trigger flex h-10 w-full items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3.5 text-base text-[color:var(--color-text)] outline-none transition-colors hover:border-[color:var(--color-text-faint)] data-[state=open]:border-[color:var(--color-primary)] data-[state=open]:ring-2 data-[state=open]:ring-[color:var(--color-primary-soft)]"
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
        <ul role="listbox" aria-label="Plannings disponibles" className="flex flex-col gap-0.5">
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
                      isActive ? 'text-[color:var(--color-primary)]' : 'text-transparent',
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
                          setEditingId(null);
                          setDraft('');
                        }
                      }}
                      aria-label="Renombrar planning"
                      className="min-w-0 flex-1 rounded-sm border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-1.5 py-0.5 text-sm font-medium text-[color:var(--color-text-strong)] outline-none focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onSelect?.(p.id);
                      }}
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
                          setDraft(p.name);
                          setEditingId(p.id);
                        }}
                        aria-label={`Renombrar ${p.name}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[color:var(--color-text-muted)] outline-none transition-colors hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-text)] focus-visible:outline-2"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`Configurar ${p.name}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[color:var(--color-text-muted)] outline-none transition-colors hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-text)] focus-visible:outline-2"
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
        <div className="my-1.5 h-px bg-[color:var(--color-border-soft)]" />
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            onNewPlan?.();
          }}
          className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm font-semibold text-[color:var(--color-accent)] hover:bg-[color:var(--color-surface-muted)] transition-colors focus:outline-none"
        >
          <Icon name="plus" size={14} />
          Nueva planificación
        </button>
      </PopoverContent>
    </Popover>
  );
}
