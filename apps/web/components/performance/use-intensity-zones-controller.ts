import {
  type UserIntensityZone,
  pickDefaultSportProfile,
  subzoneLabel,
  useReplaceSportZonesMutation,
  useSportProfilesQuery,
  useSportZonesQuery,
} from '@/features/user-profile';
import type { MatrixMetricColumn, MatrixZoneGroup, RangeBoundaryValue } from '@/shared/ui';
import { useMemo, useState } from 'react';
import {
  type RangeDraft,
  type SubzoneRowModel,
  type ZonesDict,
  calculateNextFrom,
  errorMessage,
  formatBoundaryNumber,
  hasRangeWarnings,
  metricLabel,
  metricUnit,
  parseBoundary,
  pivotZones,
  sameRange,
  toDraft,
} from './intensity-zones-helpers';

export interface UseIntensityZonesControllerParams {
  dict: ZonesDict;
}

export function useIntensityZonesController({ dict }: UseIntensityZonesControllerParams) {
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
            const currentZoneDrafts = alive[zone.zoneId] ?? {};
            currentZoneDrafts[mr.metricCode] = draft;
            alive[zone.zoneId] = currentZoneDrafts;
          }
        }
      }
    }
    return alive;
  }, [zones, drafts]);

  const dirtyCount = Object.keys(liveDrafts).reduce(
    (acc, zId) => acc + Object.keys(liveDrafts[zId] ?? {}).length,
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

  const updateCellDraft = (
    zoneId: string,
    metricCode: string,
    value: { lowerValue: string; upperValue: string },
  ) => {
    setSaved(false);
    setActionError(null);

    setDrafts((prev) => {
      const sortedZones = [...zones].sort(
        (a, b) => a.zoneNumber - b.zoneNumber || a.sequenceOrder - b.sequenceOrder,
      );
      const targetIndex = sortedZones.findIndex((z) => z.zoneId === zoneId);
      if (targetIndex === -1) return prev;

      const nextDrafts = { ...prev };
      const targetZone = sortedZones[targetIndex];
      if (!targetZone) return prev;

      const targetMr = targetZone.metricRanges.find((r) => r.metricCode === metricCode);
      const oldDraft = nextDrafts[zoneId]?.[metricCode];

      const oldFromStr =
        oldDraft?.lowerValue ??
        (targetMr?.lowerValue !== null && targetMr?.lowerValue !== undefined
          ? String(targetMr.lowerValue)
          : '');
      const oldToStr =
        oldDraft?.upperValue ??
        (targetMr?.upperValue !== null && targetMr?.upperValue !== undefined
          ? String(targetMr.upperValue)
          : '');

      const fromChanged = value.lowerValue !== oldFromStr;
      const toChanged = value.upperValue !== oldToStr;

      const finalFrom = value.lowerValue;
      let finalTo = value.upperValue;

      if (fromChanged && !toChanged) {
        const oldFromNum = Number.parseFloat(oldFromStr.replace(',', '.'));
        const oldToNum = Number.parseFloat(oldToStr.replace(',', '.'));
        const newFromNum = Number.parseFloat(value.lowerValue.replace(',', '.'));

        const span =
          Number.isFinite(oldToNum) && Number.isFinite(oldFromNum) && oldToNum > oldFromNum
            ? oldToNum - oldFromNum
            : 10;

        if (Number.isFinite(newFromNum)) {
          finalTo = formatBoundaryNumber(newFromNum + span, value.lowerValue);
        }
      }

      nextDrafts[zoneId] = {
        ...nextDrafts[zoneId],
        [metricCode]: { lowerValue: finalFrom, upperValue: finalTo },
      };

      for (let i = targetIndex + 1; i < sortedZones.length; i += 1) {
        const prevZ = sortedZones[i - 1];
        const currZ = sortedZones[i];
        if (!prevZ || !currZ) continue;

        const prevMr = prevZ.metricRanges.find((r) => r.metricCode === metricCode);
        const prevDraft = nextDrafts[prevZ.zoneId]?.[metricCode];
        const prevToStr =
          prevDraft?.upperValue ??
          (prevMr?.upperValue !== null && prevMr?.upperValue !== undefined
            ? String(prevMr.upperValue)
            : '');

        const currMr = currZ.metricRanges.find((r) => r.metricCode === metricCode);
        const currDraft = nextDrafts[currZ.zoneId]?.[metricCode];
        const currFromStr =
          currDraft?.lowerValue ??
          (currMr?.lowerValue !== null && currMr?.lowerValue !== undefined
            ? String(currMr.lowerValue)
            : '');
        const currToStr =
          currDraft?.upperValue ??
          (currMr?.upperValue !== null && currMr?.upperValue !== undefined
            ? String(currMr.upperValue)
            : '');

        const newFrom = calculateNextFrom(prevToStr);
        const currFromNum = Number.parseFloat(currFromStr.replace(',', '.'));
        const currToNum = Number.parseFloat(currToStr.replace(',', '.'));

        const currSpan =
          Number.isFinite(currToNum) && Number.isFinite(currFromNum) && currToNum > currFromNum
            ? currToNum - currFromNum
            : 10;

        const newFromNum = Number.parseFloat(newFrom.replace(',', '.'));
        const newTo = Number.isFinite(newFromNum)
          ? formatBoundaryNumber(newFromNum + currSpan, prevToStr)
          : '';

        nextDrafts[currZ.zoneId] = {
          ...nextDrafts[currZ.zoneId],
          [metricCode]: { lowerValue: newFrom, upperValue: newTo },
        };
      }

      return nextDrafts;
    });
  };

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
          const nextZone = { ...next[zone.zoneId] };
          delete nextZone[metricCode];
          if (Object.keys(nextZone).length === 0) delete next[zone.zoneId];
          else next[zone.zoneId] = nextZone;
        }
      } else {
        if (!next[zone.zoneId]) next[zone.zoneId] = {};
        next[zone.zoneId] = {
          ...next[zone.zoneId],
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

  return {
    sports,
    activeProfile,
    sportProfileId,
    sportsQuery,
    zonesQuery,
    zones,
    groups,
    subzoneCount,
    mappedMetrics,
    mappedGroups,
    dirtyCount,
    liveDrafts,
    editingCellId,
    editValue,
    cellError,
    actionError,
    collapsed,
    saved,
    warn,
    busy,
    loading,
    setPickedProfileId,
    setCollapsed,
    setEditValue,
    resetEditingState,
    updateCellDraft,
    openCell,
    commitCell,
    handleAddZone,
    handleAddSubzone,
    handleDeleteRow,
    saveAll,
    getCellId,
  };
}
