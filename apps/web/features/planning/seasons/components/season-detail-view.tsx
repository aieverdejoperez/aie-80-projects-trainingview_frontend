'use client';
// figma-frame: /season/seasons?id — board de coach (Figma 17643-16863)

// season-detail-view.tsx — visual PURO del BOARD de temporada (coach).
//
// Secciones (fiel a Figma 17643-16863):
//   1. ContextBar   — nombre + KPIs inline (duración/volumen/distancia/carga) + atleta
//   2. TimelineCard — Gantt colapsable: bloques macro coloreados + meso/micro rows +
//                     número de semana + mes + marcador HOY
//   3. LoadCard     — selector de métrica + barras apiladas por zona (Z1-Z5) +
//                     curvas CTL/ATL/TSB superpuestas
//   4. EditorCard   — editor jerárquico colapsable (macro→meso→micro) con F2 edit
//   5. MicrocyclesCard — calendario semanal (LUN-DOM) del microciclo seleccionado
//   6. ZoneDistributionCard — tabla de tiempo por zona por microciclo del meso activo
//
// Reglas: view puro (guard B8) — sólo tipos del contrato vía view-props, copy 100%
// useDict, color 100% var(--*) o dato inline (mac.color), primitivas canónicas.

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { Button, Icon, Skeleton, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PlanificationVisibilityControl } from './planification-visibility-control';
import type {
  CreateMacroArgs,
  CreateMesoArgs,
  CreateMicroArgs,
  Day,
  Macrocycle,
  Mesocycle,
  Microcycle,
  PeriodizationModel,
  PlanificationVisibilityResponse,
  PlanningDetailResponse,
  PlanningLoadPoint,
  PlanningStatus,
  SeasonDetailViewProps,
  Session,
  Sport,
} from './season-detail-view-props';

type SeasonsDict = (typeof PLANNING_DICTIONARIES)['es']['seasons'];
type DetailDict = SeasonsDict['detail'];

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
const MONTHS_ES_SHORT = [
  'ENE',
  'FEB',
  'MAR',
  'ABR',
  'MAY',
  'JUN',
  'JUL',
  'AGO',
  'SEP',
  'OCT',
  'NOV',
  'DIC',
];

function formatDateShort(iso: string): string {
  const parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!parts) return iso;
  const m = Number(parts[2]) - 1;
  return `${Number(parts[3])} ${MONTHS_ES[m] ?? ''}`;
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

// ─── Raíz ─────────────────────────────────────────────────────────────────────

