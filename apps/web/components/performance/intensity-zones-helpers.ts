import type {
  UserIntensityZone,
  UserIntensityZoneMetricRange,
  UserSportProfile,
} from '@/features/user-profile';
import { subzoneLabel } from '@/features/user-profile';
import type { PERFORMANCE_DICTIONARIES } from '@/lib/i18n/dictionaries/performance';

export type ZonesDict = (typeof PERFORMANCE_DICTIONARIES)['es'];

// ─── Métricas ────────────────────────────────────────────────────────────────

export const METRIC_ORDER = [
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

export const METRIC_DICT_KEYS: Record<string, keyof ZonesDict> = {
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

export const METRIC_UNITS: Record<string, string> = {
  load_factor: 'uds',
  hr: 'ppm',
  heart_rate: 'ppm',
  power: 'W',
  speed: 'km/h',
  pace: 'min/km',
  pace_100m: 'min/100 m',
  cadence: 'rpm',
};

export function metricLabel(metricCode: string, dict: ZonesDict): string {
  const key = METRIC_DICT_KEYS[metricCode];
  return key ? dict[key] : metricCode;
}

export function metricUnit(metricCode: string): string | null {
  return METRIC_UNITS[metricCode] ?? null;
}

export function sportProfileLabel(sport: UserSportProfile): string {
  return sport.sportCode.charAt(0).toUpperCase() + sport.sportCode.slice(1);
}

export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message.trim().length > 0 ? error.message : fallback;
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

export interface RangeDraft {
  lowerValue: string;
  upperValue: string;
}

export function toDraft(range?: UserIntensityZoneMetricRange): RangeDraft {
  if (!range) return { lowerValue: '', upperValue: '' };
  return {
    lowerValue: range.lowerValue === null ? '' : String(range.lowerValue),
    upperValue: range.upperValue === null ? '' : String(range.upperValue),
  };
}

export function sameRange(
  range: UserIntensityZoneMetricRange | undefined,
  draft: RangeDraft,
): boolean {
  const pristine = toDraft(range);
  return pristine.lowerValue === draft.lowerValue && pristine.upperValue === draft.upperValue;
}

export function parseBoundary(raw: string): number | null | undefined {
  const value = raw.trim().replace(',', '.');
  if (value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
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
      const previous = ordered[index - 1];
      const current = ordered[index];
      if (
        previous &&
        current &&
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

export function getDecimalStep(rawValue: string): number {
  const normalized = rawValue.trim().replace(',', '.');
  if (!normalized) return 1;
  const decimalPart = normalized.split('.')[1];
  if (!decimalPart || decimalPart.length === 0) return 1;
  const decimals = decimalPart.length;
  return 10 ** -decimals;
}

export function formatBoundaryNumber(val: number, precisionReference?: string): string {
  if (!Number.isFinite(val)) return '';
  const ref = precisionReference ? precisionReference.trim().replace(',', '.') : '';
  const decimalPart = ref.split('.')[1];
  const precision = decimalPart ? decimalPart.length : 0;
  const rounded = Number(val.toFixed(Math.max(precision, 2)));
  return String(rounded);
}

export function calculateNextFrom(previousToRaw: string): string {
  const normalized = previousToRaw.trim().replace(',', '.');
  const num = Number.parseFloat(normalized);
  if (!Number.isFinite(num)) return '0';
  const step = getDecimalStep(normalized);
  const nextVal = num + step;
  return formatBoundaryNumber(nextVal, normalized);
}
