'use client';

// BOTON DEL SISTEMA, NO EL LEGACY. `components/ui/button` no declara `eventId`, asi
// que anadir un macrociclo, un mesociclo o un microciclo —las tres acciones que
// construyen el plan entero— no dejaban rastro en ningun sitio. Ademas ese boton usa
// `rounded-lg` frente a la capsula del sistema y admite una variante `outline` que en
// el resto de la app no existe: el editor se veia distinto del producto que lo rodea.
import { cn } from '@/lib/utils/cn';
import { AutoSkeleton, Button } from '@/shared/ui';
import { differenceInDays, format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type {
  MacrocycleCreator,
  MesoType,
  MesocycleCreator,
  MicroFocus,
  MicrocycleCreator,
} from '../api/contracts/planning-creator.contract';
import {
  macroColor as macroPaletteColor,
  softColor as macroSoftColor,
  mesoColor as mesoPaletteColor,
  microColor as microPaletteColor,
} from '../lib/planning-colors';
import { usePlanningCreatorStore } from '../store';
import type { PlanningPersistence } from '../use-planning-persistence';
import {
  type DeleteCycleImpact,
  type DeleteCycleKind,
  DeleteCycleModal,
} from './delete-cycle-modal';

const MESO_TYPE_LABELS: Record<MesoType, string> = {
  preparation_general: 'Prep. general',
  preparation_specific: 'Prep. específica',
  pre_competition: 'Pre-competición',
  competition: 'Competición',
  transition: 'Transición',
  recovery: 'Recuperación',
};

// Exportado: la hoja "Volumen / Tiempo" (volume-time-sheet.tsx) reusa los mismos labels.
export const MICRO_FOCUS_LABELS: Record<MicroFocus, string> = {
  volume: 'Volumen',
  intensity: 'Intensidad',
  capacity: 'Capacidad',
  recovery: 'Recuperación',
  base: 'Base',
  taper: 'Taper',
};

export function PlanningEditor({ persistence }: { persistence: PlanningPersistence }) {
  const macrocycles = usePlanningCreatorStore((s) => s.active.macrocycles);
  const planningStart = usePlanningCreatorStore((s) => s.active.start_date);
  const planningEnd = usePlanningCreatorStore((s) => s.active.end_date);
  const {
    createMacrocycle: addMacrocycle,
    updateMacrocycle,
    deleteMacrocycle: removeMacrocycle,
    createMesocycle: addMesocycle,
    updateMesocycle,
    deleteMesocycle: removeMesocycle,
    createMicrocycle: addMicrocycle,
    updateMicrocycle,
    deleteMicrocycle: removeMicrocycle,
  } = persistence;

  const addDay = usePlanningCreatorStore((s) => s.addDay);
  const removeDay = usePlanningCreatorStore((s) => s.removeDay);

  const selectedMacroId = usePlanningCreatorStore((s) => s.selectedMacroId);
  const selectedMesoId = usePlanningCreatorStore((s) => s.selectedMesoId);
  const selectedMicroId = usePlanningCreatorStore((s) => s.selectedMicroId);
  const selectMacro = usePlanningCreatorStore((s) => s.selectMacro);
  const selectMeso = usePlanningCreatorStore((s) => s.selectMeso);
  const selectMicro = usePlanningCreatorStore((s) => s.selectMicro);
  const [showDaysColumn, setShowDaysColumn] = useState(false);

  // El editor no tiene deshacer: un borrado se lleva por delante lo que cuelga debajo y no
  // vuelve. Por eso la papelera ya no ejecuta, sólo APARCA la intención aquí; quien borra
  // de verdad es el diálogo. Se guarda el recuento ya calculado —no los ids— porque se
  // toma con el árbol todavía intacto y así el modal no necesita conocer el store.
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);

  useEffect(() => {
    if (selectedMacroId && !macrocycles.find((m) => m.id === selectedMacroId)) {
      selectMacro(null);
    } else if (!selectedMacroId && macrocycles.length > 0) {
      const todayISO = format(new Date(), 'yyyy-MM-dd');
      const todayMacro = macrocycles.find(
        (m) => m.start_date <= todayISO && m.end_date >= todayISO,
      );
      selectMacro(todayMacro ? todayMacro.id : (macrocycles[0]?.id ?? null));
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
      const todayISO = format(new Date(), 'yyyy-MM-dd');
      const todayMeso = selectedMacro.mesocycles.find(
        (m) => m.start_date <= todayISO && m.end_date >= todayISO,
      );
      selectMeso(
        selectedMacro.id,
        todayMeso ? todayMeso.id : (selectedMacro.mesocycles[0]?.id ?? null),
      );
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

  useEffect(() => {
    if (!selectedMeso) return;
    if (selectedMicroId && !selectedMeso.microcycles.find((m) => m.id === selectedMicroId)) {
      selectMicro(selectedMacro?.id ?? '', selectedMeso.id, null);
    } else if (!selectedMicroId && selectedMeso.microcycles.length > 0) {
      const todayISO = format(new Date(), 'yyyy-MM-dd');
      const todayMicro = selectedMeso.microcycles.find(
        (m) => m.start_date <= todayISO && m.end_date >= todayISO,
      );
      selectMicro(
        selectedMacro?.id ?? '',
        selectedMeso.id,
        todayMicro ? todayMicro.id : (selectedMeso.microcycles[0]?.id ?? null),
      );
    }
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
      <header className="flex items-center gap-2.5 border-b border-[color:var(--color-border)] px-4 py-2">
        <h3 className="text-base font-semibold leading-none text-[color:var(--color-text-strong)]">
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
        <span
          className={cn(
            'ml-auto text-2xs font-semibold',
            persistence.status === 'error'
              ? 'text-red-600'
              : persistence.status === 'warning'
                ? 'text-amber-700'
                : persistence.status === 'saved'
                  ? 'text-emerald-700 font-bold'
                  : 'text-[color:var(--color-text-muted)]',
          )}
          role="status"
        >
          {persistence.status === 'loading' && (
            <AutoSkeleton variant="text" lines={1} className="h-3 w-16 inline-block" />
          )}
          {persistence.status === 'saving' && 'Guardando...'}
          {persistence.status === 'saved' && 'Sincronizado'}
          {persistence.status === 'warning' && (persistence.error ?? 'Revisa el rango temporal')}
          {persistence.status === 'error' && (persistence.error ?? 'Error al guardar')}
        </span>
      </header>

      <div id="planning-editor-body">
        <div
          // UN PELDAÑO, NO UN SALTO.
          //
          // Pasaba de una columna a TRES (o cuatro) de golpe en `md`, que son 768 px: cada
          // columna se quedaba en 244 px y ahí no cabe lo que lleva dentro. Medido a 820 px,
          // la cabecera decía «MESOCICLOS · PREP. ES…» y los campos de fecha del ciclo
          // abierto enseñaban «20/04/20:». Una columna de ciclos necesita ~300 px porque
          // lleva dos campos de fecha lado a lado; por debajo de eso no se estrecha, se
          // rompe. Así que dos columnas en tableta y el reparto completo cuando el ancho da
          // para las tres (1024) o las cuatro (1280).
          className={cn(
            'grid grid-cols-1 gap-3 p-4 md:grid-cols-2',
            showDaysColumn ? 'xl:grid-cols-4' : 'lg:grid-cols-3',
          )}
        >
          {/* Columna 1: Macrociclos */}
          <Column
            title="Macrociclos"
            count={macrocycles.length}
            empty={macrocycles.length === 0 ? 'Empieza creando tu primer macrociclo.' : null}
            emptyAction={
              macrocycles.length === 0 ? (
                <Button
                  size="sm"
                  variant="primary"
                  eventId="planning.plan.macrocycle.add"
                  eventProps={{ placement: 'empty' }}
                  onClick={addMacrocycle}
                >
                  <Plus className="h-3.5 w-3.5" /> Crear macrociclo
                </Button>
              ) : null
            }
            bottomAction={
              macrocycles.length > 0 ? (
                <Button
                  size="sm"
                  variant="secondary"
                  className="w-full text-xs"
                  eventId="planning.plan.macrocycle.add"
                  eventProps={{ placement: 'list' }}
                  onClick={addMacrocycle}
                >
                  <Plus className="mr-1.5 h-3.5 w-3.5" /> Añadir macrociclo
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
                  onRemove={() =>
                    setPendingDelete({
                      kind: 'macro',
                      name: macro.name,
                      impact: macroImpact(macro),
                      run: () => removeMacrocycle(macro.id),
                    })
                  }
                  inlinePanel={
                    isSelected ? (
                      <MacroInlinePanel
                        startDate={macro.start_date}
                        endDate={macro.end_date}
                        planningRange={`Temporada: ${planningStart} → ${planningEnd}`}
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
            emptyAction={
              selectedMacro && selectedMacro.mesocycles.length === 0 ? (
                <Button
                  size="sm"
                  variant="primary"
                  eventId="planning.plan.mesocycle.add"
                  eventProps={{ placement: 'empty' }}
                  onClick={() => addMesocycle(selectedMacro.id)}
                >
                  <Plus className="h-3.5 w-3.5" /> Crear mesociclo
                </Button>
              ) : null
            }
            bottomAction={
              selectedMacro && selectedMacro.mesocycles.length > 0 ? (
                <Button
                  size="sm"
                  variant="secondary"
                  className="w-full text-xs"
                  eventId="planning.plan.mesocycle.add"
                  eventProps={{ placement: 'list' }}
                  onClick={() => addMesocycle(selectedMacro.id)}
                >
                  <Plus className="mr-1.5 h-3.5 w-3.5" /> Añadir mesociclo
                </Button>
              ) : null
            }
            headerAction={
              selectedMacro ? (
                <PillButton onClick={() => addMesocycle(selectedMacro.id)} label="Meso" />
              ) : null
            }
          >
            {selectedMacro?.mesocycles.map((meso, mesoIdx) => {
              const mesoSelected = meso.id === selectedMesoId;
              return (
                <CycleRow
                  key={meso.id}
                  selected={mesoSelected}
                  onSelect={() => selectMeso(selectedMacro.id, meso.id)}
                  onRename={(name) => updateMesocycle(selectedMacro.id, meso.id, { name })}
                  barColor={mesoPaletteColor(selectedMacroIdx, mesoIdx)}
                  softBg={macroSoftColor(selectedMacroIdx)}
                  title={meso.name}
                  meta={formatWeeksRange(meso.start_date, meso.end_date)}
                  badge={MESO_TYPE_LABELS[meso.type]}
                  badgeColor={mesoPaletteColor(selectedMacroIdx, mesoIdx)}
                  onRemove={() =>
                    setPendingDelete({
                      kind: 'meso',
                      name: meso.name,
                      impact: mesoImpact(meso),
                      run: () => removeMesocycle(selectedMacro.id, meso.id),
                    })
                  }
                  inlinePanel={
                    mesoSelected ? (
                      <MacroInlinePanel
                        startDate={meso.start_date}
                        endDate={meso.end_date}
                        planningRange={`Macro: ${selectedMacro.start_date} → ${selectedMacro.end_date}`}
                        onChangeStart={(v) =>
                          updateMesocycle(selectedMacro.id, meso.id, {
                            start_date: v,
                          })
                        }
                        onChangeEnd={(v) =>
                          updateMesocycle(selectedMacro.id, meso.id, {
                            end_date: v,
                          })
                        }
                      />
                    ) : undefined
                  }
                />
              );
            })}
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
            emptyAction={
              selectedMacro && selectedMeso && selectedMeso.microcycles.length === 0 ? (
                <Button
                  size="sm"
                  variant="primary"
                  eventId="planning.plan.microcycle.add"
                  eventProps={{ placement: 'empty' }}
                  onClick={() => addMicrocycle(selectedMacro.id, selectedMeso.id)}
                >
                  <Plus className="h-3.5 w-3.5" /> Crear microciclo
                </Button>
              ) : null
            }
            bottomAction={
              selectedMacro && selectedMeso && selectedMeso.microcycles.length > 0 ? (
                <Button
                  size="sm"
                  variant="secondary"
                  className="w-full text-xs"
                  eventId="planning.plan.microcycle.add"
                  eventProps={{ placement: 'list' }}
                  onClick={() => addMicrocycle(selectedMacro.id, selectedMeso.id)}
                >
                  <Plus className="mr-1.5 h-3.5 w-3.5" /> Añadir microciclo
                </Button>
              ) : null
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
                    selectMicro(selectedMacro?.id ?? '', selectedMeso?.id ?? '', micro.id)
                  }
                  onRename={(name) =>
                    updateMicrocycle(selectedMacro?.id ?? '', selectedMeso?.id ?? '', micro.id, {
                      name,
                    })
                  }
                  barColor={microPaletteColor(selectedMacroIdx, selectedMesoIdx, microIdx)}
                  softBg={macroSoftColor(selectedMacroIdx)}
                  title={micro.name}
                  meta={`${MICRO_FOCUS_LABELS[micro.focus]} · ${formatDaysRange(micro.start_date, micro.end_date)}${sessionCount > 0 ? ` · ${sessionCount} ses.` : ''}`}
                  onRemove={() => {
                    if (!selectedMacro) return;
                    setPendingDelete({
                      kind: 'micro',
                      name: micro.name,
                      impact: microImpact(micro),
                      run: () => removeMicrocycle(selectedMacro.id, selectedMeso.id, micro.id),
                    });
                  }}
                  inlinePanel={
                    micro.id === selectedMicroId ? (
                      <MacroInlinePanel
                        startDate={micro.start_date}
                        endDate={micro.end_date}
                        planningRange={`Meso: ${selectedMeso.start_date} → ${selectedMeso.end_date}`}
                        onChangeStart={(value) =>
                          updateMicrocycle(selectedMacro?.id ?? '', selectedMeso.id, micro.id, {
                            start_date: value,
                          })
                        }
                        onChangeEnd={(value) =>
                          updateMicrocycle(selectedMacro?.id ?? '', selectedMeso.id, micro.id, {
                            end_date: value,
                          })
                        }
                      />
                    ) : undefined
                  }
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
                      if (!canRemove || !selectedMacro) return;
                      setPendingDelete({
                        kind: 'day',
                        name: `${idx + 1} · ${dayLabel}`,
                        impact: { sessions: day.sessions.length },
                        run: () =>
                          removeDay(
                            selectedMacro.id,
                            selectedMeso?.id ?? '',
                            selectedMicro.id,
                            day.id,
                          ),
                      });
                    }}
                    removable={canRemove}
                  />
                );
              })}
            </Column>
          )}
        </div>
      </div>

      {pendingDelete ? (
        <DeleteCycleModal
          open
          onOpenChange={(next) => {
            if (!next) setPendingDelete(null);
          }}
          kind={pendingDelete.kind}
          name={pendingDelete.name}
          impact={pendingDelete.impact}
          onConfirm={() => {
            pendingDelete.run();
            setPendingDelete(null);
          }}
        />
      ) : null}
    </div>
  );
}

