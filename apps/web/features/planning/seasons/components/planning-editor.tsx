'use client';

import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils/cn';
import { Input } from '@/shared/ui';
import { differenceInDays, format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { ChevronDown, ChevronRight, Layers, Pencil, Plus, Target, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { MesoType, MicroFocus } from '../api/contracts/planning-creator.contract';
import {
  macroColor as macroPaletteColor,
  softColor as macroSoftColor,
  mesoColor as mesoPaletteColor,
  microColor as microPaletteColor,
} from '../lib/planning-colors';
import { usePlanningCreatorStore } from '../store';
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
  const macrocycles = usePlanningCreatorStore((s) => s.active.macrocycles);
  const planningStart = usePlanningCreatorStore((s) => s.active.start_date);
  const planningEnd = usePlanningCreatorStore((s) => s.active.end_date);
  const addMacrocycle = usePlanningCreatorStore((s) => s.addMacrocycle);
  const updateMacrocycle = usePlanningCreatorStore((s) => s.updateMacrocycle);
  const removeMacrocycle = usePlanningCreatorStore((s) => s.removeMacrocycle);

  const addMesocycle = usePlanningCreatorStore((s) => s.addMesocycle);
  const updateMesocycle = usePlanningCreatorStore((s) => s.updateMesocycle);
  const removeMesocycle = usePlanningCreatorStore((s) => s.removeMesocycle);

  const addMicrocycle = usePlanningCreatorStore((s) => s.addMicrocycle);
  const updateMicrocycle = usePlanningCreatorStore((s) => s.updateMicrocycle);
  const removeMicrocycle = usePlanningCreatorStore((s) => s.removeMicrocycle);

  const addDay = usePlanningCreatorStore((s) => s.addDay);
  const removeDay = usePlanningCreatorStore((s) => s.removeDay);

  const selectedMacroId = usePlanningCreatorStore((s) => s.selectedMacroId);
  const selectedMesoId = usePlanningCreatorStore((s) => s.selectedMesoId);
  const selectedMicroId = usePlanningCreatorStore((s) => s.selectedMicroId);
  const selectMacro = usePlanningCreatorStore((s) => s.selectMacro);
  const selectMeso = usePlanningCreatorStore((s) => s.selectMeso);
  const selectMicro = usePlanningCreatorStore((s) => s.selectMicro);
  const [showDaysColumn, setShowDaysColumn] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    if (selectedMacroId && !macrocycles.find((m) => m.id === selectedMacroId)) {
      selectMacro(null);
    } else if (!selectedMacroId && macrocycles.length > 0) {
      selectMacro(macrocycles[0]!.id);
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
      selectMeso(selectedMacro.id, selectedMacro.mesocycles[0]!.id);
    }
  }, [selectedMacro, selectedMesoId, selectMeso]);

  const selectedMesoIdx = useMemo(
    () => (selectedMacro ? selectedMacro.mesocycles.findIndex((m) => m.id === selectedMesoId) : -1),
    [selectedMacro, selectedMesoId],
  );
  const selectedMeso = useMemo(
    () => (selectedMesoIdx >= 0 ? selectedMacro!.mesocycles[selectedMesoIdx]! : null),
    [selectedMacro, selectedMesoIdx],
  );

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
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary)]">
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
              'grid grid-cols-1 gap-3 p-4',
              showDaysColumn ? 'md:grid-cols-4' : 'md:grid-cols-3',
            )}
          >
            {/* Columna 1: Macrociclos */}
            <Column
              title="Macrociclos"
              count={macrocycles.length}
              empty={macrocycles.length === 0 ? 'Empieza creando tu primer macrociclo.' : null}
              emptyAction={
                macrocycles.length === 0 ? (
                  <Button size="sm" variant="primary" onClick={addMacrocycle}>
                    <Plus className="h-3.5 w-3.5" /> Crear macrociclo
                  </Button>
                ) : null
              }
              headerAction={<PillButton onClick={addMacrocycle} label="Macro" />}
            >
              {macrocycles.map((macro, macroIdx) => {
                const isSelected = macro.id === selectedMacroId;
                return (
                  <CycleRow
                    key={macro.id}
                    selected={isSelected}
                    onSelect={() => selectMacro(macro.id)}
                    onRename={(name) => updateMacrocycle(macro.id, { name })}
                    barColor={macroPaletteColor(macroIdx)}
                    softBg={macroSoftColor(macroIdx)}
                    title={macro.name}
                    meta={formatWeeksRange(macro.start_date, macro.end_date)}
                    onRemove={() => {
                      if (confirm(`¿Eliminar macrociclo «${macro.name}»?`)) {
                        removeMacrocycle(macro.id);
                      }
                    }}
                    inlinePanel={
                      isSelected ? (
                        <MacroInlinePanel
                          startDate={macro.start_date}
                          endDate={macro.end_date}
                          planningRange={`${planningStart} → ${planningEnd}`}
                          onChangeStart={(v) => updateMacrocycle(macro.id, { start_date: v })}
                          onChangeEnd={(v) => updateMacrocycle(macro.id, { end_date: v })}
                        />
                      ) : undefined
                    }
                  />
                );
              })}
            </Column>

            {/* Columna 2: Mesociclos */}
            <Column
              title="Mesociclos"
              subtitle={selectedMacro?.name}
              count={selectedMacro?.mesocycles.length}
              empty={
                !selectedMacro
                  ? 'Selecciona un macrociclo'
                  : selectedMacro.mesocycles.length === 0
                    ? 'Sin mesociclos en este macro'
                    : null
              }
              headerAction={
                selectedMacro ? (
                  <PillButton onClick={() => addMesocycle(selectedMacro.id)} label="Meso" />
                ) : null
              }
            >
              {selectedMacro?.mesocycles.map((meso, mesoIdx) => (
                <CycleRow
                  key={meso.id}
                  selected={meso.id === selectedMesoId}
                  onSelect={() => selectMeso(selectedMacro.id, meso.id)}
                  onRename={(name) => updateMesocycle(selectedMacro.id, meso.id, { name })}
                  barColor={mesoPaletteColor(selectedMacroIdx, mesoIdx)}
                  softBg={macroSoftColor(selectedMacroIdx)}
                  title={meso.name}
                  meta={formatWeeksRange(meso.start_date, meso.end_date)}
                  badge={MESO_TYPE_LABELS[meso.type]}
                  badgeColor={mesoPaletteColor(selectedMacroIdx, mesoIdx)}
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
              subtitle={selectedMeso?.name}
              count={selectedMeso?.microcycles.length}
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
                    <PillButton
                      onClick={() => addMicrocycle(selectedMacro.id, selectedMeso.id)}
                      label="Micro"
                    />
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
                        selectedMacro!.id,
                        selectedMeso!.id,
                        selectedMicroId === micro.id ? null : micro.id,
                      )
                    }
                    onRename={(name) =>
                      updateMicrocycle(selectedMacro!.id, selectedMeso!.id, micro.id, { name })
                    }
                    barColor={microPaletteColor(selectedMacroIdx, selectedMesoIdx, microIdx)}
                    softBg={macroSoftColor(selectedMacroIdx)}
                    title={micro.name}
                    meta={`${MICRO_FOCUS_LABELS[micro.focus]} · ${formatDaysRange(micro.start_date, micro.end_date)}${sessionCount > 0 ? ` · ${sessionCount} ses.` : ''}`}
                    onRemove={() => {
                      if (selectedMacro && confirm(`¿Eliminar microciclo «${micro.name}»?`)) {
                        removeMicrocycle(selectedMacro.id, selectedMeso.id, micro.id);
                      }
                    }}
                  />
                );
              })}
            </Column>

            {/* Columna 4: Días */}
            {showDaysColumn && (
              <Column
                title="Días"
                count={selectedMicro?.days.length}
                empty={
                  !selectedMicro
                    ? 'Selecciona un microciclo'
                    : selectedMicro.days.length === 0
                      ? 'Sin días'
                      : null
                }
                headerAction={
                  selectedMacro && selectedMeso && selectedMicro ? (
                    <PillButton
                      onClick={() => addDay(selectedMacro.id, selectedMeso.id, selectedMicro.id)}
                      label="Día"
                      disabled={selectedMicro.days.length >= 21}
                    />
                  ) : null
                }
              >
                {selectedMicro?.days.map((day, idx) => {
                  const date = parseISO(day.date);
                  const dayLabel = format(date, 'EEE d MMM', { locale: es });
                  const sessionsLabel =
                    day.sessions.length === 0
                      ? 'Sin sesiones'
                      : `${day.sessions.length} ${day.sessions.length === 1 ? 'sesión' : 'sesiones'}`;
                  const canRemove = selectedMicro.days.length > 2;
                  return (
                    <CycleRow
                      key={day.id}
                      selected={false}
                      onSelect={() => undefined}
                      barColor={macroSoftColor(selectedMacroIdx)}
                      softBg={macroSoftColor(selectedMacroIdx)}
                      title={`Día ${idx + 1} · ${dayLabel}`}
                      meta={sessionsLabel}
                      onRemove={() => {
                        if (!canRemove) return;
                        if (
                          selectedMacro &&
                          confirm(`¿Eliminar el día ${idx + 1} (${dayLabel})?`)
                        ) {
                          removeDay(selectedMacro.id, selectedMeso!.id, selectedMicro.id, day.id);
                        }
                      }}
                      removable={canRemove}
                    />
                  );
                })}
              </Column>
            )}
          </div>

          {/* Bottom detail: objectives + meso config + micro board */}
          {selectedMacro && (
            <section
              key={`${selectedMacro.id}-${selectedMeso?.id ?? 'macro'}`}
              className="tv-fade-up border-t border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/30 p-5"
            >
              <div className="mb-4 flex items-center gap-1.5 text-xs">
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
                    onChange={(e) => updateMacrocycle(selectedMacro.id, { name: e.target.value })}
                  />
                </Field>
                <Field label="Objetivos del macrociclo">
                  <Input
                    value={selectedMacro.objectives}
                    onChange={(e) =>
                      updateMacrocycle(selectedMacro.id, { objectives: e.target.value })
                    }
                    placeholder="Ej. preparar Cto. España junio"
                  />
                </Field>
              </div>

              {selectedMeso && (
                <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[color:var(--color-border-soft)] pt-4 md:grid-cols-2">
                  <Field label="Nombre del mesociclo">
                    <Input
                      value={selectedMeso.name}
                      onChange={(e) =>
                        updateMesocycle(selectedMacro.id, selectedMeso.id, { name: e.target.value })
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
                    hint={`Macro: ${selectedMacro.start_date} → ${selectedMacro.end_date}`}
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

// ─── Column ────────────────────────────────────────────────────────────────────

function Column({
  title,
  subtitle,
  count,
  children,
  empty,
  emptyAction,
  headerAction,
}: {
  title: string;
  subtitle?: string;
  count?: number;
  children?: React.ReactNode;
  empty: string | null;
  emptyAction?: React.ReactNode;
  headerAction?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2.5 rounded-[var(--radius-xl)] bg-[color:var(--color-surface-muted)] p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="text-xs font-extrabold uppercase tracking-wide text-[color:var(--color-text-strong)]">
            {title}
          </span>
          {subtitle && (
            <span className="truncate text-xs font-extrabold uppercase tracking-wide text-[color:var(--color-text-muted)]">
              · {subtitle}
            </span>
          )}
          {count != null && (
            <span className="rounded-full bg-[color:var(--color-surface)] px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-[color:var(--color-text-muted)]">
              {count}
            </span>
          )}
        </div>
        {headerAction}
      </div>
      <div className="flex min-h-[160px] flex-col gap-2">
        {empty ? (
          <div className="flex h-full min-h-[160px] flex-col items-center justify-center gap-2 px-4 py-6 text-center">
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

// ─── CycleRow ──────────────────────────────────────────────────────────────────

function CycleRow({
  title,
  meta,
  selected,
  onSelect,
  onRemove,
  onRename,
  barColor,
  softBg,
  badge,
  badgeColor,
  removable = true,
  inlinePanel,
}: {
  title: string;
  meta: string;
  selected: boolean;
  onSelect: () => void;
  onRemove: () => void;
  onRename?: (next: string) => void;
  barColor: string;
  softBg: string;
  badge?: string;
  badgeColor?: string;
  removable?: boolean;
  inlinePanel?: React.ReactNode;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(title);
  const inputRef = useRef<HTMLInputElement>(null);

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
    if (next.length > 0 && next !== title && onRename) onRename(next);
    else setDraft(title);
  };

  const cancel = () => {
    setDraft(title);
    setEditing(false);
  };

  return (
    <div
      className={cn(
        'group tv-row-in relative flex flex-col overflow-hidden rounded-[var(--radius-lg)] border transition-colors duration-150',
        selected
          ? 'border-[color:var(--color-border)]'
          : 'border-[color:var(--color-border-soft)] hover:border-[color:var(--color-border)]',
      )}
      style={selected ? { backgroundColor: softBg } : { backgroundColor: 'var(--color-surface)' }}
    >
      {/* Card row */}
      <div className="flex items-center gap-2.5 pl-3 pr-2 py-3">
        {/* Colored vertical bar */}
        <div
          className="shrink-0 rounded-sm"
          style={{ width: selected ? 6 : 4, height: 28, backgroundColor: barColor }}
        />

        <button
          type="button"
          onClick={editing ? undefined : onSelect}
          className="flex flex-1 items-start gap-0 text-left outline-none focus-visible:rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
        >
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
                className="w-full rounded-sm border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-1.5 py-0.5 text-sm font-semibold leading-tight text-[color:var(--color-text-strong)] outline-none focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
              />
            ) : (
              <div
                className="truncate text-sm font-semibold leading-tight text-[color:var(--color-text-strong)]"
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  if (onRename) startEdit();
                }}
                title={onRename ? 'Doble click para renombrar' : undefined}
              >
                {title}
              </div>
            )}
            <div className="mt-0.5 truncate text-2xs tabular-nums text-[color:var(--color-text-muted)]">
              {meta}
            </div>
          </div>
        </button>

        {/* Meso type badge */}
        {badge && !editing && (
          <span
            className="shrink-0 rounded-md px-1.5 py-0.5 text-2xs font-semibold"
            style={{
              backgroundColor: softBg,
              color: badgeColor ?? 'var(--color-text-muted)',
            }}
          >
            {badge}
          </span>
        )}

        {/* Action buttons */}
        {!editing && onRename && (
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

      {/* Inline expansion panel (e.g. date fields for selected macro) */}
      {inlinePanel && (
        <div className="border-t border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]/60 px-3.5 pb-3.5 pt-3">
          {inlinePanel}
        </div>
      )}
    </div>
  );
}

// ─── MacroInlinePanel ──────────────────────────────────────────────────────────

function MacroInlinePanel({
  startDate,
  endDate,
  planningRange,
  onChangeStart,
  onChangeEnd,
}: {
  startDate: string;
  endDate: string;
  planningRange: string;
  onChangeStart: (v: string) => void;
  onChangeEnd: (v: string) => void;
}) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <div className="flex flex-col gap-1">
        <span className="text-2xs font-semibold uppercase tracking-wider text-[color:var(--color-text-muted)]">
          Inicio
        </span>
        <input
          type="date"
          value={startDate}
          onChange={(e) => onChangeStart(e.target.value)}
          title={`Temporada: ${planningRange}`}
          className="rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-sm text-[color:var(--color-text)] outline-none transition-colors focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
        />
      </div>
      <div className="flex flex-col gap-1">
        <span className="text-2xs font-semibold uppercase tracking-wider text-[color:var(--color-text-muted)]">
          Fin
        </span>
        <input
          type="date"
          value={endDate}
          min={startDate}
          onChange={(e) => onChangeEnd(e.target.value)}
          className="rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-sm text-[color:var(--color-text)] outline-none transition-colors focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
        />
      </div>
    </div>
  );
}

// ─── PillButton ────────────────────────────────────────────────────────────────

function PillButton({
  onClick,
  label,
  disabled,
}: {
  onClick: () => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[rgba(26,28,29,0.1)] bg-[color:var(--color-surface)] px-2.5 py-1.5 text-xs font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)] disabled:pointer-events-none disabled:opacity-40"
    >
      <span className="text-sm leading-none">+</span>
      <span>{label}</span>
    </button>
  );
}

// ─── DayToggle ─────────────────────────────────────────────────────────────────

function DayToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Mostrar columna de días"
      title={on ? 'Ocultar columna de días' : 'Mostrar columna de días'}
      onClick={onToggle}
      className={cn(
        'inline-flex h-[30px] w-[30px] items-center justify-center rounded-full border text-xs font-bold transition-[background-color,border-color,color,box-shadow] duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
        on
          ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)] shadow-[var(--shadow-cta)]'
          : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] hover:border-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)]',
      )}
    >
      D
    </button>
  );
}

// ─── Field ─────────────────────────────────────────────────────────────────────

function Field({
  label,
  hint,
  children,
}: { label: string; hint?: string; children: React.ReactNode }) {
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

// ─── helpers ───────────────────────────────────────────────────────────────────

function formatWeeksRange(startISO: string, endISO: string) {
  try {
    const start = parseISO(startISO);
    const end = parseISO(endISO);
    const days = Math.max(1, differenceInDays(end, start) + 1);
    const weeks = Math.round(days / 7);
    return `${weeks} sem · ${format(start, 'd MMM', { locale: es })} – ${format(end, 'd MMM', { locale: es })}`;
  } catch {
    return `${startISO} → ${endISO}`;
  }
}

function formatDaysRange(startISO: string, endISO: string) {
  try {
    const start = parseISO(startISO);
    const end = parseISO(endISO);
    const days = Math.max(1, differenceInDays(end, start) + 1);
    return `${days} días`;
  } catch {
    return '';
  }
}
