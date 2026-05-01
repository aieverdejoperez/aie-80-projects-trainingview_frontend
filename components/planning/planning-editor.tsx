'use client';

// CMP-R013-PlanningEditor
// CRUD jerárquico macro→meso→micro. Tres columnas con drill-in jerárquico.
// Estado vive en `usePlanningStore` (lib/data/planning-store.ts).

import { differenceInDays, format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import {
  ChevronRight,
  CircleDot,
  Layers,
  Plus,
  Target,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  type MesoType,
  type MicroFocus,
} from '@/lib/api/contracts/r013.contract';
import {
  macroColor as macroPaletteColor,
  mesoColor as mesoPaletteColor,
  microColor as microPaletteColor,
  softColor as macroSoftColor,
} from '@/lib/data/planning-colors';
import { usePlanningStore } from '@/lib/data/planning-store';
import { cn } from '@/lib/utils/cn';
import { MicroDayBoard } from './micro-day-board';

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

  const [selectedMacroId, setSelectedMacroId] = useState<string | null>(null);
  const [selectedMesoId, setSelectedMesoId] = useState<string | null>(null);
  const [selectedMicroId, setSelectedMicroId] = useState<string | null>(null);
  const [showDaysColumn, setShowDaysColumn] = useState(false);

  // Auto-seleccionar primer macro/meso disponibles
  useEffect(() => {
    if (selectedMacroId && !macrocycles.find((m) => m.id === selectedMacroId)) {
      setSelectedMacroId(null);
      setSelectedMesoId(null);
    } else if (!selectedMacroId && macrocycles.length > 0) {
      setSelectedMacroId(macrocycles[0]!.id);
    }
  }, [macrocycles, selectedMacroId]);

  const selectedMacroIdx = useMemo(
    () => macrocycles.findIndex((m) => m.id === selectedMacroId),
    [macrocycles, selectedMacroId],
  );
  const selectedMacro = useMemo(
    () => (selectedMacroIdx >= 0 ? macrocycles[selectedMacroIdx]! : null),
    [macrocycles, selectedMacroIdx],
  );

  useEffect(() => {
    if (!selectedMacro) {
      setSelectedMesoId(null);
      return;
    }
    if (selectedMesoId && !selectedMacro.mesocycles.find((m) => m.id === selectedMesoId)) {
      setSelectedMesoId(null);
    } else if (!selectedMesoId && selectedMacro.mesocycles.length > 0) {
      setSelectedMesoId(selectedMacro.mesocycles[0]!.id);
    }
  }, [selectedMacro, selectedMesoId]);

  const selectedMesoIdx = useMemo(
    () =>
      selectedMacro
        ? selectedMacro.mesocycles.findIndex((m) => m.id === selectedMesoId)
        : -1,
    [selectedMacro, selectedMesoId],
  );
  const selectedMeso = useMemo(
    () => (selectedMesoIdx >= 0 ? selectedMacro!.mesocycles[selectedMesoIdx]! : null),
    [selectedMacro, selectedMesoIdx],
  );

  // Reset selectedMicroId si su contenedor desaparece
  useEffect(() => {
    if (!selectedMicroId) return;
    const stillExists = selectedMeso?.microcycles.find((m) => m.id === selectedMicroId);
    if (!stillExists) setSelectedMicroId(null);
  }, [selectedMeso, selectedMicroId]);

  const selectedMicro = useMemo(
    () => selectedMeso?.microcycles.find((m) => m.id === selectedMicroId) ?? null,
    [selectedMeso, selectedMicroId],
  );

  const totalMeso = macrocycles.reduce((acc, m) => acc + m.mesocycles.length, 0);
  const totalMicro = macrocycles.reduce(
    (acc, m) =>
      acc + m.mesocycles.reduce((a, ms) => a + ms.microcycles.length, 0),
    0,
  );

  return (
    <div className="overflow-hidden rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)] transition-shadow duration-200 hover:shadow-[var(--shadow-md)]">
      <header className="flex items-center gap-3 border-b border-[color:var(--color-border)] px-5 py-3.5">
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary)]">
          <Layers className="h-4 w-4" />
        </span>
        <div className="flex flex-col">
          <h3 className="text-[14px] font-semibold leading-tight text-[color:var(--color-text-strong)]">
            Editor de periodización
          </h3>
          <span className="text-[11px] tabular-nums text-[color:var(--color-text-muted)]">
            <strong className="font-semibold text-[color:var(--color-text)]">{macrocycles.length}</strong> macro
            <span className="mx-1.5 text-[color:var(--color-border)]">·</span>
            <strong className="font-semibold text-[color:var(--color-text)]">{totalMeso}</strong> meso
            <span className="mx-1.5 text-[color:var(--color-border)]">·</span>
            <strong className="font-semibold text-[color:var(--color-text)]">{totalMicro}</strong> micro
          </span>
        </div>
      </header>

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
              onSelect={() => setSelectedMacroId(macro.id)}
              dotColor={macroPaletteColor(macroIdx)}
              ringColor={macroSoftColor(macroIdx)}
              title={macro.name}
              meta={`${formatRange(macro.start_date, macro.end_date)} · ${
                macro.mesocycles.length
              } meso`}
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
              onSelect={() => setSelectedMesoId(meso.id)}
              dotColor={mesoPaletteColor(selectedMacroIdx, mesoIdx)}
              ringColor={macroSoftColor(selectedMacroIdx)}
              title={meso.name}
              meta={`${MESO_TYPE_LABELS[meso.type]} · ${formatRange(
                meso.start_date,
                meso.end_date,
              )}`}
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
                <DayToggle
                  on={showDaysColumn}
                  onToggle={() => setShowDaysColumn((v) => !v)}
                />
              </div>
            ) : null
          }
        >
          {selectedMeso?.microcycles.map((micro, microIdx) => {
            const sessionCount = micro.days.reduce(
              (acc, d) => acc + d.sessions.length,
              0,
            );
            return (
              <CycleRow
                key={micro.id}
                selected={micro.id === selectedMicroId}
                onSelect={() =>
                  setSelectedMicroId((prev) => (prev === micro.id ? null : micro.id))
                }
                dotColor={microPaletteColor(
                  selectedMacroIdx,
                  selectedMesoIdx,
                  microIdx,
                )}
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
                  onClick={() =>
                    addDay(selectedMacro.id, selectedMeso.id, selectedMicro.id)
                  }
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
              const dayLabel = format(date, "EEE d MMM", { locale: es });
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
                  dotColor={macroSoftColor(selectedMacroIdx)}
                  ringColor={macroSoftColor(selectedMacroIdx)}
                  title={`Día ${idx + 1} · ${dayLabel}`}
                  meta={sessionsLabel}
                  onRemove={() => {
                    if (!canRemove) return;
                    if (
                      selectedMacro &&
                      confirm(`¿Eliminar el día ${idx + 1} (${dayLabel})?`)
                    ) {
                      removeDay(
                        selectedMacro.id,
                        selectedMeso.id,
                        selectedMicro.id,
                        day.id,
                      );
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
          <div className="mb-4 flex items-center gap-1.5 text-[12px]">
            <Target className="h-3.5 w-3.5 text-[color:var(--color-primary)]" />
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
                  updateMacrocycle(selectedMacro.id, { name: e.target.value })
                }
              />
            </Field>
            <Field label="Objetivos del macrociclo">
              <Input
                value={selectedMacro.objectives}
                onChange={(e) =>
                  updateMacrocycle(selectedMacro.id, {
                    objectives: e.target.value,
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
                  updateMacrocycle(selectedMacro.id, { start_date: e.target.value })
                }
              />
            </Field>
            <Field label="Fin">
              <Input
                type="date"
                value={selectedMacro.end_date}
                onChange={(e) =>
                  updateMacrocycle(selectedMacro.id, { end_date: e.target.value })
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
                onClose={() => setSelectedMicroId(null)}
              />
            </div>
          )}
        </section>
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
        <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
          {title}
        </span>
        {headerAction}
      </header>
      <div className="min-h-[180px] divide-y divide-[color:var(--color-border-soft)]">
        {empty ? (
          <div className="flex h-full min-h-[180px] flex-col items-center justify-center gap-2 px-4 py-6 text-center">
            <p className="max-w-[200px] text-[12px] leading-snug text-[color:var(--color-text-muted)]">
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
  dotColor,
  ringColor,
  removable = true,
}: {
  title: string;
  meta: string;
  selected: boolean;
  onSelect: () => void;
  onRemove: () => void;
  /** Color del dot izquierdo (paleta por jerarquía macro). */
  dotColor: string;
  /** Color del fondo soft cuando está seleccionado (versión clara del dot). */
  ringColor: string;
  removable?: boolean;
}) {
  return (
    <div
      className={cn(
        'group tv-row-in relative flex items-center gap-2 px-4 py-2.5 transition-colors duration-150',
        selected ? 'ring-1 ring-inset' : 'hover:bg-[color:var(--color-surface-muted)]',
      )}
      style={
        selected
          ? { backgroundColor: ringColor, '--tw-ring-color': dotColor } as React.CSSProperties
          : undefined
      }
    >
      <button
        type="button"
        onClick={onSelect}
        className="flex flex-1 items-center gap-2.5 text-left outline-none focus-visible:rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
      >
        <CircleDot
          className="h-3.5 w-3.5 shrink-0 transition-colors"
          style={{ color: dotColor }}
        />
        <div className="min-w-0 flex-1">
          <div
            className={cn(
              'truncate text-[13px] font-medium leading-tight',
              selected
                ? 'text-[color:var(--color-text-strong)]'
                : 'text-[color:var(--color-text-strong)]',
            )}
            style={selected ? { color: dotColor } : undefined}
          >
            {title}
          </div>
          <div className="mt-0.5 truncate text-[11px] tabular-nums text-[color:var(--color-text-muted)]">
            {meta}
          </div>
        </div>
      </button>
      {removable && (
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
        'inline-flex h-9 w-9 items-center justify-center rounded-lg border text-[12px] font-bold transition-[background-color,border-color,color,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
        on
          ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary)] text-white shadow-[var(--shadow-cta)]'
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
        <span className="text-[11px] font-semibold uppercase tracking-wide text-[color:var(--color-text-muted)]">
          {label}
        </span>
        {hint && (
          <span className="text-[10px] tabular-nums text-[color:var(--color-text-faint)]">
            {hint}
          </span>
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
