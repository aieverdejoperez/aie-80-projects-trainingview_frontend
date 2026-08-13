'use client';

// intensity-zones-panel.tsx — «Configuración de zonas de intensidad» (Figma 19742:38).
//
// Vive en `components/` (capa de composición) y no dentro de `features/performance`
// porque cablea OTRA feature: los datos son de `features/user-profile`
// (GET/PUT/POST/DELETE /users/me/sports/{sportProfileId}/zones…) y la regla B1
// prohíbe el import cruzado entre features. Mismo patrón que
// components/monitoring/siku-monitoring-chat.
//
// ── QUÉ ES ────────────────────────────────────────────────────────────────────
// Un MODAL a pantalla completa, no una tarjeta incrustada: el diseño lo dibuja como
// overlay de 1120 px con su propia cabecera, su regla, su tabla, su pie y su ✕. Su
// disparador vive en la pestaña «Zonas y perfil» de performance-view.
//
// La tabla está PIVOTADA: una fila por SUBZONA y una columna por MÉTRICA (factor de
// carga, pulso, potencia, velocidad). Un entrenador compara Z3 en pulso y en potencia
// de un vistazo, que es como se leen las zonas en la vida real. Las filas se agrupan
// bajo una BANDA por zona con su pastilla de color y su recuento de subzonas.
//
// ── LAS LETRAS SE PONEN SOLAS ─────────────────────────────────────────────────
// A/B/C no son un dato: son una función de la posición (`subzoneLabel` en el
// contrato). Una zona con una sola subzona se muestra «Z1»; al añadir la segunda,
// las dos pasan a «Z1A» y «Z1B» sin que nadie renombre nada, y al borrar una vuelven
// a ser «Z1». El backend guarda `sequenceOrder`, jamás la letra (Z6 del contrato).
//
// ── FRONTEND-FIRST ────────────────────────────────────────────────────────────
// El backend solo ofrece una mutación: ReplaceSportZones (PUT de todo el JSONB).
// Alta/baja de zona y subzonas modifican el array en memoria y lanzan un PUT completo.
//
// Decisiones que conviene no deshacer sin leer antes:
//  · TODOS los verbos devuelven el SET COMPLETO ya persistido (Z1 del contrato). Las
//    mutaciones siembran la caché con esa respuesta: lo que ves tras guardar —o tras
//    añadir o borrar— viene de la base de datos, no de un optimismo local.
//  · EDITAR es diferido (borrador local + «Guardar zonas» en lote); la ESTRUCTURA
//    —añadir zona, añadir subzona, borrar fila— viaja al instante.
//  · Solapes y rangos invertidos son AVISO, no bloqueo — lo dice el pie del diseño.
//    El backend tampoco impone la invariante (Z3 del contrato) y bloquear aquí lo
//    que allí se acepta deja al entrenador sin poder guardar un estado legítimo.
//  · Los errores son ESTADO, nunca excepciones que tumben la pantalla — CLAUDE.md §3.

import { Icon } from '@/components/ui/icon';
import {
  type UserIntensityZone,
  type UserIntensityZoneMetricRange,
  type UserSportProfile,
  pickDefaultSportProfile,
  subzoneLabel,
  useReplaceSportZonesMutation,
  useSportProfilesQuery,
  useSportZonesQuery,
} from '@/features/user-profile';
import { PERFORMANCE_DICTIONARIES } from '@/lib/i18n/dictionaries/performance';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import {
  Alert,
  Button,
  IntensityZonesMatrixTable,
  type MatrixMetricColumn,
  type MatrixSubzoneRow,
  type MatrixZoneGroup,
  type RangeBoundaryValue,
} from '@/shared/ui';
import { useMemo, useState } from 'react';

type ZonesDict = (typeof PERFORMANCE_DICTIONARIES)['es'];

// ─── Métricas ────────────────────────────────────────────────────────────────

const METRIC_ORDER = [
  'load_factor',
  'hr',
  'heart_rate',
  'power',
  'speed',
  'pace',
  'pace_100m',
  'cadence',
  'rpe',
];

