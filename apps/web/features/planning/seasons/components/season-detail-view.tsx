'use client';
// figma-frame: /season/seasons?id

// season-detail-view.tsx — visual PURO del DETALLE de temporada en LECTURA (F1c).
//
// Fiel a Figma 15995:7970 (pestaña "Planificación" del board de coach), en LECTURA:
//   1. Banda de CONTEXTO (16778:10475): título de la temporada + badge de estado +
//      evento/fecha objetivo + chip de atleta + chip de modelo de periodización.
//   2. SummaryBand (16171:9156): 4 KPIs (duración/volumen/distancia/carga pico) desde
//      `summary` + "Distribución por deporte" (lista dot+label con %) desde
//      `sport_distribution`.
//   3. ESTRUCTURA macro → meso → micro (16763:10495) en LECTURA: master-detail de 3
//      columnas en lg, acordeón apilado en móvil. Cada macro tiñe su acento con su
//      `color`; cada meso muestra su `focus_label`; cada micro su target_tss /
//      sesiones / minutos. SIN edición / crear / reordenar / Gantt (eso es F2).
//   4. Gráfico de CARGA (16024:8108 + 16089:8303) en LECTURA: barras de carga semanal
//      + curvas CTL/ATL/TSB desde `load_series`.
//
// Recibe SeasonDetailViewProps y emite onBack; NO importa store ni api/ runtime (guard
// B8) — sólo tipos del contrato vía season-detail-view-props. Copy 100% useDict, color
// 100% tokens var(--*) (salvo el acento de macrociclo, que es DATO del contrato y se
// aplica por style inline — no es un literal en el código). Primitivas canónicas.

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { Button, Icon, Skeleton, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { useEffect, useMemo, useState } from 'react';
import type {
  CreateMacroArgs,
  CreateMesoArgs,
  CreateMicroArgs,
  Macrocycle,
  Mesocycle,
  Microcycle,
  PeriodizationModel,
  PlanningDetailResponse,
  PlanningLoadPoint,
  PlanningStatus,
  SeasonDetailViewProps,
  Sport,
} from './season-detail-view-props';

type SeasonsDict = (typeof PLANNING_DICTIONARIES)['es']['seasons'];

// ─── Tipo interno que agrupa los callbacks del editor (F2) ─────────────────────
// Permite pasar el objeto completo sin prop drilling individual por cada componente.
interface EditorCallbacks {
  editMode: boolean;
  editLoading: boolean;
  onToggleEdit?: () => void;
  onCreateMacro?: (args: CreateMacroArgs) => void;
  onDeleteMacro?: (macroId: string) => void;
  onEditMacro?: (macro: Macrocycle) => void;
  onCreateMeso?: (macroId: string, args: CreateMesoArgs) => void;
  onDeleteMeso?: (macroId: string, mesoId: string) => void;
  onEditMeso?: (macroId: string, meso: Mesocycle) => void;
  onCreateMicro?: (macroId: string, mesoId: string, args: CreateMicroArgs) => void;
  onDeleteMicro?: (macroId: string, mesoId: string, microId: string) => void;
  onEditMicro?: (macroId: string, mesoId: string, micro: Microcycle) => void;
}

function interpolate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_match, key) =>
    key in values ? String(values[key]) : `{${key}}`,
  );
}

// ─── Mapeos enum → copy (reutilizan las claves seasons del dict) ───────────────

function statusLabel(t: SeasonsDict, status: PlanningStatus): string {
  switch (status) {
    case 'activa':
      return t.status_activa;
    case 'borrador':
      return t.status_borrador;
    case 'completada':
      return t.status_completada;
    case 'archivada':
      return t.status_archivada;
  }
}

function modelLabel(t: SeasonsDict, model: PeriodizationModel): string {
  switch (model) {
    case '3:1':
      return t.model_3_1;
    case '4:1':
      return t.model_4_1;
    case 'atr':
      return t.model_atr;
    case 'lineal':
      return t.model_lineal;
    case 'ondulante':
      return t.model_ondulante;
  }
}

function sportLabel(t: SeasonsDict, sport: Sport): string {
  switch (sport) {
    case 'triathlon':
      return t.sport_triathlon;
    case 'running':
      return t.sport_running;
    case 'cycling':
      return t.sport_cycling;
    case 'swimming':
      return t.sport_swimming;
    case 'strength':
      return t.sport_strength;
    case 'trail':
      return t.sport_trail;
    case 'yoga':
      return t.sport_yoga;
    case 'climbing':
      return t.sport_climbing;
  }
}

/** Token de color de marca por deporte (existe `--color-sport-*` para los 8). */
function sportColorVar(sport: Sport): string {
  return `var(--color-sport-${sport})`;
}

const MONTHS_ES = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

function formatTargetDate(iso?: string): string | undefined {
  if (!iso) return undefined;
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!parts) return iso;
  const month = Number(parts[2]) - 1;
  if (month < 0 || month > 11) return iso;
  return `${Number(parts[3])} ${MONTHS_ES[month]}`;
}

// ─── Componente raíz ───────────────────────────────────────────────────────────

