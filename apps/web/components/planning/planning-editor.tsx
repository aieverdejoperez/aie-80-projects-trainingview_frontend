'use client';

// CMP-R013-PlanningEditor
// CRUD jerárquico macro→meso→micro. Tres columnas con drill-in jerárquico.
// Estado vive en `usePlanningStore` (lib/data/planning-store.ts).

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { MesoType, MicroFocus } from '@/features/planning';
import {
  macroColor as macroPaletteColor,
  softColor as macroSoftColor,
  mesoColor as mesoPaletteColor,
  microColor as microPaletteColor,
} from '@/lib/data/planning-colors';
import { usePlanningStore } from '@/lib/data/planning-store';
import { cn } from '@/lib/utils/cn';
import { differenceInDays, format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  ChevronDown,
  ChevronRight,
  CircleDot,
  Layers,
  Pencil,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { MicroDayBoard } from './micro-day-board';
import { PanelDragHandle } from './reorderable-panel';

const MESO_TYPE_LABELS: Record<MesoType, string> = {
  preparation_general: 'Prep. general',
  preparation_specific: 'Prep. específica',
  pre_competition: 'Pre-competición',
  competition: 'Competición',
  transition: 'Transición',
  recovery: 'Recuperación',
};

const MICRO_FOCUS_LABELS: Record<MicroFocus, string> = {
  volume: 'Volumen',
  intensity: 'Intensidad',
  capacity: 'Capacidad',
  recovery: 'Recuperación',
  base: 'Base',
  taper: 'Taper',
};

export function PlanningEditor() {
  const macrocycles = usePlanningStore((s) => s.active.macrocycles);
  const planningStart = usePlanningStore((s) => s.active.start_date);
  const planningEnd = usePlanningStore((s) => s.active.end_date);
  const addMacrocycle = usePlanningStore((s) => s.addMacrocycle);
  const updateMacrocycle = usePlanningStore((s) => s.updateMacrocycle);
  const removeMacrocycle = usePlanningStore((s) => s.removeMacrocycle);

  const addMesocycle = usePlanningStore((s) => s.addMesocycle);
  const updateMesocycle = usePlanningStore((s) => s.updateMesocycle);
  const removeMesocycle = usePlanningStore((s) => s.removeMesocycle);

  const addMicrocycle = usePlanningStore((s) => s.addMicrocycle);
  const updateMicrocycle = usePlanningStore((s) => s.updateMicrocycle);
  const removeMicrocycle = usePlanningStore((s) => s.removeMicrocycle);

  const addDay = usePlanningStore((s) => s.addDay);
  const removeDay = usePlanningStore((s) => s.removeDay);

  const selectedMacroId = usePlanningStore((s) => s.selectedMacroId);
  const selectedMesoId = usePlanningStore((s) => s.selectedMesoId);
  const selectedMicroId = usePlanningStore((s) => s.selectedMicroId);
  const selectMacro = usePlanningStore((s) => s.selectMacro);
  const selectMeso = usePlanningStore((s) => s.selectMeso);
  const selectMicro = usePlanningStore((s) => s.selectMicro);
  const [showDaysColumn, setShowDaysColumn] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  // Auto-seleccionar primer macro/meso disponibles
  useEffect(() => {
    if (selectedMacroId && !macrocycles.find((m) => m.id === selectedMacroId)) {
      selectMacro(null);
    } else if (!selectedMacroId && macrocycles.length > 0) {
      selectMacro(macrocycles[0]?.id ?? null);
    }
  }, [macrocycles, selectedMacroId, selectMacro]);

  const selectedMacroIdx = useMemo(
    () => macrocycles.findIndex((m) => m.id === selectedMacroId),
    [macrocycles, selectedMacroId],
  );
  const selectedMacro = useMemo(
    () => (selectedMacroIdx >= 0 ? macrocycles[selectedMacroIdx]! : null),
    [macrocycles, selectedMacroIdx],
  );

  useEffect(() => {
    if (!selectedMacro) return;
    if (selectedMesoId && !selectedMacro.mesocycles.find((m) => m.id === selectedMesoId)) {
      selectMeso(selectedMacro.id, null);
    } else if (!selectedMesoId && selectedMacro.mesocycles.length > 0) {
      selectMeso(selectedMacro.id, selectedMacro.mesocycles[0]?.id ?? null);
    }
  }, [selectedMacro, selectedMesoId, selectMeso]);

  const selectedMesoIdx = useMemo(
    () => (selectedMacro ? selectedMacro.mesocycles.findIndex((m) => m.id === selectedMesoId) : -1),
    [selectedMacro, selectedMesoId],
  );
  const selectedMeso = useMemo(
    () => (selectedMesoIdx >= 0 ? selectedMacro?.mesocycles[selectedMesoIdx]! : null),
    [selectedMacro, selectedMesoIdx],
  );

  // Reset selectedMicroId si su contenedor desaparece
  useEffect(() => {
    if (!selectedMicroId || !selectedMacro || !selectedMeso) return;
    const stillExists = selectedMeso.microcycles.find((m) => m.id === selectedMicroId);
    if (!stillExists) selectMicro(selectedMacro.id, selectedMeso.id, null);
  }, [selectedMacro, selectedMeso, selectedMicroId, selectMicro]);

  const selectedMicro = useMemo(
    () => selectedMeso?.microcycles.find((m) => m.id === selectedMicroId) ?? null,
    [selectedMeso, selectedMicroId],
  );

  const totalMeso = macrocycles.reduce((acc, m) => acc + m.mesocycles.length, 0);
  const totalMicro = macrocycles.reduce(
    (acc, m) => acc + m.mesocycles.reduce((a, ms) => a + ms.microcycles.length, 0),
    0,
  );

  return (
    <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)] transition-shadow duration-200 hover:shadow-[var(--shadow-md)]">
      <header
        className={cn(
          'flex items-center gap-2.5 px-4 py-2',
          !collapsed && 'border-b border-[color:var(--color-border)]',
        )}
      >
        <PanelDragHandle />
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]">
          <Layers className="h-3.5 w-3.5" />
        </span>
        <h3 className="text-sm font-semibold leading-none text-[color:var(--color-text-strong)]">
          Editor de periodización
        </h3>
        <span className="text-2xs leading-none tabular-nums text-[color:var(--color-text-muted)]">
          <strong className="font-semibold text-[color:var(--color-text)]">
            {macrocycles.length}
          </strong>{' '}
          macro
          <span className="mx-1.5 text-[color:var(--color-border)]">·</span>
          <strong className="font-semibold text-[color:var(--color-text)]">{totalMeso}</strong> meso
          <span className="mx-1.5 text-[color:var(--color-border)]">·</span>
          <strong className="font-semibold text-[color:var(--color-text)]">{totalMicro}</strong>{' '}
          micro
        </span>
        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          aria-expanded={!collapsed}
          aria-controls="planning-editor-body"
          aria-label={
            collapsed ? 'Expandir editor de periodización' : 'Colapsar editor de periodización'
          }
          title={collapsed ? 'Expandir' : 'Colapsar'}
          className="ml-auto inline-flex h-6 w-6 items-center justify-center rounded text-[color:var(--color-text-muted)] outline-none transition-colors duration-150 hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
        >
          <ChevronDown
            className={cn(
              'h-3.5 w-3.5 transition-transform duration-200',
              collapsed && '-rotate-90',
            )}
            aria-hidden
          />
        </button>
      </header>

      {!collapsed && (
        <div id="planning-editor-body">
          <div
            className={cn(
              'grid grid-cols-1 gap-0',
              showDaysColumn ? 'md:grid-cols-4' : 'md:grid-cols-3',
            )}
          >
            {/* Columna 1: Macrociclos */}
            <Column
              title="Macrociclos"
              empty={
                macrocycles.length === 0
                  ? 'Empieza creando tu primer macrociclo. Define el bloque temporal y los objetivos.'
                  : null
              }
              emptyAction={
                macrocycles.length === 0 ? (
                  <Button size="sm" variant="primary" onClick={addMacrocycle}>
                    <Plus className="h-3.5 w-3.5" /> Crear macrociclo
                  </Button>
                ) : null
              }
              headerAction={
                <Button size="sm" variant="secondary" onClick={addMacrocycle}>
                  <Plus className="h-3.5 w-3.5" /> Macro
                </Button>
              }
            >
              {macrocycles.map((macro, macroIdx) => (
                <CycleRow
                  key={macro.id}
                  selected={macro.id === selectedMacroId}
                  onSelect={() => selectMacro(macro.id)}
                  onRename={(name) => updateMacrocycle(macro.id, { name })}
                  dotColor={macroPaletteColor(macroIdx)}
                  ringColor={macroSoftColor(macroIdx)}
                  title={macro.name}
                  meta={formatRange(macro.start_date, macro.end_date)}
                  onRemove={() => {
                    if (confirm(`¿Eliminar macrociclo «${macro.name}»?`)) {
                      removeMacrocycle(macro.id);
                    }
                  }}
                />
              ))}
            </Column>

            {/* Columna 2: Mesociclos */}
            <Column
              title="Mesociclos"
              empty={
                !selectedMacro
                  ? 'Selecciona un macrociclo'
                  : selectedMacro.mesocycles.length === 0
                    ? 'Sin mesociclos en este macro'
                    : null
              }
              headerAction={
                selectedMacro ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => addMesocycle(selectedMacro.id)}
                  >
                    <Plus className="h-3.5 w-3.5" /> Meso
                  </Button>
                ) : null
              }
            >
              {selectedMacro?.mesocycles.map((meso, mesoIdx) => (
                <CycleRow
                  key={meso.id}
                  selected={meso.id === selectedMesoId}
                  onSelect={() => selectMeso(selectedMacro.id, meso.id)}
                  onRename={(name) => updateMesocycle(selectedMacro.id, meso.id, { name })}
                  dotColor={mesoPaletteColor(selectedMacroIdx, mesoIdx)}
                  ringColor={macroSoftColor(selectedMacroIdx)}
                  title={meso.name}
                  meta={formatRange(meso.start_date, meso.end_date)}
                  onRemove={() => {
                    if (confirm(`¿Eliminar mesociclo «${meso.name}»?`)) {
                      removeMesocycle(selectedMacro.id, meso.id);
                    }
                  }}
                />
              ))}
            </Column>

            {/* Columna 3: Microciclos */}
            <Column
              title="Microciclos"
              empty={
                !selectedMeso
                  ? 'Selecciona un mesociclo'
                  : selectedMeso.microcycles.length === 0
                    ? 'Sin microciclos'
                    : null
              }
              headerAction={
                selectedMacro && selectedMeso ? (
                  <div className="flex items-center gap-1.5">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => addMicrocycle(selectedMacro.id, selectedMeso.id)}
                    >
                      <Plus className="h-3.5 w-3.5" /> Micro
                    </Button>
                    <DayToggle on={showDaysColumn} onToggle={() => setShowDaysColumn((v) => !v)} />
                  </div>
                ) : null
              }
            >
              {selectedMeso?.microcycles.map((micro, microIdx) => {
                const sessionCount = micro.days.reduce((acc, d) => acc + d.sessions.length, 0);
                return (
                  <CycleRow
                    key={micro.id}
                    selected={micro.id === selectedMicroId}
                    onSelect={() =>
                      selectMicro(
                        selectedMacro?.id ?? '',
                        selectedMeso?.id ?? '',
                        selectedMicroId === micro.id ? null : micro.id,
                      )
                    }
                    onRename={(name) =>
                      updateMicrocycle(selectedMacro?.id ?? '', selectedMeso?.id ?? '', micro.id, {
                        name,
                      })
                    }
                    dotColor={microPaletteColor(selectedMacroIdx, selectedMesoIdx, microIdx)}
                    ringColor={macroSoftColor(selectedMacroIdx)}
                    title={micro.name}
                    meta={`${MICRO_FOCUS_LABELS[micro.focus]} · ${formatRange(
                      micro.start_date,
                      micro.end_date,
                    )}${sessionCount > 0 ? ` · ${sessionCount} ses.` : ''}`}
                    onRemove={() => {
                      if (selectedMacro && confirm(`¿Eliminar microciclo «${micro.name}»?`)) {
                        removeMicrocycle(selectedMacro.id, selectedMeso.id, micro.id);
                      }
                    }}
                  />
                );
              })}
            </Column>

            {/* Columna 4: Días — visible solo cuando el toggle "D" está on */}
            {showDaysColumn && (
              <Column
                title="Días"
                empty={
                  !selectedMicro
                    ? 'Selecciona un microciclo'
                    : selectedMicro.days.length === 0
                      ? 'Sin días'
                      : null
                }
                headerAction={
                  selectedMacro && selectedMeso && selectedMicro ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      disabled={selectedMicro.days.length >= 21}
                      onClick={() => addDay(selectedMacro.id, selectedMeso.id, selectedMicro.id)}
                      title={
                        selectedMicro.days.length >= 21
                          ? 'Máximo 21 días por microciclo'
                          : 'Añadir día'
                      }
                    >
                      <Plus className="h-3.5 w-3.5" /> Día
                    </Button>
                  ) : null
                }
              >
                {selectedMicro?.days.map((day, idx) => {
                  const date = parseISO(day.date);
                  const dayLabel = format(date, 'EEE d MMM', { locale: es });
                  const sessionsLabel =
                    day.sessions.length === 0
                      ? 'Sin sesiones'
                      : `${day.sessions.length} ${
                          day.sessions.length === 1 ? 'sesión' : 'sesiones'
                        }`;
                  const canRemove = selectedMicro.days.length > 2;
                  return (
                    <CycleRow
                      key={day.id}
                      selected={false}
                      onSelect={() => undefined}
                      onRename={() => undefined}
                      dotColor={macroSoftColor(selectedMacroIdx)}
                      ringColor={macroSoftColor(selectedMacroIdx)}
                      title={`Día ${idx + 1} · ${dayLabel}`}
                      meta={sessionsLabel}
                      onRemove={() => {
                        if (!canRemove) return;
                        if (
                          selectedMacro &&
                          selectedMeso &&
                          confirm(`¿Eliminar el día ${idx + 1} (${dayLabel})?`)
                        ) {
                          removeDay(selectedMacro.id, selectedMeso.id, selectedMicro.id, day.id);
                        }
                      }}
                      removable={canRemove}
                    />
                  );
                })}
              </Column>
            )}
          </div>

          {/* Detail panel */}
          {selectedMacro && (
            <section
              key={`${selectedMacro.id}-${selectedMeso?.id ?? 'macro'}`}
              className="tv-fade-up border-t border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/30 p-5"
            >
              <div className="mb-4 flex items-center gap-1.5 text-xs">
                <Target className="h-3.5 w-3.5 text-[color:var(--color-text-strong)]" />
                <span className="font-semibold text-[color:var(--color-text-strong)]">
                  {selectedMacro.name}
                </span>
                {selectedMeso && (
                  <>
                    <ChevronRight className="h-3.5 w-3.5 text-[color:var(--color-text-faint)]" />
                    <span className="font-semibold text-[color:var(--color-accent)]">
                      {selectedMeso.name}
                    </span>
                  </>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="Nombre del macrociclo">
                  <Input
                    value={selectedMacro.name}
                    onChange={(e) =>
                      updateMacrocycle(selectedMacro.id, {
                        name: e.target.value,
                      })
                    }
                  />
                </Field>
                <Field label="Objetivos del macrociclo">
                  <Input
                    value={selectedMacro.objectives.join(', ')}
                    onChange={(e) =>
                      updateMacrocycle(selectedMacro.id, {
                        objectives: e.target.value
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    placeholder="Ej. preparar Cto. España junio"
                  />
                </Field>
                <Field
                  label="Inicio"
                  hint={`Temporada: ${planningStart} → ${planningEnd} (se expande si te sales)`}
                >
                  <Input
                    type="date"
                    value={selectedMacro.start_date}
                    onChange={(e) =>
                      updateMacrocycle(selectedMacro.id, {
                        start_date: e.target.value,
                      })
                    }
                  />
                </Field>
                <Field label="Fin">
                  <Input
                    type="date"
                    value={selectedMacro.end_date}
                    onChange={(e) =>
                      updateMacrocycle(selectedMacro.id, {
                        end_date: e.target.value,
                      })
                    }
                  />
                </Field>
              </div>

              {selectedMeso && (
                <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[color:var(--color-border-soft)] pt-4 md:grid-cols-2">
                  <Field label="Nombre del mesociclo">
                    <Input
                      value={selectedMeso.name}
                      onChange={(e) =>
                        updateMesocycle(selectedMacro.id, selectedMeso.id, {
                          name: e.target.value,
                        })
                      }
                    />
                  </Field>
                  <Field label="Tipo de mesociclo">
                    <Select
                      value={selectedMeso.type}
                      onValueChange={(value: string) =>
                        updateMesocycle(selectedMacro.id, selectedMeso.id, {
                          type: value as MesoType,
                        })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(Object.keys(MESO_TYPE_LABELS) as MesoType[]).map((t) => (
                          <SelectItem key={t} value={t}>
                            {MESO_TYPE_LABELS[t]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field
                    label="Inicio meso"
                    hint={`Macro: ${selectedMacro.start_date} → ${selectedMacro.end_date} (se expande si te sales)`}
                  >
                    <Input
                      type="date"
                      value={selectedMeso.start_date}
                      onChange={(e) =>
                        updateMesocycle(selectedMacro.id, selectedMeso.id, {
                          start_date: e.target.value,
                        })
                      }
                    />
                  </Field>
                  <Field label="Fin meso">
                    <Input
                      type="date"
                      value={selectedMeso.end_date}
                      onChange={(e) =>
                        updateMesocycle(selectedMacro.id, selectedMeso.id, {
                          end_date: e.target.value,
                        })
                      }
                    />
                  </Field>
                </div>
              )}

              {/* Micro day board: aparece al hacer click en un micro */}
              {selectedMacro && selectedMeso && selectedMicro && (
                <div className="mt-5 border-t border-[color:var(--color-border-soft)] pt-5">
                  <MicroDayBoard
                    macro={selectedMacro}
                    meso={selectedMeso}
                    micro={selectedMicro}
                    onClose={() => selectMicro(selectedMacro.id, selectedMeso.id, null)}
                  />
                </div>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

function Column({
  title,
  children,
  empty,
  emptyAction,
  headerAction,
}: {
  title: string;
  children?: React.ReactNode;
  empty: string | null;
  emptyAction?: React.ReactNode;
  headerAction?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col border-b border-[color:var(--color-border)] last:border-b-0 md:border-b-0 md:border-r md:last:border-r-0">
      <header className="flex h-11 items-center justify-between border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/40 px-4">
        <span className="text-2xs font-semibold uppercase tracking-wider text-[color:var(--color-text-muted)]">
          {title}
        </span>
        {headerAction}
      </header>
      <div className="min-h-[180px] divide-y divide-[color:var(--color-border-soft)]">
        {empty ? (
          <div className="flex h-full min-h-[180px] flex-col items-center justify-center gap-2 px-4 py-6 text-center">
            <p className="max-w-[200px] text-xs leading-snug text-[color:var(--color-text-muted)]">
              {empty}
            </p>
            {emptyAction}
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}

function CycleRow({
  title,
  meta,
  selected,
  onSelect,
  onRemove,
  onRename,
  dotColor,
  ringColor,
  removable = true,
}: {
  title: string;
  meta: string;
  selected: boolean;
  onSelect: () => void;
  onRemove: () => void;
  /** Renombrado inline: doble click sobre el título o icono lápiz en hover. */
  onRename: (next: string) => void;
  /** Color del dot izquierdo (paleta por jerarquía macro). */
  dotColor: string;
  /** Color del fondo soft cuando está seleccionado (versión clara del dot). */
  ringColor: string;
  removable?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(title);
  const inputRef = useRef<HTMLInputElement>(null);

  // Si el padre cambia el título mientras NO se edita, sincronizar el draft.
  useEffect(() => {
    if (!editing) setDraft(title);
  }, [title, editing]);

  useEffect(() => {
    if (editing) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [editing]);

  const startEdit = () => {
    setDraft(title);
    setEditing(true);
  };

  const commit = () => {
    const next = draft.trim();
    setEditing(false);
    if (next.length > 0 && next !== title) onRename(next);
    else setDraft(title);
  };

  const cancel = () => {
    setDraft(title);
    setEditing(false);
  };

  return (
    <div
      className={cn(
        'group tv-row-in relative flex items-center gap-2 px-4 py-2.5 transition-colors duration-150',
        selected ? 'ring-1 ring-inset' : 'hover:bg-[color:var(--color-surface-muted)]',
      )}
      style={
        selected
          ? ({
              backgroundColor: ringColor,
              '--tw-ring-color': dotColor,
            } as React.CSSProperties)
          : undefined
      }
    >
      <button
        type="button"
        onClick={editing ? undefined : onSelect}
        className="flex flex-1 items-center gap-2.5 text-left outline-none focus-visible:rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
      >
        <CircleDot className="h-3.5 w-3.5 shrink-0 transition-colors" style={{ color: dotColor }} />
        <div className="min-w-0 flex-1">
          {editing ? (
            <input
              ref={inputRef}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onBlur={commit}
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commit();
                } else if (e.key === 'Escape') {
                  e.preventDefault();
                  cancel();
                }
              }}
              aria-label="Renombrar"
              className="w-full rounded-sm border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-1.5 py-0.5 text-sm font-medium leading-tight text-[color:var(--color-text-strong)] outline-none focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
            />
          ) : (
            <div
              className="truncate text-sm font-medium leading-tight text-[color:var(--color-text-strong)]"
              style={selected ? { color: dotColor } : undefined}
              onDoubleClick={(e) => {
                e.stopPropagation();
                startEdit();
              }}
              title="Doble click para renombrar"
            >
              {title}
            </div>
          )}
          <div className="mt-0.5 truncate text-2xs tabular-nums text-[color:var(--color-text-muted)]">
            {meta}
          </div>
        </div>
      </button>
      {!editing && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            startEdit();
          }}
          aria-label="Renombrar"
          title="Renombrar"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[color:var(--color-text-faint)] opacity-0 transition-[opacity,background-color,color] duration-150 group-hover:opacity-100 hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-text)] focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--color-primary)]"
        >
          <Pencil className="h-3.5 w-3.5" />
        </button>
      )}
      {removable && !editing && (
        <button
          type="button"
          onClick={onRemove}
          aria-label="Eliminar"
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[color:var(--color-text-faint)] opacity-0 transition-[opacity,background-color,color] duration-150 group-hover:opacity-100 hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-danger)] focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--color-primary)]"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

// Toggle "D" estilo interruptor — visible en header de columna Microciclos.
// Cuando ON, abre la 4ª columna con los días del microciclo seleccionado.
function DayToggle({
  on,
  onToggle,
}: {
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Mostrar columna de días"
      title={on ? 'Ocultar columna de días' : 'Mostrar columna de días'}
      onClick={onToggle}
      className={cn(
        'inline-flex h-9 w-9 items-center justify-center rounded-lg border text-xs font-bold transition-[background-color,border-color,color,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
        on
          ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary)] text-[var(--color-on-primary)] shadow-[var(--shadow-cta)]'
          : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] hover:border-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)]',
      )}
    >
      D
    </button>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="flex items-baseline justify-between gap-2">
        <span className="text-2xs font-semibold uppercase tracking-wide text-[color:var(--color-text-muted)]">
          {label}
        </span>
        {hint && (
          <span className="text-2xs tabular-nums text-[color:var(--color-text-faint)]">{hint}</span>
        )}
      </span>
      {children}
    </label>
  );
}

function formatRange(startISO: string, endISO: string) {
  try {
    const start = parseISO(startISO);
    const end = parseISO(endISO);
    const days = Math.max(1, differenceInDays(end, start) + 1);
    return `${format(start, 'd MMM', { locale: es })} → ${format(end, 'd MMM', { locale: es })} · ${days}d`;
  } catch {
    return `${startISO} → ${endISO}`;
  }
}