// ─── Borrado con aviso ─────────────────────────────────────────────────────────

/** Un borrado pedido y todavía sin confirmar. `run` es la acción ya cerrada sobre sus ids. */
type PendingDelete = {
  kind: DeleteCycleKind;
  name: string;
  impact: DeleteCycleImpact;
  run: () => void;
};

function countSessions(micros: MicrocycleCreator[]) {
  return micros.reduce(
    (acc, micro) => acc + micro.days.reduce((sum, day) => sum + day.sessions.length, 0),
    0,
  );
}

// Cada nivel enseña SÓLO lo que se entiende como pérdida. Los días no se cuentan en el
// macro ni en el meso a propósito: son estructura automática del rango, y un «84 días»
// junto a «48 sesiones» tapa el dato que de verdad duele, que son las sesiones.
function macroImpact(macro: MacrocycleCreator): DeleteCycleImpact {
  const micros = macro.mesocycles.flatMap((meso) => meso.microcycles);
  return {
    mesocycles: macro.mesocycles.length,
    microcycles: micros.length,
    sessions: countSessions(micros),
  };
}

function mesoImpact(meso: MesocycleCreator): DeleteCycleImpact {
  return {
    microcycles: meso.microcycles.length,
    sessions: countSessions(meso.microcycles),
  };
}