export function SeasonDetailView(props: SeasonDetailViewProps) {
  const {
    planning,
    loading,
    error,
    onBack,
    editMode = false,
    editLoading = false,
    onToggleEdit,
    onCreateMacro,
    onDeleteMacro,
    onEditMacro,
    onCreateMeso,
    onDeleteMeso,
    onEditMeso,
    onCreateMicro,
    onDeleteMicro,
    onEditMicro,
  } = props;
  const t = useDict(PLANNING_DICTIONARIES).seasons;
  const d = t.detail;

  const editorProps: EditorCallbacks = {
    editMode,
    editLoading,
    onToggleEdit,
    onCreateMacro,
    onDeleteMacro,
    onEditMacro,
    onCreateMeso,
    onDeleteMeso,
    onEditMeso,
    onCreateMicro,
    onDeleteMicro,
    onEditMicro,
  };

  return (
    <div className="tv-fade-up flex flex-col gap-4" data-page-id="PAGE-R013-SeasonDetail">
      <Button
        eventId="planning.season.row_menu.open"
        variant="ghost"
        size="sm"
        iconLeft={<Icon name="chevron-right" size={15} className="rotate-180" />}
        onClick={onBack}
        className="-ml-1 w-fit normal-case tracking-normal text-[color:var(--color-text-muted)]"
      >
        {d.back_to_list}
      </Button>

      {loading ? (
        <SeasonDetailSkeleton />
      ) : error ? (
        <DetailNotice message={d.load_error} tone="danger" />
      ) : !planning ? (
        <DetailNotice message={d.not_found} tone="muted" />
      ) : (
        <DetailBody t={t} d={d} planning={planning} editor={editorProps} />
      )}
    </div>
  );
}