const METRIC_DICT_KEYS: Record<string, keyof ZonesDict> = {
  load_factor: 'zones_metric_load_factor',
  hr: 'zones_metric_hr',
  heart_rate: 'zones_metric_hr',
  power: 'zones_metric_power',
  speed: 'zones_metric_speed',
  pace: 'zones_metric_pace',
  pace_100m: 'zones_metric_pace_100m',
  cadence: 'zones_metric_cadence',
  rpe: 'zones_metric_rpe',
};

const METRIC_UNITS: Record<string, string> = {
  load_factor: 'uds',
  hr: 'ppm',
  heart_rate: 'ppm',
  power: 'W',
  speed: 'km/h',
  pace: 'min/km',
  pace_100m: 'min/100 m',
  cadence: 'rpm',
};

function metricLabel(metricCode: string, dict: ZonesDict): string {
  const key = METRIC_DICT_KEYS[metricCode];
  return key ? dict[key] : metricCode;
}

function metricUnit(metricCode: string): string | null {
  return METRIC_UNITS[metricCode] ?? null;
}

function sportProfileLabel(sport: UserSportProfile): string {
  return sport.sportCode.charAt(0).toUpperCase() + sport.sportCode.slice(1);
}

function zonePillStyle(zoneNumber: number): React.CSSProperties {
  const hasToken = zoneNumber >= 1 && zoneNumber <= 5;
  return {
    backgroundColor: hasToken ? `var(--color-zone-${zoneNumber})` : 'var(--color-border)',
    color: zoneNumber >= 4 && hasToken ? 'var(--color-surface)' : 'var(--color-on-zone)',
  };
}

// ─── Pivote: grupos de zona → filas de subzona → celdas por métrica ──────────

export interface SubzoneRowModel {
  zoneNumber: number;
  sequenceOrder: number;
  label: string;
  zone: UserIntensityZone;
}

export interface ZoneGroupModel {
  zoneNumber: number;
  rows: SubzoneRowModel[];
}

export interface PivotedZones {
  metrics: string[];
  groups: ZoneGroupModel[];
  subzoneCount: number;
}

