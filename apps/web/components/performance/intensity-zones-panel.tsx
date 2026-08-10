'use client';

// intensity-zones-panel.tsx — zonas de intensidad REALES, editables y persistidas.
//
// Vive en `components/` (capa de composición) y no dentro de `features/performance`
// porque cablea OTRA feature: los datos son de `features/user-profile`
// (GET/PUT /users/me/sports/{sportProfileId}/zones) y la regla B1 prohíbe el import
// cruzado entre features. Mismo patrón que components/monitoring/siku-monitoring-chat.
//
// ── REDISEÑO (Figma 19742:38 «ZONAS · Configuración de zonas de intensidad») ──
// El diseño PIVOTA la tabla: antes había una sección por métrica con una fila por
// zona; ahora hay UNA fila por zona y UNA COLUMNA por métrica, con edición inline
// del rango (DESDE → HASTA) dentro de cada celda y un guardado explícito al pie.
// Ese giro es el valor real del rediseño: un entrenador compara Z3 en pulso y en
// potencia de un vistazo, que es como se leen las zonas en la vida real.
//
// Lo que el diseño pide y el BACKEND NO puede dar hoy — se OMITE en vez de pintar
// botones decorativos (misma doctrina que ya regía este panel):
//  · «Añadir zona» / papelera: no existen POST ni DELETE de zonas. Solo hay PUT de
//    una zona existente. Un botón que no persiste es peor que ningún botón.
//  · «+ Subzona» y las letras A/B/C: el modelo del backend es (metricCode,
//    zoneNumber) — `zoneNumber` es un entero y no hay concepto de subzona. La
//    estructura de datos de aquí ya agrupa por zona, así que si el backend añade
//    subzonas la tabla las absorbe sin rediseño.
//  · Columna «Factor de carga»: el glosario es explícito y el contrato lo repite
//    (Z4 en zones.contract.ts) — la carga es SIEMPRE derivada y jamás se persiste.
//    Inventar aquí un campo persistido la contradiría.
// Las columnas salen de las métricas que DEVUELVE el backend, no de las cuatro
// fijas del mockup: si un deporte solo tiene pulso y potencia, salen dos columnas.
//
// Decisiones que conviene no deshacer sin leer antes:
//  · El PUT devuelve el SET COMPLETO ya persistido (ver Z1 en zones.contract.ts). La
//    mutación siembra la caché con esa respuesta: lo que ves tras guardar viene de la
//    base de datos, no de un optimismo local.
//  · «Guardar zonas» = N PUT secuenciales (uno por zona tocada), porque no existe un
//    endpoint de guardado en lote. Secuencial y no en paralelo a propósito: cada PUT
//    devuelve la lista completa y dos respuestas concurrentes se pisarían en caché.
//  · El PUT exige `zoneName` y `zoneColorHex` no vacíos aunque solo cambie el rango:
//    se reenvían tal cual venían del servidor. Por eso el panel ya no edita nombre ni
//    color — el diseño los saca de la tabla y el color de la pastilla pasa a los
//    tokens `--color-zone-N`, que son la paleta de zona del producto.
//  · Los errores son ESTADO (por fila y de carga), nunca excepciones que tumben la
//    pantalla — CLAUDE.md §3: un 500 del backend no puede dejar la vista en blanco.
//  · El label humano de la métrica ('hr' → "Frecuencia cardiaca") se resuelve aquí:
//    el AppApi no expone hoy ningún catálogo de métricas para el producto
//    (sports-catalog solo publica /metrics/volume). Código desconocido → se muestra
//    el propio código, sin inventar traducción ni unidad.

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  type UpdateIntensityZoneRequest,
  type UserIntensityZone,
  type UserSportProfile,
  pickDefaultSportProfile,
  useSportProfilesQuery,
  useSportZonesQuery,
  useUpdateSportZoneMutation,
} from '@/features/user-profile';
import { PERFORMANCE_DICTIONARIES } from '@/lib/i18n/dictionaries/performance';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { AlertCircle, Check, Loader2, Pencil, X } from 'lucide-react';
import { useMemo, useState } from 'react';

