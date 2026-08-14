import { useCatalog } from '@/app/[locale]/admin/(panel)/sports-catalog/_components/catalog-context';
import {
  ReplaceIntensityZonesRequestSchema,
  fetchIntensityZones,
  replaceIntensityZones,
} from '@/features/admin/api/contracts/intensity-zones.contract';
import {
  type Discipline,
  type Exercise,
  type IntensityProfile,
  type Metric,
  fetchMetrics,
} from '@/features/admin/api/contracts/sports-catalog.contract';
import { logError } from '@/lib/log-error';
import type { MatrixMetricColumn, MatrixZoneGroup } from '@shared/ui';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  type ActiveCell,
  type SportsCatalogStrings,
  type ZoneDraftRow,
  type ZoneMetricDraft,
  buildBlankRow,
  buildDefaultExpandedZones,
  buildDraftRows,
  buildPayload,
  findLastIndex,
  formatRowLabel,
  groupRows,
  normalizeRows,
  sortRows,
  validateRows,
} from './sports-catalog-intensity-zones-helpers';

interface UseSportsCatalogIntensityZonesProps {
  target: Discipline | Exercise | IntensityProfile;
  type: 'exercise' | 'discipline' | 'intensityProfile';
  open: boolean;
  onOpenChange: (open: boolean) => void;
  t: SportsCatalogStrings;
}