export function pivotZones(zones: readonly UserIntensityZone[]): PivotedZones {
  const metricsSet = new Set<string>();
  for (const z of zones) {
    for (const mr of z.metricRanges) {
      metricsSet.add(mr.metricCode);
    }
  }
  const metrics = [...metricsSet].sort((a, b) => {
    const ia = METRIC_ORDER.indexOf(a);
    const ib = METRIC_ORDER.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

  const byZone = new Map<number, UserIntensityZone[]>();
  for (const zone of zones) {
    let list = byZone.get(zone.zoneNumber);
    if (!list) {
      list = [];
      byZone.set(zone.zoneNumber, list);
    }
    list.push(zone);
  }

  const groups: ZoneGroupModel[] = [...byZone.entries()]
    .sort(([a], [b]) => a - b)
    .map(([zoneNumber, subzones]) => {
      const sorted = [...subzones].sort((a, b) => a.sequenceOrder - b.sequenceOrder);
      const rows: SubzoneRowModel[] = sorted.map((zone) => ({
        zoneNumber,
        sequenceOrder: zone.sequenceOrder,
        label: subzoneLabel(zoneNumber, zone.sequenceOrder, sorted.length),
        zone,
      }));
      return { zoneNumber, rows };
    });

  return {
    metrics,
    groups,
    subzoneCount: zones.length,
  };
}

// ─── Borrador de rango ───────────────────────────────────────────────────────

interface RangeDraft {
  lowerValue: string;
  upperValue: string;
}

function toDraft(range?: UserIntensityZoneMetricRange): RangeDraft {
  if (!range) return { lowerValue: '', upperValue: '' };
  return {
    lowerValue: range.lowerValue === null ? '' : String(range.lowerValue),
    upperValue: range.upperValue === null ? '' : String(range.upperValue),
  };
}

function sameRange(range: UserIntensityZoneMetricRange | undefined, draft: RangeDraft): boolean {
  const pristine = toDraft(range);
  return pristine.lowerValue === draft.lowerValue && pristine.upperValue === draft.upperValue;
}

function parseBoundary(raw: string): number | null | undefined {
  const value = raw.trim().replace(',', '.');
  if (value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message.trim().length > 0 ? error.message : fallback;
}

export function formatRange(
  range: UserIntensityZoneMetricRange | undefined,
  draft?: RangeDraft,
): string {
  if (!range && !draft) return '—';
  const lower = draft ? draft.lowerValue.trim() : (range?.lowerValue?.toString() ?? '');
  const upper = draft ? draft.upperValue.trim() : (range?.upperValue?.toString() ?? '');
  if (lower === '' && upper === '') return '—';
  if (lower === '') return `< ${upper}`;
  if (upper === '') return `≥ ${lower}`;
  return `${lower} – ${upper}`;
}

export function hasRangeWarnings(
  zones: readonly UserIntensityZone[],
  drafts: Record<string, Record<string, RangeDraft>>,
): boolean {
  const effective = zones.flatMap((zone) =>
    zone.metricRanges.map((mr) => {
      const draft = drafts[zone.zoneId]?.[mr.metricCode];
      return {
        metricCode: mr.metricCode,
        zoneNumber: zone.zoneNumber,
        sequenceOrder: zone.sequenceOrder,
        lower: draft ? parseBoundary(draft.lowerValue) : mr.lowerValue,
        upper: draft ? parseBoundary(draft.upperValue) : mr.upperValue,
      };
    }),
  );

  for (const row of effective) {
    if (typeof row.lower === 'number' && typeof row.upper === 'number' && row.lower > row.upper) {
      return true;
    }
  }

  const byMetric = new Map<string, typeof effective>();
  for (const row of effective) {
    const bucket = byMetric.get(row.metricCode) ?? [];
    bucket.push(row);
    byMetric.set(row.metricCode, bucket);
  }
  for (const bucket of byMetric.values()) {
    const ordered = [...bucket].sort(
      (a, b) => a.zoneNumber - b.zoneNumber || a.sequenceOrder - b.sequenceOrder,
    );
    for (let index = 1; index < ordered.length; index += 1) {
      const previous = ordered[index - 1]!;
      const current = ordered[index]!;
      if (
        typeof previous.upper === 'number' &&
        typeof current.lower === 'number' &&
        current.lower < previous.upper
      ) {
        return true;
      }
    }
  }
  return false;
}

// ─── Panel ───────────────────────────────────────────────────────────────────

export function IntensityZonesPanel() {
  const dict = useDict(PERFORMANCE_DICTIONARIES);

  return (
    <section
      data-component-id="CMP-R016-IntensityZonesPanel"
      className="flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)]"
    >
      <PanelBody dict={dict} />
    </section>
  );
}

function PanelBody({ dict }: { dict: ZonesDict }) {
  const sportsQuery = useSportProfilesQuery();
  const sports = useMemo(() => sportsQuery.data ?? [], [sportsQuery.data]);

  const [pickedProfileId, setPickedProfileId] = useState<string | null>(null);
  const activeProfile =
    sports.find((sport) => sport.sportProfileId === pickedProfileId) ??
    pickDefaultSportProfile(sports);
  const sportProfileId = activeProfile?.sportProfileId ?? null;

  const zonesQuery = useSportZonesQuery(sportProfileId);
  const zones = useMemo(() => zonesQuery.data ?? [], [zonesQuery.data]);
  const { metrics, groups, subzoneCount } = useMemo(() => pivotZones(zones), [zones]);

  const [drafts, setDrafts] = useState<Record<string, Record<string, RangeDraft>>>({});
  const [editingCellId, setEditingCellId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<RangeDraft>({
    lowerValue: '',
    upperValue: '',
  });
  const [cellError, setCellError] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState<number[]>([]);
  const [saved, setSaved] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const saveMutation = useReplaceSportZonesMutation();

  const busy = saveMutation.isPending;

  const liveDrafts = useMemo(() => {
    const alive: Record<string, Record<string, RangeDraft>> = {};
    for (const zone of zones) {
      const zoneDrafts = drafts[zone.zoneId];
      if (zoneDrafts) {
        for (const mr of zone.metricRanges) {
          const draft = zoneDrafts[mr.metricCode];
          if (draft && !sameRange(mr, draft)) {
            if (!alive[zone.zoneId]) alive[zone.zoneId] = {};
            alive[zone.zoneId]![mr.metricCode] = draft;
          }
        }
      }
    }
    return alive;
  }, [zones, drafts]);

  const dirtyCount = Object.keys(liveDrafts).reduce(
    (acc, zId) => acc + Object.keys(liveDrafts[zId]!).length,
    0,
  );
  const warn = useMemo(() => hasRangeWarnings(zones, liveDrafts), [zones, liveDrafts]);

  const resetEditingState = () => {
    setDrafts({});
    setEditingCellId(null);
    setCellError(null);
    setSaved(false);
    setActionError(null);
  };

  const getCellId = (zoneId: string, metricCode: string) => `${zoneId}__${metricCode}`;

  const openCell = (zone: UserIntensityZone, metricCode: string) => {
    setSaved(false);
    setCellError(null);
    setEditingCellId(getCellId(zone.zoneId, metricCode));
    const range = zone.metricRanges.find((r) => r.metricCode === metricCode);
    setEditValue(liveDrafts[zone.zoneId]?.[metricCode] ?? toDraft(range));
  };

  const commitCell = (zone: UserIntensityZone, metricCode: string) => {
    if (
      parseBoundary(editValue.lowerValue) === undefined ||
      parseBoundary(editValue.upperValue) === undefined
    ) {
      setCellError(dict.zones_number_invalid);
      return;
    }
    setCellError(null);
    setDrafts((prev) => {
      const next = { ...prev };
      const range = zone.metricRanges.find((r) => r.metricCode === metricCode);
      if (sameRange(range, editValue)) {
        if (next[zone.zoneId]) {
          const nextZone = { ...next[zone.zoneId]! };
          delete nextZone[metricCode];
          if (Object.keys(nextZone).length === 0) delete next[zone.zoneId];
          else next[zone.zoneId] = nextZone;
        }
      } else {
        if (!next[zone.zoneId]) next[zone.zoneId] = {};
        next[zone.zoneId] = {
          ...next[zone.zoneId]!,
          [metricCode]: { ...editValue },
        };
      }
      return next;
    });
    setEditingCellId(null);
  };

  const runStructural = async (action: () => Promise<unknown>) => {
    setActionError(null);
    setSaved(false);
    try {
      await action();
    } catch (error) {
      setActionError(errorMessage(error, dict.zones_structure_error));
    }
  };

  const handleAddZone = () => {
    if (!sportProfileId) return;
    const newZoneNumber =
      groups.length > 0 ? Math.max(0, ...groups.map((g) => g.zoneNumber)) + 1 : 1;
    const newZoneId = crypto.randomUUID();
    const newZone: UserIntensityZone = {
      zoneId: newZoneId,
      sequenceOrder: 0,
      zoneNumber: newZoneNumber,
      subzoneCode: null,
      label: subzoneLabel(newZoneNumber, 0, 1),
      colorHex: '#808080',
      loadFactor: 1.0,
      metricRanges: metrics.map((m) => ({
        metricId: crypto.randomUUID(),
        metricCode: m,
        lowerValue: null,
        upperValue: null,
      })),
    };
    const updatedZones = [...zones, newZone];
    void runStructural(() =>
      saveMutation.mutateAsync({
        sportProfileId,
        body: { zones: updatedZones },
      }),
    );
  };

  const handleAddSubzone = (zoneNumber: number) => {
    if (!sportProfileId) return;
    const existingSubzones = zones
      .filter((z) => z.zoneNumber === zoneNumber)
      .sort((a, b) => a.sequenceOrder - b.sequenceOrder);
    const newSequenceOrder =
      existingSubzones.length > 0
        ? Math.max(...existingSubzones.map((z) => z.sequenceOrder)) + 1
        : 0;
    const newZone: UserIntensityZone = {
      zoneId: crypto.randomUUID(),
      sequenceOrder: newSequenceOrder,
      zoneNumber: zoneNumber,
      subzoneCode: null,
      label: subzoneLabel(zoneNumber, newSequenceOrder, existingSubzones.length + 1),
      colorHex: existingSubzones[0]?.colorHex ?? '#808080',
      loadFactor: 1.0,
      metricRanges: metrics.map((m) => ({
        metricId: crypto.randomUUID(),
        metricCode: m,
        lowerValue: null,
        upperValue: null,
      })),
    };
    const updatedZones = [...zones, newZone];
    void runStructural(() =>
      saveMutation.mutateAsync({
        sportProfileId,
        body: { zones: updatedZones },
      }),
    );
  };

  const handleDeleteRow = (row: SubzoneRowModel) => {
    if (!sportProfileId) return;
    const groupRows = groups.find((g) => g.zoneNumber === row.zoneNumber)?.rows ?? [];
    let updatedZones = zones.filter((z) => z.zoneId !== row.zone.zoneId);

    // If it was the last row of the zone, the zone disappears. If not, we re-sequence the remaining siblings.
    if (groupRows.length > 1) {
      const remainingSiblings = updatedZones
        .filter((z) => z.zoneNumber === row.zoneNumber)
        .sort((a, b) => a.sequenceOrder - b.sequenceOrder);

      const siblingIdsToOrder = new Map<string, number>(
        remainingSiblings.map((s: UserIntensityZone, i: number) => [s.zoneId, i]),
      );

      updatedZones = updatedZones.map((z) => {
        if (z.zoneNumber === row.zoneNumber) {
          const newOrder = siblingIdsToOrder.get(z.zoneId) ?? 0;
          return {
            ...z,
            sequenceOrder: newOrder,
            label: subzoneLabel(z.zoneNumber as number, newOrder, remainingSiblings.length),
          };
        }
        return z;
      });
    }

    void runStructural(() =>
      saveMutation.mutateAsync({
        sportProfileId,
        body: { zones: updatedZones },
      }),
    );
  };

  const saveAll = async () => {
    if (!sportProfileId || dirtyCount === 0 || busy) return;

    const updatedZones = zones.map((zone) => {
      const zoneDrafts = liveDrafts[zone.zoneId];
      if (!zoneDrafts) return zone;

      const newMetricRanges = zone.metricRanges.map((mr) => {
        const draft = zoneDrafts[mr.metricCode];
        if (!draft) return mr;
        return {
          ...mr,
          lowerValue: parseBoundary(draft.lowerValue) ?? null,
          upperValue: parseBoundary(draft.upperValue) ?? null,
        };
      });

      return {
        ...zone,
        metricRanges: newMetricRanges,
      };
    });

    setActionError(null);
    try {
      await saveMutation.mutateAsync({
        sportProfileId,
        body: { zones: updatedZones },
      });
      setDrafts({});
      setSaved(true);
    } catch (error) {
      setSaved(false);
      setActionError(errorMessage(error, dict.zones_save_error));
    }
  };

  const mappedMetrics: MatrixMetricColumn[] = useMemo(
    () =>
      metrics.map((code) => ({
        id: code,
        code,
        name: metricLabel(code, dict),
        unit: metricUnit(code),
      })),
    [metrics, dict],
  );

  const mappedGroups: MatrixZoneGroup[] = useMemo(
    () =>
      groups.map((group) => ({
        zoneNumber: group.zoneNumber,
        rows: group.rows.map((r) => {
          const metricValues: Record<string, RangeBoundaryValue> = {};
          for (const mr of r.zone.metricRanges) {
            metricValues[mr.metricCode] = {
              lowerValue: mr.lowerValue,
              upperValue: mr.upperValue,
            };
          }
          return {
            id: r.zone.zoneId,
            zoneNumber: r.zoneNumber,
            sequenceOrder: r.sequenceOrder,
            subzoneCode: r.zone.subzoneCode,
            label: r.label,
            metricValues,
          };
        }),
      })),
    [groups],
  );

  const loading = sportsQuery.isPending || (Boolean(sportProfileId) && zonesQuery.isPending);

  if (sportsQuery.isError) {
    return (
      <LoadFailure
        title={dict.zones_load_error_title}
        message={errorMessage(sportsQuery.error, dict.zones_load_error_title)}
        retryLabel={dict.zones_retry}
        onRetry={() => void sportsQuery.refetch()}
      />
    );
  }

  if (zonesQuery.isError) {
    return (
      <LoadFailure
        title={dict.zones_load_error_title}
        message={errorMessage(zonesQuery.error, dict.zones_load_error_title)}
        retryLabel={dict.zones_retry}
        onRetry={() => void zonesQuery.refetch()}
      />
    );
  }

  return (
    <IntensityZonesMatrixTable
      metrics={mappedMetrics}
      groups={mappedGroups}
      subzoneCount={subzoneCount}
      dirtyCount={dirtyCount}
      collapsed={collapsed}
      drafts={liveDrafts}
      editingCellId={editingCellId}
      editValue={editValue}
      cellError={cellError}
      actionError={actionError}
      saved={saved}
      warn={warn}
      busy={busy}
      loading={loading}
      titleOverride={dict.zones_panel_title}
      subtitleOverride={activeProfile ? sportProfileLabel(activeProfile) : ''}
      headerControls={
        sports.length > 1 ? (
          <SportSwitch
            sports={sports}
            activeId={sportProfileId}
            dict={dict}
            onPick={(id) => {
              setPickedProfileId(id);
              resetEditingState();
            }}
          />
        ) : null
      }
      onToggleGroup={(num: number) =>
        setCollapsed((prev) =>
          prev.includes(num) ? prev.filter((z) => z !== num) : [...prev, num],
        )
      }
      onAddZone={handleAddZone}
      onAddSubzone={(num: number) => handleAddSubzone(num)}
      onDeleteRow={(mRow: MatrixSubzoneRow) => {
        const fullRow = groups.flatMap((g) => g.rows).find((r) => r.zone.zoneId === mRow.id);
        if (fullRow) handleDeleteRow(fullRow);
      }}
      onOpenCell={(rowId: string, metricCode: string) => {
        const fullZone = zones.find((z) => z.zoneId === rowId);
        if (fullZone) openCell(fullZone, metricCode);
      }}
      onEditValue={setEditValue}
      onCommitCell={(rowId: string, metricCode: string) => {
        const fullZone = zones.find((z) => z.zoneId === rowId);
        if (fullZone) commitCell(fullZone, metricCode);
      }}
      onCancelCell={() => {
        setEditingCellId(null);
        setCellError(null);
      }}
      onSaveAll={() => void saveAll()}
      onDiscardAll={resetEditingState}
      getCellId={getCellId}
    />
  );
}

// ─── Sub-componentes ─────────────────────────────────────────────────────────

function SportSwitch({
  sports,
  activeId,
  dict,
  onPick,
}: {
  sports: readonly UserSportProfile[];
  activeId: string | null;
  dict: ZonesDict;
  onPick: (sportProfileId: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[10px] font-bold uppercase tracking-wide text-[color:var(--color-label)]">
        {dict.zones_sport_profile_label}
      </span>
      <ul className="flex flex-wrap gap-1.5">
        {sports.map((sport) => {
          const isActive = sport.sportProfileId === activeId;
          return (
            <li key={sport.sportProfileId}>
              <button
                type="button"
                aria-pressed={isActive}
                onClick={() => onPick(sport.sportProfileId)}
                className={cn(
                  'inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-bold transition-colors',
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
  );
}

function PanelNotice({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-[10px] border border-dashed border-[color:var(--color-card-border)] px-3 py-6 text-center text-xs text-[color:var(--color-text-muted)]">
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
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={onRetry}
          eventId="performance.zones.retry"
        >
          {retryLabel}
        </Button>
      </span>
    </Alert>
  );
}

function ZoneGroup({
  group,
  metrics,
  gridTemplate,
  collapsed,
  drafts,
  editingCellId,
  editValue,
  cellError,
  busy,
  dict,
  onToggle,
  onAddSubzone,
  onDeleteRow,
  onOpenCell,
  onEditValue,
  onCommitCell,
  onCancelCell,
  getCellId,
}: {
  group: ZoneGroupModel;
  metrics: string[];
  gridTemplate: string;
  collapsed: boolean;
  drafts: Record<string, Record<string, RangeDraft>>;
  editingCellId: string | null;
  editValue: RangeDraft;
  cellError: string | null;
  busy: boolean;
  dict: ZonesDict;
  onToggle: () => void;
  onAddSubzone: () => void;
  onDeleteRow: (row: SubzoneRowModel) => void;
  onOpenCell: (zone: UserIntensityZone, metric: string) => void;
  onEditValue: (value: RangeDraft) => void;
  onCommitCell: (zone: UserIntensityZone, metric: string) => void;
  onCancelCell: () => void;
  getCellId: (zoneId: string, metric: string) => string;
}) {
  const count = group.rows.length;
  const countLabel = `${count} ${count === 1 ? dict.zones_summary_subzone : dict.zones_summary_subzones}`;

  return (
    <section data-zone-group={group.zoneNumber}>
      <div className="flex items-center gap-2.5 px-3 pb-1.5 pt-2">
        <button
          type="button"
          aria-expanded={!collapsed}
          aria-label={collapsed ? dict.zones_expand_zone : dict.zones_collapse_zone}
          onClick={onToggle}
          className="inline-flex size-5 shrink-0 items-center justify-center text-[color:var(--color-label)] transition-colors hover:text-[color:var(--color-text-strong)]"
        >
          <Icon name={collapsed ? 'chevron-right' : 'chevron-down'} size={18} strokeWidth={2.2} />
        </button>
        <span
          style={zonePillStyle(group.zoneNumber)}
          className="inline-flex h-[26px] w-[34px] shrink-0 items-center justify-center rounded-lg text-[12.5px] font-black leading-[1.4]"
        >
          {`Z${group.zoneNumber}`}
        </span>
        <span className="min-w-0 flex-1 truncate text-[12.5px] leading-[1.4] text-[color:var(--color-text-muted)]">
          {countLabel}
        </span>
        <button
          type="button"
          data-event-id="performance.zones.subzone.add"
          disabled={busy}
          onClick={onAddSubzone}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] py-1 pl-2.5 pr-3 text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)] disabled:opacity-45"
        >
          <Icon name="plus" size={16} strokeWidth={2.2} />
          <span className="text-[11.5px] font-bold leading-[1.4]">{dict.zones_add_subzone}</span>
        </button>
      </div>

      {!collapsed &&
        group.rows.map((row) => (
          <SubzoneRow
            key={`${row.zoneNumber}-${row.sequenceOrder}`}
            row={row}
            metrics={metrics}
            gridTemplate={gridTemplate}
            lastOfZone={count === 1}
            drafts={drafts}
            editingCellId={editingCellId}
            editValue={editValue}
            cellError={cellError}
            busy={busy}
            dict={dict}
            onDelete={() => onDeleteRow(row)}
            onOpenCell={onOpenCell}
            onEditValue={onEditValue}
            onCommitCell={onCommitCell}
            onCancelCell={onCancelCell}
            getCellId={getCellId}
          />
        ))}

      <div className="h-px bg-[color:var(--color-border-soft)]" aria-hidden />
    </section>
  );
}

function SubzoneRow({
  row,
  metrics,
  gridTemplate,
  lastOfZone,
  drafts,
  editingCellId,
  editValue,
  cellError,
  busy,
  dict,
  onDelete,
  onOpenCell,
  onEditValue,
  onCommitCell,
  onCancelCell,
  getCellId,
}: {
  row: SubzoneRowModel;
  metrics: string[];
  gridTemplate: string;
  lastOfZone: boolean;
  drafts: Record<string, Record<string, RangeDraft>>;
  editingCellId: string | null;
  editValue: RangeDraft;
  cellError: string | null;
  busy: boolean;
  dict: ZonesDict;
  onDelete: () => void;
  onOpenCell: (zone: UserIntensityZone, metric: string) => void;
  onEditValue: (value: RangeDraft) => void;
  onCommitCell: (zone: UserIntensityZone, metric: string) => void;
  onCancelCell: () => void;
  getCellId: (zoneId: string, metric: string) => string;
}) {
  return (
    <div
      className="grid items-center px-3 py-[3px]"
      style={{ gridTemplateColumns: gridTemplate }}
      data-zone-number={row.zoneNumber}
      data-subzone-index={row.sequenceOrder}
      data-subzone-label={row.label}
    >
      <span className="justify-self-end truncate pr-3.5 text-[13px] font-bold leading-[1.4] text-[color:var(--color-text-strong)]">
        {row.label}
      </span>

      {metrics.map((metric) => {
        const range = row.zone.metricRanges.find((r) => r.metricCode === metric);
        return (
          <div key={metric} className="self-start pr-2.5">
            {range ? (
              <MetricCell
                range={range}
                unit={metricUnit(metric)}
                cellLabel={`${metricLabel(metric, dict)} · ${row.label}`}
                draft={drafts[row.zone.zoneId]?.[metric]}
                editing={editingCellId === getCellId(row.zone.zoneId, metric)}
                editValue={editValue}
                cellError={cellError}
                disabled={busy}
                dict={dict}
                onOpen={() => onOpenCell(row.zone, metric)}
                onEditValue={onEditValue}
                onCommit={() => onCommitCell(row.zone, metric)}
                onCancel={onCancelCell}
              />
            ) : (
              <span className="flex h-[30px] items-center justify-center rounded-[9px] border border-dashed border-[color:var(--color-card-border)] font-mono text-[13px] text-[color:var(--color-label)]">
                —
              </span>
            )}
          </div>
        );
      })}

      <span className="flex h-7 items-center justify-end">
        <button
          type="button"
          data-event-id="performance.zones.row.delete"
          disabled={busy}
          onClick={onDelete}
          aria-label={`${dict.zones_delete_row} · ${row.label}`}
          title={lastOfZone ? dict.zones_delete_zone_confirm : undefined}
          className="inline-flex size-7 items-center justify-center rounded-lg border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-danger)] hover:text-[color:var(--color-danger)] disabled:opacity-45"
        >
          <Icon name="trash" size={16} strokeWidth={2} />
        </button>
      </span>
    </div>
  );
}

function MetricCell({
  range,
  unit,
  cellLabel,
  draft,
  editing,
  editValue,
  cellError,
  disabled,
  dict,
  onOpen,
  onEditValue,
  onCommit,
  onCancel,
}: {
  range: UserIntensityZoneMetricRange;
  unit: string | null;
  cellLabel: string;
  draft?: RangeDraft;
  editing: boolean;
  editValue: RangeDraft;
  cellError: string | null;
  disabled: boolean;
  dict: ZonesDict;
  onOpen: () => void;
  onEditValue: (value: RangeDraft) => void;
  onCommit: () => void;
  onCancel: () => void;
}) {
  const inputClass =
    'w-full min-w-0 rounded-[7px] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface-muted)] px-[9px] py-1 font-mono text-[13px] font-bold tabular-nums text-[color:var(--color-text-strong)] outline-none focus:border-[color:var(--color-text-strong)]';

  if (!editing) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={onOpen}
        aria-label={`${dict.zones_edit_cell} · ${cellLabel}`}
        title={dict.zones_open_boundary_hint}
        className={cn(
          'flex h-[30px] w-full items-center rounded-[9px] border pl-3 pr-2.5 text-left font-mono text-[13px] tabular-nums transition-colors',
          draft
            ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
            : 'border-transparent bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)] hover:border-[color:var(--color-card-border)]',
        )}
      >
        {formatRange(range, draft)}
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-end gap-1.5">
        <label className="flex min-w-0 flex-1 flex-col gap-[3px]">
          <span className="text-[8.5px] font-bold uppercase leading-[1.4] tracking-[0.6px] text-[color:var(--color-label)]">
            {dict.zones_lower_label}
          </span>
          <input
            type="text"
            inputMode="decimal"
            value={editValue.lowerValue}
            aria-label={`${dict.zones_lower_label} · ${cellLabel}`}
            onChange={(event) => onEditValue({ ...editValue, lowerValue: event.target.value })}
            className={inputClass}
          />
        </label>
        <span aria-hidden className="pb-1.5 text-xs text-[color:var(--color-label)]">
          →
        </span>
        <label className="flex min-w-0 flex-1 flex-col gap-[3px]">
          <span className="text-[8.5px] font-bold uppercase leading-[1.4] tracking-[0.6px] text-[color:var(--color-label)]">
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

        <span className="flex shrink-0 items-center gap-1 pb-[1px]">
          <button
            type="button"
            onClick={onCommit}
            aria-label={`${dict.zones_apply_cell} · ${cellLabel}`}
            className="inline-flex size-[26px] items-center justify-center rounded-[7px] bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]"
          >
            <Icon name="check" size={15} strokeWidth={2.4} />
          </button>
          <button
            type="button"
            onClick={onCancel}
            aria-label={`${dict.zones_cancel_cell} · ${cellLabel}`}
            className="inline-flex size-[26px] items-center justify-center rounded-[7px] border border-[color:var(--color-card-border)] text-[color:var(--color-text-muted)]"
          >
            <Icon name="x" size={15} strokeWidth={2.4} />
          </button>
        </span>
      </div>

      {cellError && (
        <span className="truncate font-mono text-[10.5px] leading-[1.4] text-[color:var(--color-danger)]">
          {cellError}
        </span>
      )}
    </div>
  );
}