// ─── Helpers de dominio ──────────────────────────────────────────────────────

/** Etiquetas conocidas; lo demás se muestra con su código crudo (no se inventa). */
const METRIC_LABELS: Record<string, string> = {
  hr: 'Frecuencia cardiaca',
  heart_rate: 'Frecuencia cardiaca',
  power: 'Potencia',
  pace: 'Ritmo',
  pace_100m: 'Ritmo /100 m',
  speed: 'Velocidad',
  cadence: 'Cadencia',
  rpe: 'RPE',
};

/**
 * Unidad de cada métrica, tal y como la pinta la cabecera de columna del diseño
 * (ppm, W, km/h…). Sin entrada = sin unidad: preferimos una columna sin sufijo a
 * una unidad inventada que el entrenador lea como verdad.
 */
const METRIC_UNITS: Record<string, string> = {
  hr: 'ppm',
  heart_rate: 'ppm',
  power: 'W',
  speed: 'km/h',
  pace: 'min/km',
  pace_100m: 'min/100 m',
  cadence: 'rpm',
};

/**
 * Orden de columnas del diseño (pulso → potencia → velocidad → ritmo…). El backend
 * ordena por `metricCode` ALFABÉTICAMENTE, que deja 'hr' detrás de 'cadence' y
 * delante de 'pace': legible para una máquina, absurdo para un entrenador.
 */
const METRIC_ORDER = ['hr', 'heart_rate', 'power', 'speed', 'pace', 'pace_100m', 'cadence', 'rpe'];

function metricLabel(metricCode: string): string {
  return METRIC_LABELS[metricCode] ?? metricCode;
}

function metricUnit(metricCode: string): string | null {
  return METRIC_UNITS[metricCode] ?? null;
}

function sportProfileLabel(sport: UserSportProfile): string {
  return sport.sportCode.charAt(0).toUpperCase() + sport.sportCode.slice(1);
}

/**
 * Paleta de zona del producto (tokens `--color-zone-1..5`, ya alineados con el Figma:
 * Z1 verde, Z2 ámbar, Z3 naranja, Z4 rojo, Z5 morado). Fuera de ese rango — Z0 y
 * cualquier zona que el backend numere por encima de 5 — pastilla neutra: es mejor
 * un gris honesto que reciclar un color que en el resto del producto significa otra
 * intensidad.
 */
function zonePillStyle(zoneNumber: number): React.CSSProperties {
  const hasToken = zoneNumber >= 1 && zoneNumber <= 5;
  return {
    backgroundColor: hasToken ? `var(--color-zone-${zoneNumber})` : 'var(--color-border)',
    // Z4/Z5 son fondos oscuros (rojo/morado): el texto de marca no contrasta ahí.
    color: zoneNumber >= 4 && hasToken ? 'var(--color-surface)' : 'var(--color-text-strong)',
  };
}

// ─── Pivote: filas = zona, columnas = métrica ────────────────────────────────

/** Una fila de la tabla: la zona N con su celda por métrica (puede faltar alguna). */
interface ZoneRowModel {
  zoneNumber: number;
  /** Nombre humano de la zona. El backend lo guarda POR MÉTRICA y pueden diferir
   *  ("Recuperación" en pulso, "Recuperación activa" en potencia): se muestra el de
   *  la primera columna, que es la métrica más representativa del deporte. */
  zoneName: string;
  cells: Record<string, UserIntensityZone | undefined>;
}

interface PivotedZones {
  metrics: string[];
  rows: ZoneRowModel[];
}