export function useSportsCatalogIntensityZones({
  target,
  type,
  open,
  onOpenChange,
  t,
}: UseSportsCatalogIntensityZonesProps) {
  const { metricUnitDisplayByCode, intensityProfiles } = useCatalog();

  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [rows, setRows] = useState<ZoneDraftRow[]>([]);
  const [expandedZones, setExpandedZones] = useState<Record<number, boolean>>({});
  const [activeCell, setActiveCell] = useState<ActiveCell | null>(null);
  const [activeDraft, setActiveDraft] = useState<ZoneMetricDraft>({ from: '', to: '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);

  const metricIds = useMemo(() => metrics.map((metric) => metric.id), [metrics]);
  const orderedRows = useMemo(() => sortRows(rows), [rows]);
  const groupedRows = useMemo(() => groupRows(orderedRows), [orderedRows]);
  const hasMetrics = metrics.length > 0;
  const isBusy = loading || saving;

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (type === 'intensityProfile') {
        const { fetchIntensityProfile } = await import(
          '@/features/admin/api/contracts/sports-catalog/intensity-profiles.contract'
        );
        const [profileView, metricsView] = await Promise.all([
          fetchIntensityProfile(target.id),
          fetchMetrics(),
        ]);
        const nextMetrics = metricsView;

        let nextOrder = 0;
        const nextRows = profileView.zones.map((zone) => {
          const metricValues: Record<string, ZoneMetricDraft> = {};
          for (const metric of nextMetrics) {
            metricValues[metric.id] = { from: '', to: '' };
          }
          for (const val of zone.metricValues) {
            if (metricValues[val.metricId]) {
              metricValues[val.metricId] = {
                from: val.lowerValue.toString(),
                to: val.upperValue.toString(),
              };
            }
          }
          return {
            id: zone.id,
            order: nextOrder++,
            zoneNumber: zone.zoneNumber,
            subzoneCode: zone.subzoneCode ?? null,
            metricValues,
          } as ZoneDraftRow;
        });

        const normalizedRows = normalizeRows(sortRows(nextRows));
        setMetrics(nextMetrics);
        setRows(normalizedRows);
        setExpandedZones(buildDefaultExpandedZones(normalizedRows));
        setActiveCell(null);
        setActiveDraft({ from: '', to: '' });
      } else {
        const discipline = target as Discipline;
        const [zonesView, metricsView] = await Promise.all([
          fetchIntensityZones(discipline.id),
          fetchMetrics(),
        ]);
        const targetMetricIds = 'metricIds' in discipline ? discipline.metricIds : [];
        const nextMetrics = metricsView.filter((metric) => targetMetricIds.includes(metric.id));
        const nextRows = buildDraftRows(zonesView, nextMetrics);
        setMetrics(nextMetrics);
        setRows(nextRows);
        setExpandedZones(buildDefaultExpandedZones(nextRows));
        setActiveCell(null);
        setActiveDraft({ from: '', to: '' });
      }
    } catch (err) {
      logError('sports-catalog-intensity-zones-load', err);
      setError(t.intensityZones.errors.load);
    } finally {
      setLoading(false);
    }
  }, [target, type, t.intensityZones.errors.load]);

  useEffect(() => {
    if (!open) return;
    setMetrics([]);
    setRows([]);
    setExpandedZones({});
    setActiveCell(null);
    setActiveDraft({ from: '', to: '' });
    setFieldError(null);
    setError(null);
    void reload();
  }, [open, reload]);

  useEffect(() => {
    if (!activeCell) return;
    const exists = rows.some((row) => row.id === activeCell.rowId);
    if (!exists) {
      setActiveCell(null);
      setActiveDraft({ from: '', to: '' });
    }
  }, [activeCell, rows]);

  function toggleZone(zoneNumber: number) {
    setExpandedZones((current) => ({
      ...current,
      [zoneNumber]: !(current[zoneNumber] ?? false),
    }));
  }

  function updateCellDraft(
    rowId: string,
    metricId: string,
    value: { lowerValue: string; upperValue: string },
  ) {
    setRows((current) =>
      current.map((row) =>
        row.id !== rowId
          ? row
          : {
              ...row,
              metricValues: {
                ...row.metricValues,
                [metricId]: {
                  from: value.lowerValue,
                  to: value.upperValue,
                },
              },
            },
      ),
    );
    setFieldError(null);
    setError(null);
  }

  function startEditingCell(rowId: string, metricId: string) {
    const row = rows.find((item) => item.id === rowId);
    if (!row) return;
    const draft = row.metricValues[metricId] ?? { from: '', to: '' };
    setActiveCell({ rowId, metricId });
    setActiveDraft({ from: draft.from, to: draft.to });
    setFieldError(null);
  }

  function cancelEditingCell() {
    setActiveCell(null);
    setActiveDraft({ from: '', to: '' });
  }

  function commitEditingCell() {
    if (!activeCell) return;
    setRows((current) =>
      current.map((row) =>
        row.id !== activeCell.rowId
          ? row
          : {
              ...row,
              metricValues: {
                ...row.metricValues,
                [activeCell.metricId]: {
                  from: activeDraft.from,
                  to: activeDraft.to,
                },
              },
            },
      ),
    );
    setActiveCell(null);
    setActiveDraft({ from: '', to: '' });
  }

  function removeRow(rowId: string) {
    setRows((current) => normalizeRows(current.filter((row) => row.id !== rowId)));
    setActiveCell((current) => (current?.rowId === rowId ? null : current));
    setActiveDraft({ from: '', to: '' });
  }

  function addZoneGroup() {
    setRows((current) => {
      const sorted = sortRows(current);
      const nextZoneNumber = (sorted[sorted.length - 1]?.zoneNumber ?? -1) + 1;
      const previousRow = sorted[sorted.length - 1];
      const nextOrder = sorted.reduce((max, row) => Math.max(max, row.order), -1) + 1;

      setExpandedZones((expanded) => ({
        ...expanded,
        [nextZoneNumber]: true,
      }));

      return normalizeRows([
        ...current,
        buildBlankRow(metricIds, nextZoneNumber, nextOrder, previousRow, null),
      ]);
    });
  }

  function addSubzone(zoneNumber?: number) {
    setRows((current) => {
      const sorted = sortRows(current);
      const targetZoneNumber = zoneNumber ?? sorted[sorted.length - 1]?.zoneNumber ?? 0;
      const lastIndexInZone = findLastIndex(sorted, (row) => row.zoneNumber === targetZoneNumber);
      const previousRow =
        lastIndexInZone >= 0 ? sorted[lastIndexInZone] : sorted[sorted.length - 1];
      const nextOrder = sorted.reduce((max, row) => Math.max(max, row.order), -1) + 1;

      return normalizeRows([
        ...current,
        buildBlankRow(metricIds, targetZoneNumber, nextOrder, previousRow),
      ]);
    });
  }

  function mergeActiveDraft(sourceRows: ZoneDraftRow[]): ZoneDraftRow[] {
    if (!activeCell) return sourceRows;
    return sourceRows.map((row) =>
      row.id !== activeCell.rowId
        ? row
        : {
            ...row,
            metricValues: {
              ...row.metricValues,
              [activeCell.metricId]: {
                from: activeDraft.from,
                to: activeDraft.to,
              },
            },
          },
    );
  }

  function handleLoadProfile(profileId: string) {
    const profile = intensityProfiles.rows.find((p) => p.id === profileId);
    if (!profile) return;

    let nextOrder = 0;
    const nextRows = profile.zones.map((zone) => {
      const metricValues: Record<string, ZoneMetricDraft> = {};

      for (const metric of metrics) {
        metricValues[metric.id] = { from: '', to: '' };
      }

      for (const val of zone.metricValues) {
        if (metricValues[val.metricId]) {
          metricValues[val.metricId] = {
            from: val.lowerValue.toString(),
            to: val.upperValue.toString(),
          };
        }
      }

      const row: ZoneDraftRow = {
        id: crypto.randomUUID(),
        order: nextOrder++,
        zoneNumber: zone.zoneNumber,
        subzoneCode: zone.subzoneCode ?? null,
        metricValues,
      };

      return row;
    });

    const normalizedRows = normalizeRows(sortRows(nextRows));
    setRows(normalizedRows);
    setExpandedZones(buildDefaultExpandedZones(normalizedRows));
    setActiveCell(null);
    setActiveDraft({ from: '', to: '' });
  }

  async function handleSave() {
    setSaving(true);
    setFieldError(null);
    setError(null);

    try {
      const sourceRows = normalizeRows(sortRows(mergeActiveDraft(rows)));
      const validationError = validateRows(sourceRows, metrics, t);
      if (validationError) {
        setFieldError(validationError);
        return;
      }

      if (type === 'intensityProfile') {
        const payload = {
          id: target.id,
          zones: sourceRows.map((row) => {
            const metricValues = [];
            for (const metric of metrics) {
              const val = row.metricValues[metric.id];
              if (
                val?.from !== undefined &&
                val?.from !== '' &&
                val?.to !== undefined &&
                val?.to !== ''
              ) {
                const lower = Number.parseFloat(val.from.replace(',', '.'));
                const upper = Number.parseFloat(val.to.replace(',', '.'));
                if (Number.isFinite(lower) && Number.isFinite(upper)) {
                  metricValues.push({
                    metricId: metric.id,
                    lowerValue: lower,
                    upperValue: upper,
                  });
                }
              }
            }
            return {
              id: row.id,
              zoneNumber: row.zoneNumber,
              subzoneCode: row.subzoneCode,
              metricValues,
            };
          }),
        };
        const { updateIntensityProfileZones } = await import(
          '@/features/admin/api/contracts/sports-catalog/intensity-profiles.contract'
        );
        await updateIntensityProfileZones(payload);
        intensityProfiles.reload();
        onOpenChange(false);
      } else {
        const payload = ReplaceIntensityZonesRequestSchema.parse(buildPayload(sourceRows, metrics));
        const saved = await replaceIntensityZones((target as Discipline).id, payload);
        const nextRows = buildDraftRows(saved, metrics);
        setRows(nextRows);
        setExpandedZones(buildDefaultExpandedZones(nextRows));
        setActiveCell(null);
        setActiveDraft({ from: '', to: '' });
      }
    } catch (err) {
      if (
        err instanceof Error &&
        (err.message === 'invalid_integer' || err.message === 'invalid_decimal')
      ) {
        setFieldError(t.intensityZones.errors.field);
        return;
      }
      if (err && typeof err === 'object' && 'issues' in err) {
        const issues = err as { issues?: Array<{ message: string }> };
        setFieldError(issues.issues?.[0]?.message ?? t.intensityZones.errors.field);
      } else {
        logError('sports-catalog-intensity-zones-save', err);
        setError(err instanceof Error ? err.message : t.intensityZones.errors.save);
      }
    } finally {
      setSaving(false);
    }
  }

  const mappedMetrics: MatrixMetricColumn[] = useMemo(
    () =>
      metrics.map((metric) => ({
        id: metric.id,
        code: metric.id,
        name: metric.name,
        unit: metricUnitDisplayByCode.get(metric.measure) ?? metric.measure,
      })),
    [metricUnitDisplayByCode, metrics],
  );

  const mappedGroups: MatrixZoneGroup[] = useMemo(
    () =>
      groupedRows.map((group) => ({
        zoneNumber: group.zoneNumber,
        label: `Z${group.zoneNumber}`,
        rows: group.rows.map((row) => ({
          id: row.id,
          label: formatRowLabel(row.zoneNumber, row.subzoneCode),
          zoneNumber: row.zoneNumber,
          sequenceOrder: row.order,
          subzoneCode: row.subzoneCode,
          metricValues: Object.fromEntries(
            metrics.map((metric) => {
              const draft = row.metricValues[metric.id];
              const fromNum = Number.parseFloat((draft?.from ?? '').replace(',', '.'));
              const toNum = Number.parseFloat((draft?.to ?? '').replace(',', '.'));

              return [
                metric.id,
                {
                  lowerValue: Number.isFinite(fromNum) ? fromNum : null,
                  upperValue: Number.isFinite(toNum) ? toNum : null,
                },
              ];
            }),
          ),
        })),
      })),
    [groupedRows, metrics],
  );

  const collapsedZones = useMemo(
    () =>
      groupedRows
        .filter((group) => !(expandedZones[group.zoneNumber] ?? false))
        .map((group) => group.zoneNumber),
    [expandedZones, groupedRows],
  );

  return {
    metrics,
    orderedRows,
    mappedMetrics,
    mappedGroups,
    collapsedZones,
    activeCell,
    activeDraft,
    loading,
    saving,
    isBusy,
    error,
    fieldError,
    hasMetrics,
    intensityProfiles,
    reload,
    handleSave,
    handleLoadProfile,
    toggleZone,
    addZoneGroup,
    addSubzone,
    removeRow,
    updateCellDraft,
    startEditingCell,
    setActiveDraft,
    commitEditingCell,
    cancelEditingCell,
  };
}