function DetailBody({
  t,
  d,
  planning,
  editor,
}: {
  t: SeasonsDict;
  d: SeasonsDict['detail'];
  planning: PlanningDetailResponse;
  editor: EditorCallbacks;
}) {
  return (
    <div className="flex flex-col gap-4">
      <ContextBand t={t} d={d} planning={planning} editor={editor} />
      <SummaryBand t={t} d={d} planning={planning} />
      <GanttCard d={d} planning={planning} />
      <StructureCard t={t} d={d} macrocycles={planning.macrocycles} editor={editor} />
      <LoadCard d={d} series={planning.load_series} peakLoad={planning.summary?.peak_load} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 1 · Banda de contexto (Figma 16778:10475)
// ─────────────────────────────────────────────────────────────────────────────

function ContextBand({
  t,
  d,
  planning,
  editor,
}: {
  t: SeasonsDict;
  d: SeasonsDict['detail'];
  planning: PlanningDetailResponse;
  editor: EditorCallbacks;
}) {
  const targetDate = formatTargetDate(planning.target_date);

  return (
    <header className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <Text as="h1" family="display" size="2xl" weight="bold" tone="strong">
            {planning.name}
          </Text>
          {planning.status ? (
            <StatusBadge status={planning.status} label={statusLabel(t, planning.status)} />
          ) : null}
        </div>

        {planning.target_event ? (
          <div className="flex items-center gap-1.5">
            <Icon name="trophy" size={14} className="text-[color:var(--color-text-muted)]" />
            <Text as="span" size="xs" tone="muted">
              <span className="font-semibold">{d.target_event_label}:</span> {planning.target_event}
              {targetDate ? ` · ${targetDate}` : ''}
            </Text>
          </div>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {planning.athlete_name || planning.group_name ? (
          <ContextChip
            icon={planning.athlete_name ? 'profile' : 'users'}
            label={planning.athlete_name ?? planning.group_name ?? ''}
          />
        ) : null}
        {planning.periodization_model ? (
          <ContextChip
            label={`${d.model_prefix}: ${modelLabel(t, planning.periodization_model)}`}
          />
        ) : null}

        {/* F2: botón Editar / Cancelar (solo si el container pasa onToggleEdit) */}
        {editor.onToggleEdit ? (
          editor.editMode ? (
            <Button
              eventId="planning.season.editor.cancel"
              variant="ghost"
              size="sm"
              onClick={editor.onToggleEdit}
              disabled={editor.editLoading}
            >
              {d.cancel_edit}
            </Button>
          ) : (
            <Button
              eventId="planning.season.editor.enter"
              variant="secondary"
              size="sm"
              iconLeft={<Icon name="edit" size={14} />}
              onClick={editor.onToggleEdit}
            >
              {d.edit}
            </Button>
          )
        ) : null}
      </div>
    </header>
  );
}

function ContextChip({ icon, label }: { icon?: string; label: string }) {
  return (
    <span className="inline-flex h-9 items-center gap-2 rounded-[var(--radius-pill)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3">
      {icon ? (
        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]">
          <Icon name={icon} size={12} />
        </span>
      ) : null}
      <span className="truncate text-sm font-semibold text-[color:var(--color-text-strong)]">
        {label}
      </span>
    </span>
  );
}

function StatusBadge({ status, label }: { status: PlanningStatus; label: string }) {
  const base =
    'inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border px-2.5 py-1 text-2xs font-semibold leading-none whitespace-nowrap';

  if (status === 'activa') {
    return (
      <span
        role="status"
        className={cn(
          base,
          'border-[color:var(--color-primary)] bg-[color:var(--color-accent-soft)] text-[color:var(--color-text-strong)]',
        )}
      >
        <span className="size-1.5 rounded-full bg-[color:var(--color-primary)]" aria-hidden />
        {label}
      </span>
    );
  }
  if (status === 'completada') {
    return (
      <span
        role="status"
        className={cn(base, 'border-transparent bg-[color:var(--color-text-strong)] text-white')}
      >
        {label}
      </span>
    );
  }
  if (status === 'archivada') {
    return (
      <span
        role="status"
        className={cn(
          base,
          'border-[color:var(--color-border)] bg-transparent text-[color:var(--color-text-muted)]',
        )}
      >
        {label}
      </span>
    );
  }
  return (
    <span
      role="status"
      className={cn(
        base,
        'border-transparent bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]',
      )}
    >
      {label}
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 2 · SummaryBand (Figma 16171:9156)
// ─────────────────────────────────────────────────────────────────────────────

function SummaryBand({
  t,
  d,
  planning,
}: {
  t: SeasonsDict;
  d: SeasonsDict['detail'];
  planning: PlanningDetailResponse;
}) {
  const s = planning.summary;

  const subtitle =
    typeof s?.duration_weeks === 'number'
      ? interpolate(d.summary_subtitle, {
          weeks: s.duration_weeks,
          event: planning.target_event ?? '—',
          date: formatTargetDate(planning.target_date) ?? '—',
        })
      : (planning.target_event ?? '');

  const kpis: Array<{ label: string; value: string }> = [];
  if (typeof s?.duration_weeks === 'number')
    kpis.push({
      label: d.kpi_duration,
      value: `${s.duration_weeks} ${d.duration_unit}`,
    });
  if (typeof s?.volume_h === 'number')
    kpis.push({ label: d.kpi_volume, value: `${s.volume_h} ${d.volume_unit}` });
  if (typeof s?.distance_km === 'number')
    kpis.push({
      label: d.kpi_distance,
      value: `${s.distance_km.toLocaleString('es-ES')} ${d.distance_unit}`,
    });
  if (typeof s?.peak_load === 'number')
    kpis.push({ label: d.kpi_peak_load, value: String(s.peak_load) });

  return (
    <section className="flex flex-col gap-5 rounded-[var(--radius-lg)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-5 py-4 lg:flex-row lg:items-center lg:justify-between lg:gap-8">
      <div className="flex min-w-0 flex-col gap-0.5">
        <Text as="h2" family="display" size="sm" weight="bold" tone="strong">
          {d.summary_title}
        </Text>
        {subtitle ? (
          <Text as="p" size="xs" tone="muted" truncate>
            {subtitle}
          </Text>
        ) : null}
      </div>

      {kpis.length > 0 ? (
        <dl className="flex flex-wrap gap-x-8 gap-y-3">
          {kpis.map((kpi) => (
            <div key={kpi.label} className="flex flex-col gap-0.5">
              <dt className="text-2xs font-semibold uppercase tracking-[0.5px] text-[color:var(--color-text-muted)]">
                {kpi.label}
              </dt>
              <dd className="text-lg font-bold tabular-nums text-[color:var(--color-text-strong)]">
                {kpi.value}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}

      {planning.sport_distribution && planning.sport_distribution.length > 0 ? (
        <div className="flex flex-col gap-2">
          <Text
            as="span"
            size="xs"
            tone="muted"
            className="text-2xs font-semibold uppercase tracking-[0.5px]"
          >
            {d.sport_distribution_title}
          </Text>
          <SportDistribution t={t} entries={planning.sport_distribution} />
        </div>
      ) : null}
    </section>
  );
}

function SportDistribution({
  t,
  entries,
}: {
  t: SeasonsDict;
  entries: ReadonlyArray<{ sport: Sport; pct: number }>;
}) {
  return (
    <div className="flex flex-col gap-2">
      {/* Barra apilada por deporte (acento por token --color-sport-*). */}
      <div
        className="flex h-2 w-full min-w-[180px] overflow-hidden rounded-[var(--radius-pill)] bg-[color:var(--color-surface-muted)]"
        aria-hidden
      >
        {entries.map((e) => (
          <span
            key={e.sport}
            className="h-full first:rounded-l-[var(--radius-pill)] last:rounded-r-[var(--radius-pill)]"
            style={{
              width: `${e.pct}%`,
              backgroundColor: sportColorVar(e.sport),
            }}
          />
        ))}
      </div>
      {/* Leyenda dot + label + %. */}
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5">
        {entries.map((e) => (
          <li key={e.sport} className="flex items-center gap-1.5">
            <span
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: sportColorVar(e.sport) }}
              aria-hidden
            />
            <span className="text-xs text-[color:var(--color-text-muted)]">
              {sportLabel(t, e.sport)} {e.pct}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 3 · Estructura macro → meso → micro (F1c lectura + F2 editor)
// ─────────────────────────────────────────────────────────────────────────────

/** Calcula la fecha ISO del día siguiente a `endISO` (para auto-continuar ciclos). */
function dayAfter(isoDate: string): string {
  const d = new Date(isoDate);
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

/** Fecha ISO N semanas después de `startISO`. */
function addWeeks(isoDate: string, weeks: number): string {
  const d = new Date(isoDate);
  d.setDate(d.getDate() + weeks * 7 - 1);
  return d.toISOString().slice(0, 10);
}

function StructureCard({
  t,
  d,
  macrocycles,
  editor,
}: {
  t: SeasonsDict;
  d: SeasonsDict['detail'];
  macrocycles: ReadonlyArray<Macrocycle>;
  editor: EditorCallbacks;
}) {
  const [macroId, setMacroId] = useState(macrocycles[0]?.id ?? '');
  const selectedMacro = macrocycles.find((m) => m.id === macroId) ?? macrocycles[0];

  const mesos = selectedMacro?.mesocycles ?? [];
  const [mesoId, setMesoId] = useState(mesos[0]?.id ?? '');
  const selectedMeso = mesos.find((m) => m.id === mesoId) ?? mesos[0];

  // Al cambiar de macro, reselecciona el primer meso del nuevo macro.
  useEffect(() => {
    setMesoId(selectedMacro?.mesocycles[0]?.id ?? '');
  }, [selectedMacro?.id, selectedMacro?.mesocycles]);

  const micros = selectedMeso?.microcycles ?? [];
  const accent = selectedMacro?.color;

  // ── F2: auto-args para crear el siguiente ciclo ──────────────────────────
  const nextMacroStart = (() => {
    const last = macrocycles[macrocycles.length - 1];
    return last?.end_date ? dayAfter(last.end_date) : new Date().toISOString().slice(0, 10);
  })();

  const nextMesoStart = (() => {
    const last = mesos[mesos.length - 1];
    return last?.end_date ? dayAfter(last.end_date) : nextMacroStart;
  })();

  const nextMicroStart = (() => {
    const last = micros[micros.length - 1];
    return last?.end_date ? dayAfter(last.end_date) : nextMesoStart;
  })();

  return (
    <section className="flex flex-col gap-4 rounded-[var(--radius-lg)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-5 py-4">
      <Text as="h2" family="display" size="sm" weight="bold" tone="strong">
        {d.structure_title}
      </Text>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
        {/* Columna MACROCICLOS */}
        <StructureColumn title={d.col_macrocycles} count={macrocycles.length}>
          {macrocycles.map((macro) => (
            <MacroRow
              key={macro.id}
              t={t}
              d={d}
              macro={macro}
              selected={macro.id === selectedMacro?.id}
              onSelect={() => setMacroId(macro.id)}
              editMode={editor.editMode}
              editLoading={editor.editLoading}
              onDelete={editor.onDeleteMacro ? () => editor.onDeleteMacro!(macro.id) : undefined}
              onEdit={editor.onEditMacro ? () => editor.onEditMacro!(macro) : undefined}
            />
          ))}
          {/* F2: botón añadir macrociclo */}
          {editor.editMode && editor.onCreateMacro ? (
            <AddCycleButton
              label={d.add_macrocycle}
              disabled={editor.editLoading}
              onClick={() =>
                editor.onCreateMacro!({
                  name: `Macrociclo ${macrocycles.length + 1}`,
                  start_date: nextMacroStart,
                  end_date: addWeeks(nextMacroStart, 12),
                })
              }
            />
          ) : null}
        </StructureColumn>

        {/* Columna MESOCICLOS (del macro seleccionado) */}
        <StructureColumn title={d.col_mesocycles} count={mesos.length}>
          {mesos.length === 0 ? (
            !editor.editMode ? (
              <ColumnEmpty message={d.no_mesocycles} />
            ) : null
          ) : (
            mesos.map((meso) => (
              <MesoRow
                key={meso.id}
                d={d}
                meso={meso}
                accent={accent}
                selected={meso.id === selectedMeso?.id}
                onSelect={() => setMesoId(meso.id)}
                editMode={editor.editMode}
                editLoading={editor.editLoading}
                onDelete={
                  editor.onDeleteMeso && selectedMacro
                    ? () => editor.onDeleteMeso!(selectedMacro.id, meso.id)
                    : undefined
                }
                onEdit={
                  editor.onEditMeso && selectedMacro
                    ? () => editor.onEditMeso!(selectedMacro.id, meso)
                    : undefined
                }
              />
            ))
          )}
          {/* F2: botón añadir mesociclo */}
          {editor.editMode && editor.onCreateMeso && selectedMacro ? (
            <AddCycleButton
              label={d.add_mesocycle}
              disabled={editor.editLoading}
              onClick={() =>
                editor.onCreateMeso!(selectedMacro.id, {
                  name: `Mesociclo ${mesos.length + 1}`,
                  start_date: nextMesoStart,
                  end_date: addWeeks(nextMesoStart, 4),
                })
              }
            />
          ) : null}
        </StructureColumn>

        {/* Columna MICROCICLOS (del meso seleccionado) */}
        <StructureColumn title={d.col_microcycles} count={micros.length}>
          {micros.length === 0 ? (
            !editor.editMode ? (
              <ColumnEmpty message={mesos.length === 0 ? d.select_macro_hint : d.no_microcycles} />
            ) : null
          ) : (
            micros.map((micro) => (
              <MicroRow
                key={micro.id}
                d={d}
                micro={micro}
                accent={accent}
                editMode={editor.editMode}
                editLoading={editor.editLoading}
                onDelete={
                  editor.onDeleteMicro && selectedMacro && selectedMeso
                    ? () => editor.onDeleteMicro!(selectedMacro.id, selectedMeso.id, micro.id)
                    : undefined
                }
                onEdit={
                  editor.onEditMicro && selectedMacro && selectedMeso
                    ? () => editor.onEditMicro!(selectedMacro.id, selectedMeso.id, micro)
                    : undefined
                }
              />
            ))
          )}
          {/* F2: botón añadir microciclo */}
          {editor.editMode && editor.onCreateMicro && selectedMacro && selectedMeso ? (
            <AddCycleButton
              label={d.add_microcycle}
              disabled={editor.editLoading}
              onClick={() =>
                editor.onCreateMicro!(selectedMacro.id, selectedMeso.id, {
                  name: `Microciclo ${micros.length + 1}`,
                  start_date: nextMicroStart,
                  end_date: addWeeks(nextMicroStart, 1),
                })
              }
            />
          ) : null}
        </StructureColumn>
      </div>
    </section>
  );
}

function StructureColumn({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <div className="flex items-baseline justify-between px-1">
        <span className="text-2xs font-semibold uppercase tracking-[0.5px] text-[color:var(--color-text-muted)]">
          {title}
        </span>
        <span className="text-2xs tabular-nums text-[color:var(--color-text-faint)]">{count}</span>
      </div>
      <div className="flex flex-col gap-1.5">{children}</div>
    </div>
  );
}

function ColumnEmpty({ message }: { message: string }) {
  return (
    <div className="rounded-[var(--radius-md)] border border-dashed border-[color:var(--color-border-soft)] px-3 py-4">
      <Text as="p" size="xs" tone="faint">
        {message}
      </Text>
    </div>
  );
}

/** Caja de fila seleccionable (master-detail), borde acentuado si está activa. */
function rowClass(selected: boolean): string {
  return cn(
    'group/row flex w-full flex-col gap-1 rounded-[var(--radius-md)] border px-3 py-2.5 text-left outline-none transition-colors',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
    selected
      ? 'border-[color:var(--color-text-strong)] bg-[color:var(--color-surface-muted)]'
      : 'border-[color:var(--color-border-soft)] hover:bg-[color:var(--color-surface-muted)]',
  );
}

// ─── F2: Botón "añadir ciclo" al pie de una columna ──────────────────────────
function AddCycleButton({
  label,
  disabled,
  onClick,
}: {
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="flex w-full items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-dashed border-[color:var(--color-border)] py-2 text-xs font-medium text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)] disabled:pointer-events-none disabled:opacity-50"
    >
      {label}
    </button>
  );
}

// ─── F3: Botón de editar ciclo (inline, dentro de la fila) ───────────────────
function EditRowButton({
  d,
  disabled,
  onEdit,
}: {
  d: SeasonsDict['detail'];
  disabled: boolean;
  onEdit: () => void;
}) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onEdit();
      }}
      disabled={disabled}
      aria-label={d.edit}
      className="shrink-0 rounded p-0.5 text-[color:var(--color-text-faint)] opacity-0 transition-opacity hover:text-[color:var(--color-primary)] group-hover/row:opacity-100 disabled:opacity-50"
    >
      <Icon name="edit" size={13} aria-hidden />
    </button>
  );
}

// ─── F2: Botón de borrar ciclo (inline, dentro de la fila) ────────────────────
function DeleteRowButton({
  d,
  disabled,
  onDelete,
}: {
  d: SeasonsDict['detail'];
  disabled: boolean;
  onDelete: () => void;
}) {
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <span className="flex shrink-0 items-center gap-1">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
            setConfirming(false);
          }}
          disabled={disabled}
          className="text-2xs font-semibold text-[color:var(--color-danger)] hover:underline disabled:opacity-50"
        >
          {d.delete_confirm_yes}
        </button>
        <span className="text-2xs text-[color:var(--color-text-faint)]">·</span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setConfirming(false);
          }}
          className="text-2xs text-[color:var(--color-text-muted)] hover:underline"
        >
          {d.delete_confirm_no}
        </button>
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        setConfirming(true);
      }}
      disabled={disabled}
      aria-label={d.delete}
      className="shrink-0 rounded p-0.5 text-[color:var(--color-text-faint)] opacity-0 transition-opacity hover:text-[color:var(--color-danger)] group-hover/row:opacity-100 disabled:opacity-50"
    >
      <Icon name="trash" size={13} aria-hidden />
    </button>
  );
}

function MacroRow({
  t,
  d,
  macro,
  selected,
  onSelect,
  editMode = false,
  editLoading = false,
  onDelete,
  onEdit,
}: {
  t: SeasonsDict;
  d: SeasonsDict['detail'];
  macro: Macrocycle;
  selected: boolean;
  onSelect: () => void;
  editMode?: boolean;
  editLoading?: boolean;
  onDelete?: () => void;
  onEdit?: () => void;
}) {
  const weeks = weekRange(macro.start_date, macro.end_date);
  return (
    <button type="button" onClick={onSelect} aria-pressed={selected} className={rowClass(selected)}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          {/* Acento de color = DATO del contrato (macro.color); inline style, no literal. */}
          <span
            className="h-3.5 w-1 shrink-0 rounded-[var(--radius-pill)] bg-[color:var(--color-border)]"
            style={macro.color ? { backgroundColor: macro.color } : undefined}
            aria-hidden
          />
          <span className="truncate text-sm font-semibold text-[color:var(--color-text-strong)]">
            {macro.name}
          </span>
        </div>
        {editMode ? (
          <div className="flex shrink-0 items-center gap-0.5">
            {onEdit ? <EditRowButton d={d} disabled={editLoading} onEdit={onEdit} /> : null}
            {onDelete ? <DeleteRowButton d={d} disabled={editLoading} onDelete={onDelete} /> : null}
          </div>
        ) : null}
      </div>
      {weeks ? (
        <span className="pl-3 text-2xs text-[color:var(--color-text-muted)]">
          {interpolate(d.week_range, weeks)}
        </span>
      ) : null}
      {macro.target_event ? (
        <span className="pl-3 text-2xs text-[color:var(--color-text-faint)] truncate">
          {macro.target_event}
        </span>
      ) : null}
      <span className="sr-only">{t.col_model}</span>
    </button>
  );
}

function MesoRow({
  d,
  meso,
  accent,
  selected,
  onSelect,
  editMode = false,
  editLoading = false,
  onDelete,
  onEdit,
}: {
  d: SeasonsDict['detail'];
  meso: Mesocycle;
  accent?: string;
  selected: boolean;
  onSelect: () => void;
  editMode?: boolean;
  editLoading?: boolean;
  onDelete?: () => void;
  onEdit?: () => void;
}) {
  const weeks = weekRange(meso.start_date, meso.end_date);
  return (
    <button type="button" onClick={onSelect} aria-pressed={selected} className={rowClass(selected)}>
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-sm font-semibold text-[color:var(--color-text-strong)]">
          {meso.name}
        </span>
        <div className="flex shrink-0 items-center gap-1.5">
          {meso.focus_label && !editMode ? (
            <span
              className="rounded-[var(--radius-pill)] bg-[color:var(--color-surface-muted)] px-2 py-0.5 text-2xs font-medium text-[color:var(--color-text-muted)]"
              style={accent ? { color: accent } : undefined}
            >
              {meso.focus_label}
            </span>
          ) : null}
          {editMode ? (
            <div className="flex items-center gap-0.5">
              {onEdit ? <EditRowButton d={d} disabled={editLoading} onEdit={onEdit} /> : null}
              {onDelete ? (
                <DeleteRowButton d={d} disabled={editLoading} onDelete={onDelete} />
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
      {weeks ? (
        <span className="text-2xs text-[color:var(--color-text-muted)]">
          {interpolate(d.week_range, weeks)}
        </span>
      ) : null}
    </button>
  );
}

function MicroRow({
  d,
  micro,
  accent,
  editMode = false,
  editLoading = false,
  onDelete,
  onEdit,
}: {
  d: SeasonsDict['detail'];
  micro: Microcycle;
  accent?: string;
  editMode?: boolean;
  editLoading?: boolean;
  onDelete?: () => void;
  onEdit?: () => void;
}) {
  const meta: string[] = [];
  if (typeof micro.target_tss === 'number')
    meta.push(interpolate(d.micro_tss, { tss: micro.target_tss }));
  if (typeof micro.sessions_count === 'number')
    meta.push(interpolate(d.micro_sessions, { count: micro.sessions_count }));
  if (typeof micro.total_minutes === 'number')
    meta.push(interpolate(d.micro_minutes, { minutes: micro.total_minutes }));

  return (
    <div className="group/row flex flex-col gap-1 rounded-[var(--radius-md)] border border-[color:var(--color-border-soft)] px-3 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="size-1.5 shrink-0 rounded-full bg-[color:var(--color-border)]"
            style={accent ? { backgroundColor: accent } : undefined}
            aria-hidden
          />
          <span className="truncate text-sm font-medium text-[color:var(--color-text-strong)]">
            {micro.name}
          </span>
        </div>
        {editMode ? (
          <div className="flex items-center gap-0.5">
            {onEdit ? <EditRowButton d={d} disabled={editLoading} onEdit={onEdit} /> : null}
            {onDelete ? <DeleteRowButton d={d} disabled={editLoading} onDelete={onDelete} /> : null}
          </div>
        ) : null}
      </div>
      {meta.length > 0 ? (
        <span className="pl-3.5 text-2xs tabular-nums text-[color:var(--color-text-muted)]">
          {meta.join(' · ')}
        </span>
      ) : null}
    </div>
  );
}

/** Deriva "Sem N–M" a partir de fechas ISO contra el inicio de la temporada. */
function weekRange(startISO: string, endISO: string): { start: number; end: number } | null {
  const start = Date.parse(startISO);
  const end = Date.parse(endISO);
  if (Number.isNaN(start) || Number.isNaN(end)) return null;
  const MS_WEEK = 7 * 24 * 60 * 60 * 1000;
  const spanWeeks = Math.max(1, Math.round((end - start) / MS_WEEK) + 1);
  return { start: 1, end: spanWeeks };
}

// ─────────────────────────────────────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
// 3b · Gantt de bloques (F2b) — vista horizontal 52 semanas (Figma 16059:8602)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Calcula cuántos días hay entre dos fechas ISO (positivo o negativo).
 * Opera sobre cadenas YYYY-MM-DD sin construir objetos Date completos, lo que
 * evita desfases de timezone (los Date de JS asumen UTC medianoche).
 */
function isoToDays(iso: string): number {
  const parts = iso.split('-').map(Number);
  const y = parts[0] ?? 2000;
  const mo0 = parts[1] ?? 1;
  const dy = parts[2] ?? 1;
  // Días julianos simplificados — suficiente para calcular diferencias en rango ±50 años.
  const a = Math.floor((14 - mo0) / 12);
  const yr = y + 4800 - a;
  const mo = mo0 + 12 * a - 3;
  return (
    dy +
    Math.floor((153 * mo + 2) / 5) +
    365 * yr +
    Math.floor(yr / 4) -
    Math.floor(yr / 100) +
    Math.floor(yr / 400) -
    32045
  );
}

function diffDays(startIso: string, endIso: string): number {
  return isoToDays(endIso) - isoToDays(startIso);
}

interface GanttBlock {
  id: string;
  name: string;
  startDay: number;
  durationDays: number;
  color?: string;
}

function GanttCard({
  d,
  planning,
}: {
  d: SeasonsDict['detail'];
  planning: PlanningDetailResponse;
}) {
  const totalDays = diffDays(planning.start_date, planning.end_date) + 1;
  if (totalDays <= 0 || !planning.macrocycles?.length) {
    return null;
  }

  const totalWeeks = Math.ceil(totalDays / 7);
  const originDay = isoToDays(planning.start_date);

  const macroBlocks: GanttBlock[] = planning.macrocycles.map((macro) => ({
    id: macro.id,
    name: macro.name,
    startDay: isoToDays(macro.start_date) - originDay,
    durationDays: diffDays(macro.start_date, macro.end_date) + 1,
    color: macro.color,
  }));

  const mesoBlocks: GanttBlock[] = planning.macrocycles.flatMap((macro) =>
    macro.mesocycles.map((meso) => ({
      id: meso.id,
      name: meso.name,
      startDay: isoToDays(meso.start_date) - originDay,
      durationDays: diffDays(meso.start_date, meso.end_date) + 1,
      color: macro.color,
    })),
  );

  const microBlocks: GanttBlock[] = planning.macrocycles.flatMap((macro) =>
    macro.mesocycles.flatMap((meso) =>
      meso.microcycles.map((micro) => ({
        id: micro.id,
        name: micro.name,
        startDay: isoToDays(micro.start_date) - originDay,
        durationDays: diffDays(micro.start_date, micro.end_date) + 1,
        color: macro.color,
      })),
    ),
  );

  // Columna de labels (fija, ancho fijo) + filas desplazables
  const LABEL_W = 44; // px de la columna de etiqueta de fila
  const COL_W = 28; // px por semana en el Gantt

  const gridW = totalWeeks * COL_W;

  const weekLabels = Array.from({ length: totalWeeks }, (_, i) => i + 1);

  return (
    <section
      className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-5 py-4"
      data-component-id="CMP-R013-GanttCard"
    >
      <Text as="h2" family="display" size="sm" weight="bold" tone="strong">
        {d.gantt_title}
      </Text>

      {macroBlocks.length === 0 ? (
        <DetailNotice message={d.gantt_empty} tone="muted" />
      ) : (
        <div className="flex flex-col">
          {/* Cabecera de semanas (scroll horizontal junto con las filas) */}
          <div className="flex min-w-0">
            {/* Espacio de columna label */}
            <div style={{ width: LABEL_W, flexShrink: 0 }} aria-hidden />
            {/* Scroll area de cabecera */}
            <div className="overflow-x-auto" id="gantt-scroll-header">
              <div style={{ width: gridW }} className="flex">
                {weekLabels.map((wk) => (
                  <div
                    key={wk}
                    style={{ width: COL_W, flexShrink: 0 }}
                    className="text-center text-[10px] tabular-nums text-[color:var(--color-text-faint)]"
                  >
                    {wk % 4 === 1 || wk === 1 ? interpolate(d.gantt_week, { n: wk }) : ''}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Filas: macro / meso / micro */}
          <GanttScrollBody
            labelW={LABEL_W}
            colW={COL_W}
            gridW={gridW}
            totalWeeks={totalWeeks}
            rows={[
              { label: d.gantt_row_macro, blocks: macroBlocks, height: 22 },
              { label: d.gantt_row_meso, blocks: mesoBlocks, height: 18 },
              { label: d.gantt_row_micro, blocks: microBlocks, height: 14 },
            ]}
          />
        </div>
      )}
    </section>
  );
}

interface GanttRowDef {
  label: string;
  blocks: GanttBlock[];
  height: number;
}

function GanttScrollBody({
  labelW,
  colW,
  gridW,
  totalWeeks,
  rows,
}: {
  labelW: number;
  colW: number;
  gridW: number;
  totalWeeks: number;
  rows: GanttRowDef[];
}) {
  return (
    <div className="flex min-w-0 overflow-x-auto">
      {/* Columna de etiquetas de fila (fija, NO hace scroll) */}
      <div style={{ width: labelW, flexShrink: 0 }} className="flex flex-col">
        {rows.map((row) => (
          <div
            key={row.label}
            style={{ height: row.height + 6 }}
            className="flex items-center text-[10px] font-semibold text-[color:var(--color-text-muted)]"
          >
            {row.label}
          </div>
        ))}
      </div>

      {/* Área desplazable con las barras */}
      <div className="flex-1 overflow-x-auto">
        <div style={{ width: gridW }} className="relative flex flex-col">
          {/* Líneas verticales de semana (grid) */}
          <div className="pointer-events-none absolute inset-0 flex" aria-hidden>
            {Array.from({ length: totalWeeks }, (_, i) => (
              <div
                key={i}
                style={{ width: colW, flexShrink: 0 }}
                className={cn(
                  'h-full border-r',
                  i % 4 === 3
                    ? 'border-[color:var(--color-border)]'
                    : 'border-[color:var(--color-border-soft)]',
                )}
              />
            ))}
          </div>

          {/* Filas de barras */}
          {rows.map((row) => (
            <div key={row.label} style={{ height: row.height + 6 }} className="relative">
              {row.blocks.map((block) => {
                const leftPct = (block.startDay / (totalWeeks * 7)) * 100;
                const widthPct = (block.durationDays / (totalWeeks * 7)) * 100;
                // Clampear para no salir del rango visible
                const clampedLeft = Math.max(0, Math.min(leftPct, 100));
                const clampedWidth = Math.min(widthPct, 100 - clampedLeft);

                return (
                  <div
                    key={block.id}
                    title={block.name}
                    className="absolute top-1 overflow-hidden rounded-[var(--radius-sm)] px-1"
                    style={{
                      left: `${clampedLeft}%`,
                      width: `${clampedWidth}%`,
                      height: row.height,
                      backgroundColor: block.color
                        ? `${block.color}33`
                        : 'var(--color-primary-soft)',
                      borderLeft: `2px solid ${block.color ?? 'var(--color-primary)'}`,
                    }}
                  >
                    <span
                      className="block truncate text-[9px] font-medium leading-none"
                      style={{
                        color: block.color ?? 'var(--color-primary)',
                        paddingTop: row.height > 16 ? 3 : 1,
                      }}
                    >
                      {block.name}
                    </span>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// 4 · Gráfico de carga (lectura) (Figma 16024:8108 + 16089:8303)
// ─────────────────────────────────────────────────────────────────────────────

function LoadCard({
  d,
  series,
  peakLoad,
}: {
  d: SeasonsDict['detail'];
  series?: ReadonlyArray<PlanningLoadPoint>;
  peakLoad?: number;
}) {
  return (
    <section className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-5 py-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Text as="h2" family="display" size="sm" weight="bold" tone="strong">
          {d.load_title}
        </Text>
        <div className="flex flex-wrap items-center gap-3.5">
          <LegendItem colorVar="var(--color-primary)" label={d.load_legend_ctl} />
          <LegendItem colorVar="var(--color-warn)" label={d.load_legend_atl} />
          <LegendItem colorVar="var(--color-info)" label={d.load_legend_tsb} />
        </div>
      </div>

      {series && series.length > 0 ? (
        <LoadChart series={series} peakLoad={peakLoad} />
      ) : (
        <DetailNotice message={d.load_empty} tone="muted" />
      )}
    </section>
  );
}

function LegendItem({ colorVar, label }: { colorVar: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span
        className="h-[3px] w-3 rounded-[var(--radius-pill)]"
        style={{ backgroundColor: colorVar }}
        aria-hidden
      />
      <span className="text-xs text-[color:var(--color-text-muted)]">{label}</span>
    </span>
  );
}

/**
 * Gráfico combinado barras (carga semanal) + curvas CTL/ATL/TSB. SVG con viewBox
 * normalizado (100×40) + preserveAspectRatio="none" para escalar responsive. Colores
 * por token (--color-primary / --color-warning / --color-info). Lectura pura.
 */
function LoadChart({
  series,
  peakLoad,
}: {
  series: ReadonlyArray<PlanningLoadPoint>;
  peakLoad?: number;
}) {
  const W = 100;
  const H = 40;
  const n = series.length;

  const { maxLoad, maxCtl, minTsb, maxTsb } = useMemo(() => {
    let maxLoad = peakLoad ?? 0;
    let maxCtl = 0;
    let minTsb = 0;
    let maxTsb = 0;
    for (const p of series) {
      maxLoad = Math.max(maxLoad, p.load);
      maxCtl = Math.max(maxCtl, p.ctl ?? 0, p.atl ?? 0);
      if (typeof p.tsb === 'number') {
        minTsb = Math.min(minTsb, p.tsb);
        maxTsb = Math.max(maxTsb, p.tsb);
      }
    }
    return {
      maxLoad: maxLoad || 1,
      maxCtl: maxCtl || 1,
      minTsb,
      maxTsb: maxTsb || 1,
    };
  }, [series, peakLoad]);

  const xAt = (i: number) => (n <= 1 ? W / 2 : (i / (n - 1)) * W);
  const barW = n > 0 ? Math.max(0.6, (W / n) * 0.55) : 1;

  const lineFor = (key: 'ctl' | 'atl') =>
    series
      .map((p, i) => {
        const v = p[key];
        if (typeof v !== 'number') return null;
        const y = H - (v / maxCtl) * H;
        return `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(2)},${y.toFixed(2)}`;
      })
      .filter(Boolean)
      .join(' ');

  const tsbRange = maxTsb - minTsb || 1;
  const tsbLine = series
    .map((p, i) => {
      if (typeof p.tsb !== 'number') return null;
      const y = H - ((p.tsb - minTsb) / tsbRange) * H;
      return `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(2)},${y.toFixed(2)}`;
    })
    .filter(Boolean)
    .join(' ');

  const monthTicks = series.map((p, i) => ({ label: p.label, i })).filter((t) => Boolean(t.label));

  return (
    <div className="flex flex-col gap-1.5">
      <div className="h-44 w-full">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="h-full w-full overflow-visible"
          role="img"
        >
          {/* Gridlines horizontales */}
          {[0.25, 0.5, 0.75].map((g) => (
            <line
              key={g}
              x1={0}
              x2={W}
              y1={H * g}
              y2={H * g}
              stroke="var(--color-border-soft)"
              strokeWidth={0.2}
            />
          ))}

          {/* Barras de carga semanal */}
          {series.map((p, i) => {
            const h = (p.load / maxLoad) * H;
            return (
              <rect
                key={p.week}
                x={xAt(i) - barW / 2}
                y={H - h}
                width={barW}
                height={h}
                rx={0.4}
                fill="var(--color-accent-soft)"
              />
            );
          })}

          {/* Curvas CTL / ATL / TSB */}
          <path
            d={lineFor('ctl')}
            fill="none"
            stroke="var(--color-primary)"
            strokeWidth={0.7}
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={lineFor('atl')}
            fill="none"
            stroke="var(--color-warn)"
            strokeWidth={0.7}
            vectorEffect="non-scaling-stroke"
          />
          {tsbLine ? (
            <path
              d={tsbLine}
              fill="none"
              stroke="var(--color-info)"
              strokeWidth={0.7}
              strokeDasharray="1.5 1"
              vectorEffect="non-scaling-stroke"
            />
          ) : null}
        </svg>
      </div>

      {/* Eje X: etiquetas de mes */}
      {monthTicks.length > 0 ? (
        <div className="flex justify-between px-0.5">
          {monthTicks.map((t) => (
            <span key={t.i} className="text-2xs text-[color:var(--color-text-faint)]">
              {t.label}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Estados auxiliares
// ─────────────────────────────────────────────────────────────────────────────

function DetailNotice({ message, tone }: { message: string; tone: 'danger' | 'muted' }) {
  return (
    <div className="rounded-[var(--radius-lg)] border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-6 py-12 text-center">
      <Text as="p" size="sm" tone={tone === 'danger' ? 'danger' : 'muted'}>
        {message}
      </Text>
    </div>
  );
}

function SeasonDetailSkeleton() {
  return (
    <div role="status" aria-busy="true" className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-9 w-40 rounded-[var(--radius-pill)]" />
      </div>
      <Skeleton className="h-24 w-full rounded-[var(--radius-lg)]" />
      <Skeleton className="h-64 w-full rounded-[var(--radius-lg)]" />
      <Skeleton className="h-56 w-full rounded-[var(--radius-lg)]" />
    </div>
  );
}