export function pivotZones(zones: readonly UserIntensityZone[]): PivotedZones {
  const metrics = [...new Set(zones.map((zone) => zone.metricCode))].sort((a, b) => {
    const ia = METRIC_ORDER.indexOf(a);
    const ib = METRIC_ORDER.indexOf(b);
    // Códigos desconocidos van al final, alfabéticos entre ellos.
    if (ia === -1 && ib === -1) return a.localeCompare(b);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

  const byZone = new Map<number, ZoneRowModel>();
  for (const zone of zones) {
    let row = byZone.get(zone.zoneNumber);
    if (!row) {
      row = { zoneNumber: zone.zoneNumber, zoneName: '', cells: {} };
      byZone.set(zone.zoneNumber, row);
    }
    row.cells[zone.metricCode] = zone;
  }

  const rows = [...byZone.values()].sort((a, b) => a.zoneNumber - b.zoneNumber);
  for (const row of rows) {
    const first = metrics.map((metric) => row.cells[metric]).find(Boolean);
    row.zoneName = first?.zoneName ?? '';
  }

  return { metrics, rows };
}

// ─── Borrador de rango (lo único editable) ───────────────────────────────────

interface RangeDraft {
  lowerValue: string;
  upperValue: string;
}

function toDraft(zone: UserIntensityZone): RangeDraft {
  return {
    lowerValue: zone.lowerValue === null ? '' : String(zone.lowerValue),
    upperValue: zone.upperValue === null ? '' : String(zone.upperValue),
  };
}

function sameRange(zone: UserIntensityZone, draft: RangeDraft): boolean {
  const pristine = toDraft(zone);
  return pristine.lowerValue === draft.lowerValue && pristine.upperValue === draft.upperValue;
}

/** '' → null (límite abierto). Coma decimal admitida. `undefined` = no es un número. */
function parseBoundary(raw: string): number | null | undefined {
  const value = raw.trim().replace(',', '.');
  if (value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

/**
 * Cuerpo del PUT. Nombre y color viajan TAL CUAL vinieron del servidor: son
 * obligatorios en el request aunque el rediseño ya no los edite (ver cabecera).
 * Valida FORMA, no reglas de dominio: el backend no impone lower <= upper ni
 * continuidad entre zonas, así que aquí tampoco se inventan (ver Z3 del contrato).
 */
function buildBody(
  zone: UserIntensityZone,
  draft: RangeDraft,
): UpdateIntensityZoneRequest | undefined {
  const lowerValue = parseBoundary(draft.lowerValue);
  const upperValue = parseBoundary(draft.upperValue);
  if (lowerValue === undefined || upperValue === undefined) return undefined;
  return {
    zoneName: zone.zoneName,
    zoneColorHex: zone.zoneColorHex.trim().toUpperCase(),
    lowerValue,
    upperValue,
  };
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message.trim().length > 0 ? error.message : fallback;
}

/** Rango legible para la celda en reposo: «120 – 145», «≥ 169», «< 113», «—». */
export function formatRange(zone: UserIntensityZone | undefined, draft?: RangeDraft): string {
  const lower = draft ? draft.lowerValue.trim() : (zone?.lowerValue?.toString() ?? '');
  const upper = draft ? draft.upperValue.trim() : (zone?.upperValue?.toString() ?? '');
  if (!zone) return '';
  if (lower === '' && upper === '') return '—';
  if (lower === '') return `< ${upper}`;
  if (upper === '') return `≥ ${lower}`;
  return `${lower} – ${upper}`;
}

// ─── Panel ───────────────────────────────────────────────────────────────────

export function IntensityZonesPanel() {
  const dict = useDict(PERFORMANCE_DICTIONARIES);

  const sportsQuery = useSportProfilesQuery();
  const sports = useMemo(() => sportsQuery.data ?? [], [sportsQuery.data]);

  const [pickedProfileId, setPickedProfileId] = useState<string | null>(null);
  const activeProfile =
    sports.find((sport) => sport.sportProfileId === pickedProfileId) ??
    pickDefaultSportProfile(sports);
  const sportProfileId = activeProfile?.sportProfileId ?? null;

  const zonesQuery = useSportZonesQuery(sportProfileId);
  const zones = useMemo(() => zonesQuery.data ?? [], [zonesQuery.data]);
  const { metrics, rows } = useMemo(() => pivotZones(zones), [zones]);

  // Borradores por zona: SOLO existen mientras el rango difiere de lo persistido.
  // Al guardar se eliminan y la celda vuelve a leer del servidor — sin copias
  // divergentes que hagan creer al usuario que guardó algo que no guardó.
  const [drafts, setDrafts] = useState<Record<string, RangeDraft>>({});
  // Celda con el editor inline abierto (zoneId) y su valor en curso. Se separa de
  // `drafts` para que ✕ cancele la edición SIN tirar un cambio ya aceptado con ✓.
  const [editingZoneId, setEditingZoneId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<RangeDraft>({ lowerValue: '', upperValue: '' });
  const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
  const [savedZoneIds, setSavedZoneIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const mutation = useUpdateSportZoneMutation();

  const dirtyZoneIds = Object.keys(drafts);
  const dirtyCount = dirtyZoneIds.length;

  const resetEditingState = () => {
    setDrafts({});
    setRowErrors({});
    setSavedZoneIds([]);
    setEditingZoneId(null);
    setSaveError(null);
  };

  const openCell = (zone: UserIntensityZone) => {
    setSavedZoneIds([]);
    setSaveError(null);
    setEditingZoneId(zone.zoneId);
    setEditValue(drafts[zone.zoneId] ?? toDraft(zone));
  };

  /** ✓ — acepta el rango en el borrador local. Todavía NO viaja al backend. */
  const commitCell = (zone: UserIntensityZone) => {
    if (
      parseBoundary(editValue.lowerValue) === undefined ||
      parseBoundary(editValue.upperValue) === undefined
    ) {
      setRowErrors((prev) => ({ ...prev, [zone.zoneId]: dict.zones_number_invalid }));
      return;
    }
    setRowErrors((prev) => {
      const { [zone.zoneId]: _cleared, ...rest } = prev;
      return rest;
    });
    setDrafts((prev) => {
      const next = { ...prev };
      // Volver al valor original NO deja un borrador colgando: si no cambia nada,
      // no hay nada que guardar y la barra de acciones no debe encenderse.
      if (sameRange(zone, editValue)) delete next[zone.zoneId];
      else next[zone.zoneId] = { ...editValue };
      return next;
    });
    setEditingZoneId(null);
  };

  /**
   * «Guardar zonas» — N PUT SECUENCIALES (no hay endpoint en lote). Secuencial a
   * propósito: cada PUT responde con la lista completa y la mutación siembra la
   * caché con ella; en paralelo, dos respuestas se pisarían y la tabla mostraría
   * un estado que nunca existió en la base de datos.
   */
  const saveAll = async () => {
    if (!sportProfileId || dirtyCount === 0 || saving) return;
    setSaving(true);
    setSaveError(null);
    setSavedZoneIds([]);

    const saved: string[] = [];
    const failures: Record<string, string> = {};

    for (const zoneId of dirtyZoneIds) {
      const zone = zones.find((candidate) => candidate.zoneId === zoneId);
      const draft = drafts[zoneId];
      if (!zone || !draft) continue;

      const body = buildBody(zone, draft);
      if (!body) {
        failures[zoneId] = dict.zones_number_invalid;
        continue;
      }

      try {
        await mutation.mutateAsync({ sportProfileId, zoneId, body });
        saved.push(zoneId);
      } catch (error) {
        failures[zoneId] = errorMessage(error, dict.zones_load_error_title);
      }
    }

    setDrafts((prev) => {
      const next = { ...prev };
      for (const zoneId of saved) delete next[zoneId];
      return next;
    });
    setRowErrors(failures);
    setSavedZoneIds(saved);
    setSaveError(Object.keys(failures).length > 0 ? dict.zones_save_partial_error : null);
    setSaving(false);
  };

  // ── Estados de carga / vacío / error (estado, nunca excepción) ─────────────

  if (sportsQuery.isPending || (Boolean(sportProfileId) && zonesQuery.isPending)) {
    return <PanelShell>{<PanelNotice>{dict.zones_loading}</PanelNotice>}</PanelShell>;
  }

  if (sportsQuery.isError) {
    return (
      <PanelShell>
        <LoadFailure
          title={dict.zones_load_error_title}
          message={errorMessage(sportsQuery.error, dict.zones_load_error_title)}
          retryLabel={dict.zones_retry}
          onRetry={() => void sportsQuery.refetch()}
        />
      </PanelShell>
    );
  }

  if (sports.length === 0) {
    return <PanelShell>{<PanelNotice>{dict.zones_no_sports}</PanelNotice>}</PanelShell>;
  }

  // Cabecera + filas comparten plantilla de columnas para que la rejilla case:
  // ZONA · una columna por métrica · columna de estado (el hueco que en el diseño
  // ocupa la papelera, aquí con el feedback de guardado de la fila) · sobrante.
  //
  // Las columnas van ACOTADAS (max 250px, como los 208px del Figma) en vez de a
  // `1fr`: con dos métricas, repartir 1300px deja un «113 – 132» flotando en una
  // caja de 350px y la tabla deja de leerse como tabla. El sobrante se va a una
  // última columna vacía, así la banda de cabecera sigue ocupando todo el ancho.
  const metricCount = Math.max(metrics.length, 1);
  const gridTemplate = `minmax(140px, 220px) repeat(${metricCount}, minmax(150px, 250px)) 76px minmax(0, 1fr)`;
  const tableMinWidth = 226 + metricCount * 165;

  return (
    <section
      data-component-id="CMP-R016-IntensityZonesPanel"
      className="flex flex-col overflow-hidden rounded-xl border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)]"
    >
      {/* cabecera — título + deporte activo (Figma 19742:39) */}
      <header className="flex items-center gap-4 px-6 pb-4 pt-5">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="text-lg font-black leading-tight text-[color:var(--color-text-strong)]">
            {dict.zones_panel_title}
          </h3>
          <p className="truncate text-sm text-[color:var(--color-text-muted)]">
            {activeProfile ? sportProfileLabel(activeProfile) : ''}
          </p>
        </div>
      </header>

      {/* regla — explica la mecánica de edición antes de que el usuario la descubra */}
      <p className="bg-[color:var(--color-surface-muted)] px-6 py-3 text-xs text-[color:var(--color-text-muted)]">
        {dict.zones_rule_hint}
      </p>

      {/* barra de herramientas — resumen + selector de deporte */}
      <div className="flex flex-wrap items-center gap-3 px-6 pb-3 pt-4">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-base font-bold text-[color:var(--color-text-strong)]">
            {dict.zones_table_title}
          </span>
          <span className="text-xs text-[color:var(--color-text-muted)]">
            {`${rows.length} ${dict.zones_summary_zones} · ${metrics.length} ${dict.zones_summary_metrics}`}
            {dirtyCount > 0 && ` · ${dirtyCount} ${dict.zones_summary_pending}`}
          </span>
        </div>

        {sports.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-label)]">
              {dict.zones_sport_profile_label}
            </span>
            <ul className="flex flex-wrap gap-1.5">
              {sports.map((sport) => {
                const isActive = sport.sportProfileId === sportProfileId;
                return (
                  <li key={sport.sportProfileId}>
                    <button
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => {
                        setPickedProfileId(sport.sportProfileId);
                        resetEditingState();
                      }}
                      className={cn(
                        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors',
                        isActive
                          ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
                          : 'border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)]',
                      )}
                    >
                      {sportProfileLabel(sport)}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>

      {/* tabla */}
      <div className="px-6 pb-1">
        {zonesQuery.isError ? (
          <LoadFailure
            title={dict.zones_load_error_title}
            message={errorMessage(zonesQuery.error, dict.zones_load_error_title)}
            retryLabel={dict.zones_retry}
            onRetry={() => void zonesQuery.refetch()}
          />
        ) : rows.length === 0 ? (
          <PanelNotice>{dict.zones_empty}</PanelNotice>
        ) : (
          // La tabla scrolla DENTRO de su caja: la página nunca desborda en horizontal
          // por muchas métricas que tenga el deporte.
          <div className="overflow-x-auto">
            <div style={{ minWidth: `${tableMinWidth}px` }}>
              <div
                className="grid items-center rounded-md bg-[color:var(--color-surface-muted)] px-3 py-2"
                style={{ gridTemplateColumns: gridTemplate }}
              >
                <span className="text-2xs font-bold uppercase tracking-widest text-[color:var(--color-label)]">
                  {dict.zones_column_zone}
                </span>
                {metrics.map((metric) => {
                  const unit = metricUnit(metric);
                  return (
                    <span key={metric} className="flex items-baseline gap-1 pr-2.5">
                      <span className="truncate text-2xs font-bold uppercase tracking-widest text-[color:var(--color-label)]">
                        {metricLabel(metric)}
                      </span>
                      {unit && (
                        <span className="shrink-0 font-mono text-2xs text-[color:var(--color-label)]">
                          {unit}
                        </span>
                      )}
                    </span>
                  );
                })}
                <span aria-hidden />
                <span aria-hidden />
              </div>

              <ul>
                {rows.map((row) => (
                  <ZoneRow
                    key={row.zoneNumber}
                    row={row}
                    metrics={metrics}
                    gridTemplate={gridTemplate}
                    drafts={drafts}
                    rowErrors={rowErrors}
                    savedZoneIds={savedZoneIds}
                    editingZoneId={editingZoneId}
                    editValue={editValue}
                    saving={saving}
                    dict={dict}
                    onOpenCell={openCell}
                    onEditValue={setEditValue}
                    onCommitCell={commitCell}
                    onCancelCell={() => setEditingZoneId(null)}
                  />
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* pie — el guardado es explícito, como dice el diseño */}
      <footer className="mt-3 flex flex-wrap items-center gap-2.5 border-t border-[color:var(--color-border-soft)] px-6 pb-4 pt-4">
        <p
          aria-live="polite"
          className={cn(
            'min-w-0 flex-1 text-xs',
            saveError
              ? 'text-[color:var(--color-danger)]'
              : savedZoneIds.length > 0
                ? 'text-[color:var(--color-success)]'
                : 'text-[color:var(--color-text-faint)]',
          )}
        >
          {saveError ??
            (savedZoneIds.length > 0
              ? dict.zones_saved
              : dirtyCount > 0
                ? dict.zones_unsaved
                : dict.zones_footer_hint)}
        </p>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={dirtyCount === 0 || saving}
          onClick={resetEditingState}
        >
          {dict.zones_discard_all}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="primary"
          disabled={dirtyCount === 0 || saving}
          onClick={() => void saveAll()}
        >
          {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
          {saving ? dict.zones_saving : dict.zones_save_all}
        </Button>
      </footer>
    </section>
  );
}

// ─── Sub-componentes ─────────────────────────────────────────────────────────

type ZonesDict = (typeof PERFORMANCE_DICTIONARIES)['es'];

/** Carcasa del panel para los estados en los que aún no hay tabla que pintar. */
function PanelShell({ children }: { children: React.ReactNode }) {
  return (
    <section
      data-component-id="CMP-R016-IntensityZonesPanel"
      className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] p-6"
    >
      {children}
    </section>
  );
}

function PanelNotice({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-md border border-dashed border-[color:var(--color-border)] px-3 py-6 text-center text-xs text-[color:var(--color-text-muted)]">
      {children}
    </p>
  );
}

function LoadFailure({
  title,
  message,
  retryLabel,
  onRetry,
}: {
  title: string;
  message: string;
  retryLabel: string;
  onRetry: () => void;
}) {
  return (
    <Alert tone="danger" title={title}>
      <span className="flex flex-wrap items-center gap-3">
        <span>{message}</span>
        <Button type="button" size="sm" variant="secondary" onClick={onRetry}>
          {retryLabel}
        </Button>
      </span>
    </Alert>
  );
}

function ZoneRow({
  row,
  metrics,
  gridTemplate,
  drafts,
  rowErrors,
  savedZoneIds,
  editingZoneId,
  editValue,
  saving,
  dict,
  onOpenCell,
  onEditValue,
  onCommitCell,
  onCancelCell,
}: {
  row: ZoneRowModel;
  metrics: string[];
  gridTemplate: string;
  drafts: Record<string, RangeDraft>;
  rowErrors: Record<string, string>;
  savedZoneIds: string[];
  editingZoneId: string | null;
  editValue: RangeDraft;
  saving: boolean;
  dict: ZonesDict;
  onOpenCell: (zone: UserIntensityZone) => void;
  onEditValue: (value: RangeDraft) => void;
  onCommitCell: (zone: UserIntensityZone) => void;
  onCancelCell: () => void;
}) {
  // Estado de la FILA = agregado de sus celdas; la columna de estado es una sola.
  const rowZones = metrics
    .map((metric) => row.cells[metric])
    .filter(Boolean) as UserIntensityZone[];
  const rowError = rowZones.map((zone) => rowErrors[zone.zoneId]).find(Boolean);
  const rowDirty = rowZones.some((zone) => zone.zoneId in drafts);
  const rowSaved = rowZones.some((zone) => savedZoneIds.includes(zone.zoneId));

  return (
    <li className="border-b border-[color:var(--color-border-soft)] last:border-b-0">
      <div
        className="grid items-start px-3 py-2.5"
        style={{ gridTemplateColumns: gridTemplate }}
        data-zone-number={row.zoneNumber}
      >
        <div className="flex min-w-0 items-center gap-2.5 self-center pr-3">
          <span
            style={zonePillStyle(row.zoneNumber)}
            className="inline-flex h-8 w-10 shrink-0 items-center justify-center rounded-md text-xs font-black"
          >
            {`Z${row.zoneNumber}`}
          </span>
          <span className="min-w-0 truncate text-sm font-bold text-[color:var(--color-text-strong)]">
            {row.zoneName}
          </span>
        </div>

        {metrics.map((metric) => {
          const zone = row.cells[metric];
          if (!zone) {
            // El deporte no define esa zona para esa métrica: hueco explícito, no
            // una celda vacía que parezca un fallo de carga.
            return (
              <span
                key={metric}
                className="mr-2.5 flex h-9 items-center justify-center rounded-md border border-dashed border-[color:var(--color-border)] font-mono text-xs text-[color:var(--color-text-faint)]"
              >
                —
              </span>
            );
          }
          return (
            <div key={metric} className="mr-2.5">
              <MetricCell
                zone={zone}
                unit={metricUnit(metric)}
                metricName={metricLabel(metric)}
                draft={drafts[zone.zoneId]}
                editing={editingZoneId === zone.zoneId}
                editValue={editValue}
                disabled={saving}
                dict={dict}
                onOpen={() => onOpenCell(zone)}
                onEditValue={onEditValue}
                onCommit={() => onCommitCell(zone)}
                onCancel={onCancelCell}
              />
            </div>
          );
        })}

        <span className="flex h-9 items-center justify-end self-center gap-1.5">
          {rowError ? (
            <span
              title={rowError}
              className="inline-flex items-center gap-1 text-[color:var(--color-danger)]"
            >
              <AlertCircle className="h-4 w-4" aria-hidden />
              <span className="sr-only">{rowError}</span>
            </span>
          ) : rowSaved ? (
            <span className="inline-flex items-center gap-1 text-[color:var(--color-success)]">
              <Check className="h-4 w-4" aria-hidden />
              <span className="sr-only">{dict.zones_saved}</span>
            </span>
          ) : rowDirty ? (
            <span className="inline-flex items-center gap-1 text-[color:var(--color-text-faint)]">
              <Pencil className="h-3.5 w-3.5" aria-hidden />
              <span className="sr-only">{dict.zones_unsaved}</span>
            </span>
          ) : null}
        </span>
        {/* Sobrante de la rejilla: mantiene las columnas acotadas sin romper la
            alineación entre cabecera y filas. */}
        <span aria-hidden />
      </div>
    </li>
  );
}

/**
 * Celda de métrica. Dos estados, tal cual el diseño:
 *  · reposo — pastilla gris con el rango en mono, clicable para editar;
 *  · edición — caja con borde fuerte, DESDE → HASTA, unidad y ✓ / ✕.
 */
function MetricCell({
  zone,
  unit,
  metricName,
  draft,
  editing,
  editValue,
  disabled,
  dict,
  onOpen,
  onEditValue,
  onCommit,
  onCancel,
}: {
  zone: UserIntensityZone;
  unit: string | null;
  metricName: string;
  draft?: RangeDraft;
  editing: boolean;
  editValue: RangeDraft;
  disabled: boolean;
  dict: ZonesDict;
  onOpen: () => void;
  onEditValue: (value: RangeDraft) => void;
  onCommit: () => void;
  onCancel: () => void;
}) {
  const cellLabel = `${metricName} · Z${zone.zoneNumber}`;
  const inputClass =
    'w-full min-w-0 rounded-sm border border-[color:var(--color-card-border)] bg-[color:var(--color-surface-muted)] px-2 py-1.5 font-mono text-sm font-bold tabular-nums text-[color:var(--color-text-strong)] outline-none focus:border-[color:var(--color-text-strong)]';

  if (!editing) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={onOpen}
        aria-label={`${dict.zones_edit_cell} · ${cellLabel}`}
        title={dict.zones_open_boundary_hint}
        className={cn(
          'flex h-9 w-full items-center rounded-md border px-3 text-left font-mono text-sm tabular-nums transition-colors',
          draft
            ? // Tocada pero sin guardar: el borde de marca lo dice sin gritar.
              'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
            : 'border-transparent bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)] hover:border-[color:var(--color-card-border)]',
        )}
      >
        {formatRange(zone, draft)}
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-1.5 rounded-md border-2 border-[color:var(--color-text-strong)] bg-[color:var(--color-surface)] px-2.5 py-2">
      <div className="flex items-end gap-2">
        <label className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-3xs font-bold uppercase tracking-widest text-[color:var(--color-label)]">
            {dict.zones_lower_label}
          </span>
          <input
            type="text"
            inputMode="decimal"
            autoFocus
            value={editValue.lowerValue}
            aria-label={`${dict.zones_lower_label} · ${cellLabel}`}
            onChange={(event) => onEditValue({ ...editValue, lowerValue: event.target.value })}
            className={inputClass}
          />
        </label>
        <span aria-hidden className="pb-2 text-xs text-[color:var(--color-label)]">
          →
        </span>
        <label className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-3xs font-bold uppercase tracking-widest text-[color:var(--color-label)]">
            {dict.zones_upper_label}
          </span>
          <input
            type="text"
            inputMode="decimal"
            value={editValue.upperValue}
            aria-label={`${dict.zones_upper_label} · ${cellLabel}`}
            onChange={(event) => onEditValue({ ...editValue, upperValue: event.target.value })}
            className={inputClass}
          />
        </label>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="min-w-0 flex-1 truncate font-mono text-2xs text-[color:var(--color-label)]">
          {unit ?? ''}
        </span>
        <button
          type="button"
          onClick={onCommit}
          aria-label={`${dict.zones_apply_cell} · ${cellLabel}`}
          className="inline-flex h-6 w-7 items-center justify-center rounded-sm bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)]"
        >
          <Check className="h-3.5 w-3.5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={onCancel}
          aria-label={`${dict.zones_cancel_cell} · ${cellLabel}`}
          className="inline-flex h-6 w-7 items-center justify-center rounded-sm border border-[color:var(--color-card-border)] text-[color:var(--color-text-muted)]"
        >
          <X className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>
    </div>
  );
}