function microImpact(micro: MicrocycleCreator): DeleteCycleImpact {
  return { days: micro.days.length, sessions: countSessions([micro]) };
}

// ─── Column ────────────────────────────────────────────────────────────────────

function Column({
  title,
  subtitle,
  count,
  children,
  empty,
  emptyAction,
  bottomAction,
  headerAction,
}: {
  title: string;
  subtitle?: string;
  count?: number;
  children?: React.ReactNode;
  empty: string | null;
  emptyAction?: React.ReactNode;
  bottomAction?: React.ReactNode;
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
            <span className="rounded-full bg-[color:var(--color-surface)] px-1.5 py-0.5 text-2xs font-semibold tabular-nums text-[color:var(--color-text-muted)]">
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
          <>
            {children}
            {bottomAction && <div className="mt-1.5">{bottomAction}</div>}
          </>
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
          style={{
            width: selected ? 6 : 4,
            height: 28,
            backgroundColor: barColor,
          }}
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
              // NEGRO, no el color del mesociclo. La chapa pintaba el texto con el MISMO
              // color del que sale su fondo —un ámbar claro sobre un ámbar clarito— y la
              // etiqueta no se leía: el color ya lo dice el fondo, la tinta sólo tiene
              // que dejar leer la palabra.
              color: 'var(--color-on-zone)',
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
          title={planningRange}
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
