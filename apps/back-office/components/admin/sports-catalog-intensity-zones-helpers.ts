import type {
  IntensityZone,
  IntensityZonesView,
} from '@/features/admin/api/contracts/intensity-zones.contract';
import type { Metric } from '@/features/admin/api/contracts/sports-catalog.contract';
import type { sportsCatalogDict } from '@/lib/i18n-admin';

export type SportsCatalogStrings = (typeof sportsCatalogDict)['es'];

export interface ZoneMetricDraft {
  from: string;
  to: string;
}

export interface ZoneDraftRow {
  id: string;
  order: number;
  zoneNumber: number;
  subzoneCode: string | null;
  metricValues: Record<string, ZoneMetricDraft>;
}

export interface ActiveCell {
  rowId: string;
  metricId: string;
}

export function parseRequiredDecimal(value: string | undefined): number {
  const parsed = Number.parseFloat((value ?? '').trim());
  if (!Number.isFinite(parsed)) {
    throw new Error('invalid_decimal');
  }
  return parsed;
}

export function parseBoundary(raw: string): number | null | undefined {
  const value = raw.trim().replace(',', '.');
  if (value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function formatRowLabel(zoneNumber: number, subzoneCode: string | null): string {
  return subzoneCode ? `Z${zoneNumber}${subzoneCode.trim().toUpperCase()}` : `Z${zoneNumber}`;
}

export function normalizeSubzoneCode(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  return trimmed.slice(0, 1).toUpperCase();
}

export function nextSubzoneCode(previousCode?: string | null): string {
  const normalized = (previousCode ?? '').trim().toUpperCase();
  if (!normalized) return 'A';
  const next = normalized.charCodeAt(0) + 1;
  return String.fromCharCode(Math.min(next, 'Z'.charCodeAt(0)));
}

export function getInitialMetricFrom(
  previousRow: ZoneDraftRow | undefined,
  metricId: string,
): string {
  if (!previousRow) return '0';
  const previousTo = Number.parseFloat(previousRow.metricValues[metricId]?.to ?? '');
  return Number.isFinite(previousTo) ? String(previousTo) : '0';
}

export function getInitialMetricTo(
  previousRow: ZoneDraftRow | undefined,
  metricId: string,
): string {
  const fromValue = Number.parseFloat(getInitialMetricFrom(previousRow, metricId));
  if (!Number.isFinite(fromValue)) return '';
  return String(fromValue + 10);
}

export function groupRows(
  rows: ZoneDraftRow[],
): Array<{ zoneNumber: number; rows: ZoneDraftRow[] }> {
  const groups = new Map<number, ZoneDraftRow[]>();
  for (const row of rows) {
    const current = groups.get(row.zoneNumber) ?? [];
    current.push(row);
    groups.set(row.zoneNumber, current);
  }
  return [...groups.entries()].map(([zoneNumber, zoneRows]) => ({
    zoneNumber,
    rows: zoneRows,
  }));
}

export function sortRows(rows: ZoneDraftRow[]): ZoneDraftRow[] {
  return [...rows].sort(
    (a, b) => a.zoneNumber - b.zoneNumber || a.order - b.order || a.id.localeCompare(b.id),
  );
}

export function normalizeRows(rows: ZoneDraftRow[]): ZoneDraftRow[] {
  const normalized: ZoneDraftRow[] = [];

  for (const group of groupRows(sortRows(rows))) {
    if (group.rows.length === 1) {
      const firstRow = group.rows[0];
      if (firstRow) {
        normalized.push({
          ...firstRow,
          subzoneCode: null,
        });
      }
      continue;
    }

    group.rows.forEach((row, index) => {
      normalized.push({
        ...row,
        subzoneCode: String.fromCharCode('A'.charCodeAt(0) + index),
      });
    });
  }

  return normalized;
}

export function buildMetricValueDraft(
  zone: IntensityZone,
  metricIds: string[],
): Record<string, ZoneMetricDraft> {
  const byMetric = new Map(
    zone.metricValues.map((metricValue) => [metricValue.metricId, metricValue]),
  );
  return Object.fromEntries(
    metricIds.map((metricId) => {
      const metric = byMetric.get(metricId);
      return [
        metricId,
        {
          from: metric ? String(metric.lowerValue) : '',
          to: metric ? String(metric.upperValue) : '',
        },
      ];
    }),
  );
}

export function buildDraftRows(view: IntensityZonesView, metrics: Metric[]): ZoneDraftRow[] {
  const metricIds = metrics.map((metric) => metric.id);
  return normalizeRows(
    view.zones.map((zone) => ({
      id: zone.id,
      order: zone.sequenceOrder,
      zoneNumber: zone.zoneNumber,
      subzoneCode: zone.subzoneCode,
      metricValues: buildMetricValueDraft(zone, metricIds),
    })),
  );
}

export function buildBlankRow(
  metricIds: string[],
  zoneNumber: number,
  order: number,
  previousRow?: ZoneDraftRow,
  forcedSubzoneCode?: string | null,
): ZoneDraftRow {
  const subzoneCode =
    forcedSubzoneCode === null
      ? null
      : normalizeSubzoneCode(forcedSubzoneCode ?? nextSubzoneCode(previousRow?.subzoneCode));

  return {
    id: crypto.randomUUID(),
    order,
    zoneNumber,
    subzoneCode,
    metricValues: Object.fromEntries(
      metricIds.map((metricId) => [
        metricId,
        {
          from: getInitialMetricFrom(previousRow, metricId),
          to: getInitialMetricTo(previousRow, metricId),
        },
      ]),
    ),
  };
}

export function buildDefaultExpandedZones(rows: ZoneDraftRow[]): Record<number, boolean> {
  const groups = groupRows(rows);
  return Object.fromEntries(groups.map((group, index) => [group.zoneNumber, index === 0]));
}

export function validateRows(
  rows: ZoneDraftRow[],
  metrics: Metric[],
  t: SportsCatalogStrings,
): string | null {
  if (rows.length === 0) return t.intensityZones.errors.field;

  for (const metric of metrics) {
    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      if (!row) continue;
      const draft = row.metricValues[metric.id];
      if (!draft) continue;

      const fromVal = draft.from.trim();
      const toVal = draft.to.trim();
      if (!fromVal && !toVal) continue;

      let from: number | null = null;
      let to: number | null = null;

      if (fromVal) {
        const parsed = parseBoundary(fromVal);
        if (parsed === undefined) return `${t.intensityZones.errors.field} (${metric.name})`;
        from = parsed;
      }
      if (toVal) {
        const parsed = parseBoundary(toVal);
        if (parsed === undefined) return `${t.intensityZones.errors.field} (${metric.name})`;
        to = parsed;
      }

      if (from !== null && to !== null && to < from) {
        return `${t.intensityZones.errors.range} ${metric.name}: ${formatRowLabel(row.zoneNumber, row.subzoneCode)}.`;
      }
    }
  }

  return null;
}

export function findLastIndex<T>(items: T[], predicate: (item: T) => boolean): number {
  for (let index = items.length - 1; index >= 0; index -= 1) {
    const item = items[index];
    if (item !== undefined && predicate(item)) return index;
  }
  return -1;
}

export function buildPayload(rows: ZoneDraftRow[], metrics: Metric[]) {
  return {
    zones: rows.map((row) => ({
      zoneNumber: row.zoneNumber,
      subzoneCode: row.subzoneCode,
      metricValues: metrics.map((metric) => ({
        metricId: metric.id,
        lowerValue: parseRequiredDecimal(row.metricValues[metric.id]?.from),
        upperValue: parseRequiredDecimal(row.metricValues[metric.id]?.to),
      })),
    })),
  };
}