export function SeasonDetailView(props: SeasonDetailViewProps) {
  const {
    planning,
    loading,
    error,
    visibility,
    visibilityLoading,
    visibilityError,
    visibilityChanging,
    onToggleVisibility,
    planificationVisibility,
    planificationVisibilityLoading = false,
    planificationVisibilityError = false,
    planificationVisibilityChanging = false,
    onSetPlanificationVisibility,
    planVersions = [],
    planVersionsLoading = false,
    planVersionsChanging = false,
    planVersionsError = false,
    onSelectPlan,
    onCreatePlan,
    onBack,
    currentWeek,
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

  const editorCallbacks: EditorCallbacks = {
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
    <div
      className="tv-fade-up -mx-4 -my-5 flex min-h-screen flex-col gap-4 bg-[color:var(--color-bg)] px-4 py-5 lg:-mx-6 lg:px-6"
      data-page-id="PAGE-R013-SeasonDetail"
    >
      {loading ? (
        <SeasonDetailSkeleton />
      ) : error ? (
        <DetailNotice message={d.load_error} tone="danger" />
      ) : !planning ? (
        <DetailNotice message={d.not_found} tone="muted" />
      ) : (
        <DetailBody
          t={t}
          d={d}
          planning={planning}
          currentWeek={currentWeek}
          editor={editorCallbacks}
          visibility={visibility}
          visibilityLoading={visibilityLoading}
          visibilityError={visibilityError}
          visibilityChanging={visibilityChanging}
          onToggleVisibility={onToggleVisibility}
          planificationVisibility={planificationVisibility}
          planificationVisibilityLoading={planificationVisibilityLoading}
          planificationVisibilityError={planificationVisibilityError}
          planificationVisibilityChanging={planificationVisibilityChanging}
          onSetPlanificationVisibility={onSetPlanificationVisibility}
          planVersions={planVersions}
          planVersionsLoading={planVersionsLoading}
          planVersionsChanging={planVersionsChanging}
          planVersionsError={planVersionsError}
          onSelectPlan={onSelectPlan}
          onCreatePlan={onCreatePlan}
        />
      )}
    </div>
  );
}

// ─── DetailBody: organiza las 6 secciones ──────────────────────────────────────

function DetailBody({
  t,
  d,
  planning,
  currentWeek,
  editor,
  visibility,
  visibilityLoading,
  visibilityError,
  visibilityChanging,
  onToggleVisibility,
  planificationVisibility,
  planificationVisibilityLoading,
  planificationVisibilityError,
  planificationVisibilityChanging,
  onSetPlanificationVisibility,
  planVersions,
  planVersionsLoading,
  planVersionsChanging,
  planVersionsError,
  onSelectPlan,
  onCreatePlan,
}: {
  t: SeasonsDict;
  d: DetailDict;
  planning: PlanningDetailResponse;
  currentWeek?: number;
  editor: EditorCallbacks;
  visibility?: { isPublic: boolean };
  visibilityLoading: boolean;
  visibilityError: boolean;
  visibilityChanging: boolean;
  onToggleVisibility?: () => void;
  planificationVisibility?: PlanificationVisibilityResponse;
  planificationVisibilityLoading: boolean;
  planificationVisibilityError: boolean;
  planificationVisibilityChanging: boolean;
  onSetPlanificationVisibility?: (isPublic: boolean | null) => void;
  planVersions: ReadonlyArray<import('../api/contracts/plan-versions.contract').PlanVersionSummary>;
  planVersionsLoading: boolean;
  planVersionsChanging: boolean;
  planVersionsError: boolean;
  onSelectPlan?: (planificationId: string) => void;
  onCreatePlan?: () => void;
}) {
  const [macroId, setMacroId] = useState(planning.macrocycles[0]?.id ?? '');
  const selectedMacro =
    planning.macrocycles.find((m) => m.id === macroId) ?? planning.macrocycles[0];

  const mesos = selectedMacro?.mesocycles ?? [];
  const [mesoId, setMesoId] = useState(mesos[0]?.id ?? '');
  const selectedMeso = mesos.find((m) => m.id === mesoId) ?? mesos[0];

  useEffect(() => {
    setMesoId(selectedMacro?.mesocycles[0]?.id ?? '');
  }, [selectedMacro?.id, selectedMacro?.mesocycles]);

  const micros = selectedMeso?.microcycles ?? [];
  const [microId, setMicroId] = useState(micros[0]?.id ?? '');
  const selectedMicro = micros.find((m) => m.id === microId) ?? micros[0];

  useEffect(() => {
    setMicroId(selectedMeso?.microcycles[0]?.id ?? '');
  }, [selectedMeso?.id, selectedMeso?.microcycles]);

  const [zoneOverrides, setZoneOverrides] = useState<Record<string, Record<string, number>>>({});
  const handleZoneChange = useCallback((microId: string, zone: string, minutes: number) => {
    setZoneOverrides((prev) => ({
      ...prev,
      [microId]: { ...(prev[microId] ?? {}), [zone]: minutes },
    }));
  }, []);

  return (
    <div className="-mx-4 -my-5 flex min-h-screen flex-col gap-4 bg-[color:var(--color-bg)] px-4 py-5 lg:-mx-6 lg:px-6">
      {/* 1 · Context bar */}
      <ContextBar
        t={t}
        d={d}
        planning={planning}
        editor={editor}
        visibility={visibility}
        visibilityLoading={visibilityLoading}
        visibilityError={visibilityError}
        visibilityChanging={visibilityChanging}
        onToggleVisibility={onToggleVisibility}
        planificationVisibility={planificationVisibility}
        planificationVisibilityLoading={planificationVisibilityLoading}
        planificationVisibilityError={planificationVisibilityError}
        planificationVisibilityChanging={planificationVisibilityChanging}
        onSetPlanificationVisibility={onSetPlanificationVisibility}
        planVersions={planVersions}
        planVersionsLoading={planVersionsLoading}
        planVersionsChanging={planVersionsChanging}
        planVersionsError={planVersionsError}
        onSelectPlan={onSelectPlan}
        onCreatePlan={onCreatePlan}
      />

      {/* 2 · Línea temporal (Gantt colapsable) */}
      <TimelineCard d={d} planning={planning} currentWeek={currentWeek} />

      {/* 4 · Editor de periodización (colapsable) */}
      <EditorCard
        t={t}
        d={d}
        planning={planning}
        macroId={macroId}
        selectedMacro={selectedMacro}
        mesoId={mesoId}
        selectedMeso={selectedMeso}
        microId={microId}
        onMacroSelect={setMacroId}
        onMesoSelect={setMesoId}
        onMicroSelect={setMicroId}
        editor={editor}
      />

      {/* 5 · Microciclos — calendario semanal del micro seleccionado */}
      {selectedMeso && selectedMicro ? (
        <MicrocyclesCard
          d={d}
          selectedMacro={selectedMacro}
          selectedMeso={selectedMeso}
          micros={micros}
          microId={microId}
          onMicroSelect={setMicroId}
          seasonStart={planning.start_date}
        />
      ) : null}

      {/* 6 · Distribución por zona — todos los mesos del macro seleccionado */}
      {mesos.some((m) => m.microcycles.length > 0) ? (
        <ZoneDistributionCard
          d={d}
          mesocycles={mesos}
          seasonStart={planning.start_date}
          zoneOverrides={zoneOverrides}
          onZoneChange={handleZoneChange}
        />
      ) : null}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 1 · Context bar — nombre + KPIs inline + atleta (Figma 17643:18652)
// ─────────────────────────────────────────────────────────────────────────────

function ContextBar({
  t,
  d,
  planning,
  editor,
  visibility,
  visibilityLoading,
  visibilityError,
  visibilityChanging,
  onToggleVisibility,
  planificationVisibility,
  planificationVisibilityLoading,
  planificationVisibilityError,
  planificationVisibilityChanging,
  onSetPlanificationVisibility,
  planVersions,
  planVersionsLoading,
  planVersionsChanging,
  planVersionsError,
  onSelectPlan,
  onCreatePlan,
}: {
  t: SeasonsDict;
  d: DetailDict;
  planning: PlanningDetailResponse;
  editor: EditorCallbacks;
  visibility?: { isPublic: boolean };
  visibilityLoading: boolean;
  visibilityError: boolean;
  visibilityChanging: boolean;
  onToggleVisibility?: () => void;
  planificationVisibility?: PlanificationVisibilityResponse;
  planificationVisibilityLoading: boolean;
  planificationVisibilityError: boolean;
  planificationVisibilityChanging: boolean;
  onSetPlanificationVisibility?: (isPublic: boolean | null) => void;
  planVersions: ReadonlyArray<import('../api/contracts/plan-versions.contract').PlanVersionSummary>;
  planVersionsLoading: boolean;
  planVersionsChanging: boolean;
  planVersionsError: boolean;
  onSelectPlan?: (planificationId: string) => void;
  onCreatePlan?: () => void;
}) {
  const lastMacro = planning.macrocycles[planning.macrocycles.length - 1];
  const nextMacroStart = lastMacro?.end_date ? dayAfter(lastMacro.end_date) : planning.start_date;

  return (
    <header className="overflow-hidden rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]">
      <div className="flex flex-wrap items-center gap-3 p-3">
        <button
          type="button"
          onClick={onCreatePlan}
          disabled={planVersionsLoading || planVersionsChanging}
          aria-label="Nueva planificación"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)] shadow-[var(--shadow-cta)] transition-transform hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Icon name="plus" size={18} aria-hidden />
        </button>

        <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(220px,1fr)_minmax(180px,1fr)_minmax(360px,1fr)]">
          <label className="sr-only" htmlFor="season-plan-version">
            Planificación
          </label>
          <select
            id="season-plan-version"
            aria-label="Seleccionar planificación"
            value={planning.id}
            onChange={(event) => {
              const value = event.target.value;
              if (value === '__new_plan__') {
                onCreatePlan?.();
                return;
              }
              onSelectPlan?.(value);
            }}
            disabled={planVersionsLoading || planVersionsChanging}
            className="rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-sm font-medium text-[color:var(--color-text-strong)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {planVersionsLoading ? <option>Cargando…</option> : null}
            {!planVersionsLoading && planVersions.length === 0 ? (
              <option value={planning.id}>{planning.name}</option>
            ) : null}
            {planVersions.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.name}
                {plan.is_active ? ' (activa)' : ''}
              </option>
            ))}
            <option value="__new_plan__">Nueva planificación</option>{' '}
          </select>
          <div
            aria-label="Deporte de la planificación"
            className="flex h-[38px] items-center justify-between rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-sm text-[color:var(--color-text-strong)]"
          >
            <span>{sportLabel(t, planning.sport)}</span>
            <Icon
              name="chevron-right"
              size={14}
              className="rotate-90 text-[color:var(--color-text-muted)]"
              aria-hidden
            />
          </div>
          <div className="flex min-w-0 items-center gap-1.5">
            <input
              aria-label="Inicio de la planificación"
              type="date"
              value={planning.start_date}
              readOnly
              className="min-w-0 flex-1 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-sm text-[color:var(--color-text-strong)]"
            />
            <span className="text-2xs text-[color:var(--color-text-faint)]">→</span>
            <input
              aria-label="Fin de la planificación"
              type="date"
              value={planning.end_date}
              readOnly
              className="min-w-0 flex-1 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-sm text-[color:var(--color-text-strong)]"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[color:var(--color-border-soft)] px-4 py-2.5">
        <PlanificationVisibilityControl
          visibility={planificationVisibility}
          loading={planificationVisibilityLoading}
          error={planificationVisibilityError}
          changing={planificationVisibilityChanging}
          onChange={onSetPlanificationVisibility ?? (() => undefined)}
          labels={{
            inherit: d.visibility_inherit,
            public: d.visibility_public,
            private: d.visibility_private,
            loading: d.visibility_loading,
            saving: d.visibility_saving,
            error: d.visibility_error,
            label: d.visibility_planification_label,
          }}
        />
        {planning.status ? (
          <StatusBadge status={planning.status} label={statusLabel(t, planning.status)} />
        ) : null}
        {planning.athlete_name || planning.group_name ? (
          <span className="text-xs font-semibold text-[color:var(--color-text-muted)]">
            {d.assigned_label}: {planning.athlete_name ?? planning.group_name}
          </span>
        ) : null}
        {planning.target_event ? (
          <Text as="span" size="xs" tone="muted">
            <span className="font-medium">{planning.target_event}</span>
            {planning.target_date ? ` · ${formatDateShort(planning.target_date)}` : ''}
          </Text>
        ) : null}
        {planning.periodization_model ? (
          <Text as="span" size="xs" weight="semibold" tone="muted">
            {modelLabel(t, planning.periodization_model)}
          </Text>
        ) : null}
        {planVersionsError ? (
          <span role="alert" className="text-xs text-[color:var(--color-danger)]">
            No se pudo actualizar las planificaciones.
          </span>
        ) : null}
        {editor.onToggleEdit && !editor.editMode ? (
          <button
            type="button"
            onClick={editor.onToggleEdit}
            aria-label={d.edit}
            className="rounded p-0.5 text-[color:var(--color-text-faint)] transition-colors hover:text-[color:var(--color-primary)]"
          >
            <Icon name="edit" size={13} aria-hidden />
          </button>
        ) : null}
        {editor.onToggleEdit && editor.editMode ? (
          <Button
            eventId="planning.season.editor.cancel"
            variant="ghost"
            size="sm"
            onClick={editor.onToggleEdit}
            disabled={editor.editLoading}
          >
            {d.cancel_edit}
          </Button>
        ) : null}
      </div>
    </header>
  );
}
function StatusBadge({ status, label }: { status: PlanningStatus; label: string }) {
  const base =
    'inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] border px-2.5 py-0.5 text-2xs font-semibold leading-none whitespace-nowrap';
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
// 2 · Línea temporal — Gantt colapsable (Figma 17643:16984)
// ─────────────────────────────────────────────────────────────────────────────

function isoToDays(iso: string): number {
  const parts = iso.split('-').map(Number);
  const y = parts[0] ?? 2000;
  const mo0 = parts[1] ?? 1;
  const dy = parts[2] ?? 1;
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

function diffDays(a: string, b: string): number {
  return isoToDays(b) - isoToDays(a);
}

const MICRO_FOCUS_SHORT: Record<string, string> = {
  volume: 'V',
  intensity: 'I',
  recovery: 'R',
  capacity: 'C',
  base: 'B',
  taper: 'T',
};

const ZOOM_OPTIONS = [
  { label: '3M', value: 3 },
  { label: '6M', value: 6 },
  { label: '12M', value: 12 },
  { label: '24M', value: 24 },
];

function TimelineCard({
  d,
  planning,
  currentWeek,
}: {
  d: DetailDict;
  planning: PlanningDetailResponse;
  currentWeek?: number;
}) {
  const [expanded, setExpanded] = useState(true);
  const [zoomMonths, setZoomMonths] = useState<number>(6); // Default 6 months
  const macros = planning.macrocycles;

  const totalDays = diffDays(planning.start_date, planning.end_date) + 1;
  const totalWeeks = Math.max(1, Math.ceil(totalDays / 7));
  const originDay = isoToDays(planning.start_date);

  const visibleWeeksWindow = (zoomMonths / 12) * 52;
  const containerWidthPct = Math.max(100, (totalWeeks / visibleWeeksWindow) * 100);

  const weekLabels = Array.from({ length: totalWeeks }, (_, i) => i + 1);

  // Etiquetas de mes: mostrar el mes cuando cambia a lo largo de las semanas
  const monthLabels = useMemo(() => {
    const labels: Array<{ weekIdx: number; label: string }> = [];
    let lastMonth = -1;
    for (let i = 0; i < totalWeeks; i++) {
      const dayOffset = i * 7;
      // approximar el mes de esta semana
      const approxDayNum = isoToDays(planning.start_date) + dayOffset;
      // convertir de vuelta a fecha (simplificado: usamos Date)
      const ms = (approxDayNum - 2440588) * 86400000 + 946684800000;
      const d = new Date(ms);
      const month = d.getUTCMonth();
      if (month !== lastMonth) {
        labels.push({ weekIdx: i, label: MONTHS_ES_SHORT[month] ?? '' });
        lastMonth = month;
      }
    }
    return labels;
  }, [planning.start_date, totalWeeks]);

  if (!macros.length) {
    return (
      <section className="flex flex-col gap-[14px] rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-[20px] pt-[16px] pb-[20px]">
        <CollapsibleHeader
          title={d.timeline_title}
          expanded={expanded}
          onToggle={() => setExpanded((v) => !v)}
          expandLabel={d.timeline_expand}
          collapseLabel={d.timeline_collapse}
        />
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-[14px] rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-[20px] pt-[16px] pb-[20px]">
      <div className="flex items-center justify-between">
        <CollapsibleHeader
          title={d.timeline_title}
          expanded={expanded}
          onToggle={() => setExpanded((v) => !v)}
          expandLabel={d.timeline_expand}
          collapseLabel={d.timeline_collapse}
        />
        {expanded ? (
          <div className="flex items-center gap-1.5 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface-subtle)] p-1 text-2xs font-semibold">
            {ZOOM_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setZoomMonths(opt.value)}
                className={cn(
                  'rounded-full px-2.5 py-0.5 transition-all',
                  zoomMonths === opt.value
                    ? 'bg-[color:var(--color-primary)] text-white shadow-xs'
                    : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      {expanded ? (
        <div className="w-full overflow-x-auto">
          <div className="flex flex-col gap-y-[2px]" style={{ minWidth: `${containerWidthPct}%` }}>
            {/* Fila MACROCICLOS */}
            <span className="text-3xs font-semibold tracking-[0.8px] text-[color:var(--color-text-faint)]">
              {d.timeline_row_macro}
            </span>
            <div className="relative h-[44px] w-full">
              {macros.map((macro) => {
                const startDay = isoToDays(macro.start_date) - originDay;
                const dur = diffDays(macro.start_date, macro.end_date) + 1;
                const leftPct = Math.max(0, (startDay / totalDays) * 100);
                const widthPct = Math.min((dur / totalDays) * 100, 100 - leftPct);
                const color = macro.color ?? 'var(--color-primary)';
                const wkStart = Math.floor(startDay / 7) + 1;
                const wkEnd = Math.min(totalWeeks, Math.floor((startDay + dur - 1) / 7) + 1);
                return (
                  <div
                    key={macro.id}
                    title={macro.name}
                    className="absolute top-0 flex h-full items-center justify-between overflow-hidden rounded-lg pl-[10px] pr-[8px]"
                    style={{
                      left: `${leftPct}%`,
                      width: `calc(${widthPct}% - 2px)`,
                      backgroundColor: color,
                    }}
                  >
                    <div className="flex min-w-0 flex-col items-start gap-0.5 leading-none">
                      <span className="truncate text-xs font-semibold text-white">
                        {macro.name}
                      </span>
                      <span className="truncate text-2xs text-[rgba(255,255,255,0.68)]">
                        Sem {wkStart}–{wkEnd}
                      </span>
                    </div>
                    <Icon
                      name="chevron-right"
                      size={16}
                      className="shrink-0 text-white opacity-40"
                      aria-hidden
                    />
                  </div>
                );
              })}
            </div>

            {/* Fila MESOCICLOS */}
            <span className="mt-[3px] text-3xs font-semibold tracking-[0.8px] text-[color:var(--color-text-faint)]">
              {d.timeline_row_meso}
            </span>
            <div className="relative h-[28px] w-full">
              {macros.flatMap((macro) =>
                macro.mesocycles.map((meso) => {
                  const startDay = isoToDays(meso.start_date) - originDay;
                  const dur = diffDays(meso.start_date, meso.end_date) + 1;
                  const leftPct = Math.max(0, (startDay / totalDays) * 100);
                  const widthPct = Math.min((dur / totalDays) * 100, 100 - leftPct);
                  const color = macro.color ?? 'var(--color-primary)';
                  const shortLabel = meso.focus_label?.slice(0, 6) ?? meso.name.slice(0, 4);
                  return (
                    <div
                      key={meso.id}
                      title={meso.name}
                      className="absolute top-0 flex h-full items-center justify-center overflow-hidden rounded-md"
                      style={{
                        left: `${leftPct}%`,
                        width: `calc(${widthPct}% - 1px)`,
                        backgroundColor: `${color}55`,
                      }}
                    >
                      <span className="truncate px-1 text-2xs font-semibold text-[rgba(26,28,29,0.85)]">
                        {shortLabel}
                      </span>
                    </div>
                  );
                }),
              )}
            </div>

            {/* Fila MICROCICLOS */}
            <span className="mt-[3px] text-3xs font-semibold tracking-[0.8px] text-[color:var(--color-text-faint)]">
              {d.timeline_row_micro}
            </span>
            <div className="relative h-[18px] w-full">
              {macros.flatMap((macro) =>
                macro.mesocycles.flatMap((meso) =>
                  meso.microcycles.map((micro) => {
                    const startDay = isoToDays(micro.start_date) - originDay;
                    const dur = diffDays(micro.start_date, micro.end_date) + 1;
                    const leftPct = Math.max(0, (startDay / totalDays) * 100);
                    const widthPct = Math.min((dur / totalDays) * 100, 100 - leftPct);
                    const color = macro.color ?? 'var(--color-primary)';
                    const letter = MICRO_FOCUS_SHORT[micro.focus] ?? '?';
                    return (
                      <div
                        key={micro.id}
                        title={micro.name}
                        className="absolute top-0 flex h-full items-center justify-center overflow-hidden rounded-sm"
                        style={{
                          left: `${leftPct}%`,
                          width: `calc(${widthPct}% - 1px)`,
                          backgroundColor: `${color}33`,
                        }}
                      >
                        <span className="text-3xs font-extrabold text-[rgba(26,28,29,0.6)]">
                          {letter}
                        </span>
                      </div>
                    );
                  }),
                ),
              )}
            </div>

            {/* Números de semana — cada slot es 1/totalWeeks del ancho */}
            <div className="relative mt-[6px] flex w-full">
              {weekLabels.map((wk) => {
                const isToday = currentWeek === wk;
                return (
                  <div
                    key={wk}
                    className="relative flex flex-col items-center"
                    style={{ width: `${100 / totalWeeks}%` }}
                  >
                    <span
                      className={cn(
                        'tabular-nums leading-none',
                        isToday
                          ? 'text-3xs font-bold text-[color:var(--color-text-strong)]'
                          : 'text-3xs font-medium text-[color:var(--color-text-faint)]',
                      )}
                    >
                      {wk}
                    </span>
                    {isToday ? (
                      <div className="absolute bottom-[22px] left-1/2 z-10 -translate-x-1/2">
                        <span className="whitespace-nowrap rounded-sm bg-[color:var(--color-text-strong)] px-[8px] py-[2px] text-3xs font-semibold text-white">
                          {d.timeline_today} · {interpolate(d.timeline_week_label, { n: wk })}
                        </span>
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {/* Eje de meses — posición porcentual */}
            <div className="relative mt-[2px] h-[16px] w-full">
              {monthLabels.map(({ weekIdx, label }) => (
                <span
                  key={weekIdx}
                  className="absolute flex items-center gap-[4px]"
                  style={{ left: `${(weekIdx / totalWeeks) * 100}%` }}
                >
                  <span className="h-[7px] w-px bg-[color:var(--color-border)]" />
                  <span className="text-2xs font-semibold tracking-[0.2px] text-[color:var(--color-text-faint)]">
                    {label}
                  </span>
                </span>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 3 · Carga — barras apiladas por zona + CTL/ATL/TSB (Figma 17643:load)
// ─────────────────────────────────────────────────────────────────────────────

const ZONE_VARS = [
  'var(--color-zone-1)',
  'var(--color-zone-2)',
  'var(--color-zone-3)',
  'var(--color-zone-4)',
  'var(--color-zone-5)',
];

type LoadMetric = 'volume' | 'zone';

function LoadCard({
  d,
  series,
}: {
  d: DetailDict;
  series?: ReadonlyArray<PlanningLoadPoint>;
}) {
  const [metric, setMetric] = useState<LoadMetric>('volume');

  return (
    <section className="flex flex-col gap-[10px] rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-5 pt-[14px] pb-[16px]">
      {/* Header (Figma 17643:17340): título + pills en IZQUIERDA · leyenda en DERECHA */}
      <div className="flex items-center justify-between gap-10">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <span className="shrink-0 text-sm font-extrabold uppercase leading-none text-[color:var(--color-text-strong)]">
            {d.load_title}
          </span>
          <MetricPill active={metric === 'volume'} onClick={() => setMetric('volume')}>
            {d.load_metric_volume}
          </MetricPill>
          <MetricPill active={metric === 'zone'} onClick={() => setMetric('zone')}>
            {d.load_metric_zone}
          </MetricPill>
          <MetricPill active={false} onClick={() => {}}>
            {d.load_metric_add}
          </MetricPill>
        </div>
        <div className="flex shrink-0 items-center gap-3.5">
          <LegendItem colorVar="var(--color-primary-deep)" label={d.load_legend_ctl} />
          <LegendItem colorVar="var(--color-warn)" label={d.load_legend_atl} />
          <LegendItem colorVar="var(--color-info)" label={d.load_legend_tsb} dashed />
        </div>
      </div>

      {series && series.length > 0 ? (
        <LoadChart series={series} metric={metric} />
      ) : (
        <DetailNotice message={d.load_empty} tone="muted" />
      )}
    </section>
  );
}

function MetricPill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-[var(--radius-pill)] px-3 py-1.5 text-xs font-semibold transition-colors',
        active
          ? 'border-[1.5px] border-[color:var(--color-primary)] bg-[color:var(--color-accent-soft)] text-[color:var(--color-text-strong)]'
          : 'border border-[color:var(--color-border)] bg-transparent text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)]',
      )}
    >
      {children}
    </button>
  );
}

function LegendItem({
  colorVar,
  label,
  dashed,
}: { colorVar: string; label: string; dashed?: boolean }) {
  return (
    <span className="flex items-center gap-[5px]">
      <span
        className="h-[3px] w-3 rounded-sm"
        style={
          dashed
            ? {
                backgroundImage: `repeating-linear-gradient(90deg, ${colorVar} 0, ${colorVar} 4px, transparent 4px, transparent 7px)`,
              }
            : { backgroundColor: colorVar }
        }
        aria-hidden
      />
      <span className="text-2xs text-[color:var(--color-text-muted)]">{label}</span>
    </span>
  );
}

function LoadChart({
  series,
  metric,
}: {
  series: ReadonlyArray<PlanningLoadPoint>;
  metric: LoadMetric;
}) {
  const W = 100;
  const H = 40;
  const n = series.length;

  const hasZoneData = series.some((p) => p.zone_minutes);

  const { maxLoad, maxCtl, minTsb, maxTsb } = useMemo(() => {
    let maxLoad = 0;
    let maxCtl = 0;
    let minTsb = 0;
    let maxTsb = 0;
    for (const p of series) {
      if (hasZoneData && p.zone_minutes) {
        const zm = p.zone_minutes;
        maxLoad = Math.max(maxLoad, zm.z1 + zm.z2 + zm.z3 + zm.z4 + zm.z5);
      } else {
        maxLoad = Math.max(maxLoad, p.load);
      }
      maxCtl = Math.max(maxCtl, p.ctl ?? 0, p.atl ?? 0);
      if (typeof p.tsb === 'number') {
        minTsb = Math.min(minTsb, p.tsb);
        maxTsb = Math.max(maxTsb, p.tsb);
      }
    }
    return { maxLoad: maxLoad || 1, maxCtl: maxCtl || 1, minTsb, maxTsb: maxTsb || 1 };
  }, [series, hasZoneData]);

  const xAt = (i: number) => (n <= 1 ? W / 2 : (i / (n - 1)) * W);
  const barW = n > 0 ? Math.max(0.6, (W / n) * 0.65) : 1;

  const lineFor = (key: 'ctl' | 'atl') =>
    series
      .map((p, i) => {
        const v = p[key];
        if (typeof v !== 'number') return null;
        return `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(2)},${(H - (v / maxCtl) * H).toFixed(2)}`;
      })
      .filter(Boolean)
      .join(' ');

  const tsbRange = maxTsb - minTsb || 1;
  const tsbLine = series
    .map((p, i) => {
      if (typeof p.tsb !== 'number') return null;
      return `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(2)},${(H - ((p.tsb - minTsb) / tsbRange) * H).toFixed(2)}`;
    })
    .filter(Boolean)
    .join(' ');

  const monthTicks = series.map((p, i) => ({ label: p.label, i })).filter((t) => Boolean(t.label));
  const microTicks = series
    .map((p, i) => ({ label: p.micro_label, i }))
    .filter((t) => Boolean(t.label));

  return (
    <div className="flex flex-col gap-1.5">
      <div className="h-48 w-full">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="h-full w-full overflow-visible"
          role="img"
        >
          {/* Gridlines */}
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

          {/* Barras */}
          {series.map((p, i) => {
            const x = xAt(i) - barW / 2;
            if (metric === 'zone' && hasZoneData && p.zone_minutes) {
              const zm = p.zone_minutes;
              const total = zm.z1 + zm.z2 + zm.z3 + zm.z4 + zm.z5 || 1;
              const totalH = (total / maxLoad) * H;
              let y = H;
              return (
                <g key={p.week}>
                  {[zm.z1, zm.z2, zm.z3, zm.z4, zm.z5].map((v, zi) => {
                    const h = (v / maxLoad) * H;
                    y -= h;
                    return (
                      <rect
                        key={zi}
                        x={x}
                        y={y}
                        width={barW}
                        height={h}
                        fill={ZONE_VARS[zi]}
                        rx={zi === 4 ? 0.4 : 0}
                      />
                    );
                  })}
                </g>
              );
            }
            const h = (p.load / maxLoad) * H;
            return (
              <rect
                key={p.week}
                x={x}
                y={H - h}
                width={barW}
                height={h}
                rx={0.4}
                fill="var(--color-accent-soft)"
              />
            );
          })}

          {/* CTL / ATL / TSB */}
          <path
            d={lineFor('ctl')}
            fill="none"
            stroke="var(--color-primary-deep)"
            strokeWidth={0.8}
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={lineFor('atl')}
            fill="none"
            stroke="var(--color-warn)"
            strokeWidth={0.8}
            vectorEffect="non-scaling-stroke"
          />
          {tsbLine ? (
            <path
              d={tsbLine}
              fill="none"
              stroke="var(--color-info)"
              strokeWidth={0.8}
              strokeDasharray="1.5 1"
              vectorEffect="non-scaling-stroke"
            />
          ) : null}
        </svg>
      </div>

      {/* Etiquetas bajo las barras */}
      {microTicks.length > 0 ? (
        <div className="relative h-4">
          {microTicks.map((t) => (
            <span
              key={t.i}
              className="absolute whitespace-nowrap text-3xs text-[color:var(--color-text-faint)]"
              style={{
                left: `${n <= 1 ? 50 : (t.i / (n - 1)) * 100}%`,
                transform: 'translateX(-50%)',
              }}
            >
              {t.label}
            </span>
          ))}
        </div>
      ) : null}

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
// 4 · Editor de periodización (colapsable) — reutiliza lógica F2
// ─────────────────────────────────────────────────────────────────────────────

function EditorCard({
  t,
  d,
  planning,
  macroId,
  selectedMacro,
  mesoId,
  selectedMeso,
  microId,
  onMacroSelect,
  onMesoSelect,
  onMicroSelect,
  editor,
}: {
  t: SeasonsDict;
  d: DetailDict;
  planning: PlanningDetailResponse;
  macroId: string;
  selectedMacro?: Macrocycle;
  mesoId: string;
  selectedMeso?: Mesocycle;
  microId: string;
  onMacroSelect: (id: string) => void;
  onMesoSelect: (id: string) => void;
  onMicroSelect: (id: string) => void;
  editor: EditorCallbacks;
}) {
  const [expanded, setExpanded] = useState(true);
  const macros = planning.macrocycles;
  const mesos = selectedMacro?.mesocycles ?? [];
  const micros = selectedMeso?.microcycles ?? [];
  const accent = selectedMacro?.color;

  const lastMacro = macros[macros.length - 1];
  const nextMacroStart = lastMacro?.end_date
    ? dayAfter(lastMacro.end_date)
    : new Date().toISOString().slice(0, 10);
  const lastMeso = mesos[mesos.length - 1];
  const nextMesoStart = lastMeso?.end_date ? dayAfter(lastMeso.end_date) : nextMacroStart;
  const lastMicro = micros[micros.length - 1];
  const nextMicroStart = lastMicro?.end_date ? dayAfter(lastMicro.end_date) : nextMesoStart;

  return (
    <section className="flex flex-col gap-[14px] rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-[20px] pt-[16px] pb-[20px]">
      <CollapsibleHeader
        title={d.structure_title}
        expanded={expanded}
        onToggle={() => setExpanded((v) => !v)}
        expandLabel={d.timeline_expand}
        collapseLabel={d.timeline_collapse}
      />

      {expanded ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:h-[360px]">
          {/* MACROCICLOS */}
          <StructureColumn
            title={d.col_macrocycles}
            count={macros.length}
            addLabel={editor.onCreateMacro ? d.add_macrocycle : undefined}
            addDisabled={editor.editLoading}
            onAdd={
              editor.onCreateMacro
                ? () =>
                    editor.onCreateMacro!({
                      name: `Macrociclo ${macros.length + 1}`,
                      start_date: nextMacroStart,
                      end_date: addWeeks(nextMacroStart, 12),
                    })
                : undefined
            }
          >
            {macros.map((macro) => (
              <MacroRow
                key={macro.id}
                d={d}
                macro={macro}
                selected={macro.id === macroId}
                onSelect={() => onMacroSelect(macro.id)}
                editMode={editor.editMode}
                editLoading={editor.editLoading}
                onDelete={editor.onDeleteMacro ? () => editor.onDeleteMacro!(macro.id) : undefined}
                onEdit={editor.onEditMacro ? () => editor.onEditMacro!(macro) : undefined}
              />
            ))}
          </StructureColumn>

          {/* MESOCICLOS */}
          <StructureColumn
            title={`${d.col_mesocycles}${selectedMacro ? ` · ${selectedMacro.name}` : ''}`}
            count={mesos.length}
            addLabel={editor.onCreateMeso && selectedMacro ? d.add_mesocycle : undefined}
            addDisabled={editor.editLoading}
            onAdd={
              editor.onCreateMeso && selectedMacro
                ? () =>
                    editor.onCreateMeso!(selectedMacro.id, {
                      name: `Mesociclo ${mesos.length + 1}`,
                      start_date: nextMesoStart,
                      end_date: addWeeks(nextMesoStart, 4),
                    })
                : undefined
            }
          >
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
                  selected={meso.id === mesoId}
                  onSelect={() => onMesoSelect(meso.id)}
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
          </StructureColumn>

          {/* MICROCICLOS */}
          <StructureColumn
            title={`${d.col_microcycles}${selectedMeso ? ` · ${selectedMeso.focus_label ?? selectedMeso.name}` : ''}`}
            count={micros.length}
            addLabel={
              editor.onCreateMicro && selectedMacro && selectedMeso ? d.add_microcycle : undefined
            }
            addDisabled={editor.editLoading}
            onAdd={
              editor.onCreateMicro && selectedMacro && selectedMeso
                ? () =>
                    editor.onCreateMicro!(selectedMacro.id, selectedMeso.id, {
                      name: `Microciclo ${micros.length + 1}`,
                      start_date: nextMicroStart,
                      end_date: addWeeks(nextMicroStart, 1),
                    })
                : undefined
            }
          >
            {micros.length === 0 ? (
              !editor.editMode ? (
                <ColumnEmpty
                  message={mesos.length === 0 ? d.select_macro_hint : d.no_microcycles}
                />
              ) : null
            ) : (
              micros.map((micro, idx) => (
                <MicroRow
                  key={micro.id}
                  d={d}
                  micro={micro}
                  accent={accent}
                  selected={micro.id === microId}
                  onSelect={() => onMicroSelect(micro.id)}
                  editMode={editor.editMode}
                  editLoading={editor.editLoading}
                  idx={idx}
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
          </StructureColumn>
        </div>
      ) : null}
    </section>
  );
}

function dayAfter(isoDate: string): string {
  const d = new Date(isoDate);
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

function addWeeks(isoDate: string, weeks: number): string {
  const d = new Date(isoDate);
  d.setDate(d.getDate() + weeks * 7 - 1);
  return d.toISOString().slice(0, 10);
}

function StructureColumn({
  title,
  count,
  addLabel,
  addDisabled,
  onAdd,
  children,
}: {
  title: string;
  count: number;
  addLabel?: string;
  addDisabled?: boolean;
  onAdd?: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-[10px] rounded-xl bg-[color:var(--color-surface-muted)] p-[16px]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-[6px]">
          <span className="font-display text-xs font-extrabold uppercase tracking-[0.5px] text-[color:var(--color-text-strong)] truncate">
            {title}
          </span>
          <span className="rounded-xl border border-[color:var(--color-border)] px-[7px] py-[2px] text-2xs font-semibold text-[color:var(--color-text-muted)]">
            {count}
          </span>
        </div>
        {addLabel && onAdd ? (
          <button
            type="button"
            onClick={onAdd}
            disabled={addDisabled}
            className="flex shrink-0 items-center gap-[4px] rounded-xl border border-[rgba(26,28,29,0.1)] bg-[color:var(--color-surface)] pl-[8px] pr-[11px] py-[6px] disabled:opacity-50"
          >
            <span className="text-sm font-semibold text-[color:var(--color-text-strong)]">+</span>
            <span className="text-2xs font-semibold text-[color:var(--color-text-strong)]">
              {addLabel.replace(/^\+ /, '')}
            </span>
          </button>
        ) : null}
      </div>
      <div className="flex flex-col gap-[10px]">{children}</div>
    </div>
  );
}

function ColumnEmpty({ message }: { message: string }) {
  return (
    <div className="rounded-[var(--radius-md)] border border-dashed border-[color:var(--color-border)] px-3 py-4">
      <Text as="p" size="xs" tone="faint">
        {message}
      </Text>
    </div>
  );
}

function rowClass(selected: boolean): string {
  return cn(
    'group/row flex h-[52px] w-full items-center gap-[10px] rounded-lg border pl-[12px] pr-[10px] text-left outline-none transition-colors',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
    selected
      ? 'border-[1.5px] border-[color:var(--color-primary)] bg-[color:var(--color-accent-soft)]'
      : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] hover:bg-[color:var(--color-surface-muted)]',
  );
}

function MacroRow({
  d,
  macro,
  selected,
  onSelect,
  editMode,
  editLoading,
  onDelete,
  onEdit,
}: {
  d: DetailDict;
  macro: Macrocycle;
  selected: boolean;
  onSelect: () => void;
  editMode: boolean;
  editLoading: boolean;
  onDelete?: () => void;
  onEdit?: () => void;
}) {
  const dur = diffDays(macro.start_date, macro.end_date);
  const weeks = Math.max(1, Math.round(dur / 7));
  return (
    <button type="button" onClick={onSelect} aria-pressed={selected} className={rowClass(selected)}>
      <span
        className="h-[28px] w-[4px] shrink-0 rounded-sm"
        style={{ backgroundColor: macro.color ?? 'var(--color-border)' }}
        aria-hidden
      />
      <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-base font-semibold text-[color:var(--color-text-strong)]">
            {macro.name}
          </span>
          {editMode ? (
            <div className="flex shrink-0 items-center gap-0.5">
              {onEdit ? <EditRowButton d={d} disabled={editLoading} onEdit={onEdit} /> : null}
              {onDelete ? (
                <DeleteRowButton d={d} disabled={editLoading} onDelete={onDelete} />
              ) : null}
            </div>
          ) : null}
        </div>
        <span className="text-xs font-normal text-[color:var(--color-text-muted)]">
          {weeks} sem · {formatDateShort(macro.start_date)} – {formatDateShort(macro.end_date)}
        </span>
      </div>
    </button>
  );
}

function MesoRow({
  d,
  meso,
  accent,
  selected,
  onSelect,
  editMode,
  editLoading,
  onDelete,
  onEdit,
}: {
  d: DetailDict;
  meso: Mesocycle;
  accent?: string;
  selected: boolean;
  onSelect: () => void;
  editMode: boolean;
  editLoading: boolean;
  onDelete?: () => void;
  onEdit?: () => void;
}) {
  const dur = diffDays(meso.start_date, meso.end_date);
  const weeks = Math.max(1, Math.round(dur / 7));
  return (
    <button type="button" onClick={onSelect} aria-pressed={selected} className={rowClass(selected)}>
      <span
        className="h-[28px] w-[4px] shrink-0 rounded-sm"
        style={{ backgroundColor: accent ?? 'var(--color-border)' }}
        aria-hidden
      />
      <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-base font-semibold text-[color:var(--color-text-strong)]">
            {meso.name}
          </span>
          <div className="flex shrink-0 items-center gap-1.5">
            {meso.focus_label && !editMode ? (
              <span
                className="rounded-[var(--radius-pill)] bg-[color:var(--color-surface-muted)] px-2 py-0.5 text-2xs font-medium"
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
        <span className="text-xs font-normal text-[color:var(--color-text-muted)]">
          {weeks} sem ·{' '}
          {meso.objectives[0] ??
            `${formatDateShort(meso.start_date)} – ${formatDateShort(meso.end_date)}`}
        </span>
      </div>
    </button>
  );
}

function MicroRow({
  d,
  micro,
  accent,
  selected,
  onSelect,
  editMode,
  editLoading,
  onDelete,
  onEdit,
  idx,
}: {
  d: DetailDict;
  micro: Microcycle;
  accent?: string;
  selected: boolean;
  onSelect: () => void;
  editMode: boolean;
  editLoading: boolean;
  onDelete?: () => void;
  onEdit?: () => void;
  idx: number;
}) {
  const meta: string[] = [];
  const dur = diffDays(micro.start_date, micro.end_date) + 1;
  meta.push(`${dur} días`);
  if (typeof micro.target_tss === 'number') meta.push(`${micro.target_tss} TSS`);

  return (
    <button type="button" onClick={onSelect} aria-pressed={selected} className={rowClass(selected)}>
      <span
        className="h-[28px] w-[4px] shrink-0 rounded-sm"
        style={{ backgroundColor: accent ?? 'var(--color-border)' }}
        aria-hidden
      />
      <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-base font-medium text-[color:var(--color-text-strong)]">
            Micro {idx + 1} · {micro.name}
          </span>
          {editMode ? (
            <div className="flex items-center gap-0.5">
              {onEdit ? <EditRowButton d={d} disabled={editLoading} onEdit={onEdit} /> : null}
              {onDelete ? (
                <DeleteRowButton d={d} disabled={editLoading} onDelete={onDelete} />
              ) : null}
            </div>
          ) : null}
        </div>
        {meta.length > 0 ? (
          <span className="text-xs tabular-nums text-[color:var(--color-text-muted)]">
            {meta.join(' · ')}
          </span>
        ) : null}
      </div>
    </button>
  );
}

function EditRowButton({
  d,
  disabled,
  onEdit,
}: { d: DetailDict; disabled: boolean; onEdit: () => void }) {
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

function DeleteRowButton({
  d,
  disabled,
  onDelete,
}: { d: DetailDict; disabled: boolean; onDelete: () => void }) {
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

// ─────────────────────────────────────────────────────────────────────────────
// 5 · Microciclos — calendario semanal LUN-DOM (Figma 17643:microcycles)
// ─────────────────────────────────────────────────────────────────────────────

const DAY_KEYS = [
  'day_lun',
  'day_mar',
  'day_mie',
  'day_jue',
  'day_vie',
  'day_sab',
  'day_dom',
] as const;

function MicrocyclesCard({
  d,
  selectedMacro,
  selectedMeso,
  micros,
  microId,
  onMicroSelect,
  seasonStart,
}: {
  d: DetailDict;
  selectedMacro?: Macrocycle;
  selectedMeso?: Mesocycle;
  micros: ReadonlyArray<Microcycle>;
  microId: string;
  onMicroSelect: (id: string) => void;
  seasonStart: string;
}) {
  const micro = micros.find((m) => m.id === microId) ?? micros[0];
  const microIdx = micros.findIndex((m) => m.id === (micro?.id ?? ''));
  const [expanded, setExpanded] = useState(true);

  if (!micro) return null;

  const breadcrumb = [selectedMacro?.name, selectedMeso?.focus_label ?? selectedMeso?.name]
    .filter(Boolean)
    .join(' · ');
  const dur = diffDays(micro.start_date, micro.end_date) + 1;

  // Alinear días con columnas LUN-DOM (ISO weekday: 1=lun … 7=dom)
  function isoWeekday(isoDate: string): number {
    const parts = isoDate.split('-').map(Number);
    const d = new Date(Date.UTC(parts[0] ?? 2000, (parts[1] ?? 1) - 1, parts[2] ?? 1));
    return (d.getUTCDay() + 6) % 7; // 0=lun…6=dom
  }

  const daysByCol: Array<Day | null> = Array.from({ length: 7 }, () => null);
  for (const day of micro.days ?? []) {
    const col = isoWeekday(day.date);
    daysByCol[col] = day;
  }

  return (
    <section className="flex flex-col gap-[14px] rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-[20px] pt-[16px] pb-[20px]">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-baseline gap-2">
          <Text as="h2" family="display" size="sm" weight="bold" tone="strong">
            {d.microcycles_title}
          </Text>
          {breadcrumb ? (
            <Text as="span" size="xs" tone="muted">
              {breadcrumb}
            </Text>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {micros.length > 1 ? (
            <span className="text-xs text-[color:var(--color-text-muted)]">
              {interpolate(d.microcycles_weeks, { n: micros.length })}
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="flex items-center gap-1 text-xs text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]"
          >
            <Icon
              name="chevron-right"
              size={13}
              className={cn('transition-transform', expanded ? '-rotate-90' : 'rotate-90')}
            />
            {expanded ? d.timeline_collapse : d.timeline_expand}
          </button>
        </div>
      </div>

      {expanded ? (
        <div className="mt-4 flex flex-col gap-3">
          {/* Selector de microciclo + título de semana */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              {micros.length > 1 ? (
                <>
                  <button
                    type="button"
                    disabled={microIdx <= 0}
                    onClick={() => {
                      if (microIdx > 0) onMicroSelect(micros[microIdx - 1]!.id);
                    }}
                    className="rounded p-0.5 text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)] disabled:opacity-30"
                    aria-label={d.micro_week_prev}
                  >
                    <Icon name="chevron-right" size={15} className="rotate-180" />
                  </button>
                  <Text as="span" size="sm" weight="semibold" tone="strong">
                    {interpolate(d.week_label, { n: microWeekNum(seasonStart, micro.start_date) })}
                  </Text>
                  <button
                    type="button"
                    disabled={microIdx >= micros.length - 1}
                    onClick={() => {
                      if (microIdx < micros.length - 1) onMicroSelect(micros[microIdx + 1]!.id);
                    }}
                    className="rounded p-0.5 text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)] disabled:opacity-30"
                    aria-label={d.micro_week_next}
                  >
                    <Icon name="chevron-right" size={15} />
                  </button>
                </>
              ) : (
                <Text as="span" size="sm" weight="semibold" tone="strong">
                  {micro.name}
                </Text>
              )}
              {micro.focus ? <MicroFocusBadge focus={micro.focus} /> : null}
            </div>
            <Text as="span" size="xs" tone="muted">
              {dur} días{typeof micro.target_tss === 'number' ? ` · ${micro.target_tss} TSS` : ''}
            </Text>
          </div>

          {/* Grid LUN-DOM — PlannerWeek */}
          <div className="overflow-x-auto rounded-lg bg-[color:var(--color-surface-muted)] px-[12px] py-[14px]">
            <div className="flex flex-col gap-[11px]" style={{ minWidth: 560 }}>
              {/* Cabeceras de día */}
              <div className="flex gap-[11px] items-start">
                {DAY_KEYS.map((key) => (
                  <div
                    key={key}
                    className="flex flex-[1_0_0] min-w-0 items-start pb-[8px] pt-[2px]"
                  >
                    <span className="text-2xs font-semibold text-[color:var(--color-text-muted)]">
                      {d[key]}
                    </span>
                  </div>
                ))}
              </div>
              {/* Celdas de día */}
              <div className="flex gap-[11px] items-start">
                {DAY_KEYS.map((key, col) => {
                  const day = daysByCol[col];
                  const dayNum = day ? Number(day.date.split('-')[2]) : null;
                  return (
                    <div
                      key={key}
                      className="flex min-w-0 flex-[1_0_0] flex-col gap-[7px] rounded-lg bg-[color:var(--color-surface)] pb-[12px] pt-[14px] px-[12px]"
                    >
                      {/* Número */}
                      <span className="font-display text-md font-extrabold text-[color:var(--color-text-strong)]">
                        {dayNum ?? '—'}
                      </span>
                      {/* Sesiones */}
                      {day?.sessions.map((session) => (
                        <SessionChip key={session.id} session={session} />
                      ))}
                      {/* + añadir */}
                      <button
                        type="button"
                        className="flex w-full items-center justify-center rounded-md border border-dashed border-[color:var(--color-border)] py-[5px] text-md font-medium text-[color:var(--color-text-faint)] hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)]"
                        aria-label={d.session_add}
                      >
                        +
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

const MICRO_FOCUS_COLOR: Record<string, string> = {
  volume: 'bg-[color:var(--color-info)] text-white',
  intensity: 'bg-[color:var(--color-danger)] text-white',
  recovery: 'bg-[color:var(--color-zone-1)] text-[color:var(--color-text-strong)]',
  capacity: 'bg-[color:var(--color-warn)] text-[color:var(--color-text-strong)]',
  base: 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]',
  taper: 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]',
};

const MICRO_FOCUS_LABEL: Record<string, string> = {
  volume: 'Volumen',
  intensity: 'Carga',
  recovery: 'Recuperación',
  capacity: 'Capacidad',
  base: 'Base',
  taper: 'Taper',
};

function MicroFocusBadge({ focus }: { focus: string }) {
  return (
    <span
      className={cn(
        'rounded-[var(--radius-pill)] px-2 py-0.5 text-2xs font-semibold',
        MICRO_FOCUS_COLOR[focus] ??
          'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]',
      )}
    >
      {MICRO_FOCUS_LABEL[focus] ?? focus}
    </span>
  );
}

function SessionChip({ session }: { session: Session }) {
  const sport = session.sport;
  const durationLabel = session.duration_min ? `${session.duration_min} min` : null;
  const distLabel = session.distance_km ? `· ${session.distance_km} km` : null;

  return (
    <div
      className="flex w-full items-center gap-[7px] rounded-md pb-[6px] pt-[7px] px-[8px]"
      style={{
        backgroundColor: sport ? `var(--color-sport-${sport})` : 'var(--color-surface-muted)',
      }}
    >
      {sport ? (
        <Icon name={sportIconName(sport)} size={16} className="shrink-0 text-white" />
      ) : null}
      <span
        className={cn(
          'min-w-0 text-2xs font-medium leading-none',
          sport ? 'text-white' : 'text-[color:var(--color-text-muted)]',
        )}
      >
        {durationLabel}
        {distLabel ? ` ${distLabel}` : ''}
      </span>
    </div>
  );
}

function sportIconName(sport: Sport): string {
  switch (sport) {
    case 'swimming':
      return 'swimming';
    case 'cycling':
      return 'cycling';
    case 'running':
      return 'running';
    case 'strength':
      return 'strength';
    case 'trail':
      return 'trail';
    case 'yoga':
      return 'yoga';
    case 'climbing':
      return 'climbing';
    case 'triathlon':
      return 'triathlon';
    default:
      return 'report';
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 6 · Tabla de distribución por zona — todos los mesos del macro seleccionado
// Figma 17643:17757 · R7 Hoja de cálculo
// ─────────────────────────────────────────────────────────────────────────────

function formatMinutes(totalMin: number): string {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return `${h}:${String(m).padStart(2, '0')}`;
}

const ZONE_KEYS: Array<'Z1' | 'Z2' | 'Z3' | 'Z4' | 'Z5'> = ['Z1', 'Z2', 'Z3', 'Z4', 'Z5'];

function microWeekNum(seasonStart: string, microStart: string): number {
  const s = new Date(seasonStart + 'T00:00:00').getTime();
  const m = new Date(microStart + 'T00:00:00').getTime();
  return Math.max(1, Math.floor((m - s) / (7 * 24 * 60 * 60 * 1000)) + 1);
}

function microShortLabel(micro: Microcycle): string {
  return micro.name.split(' ')[0] ?? micro.name;
}

function zoneCellBg(zoneVar: string, value: number, maxInRow: number): string | undefined {
  if (value === 0) return undefined;
  const pct = maxInRow > 0 ? Math.max(22, Math.round((value / maxInRow) * 78)) : 35;
  return `color-mix(in oklch, ${zoneVar} ${pct}%, white)`;
}

function ZoneDistributionCard({
  d,
  mesocycles,
  seasonStart,
  zoneOverrides = {},
  onZoneChange,
}: {
  d: DetailDict;
  mesocycles: Mesocycle[];
  seasonStart: string;
  zoneOverrides?: Record<string, Record<string, number>>;
  onZoneChange?: (microId: string, zone: string, minutes: number) => void;
}) {
  const [editing, setEditing] = useState<{ microId: string; zone: string } | null>(null);
  const [editVal, setEditVal] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const commitEdit = useCallback(
    (microId: string, zone: string, raw: string) => {
      const val = raw.trim();
      let minutes = 0;
      if (val.includes(':')) {
        const [h, m] = val.split(':').map(Number);
        minutes = (h ?? 0) * 60 + (m ?? 0);
      } else {
        minutes = Math.round(Number.parseFloat(val) || 0);
      }
      onZoneChange?.(microId, zone, minutes);
      setEditing(null);
    },
    [onZoneChange],
  );

  const mesoColumns = useMemo(() => {
    return mesocycles.map((meso) => ({
      meso,
      micros: meso.microcycles.map((micro) => {
        // Prioridad 1: shortcut zone_minutes (backend/fixture pre-calculado).
        // Prioridad 2: agregar desde days→sessions→zones (fallback FE).
        const base: Record<string, number> = micro.zone_minutes
          ? {
              Z1: micro.zone_minutes.Z1,
              Z2: micro.zone_minutes.Z2,
              Z3: micro.zone_minutes.Z3,
              Z4: micro.zone_minutes.Z4,
              Z5: micro.zone_minutes.Z5,
            }
          : (() => {
              const t: Record<string, number> = {};
              for (const day of micro.days ?? []) {
                for (const session of day.sessions ?? []) {
                  for (const z of session.zones ?? []) {
                    t[z.zone] = (t[z.zone] ?? 0) + (z.minutes ?? 0);
                  }
                }
              }
              return t;
            })();
        const totals = { ...base, ...(zoneOverrides[micro.id] ?? {}) };
        return { micro, totals };
      }),
    }));
  }, [mesocycles, zoneOverrides]);

  const allMicros = mesoColumns.flatMap((mc) => mc.micros);

  const zoneRowTotals = ZONE_KEYS.map((zk) =>
    allMicros.reduce((sum, { totals }) => sum + (totals[zk] ?? 0), 0),
  );
  const grandTotal = zoneRowTotals.reduce((a, b) => a + b, 0);

  if (grandTotal === 0) return null;

  const totalMicros = allMicros.length;
  // Grid: label fijo | N columnas micro (1fr cada una) | sigma | pct
  const gridCols = `minmax(80px, 130px) repeat(${totalMicros}, minmax(52px, 1fr)) minmax(58px, 80px) 52px`;

  return (
    <section className="flex flex-col gap-[14px] rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-[20px] pt-[16px] pb-[20px]">
      <Text as="h2" family="display" size="sm" weight="bold" tone="strong">
        {d.zone_table_title}
      </Text>

      <div className="overflow-x-auto rounded-xl border border-[color:var(--color-border)] shadow-[var(--shadow-lg)]">
        <div className="flex min-w-0 flex-col gap-[10px] p-[22px]">
          {/* Fila 1: Pills de mesociclo */}
          <div className="grid items-center gap-x-[6px]" style={{ gridTemplateColumns: gridCols }}>
            <div className="h-[26px]" />
            {mesoColumns.map(({ meso, micros }) => (
              <div
                key={meso.id}
                className="flex h-[26px] items-center justify-center rounded-md bg-[color:var(--color-planning-pill)]"
                style={{ gridColumn: `span ${micros.length}` }}
              >
                <span className="truncate px-2 text-xs font-semibold text-white">{meso.name}</span>
              </div>
            ))}
            <div className="h-[26px]" />
            <div className="h-[26px]" />
          </div>

          {/* Fila 2: Headers de microciclo */}
          <div className="grid items-center gap-x-[6px]" style={{ gridTemplateColumns: gridCols }}>
            <div className="flex h-[26px] items-center">
              <span className="text-2xs font-semibold text-[color:var(--color-text-muted)]">
                {d.zone_col_type}
              </span>
            </div>
            {allMicros.map(({ micro }) => (
              <div key={micro.id} className="flex h-[26px] items-center justify-center">
                <span className="truncate text-2xs font-semibold text-[color:var(--color-text-muted)]">
                  {microWeekNum(seasonStart, micro.start_date)}.{microShortLabel(micro)}
                </span>
              </div>
            ))}
            <div className="flex h-[26px] items-center justify-center">
              <span className="text-2xs font-semibold text-[color:var(--color-text-muted)]">
                {d.zone_sigma}
              </span>
            </div>
            <div className="flex h-[26px] items-center justify-center">
              <span className="text-2xs font-semibold text-[color:var(--color-text-muted)]">
                {d.zone_pct}
              </span>
            </div>
          </div>

          {/* Filas de zonas */}
          {ZONE_KEYS.map((zk, zi) => {
            const rowTotal = zoneRowTotals[zi] ?? 0;
            const pct = grandTotal > 0 ? Math.round((rowTotal / grandTotal) * 100) : 0;
            const maxInRow = Math.max(0, ...allMicros.map(({ totals }) => totals[zk] ?? 0));
            return (
              <div
                key={zk}
                className="grid items-center gap-x-[6px]"
                style={{ gridTemplateColumns: gridCols }}
              >
                <div className="flex h-[26px] items-center gap-[8px] pl-[4px]">
                  <span
                    className="size-[10px] shrink-0 rounded-full"
                    style={{ backgroundColor: ZONE_VARS[zi] }}
                  />
                  <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
                    {interpolate(d.zone_label, { n: zi + 1 })}
                  </span>
                </div>
                {allMicros.map(({ micro, totals }) => {
                  const isEditing = editing?.microId === micro.id && editing?.zone === zk;
                  const cellBg =
                    zoneCellBg(ZONE_VARS[zi]!, totals[zk] ?? 0, maxInRow) ?? 'transparent';
                  return isEditing ? (
                    <div
                      key={micro.id}
                      className="flex h-[26px] items-center justify-center rounded-md ring-2 ring-[color:var(--color-planning-pill)]"
                      style={{ backgroundColor: cellBg }}
                    >
                      <input
                        ref={inputRef}
                        autoFocus
                        value={editVal}
                        onChange={(e) => setEditVal(e.target.value)}
                        onBlur={() => commitEdit(micro.id, zk, editVal)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitEdit(micro.id, zk, editVal);
                          if (e.key === 'Escape') setEditing(null);
                        }}
                        className="w-full bg-transparent text-center text-2xs font-semibold text-[color:var(--color-text-strong)] outline-none"
                      />
                    </div>
                  ) : (
                    <div
                      key={micro.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        setEditing({ microId: micro.id, zone: zk });
                        setEditVal(totals[zk] ? formatMinutes(totals[zk] ?? 0) : '0:00');
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          setEditing({ microId: micro.id, zone: zk });
                          setEditVal(totals[zk] ? formatMinutes(totals[zk] ?? 0) : '0:00');
                        }
                      }}
                      className="flex h-[26px] cursor-pointer items-center justify-center rounded-md transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--color-planning-pill)]"
                      style={{ backgroundColor: cellBg }}
                    >
                      <span className="text-2xs font-semibold text-[color:var(--color-text-strong)]">
                        {totals[zk] ? formatMinutes(totals[zk]) : '—'}
                      </span>
                    </div>
                  );
                })}
                <div className="flex h-[26px] items-center justify-center rounded-md bg-[color:var(--color-surface-muted)]">
                  <span className="text-2xs font-semibold text-[color:var(--color-text-strong)]">
                    {formatMinutes(rowTotal)}
                  </span>
                </div>
                <div className="flex h-[26px] items-center justify-center">
                  <span className="text-2xs font-semibold text-[color:var(--color-text-muted)]">
                    {pct}%
                  </span>
                </div>
              </div>
            );
          })}

          {/* Separador */}
          <div className="h-px w-full bg-[color:var(--color-border)]" />

          {/* Fila Total */}
          <div className="grid items-center gap-x-[6px]" style={{ gridTemplateColumns: gridCols }}>
            <div className="flex h-[26px] items-center pl-[4px]">
              <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
                {d.zone_total}
              </span>
            </div>
            {allMicros.map(({ micro, totals }) => {
              const colTotal = ZONE_KEYS.reduce((s, z) => s + (totals[z] ?? 0), 0);
              return (
                <div
                  key={micro.id}
                  className="flex h-[26px] items-center justify-center rounded-md bg-[color:var(--color-surface-muted)]"
                >
                  <span className="text-2xs font-semibold text-[color:var(--color-text-strong)]">
                    {formatMinutes(colTotal)}
                  </span>
                </div>
              );
            })}
            <div
              className="flex h-[26px] items-center justify-center rounded-md"
              style={{ backgroundColor: 'var(--color-zone-grand-total)' }}
            >
              <span className="text-2xs font-semibold text-[color:var(--color-text-strong)]">
                {formatMinutes(grandTotal)}
              </span>
            </div>
            <div className="flex h-[26px] items-center justify-center">
              <span className="text-2xs font-semibold text-[color:var(--color-text-strong)]">
                100%
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Utilidades compartidas
// ─────────────────────────────────────────────────────────────────────────────

function CollapsibleHeader({
  title,
  expanded,
  onToggle,
  expandLabel,
  collapseLabel,
}: {
  title: string;
  expanded: boolean;
  onToggle: () => void;
  expandLabel: string;
  collapseLabel: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <Text as="h2" family="display" size="sm" weight="bold" tone="strong">
        {title}
      </Text>
      <button
        type="button"
        onClick={onToggle}
        className="flex items-center gap-[6px] rounded-xl border border-[color:var(--color-border)] py-[7px] pl-[10px] pr-[12px] text-xs font-semibold text-[color:var(--color-text-muted)] transition-colors hover:text-[color:var(--color-text)]"
      >
        <Icon name={expanded ? 'chevron-up' : 'chevron-down'} size={14} />
        {expanded ? collapseLabel : expandLabel}
      </button>
    </div>
  );
}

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
      <Skeleton className="h-20 w-full rounded-[var(--radius-lg)]" />
      <Skeleton className="h-40 w-full rounded-[var(--radius-lg)]" />
      <Skeleton className="h-52 w-full rounded-[var(--radius-lg)]" />
      <Skeleton className="h-64 w-full rounded-[var(--radius-lg)]" />
    </div>
  );
}
