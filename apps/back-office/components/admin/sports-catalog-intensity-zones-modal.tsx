'use client';

import { useCatalog } from '@/app/[locale]/admin/(panel)/sports-catalog/_components/catalog-context';
import {
  type IntensityZone,
  type IntensityZonesView,
  ReplaceIntensityZonesRequestSchema,
  fetchIntensityZones,
  replaceIntensityZones,
} from '@/features/admin/api/contracts/intensity-zones.contract';
import {
  type Discipline,
  type Exercise,
  type Metric,
  fetchMetrics,
} from '@/features/admin/api/contracts/sports-catalog.contract';
// `IntensityProfile` se usaba sin importar: `profile.zones` quedaba `any` en cascada
// (implicit-any en el `.map`), y por eso el fichero no compilaba en back-office.
import type { IntensityProfile } from '@/features/admin/api/contracts/sports-catalog/intensity-profiles.contract';
import { sportsCatalogDict, useDict } from '@/lib/i18n-admin';
import { logError } from '@/lib/log-error';
import * as Dialog from '@radix-ui/react-dialog';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useCallback, useEffect, useId, useMemo, useState } from 'react';

type SportsCatalogStrings = (typeof sportsCatalogDict)['es'];

interface SportsCatalogIntensityZonesModalProps {
  /** Modalidad o ejercicio cuyas zonas se editan. Es el mismo par que abre el modal. */
  target: Discipline | Exercise | IntensityProfile;
  type: 'exercise' | 'discipline' | 'intensityProfile';
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface ZoneMetricDraft {
  from: string;
  to: string;
}

interface ZoneDraftRow {
  id: string;
  order: number;
  zoneNumber: number;
  subzoneCode: string | null;
  metricValues: Record<string, ZoneMetricDraft>;
}

interface ActiveCell {
  rowId: string;
  metricId: string;
}

export function SportsCatalogIntensityZonesModal({
  target,
  type,
  open,
  onOpenChange,
}: SportsCatalogIntensityZonesModalProps) {
  const t = useDict(sportsCatalogDict);
  const titleId = useId();
  const { openIntensityMetrics, metricUnitDisplayByCode, intensityProfiles } = useCatalog();

  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [rows, setRows] = useState<ZoneDraftRow[]>([]);
  const [expandedZones, setExpandedZones] = useState<Record<number, boolean>>({});
  const [activeCell, setActiveCell] = useState<ActiveCell | null>(null);
  const [activeDraft, setActiveDraft] = useState<ZoneMetricDraft>({
    from: '',
    to: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<string | null>(null);

  const metricIds = useMemo(() => metrics.map((metric) => metric.id), [metrics]);
  const orderedRows = useMemo(() => sortRows(rows), [rows]);
  const groupedRows = useMemo(() => groupRows(orderedRows), [orderedRows]);
  const hasMetrics = metrics.length > 0;
  const metricDisplayById = useMemo(
    () =>
      new Map(
        metrics.map((metric) => [
          metric.id,
          metricUnitDisplayByCode.get(metric.measure) ?? metric.measure,
        ]),
      ),
    [metricUnitDisplayByCode, metrics],
  );

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (type === 'intensityProfile') {
        const profile = target as IntensityProfile;
        const metricsView = await fetchMetrics();
        const nextMetrics = metricsView;

        let nextOrder = 0;
        const nextRows = profile.zones.map((zone) => {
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
    const row = rows.find((item) => item.id === activeCell.rowId);
    if (!row) {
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
              if (val?.from && val.to) {
                metricValues.push({
                  metricId: metric.id,
                  lowerValue: Number(val.from),
                  upperValue: Number(val.to),
                });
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

  const heading = t.intensityZones.title;
  const isBusy = loading || saving;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/40 backdrop-blur-[2px]" />
        <Dialog.Content
          aria-labelledby={titleId}
          aria-describedby={undefined}
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[92vh] w-[min(1380px,calc(100vw-24px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)]"
          data-component-id="CMP-SportsCatalogIntensityZonesModal"
        >
          <header className="flex items-start justify-between gap-3 border-b border-[color:var(--color-border-soft)] px-5 py-3.5">
            <div className="min-w-0">
              <Dialog.Title
                id={titleId}
                className="font-[family-name:var(--font-display)] text-[17px] font-semibold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]"
              >
                {heading}
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-[12.5px] text-[color:var(--color-text-muted)]">
                {target.name}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Cerrar"
                className="flex h-8 w-8 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-primary)]"
              >
                <Icon name="x" size={14} strokeWidth={2.25} />
              </button>
            </Dialog.Close>
          </header>

          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
            {/* La regla de las letras se explica AQUÍ, una vez. Antes se repetía debajo
                de cada subzona, tantas veces como filas hubiera. */}
            <div className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-4 py-3 text-[12.5px] leading-relaxed text-[color:var(--color-text-muted)]">
              {t.intensityZones.listSubtitle}{' '}
              <span className="text-[color:var(--color-text-strong)]">
                Las letras (A, B, C…) se ponen solas al añadir subzonas: si una zona tiene una sola,
                se guarda sin letra.
              </span>
            </div>

            {loading ? (
              <div className="rounded-xl border border-dashed border-[color:var(--color-border)] px-4 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                Cargando zonas...
              </div>
            ) : error ? (
              <div className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-4 py-4">
                <div className="text-[13px] text-[color:var(--color-danger)]">{error}</div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void reload()}
                    className="inline-flex h-9 items-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12.5px] font-semibold transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)]"
                  >
                    {t.intensityZones.retry}
                  </button>
                  {type !== 'intensityProfile' && (
                    <button
                      type="button"
                      onClick={() => openIntensityMetrics(target as Discipline)}
                      className="inline-flex h-9 items-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12.5px] font-semibold transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)]"
                    >
                      {t.actions.metrics}
                    </button>
                  )}
                </div>
              </div>
            ) : !hasMetrics ? (
              <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-4 py-8 text-center">
                <div className="max-w-xl space-y-2">
                  <p className="font-semibold text-[color:var(--color-text-strong)]">
                    {t.intensityZones.noMetricsTitle}
                  </p>
                  <p className="text-[12.5px] leading-relaxed text-[color:var(--color-text-muted)]">
                    {t.intensityZones.noMetricsBody}
                  </p>
                </div>
                {type !== 'intensityProfile' && (
                  <button
                    type="button"
                    onClick={() => openIntensityMetrics(target as Discipline)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[color:var(--color-primary)] px-3 text-[12px] font-semibold tracking-tight transition-colors hover:bg-[color:var(--color-primary-deep)]"
                    style={{ color: 'var(--color-on-primary)' }}
                  >
                    <Icon name="plus" size={13} strokeWidth={2.5} />
                    {t.actions.metrics}
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-[color:var(--color-text-strong)]">
                      {t.intensityZones.listTitle}
                    </p>
                    {/* El recuento real sustituye al rótulo decorativo: dice de un vistazo
                        cuánto hay montado sin bajar a contar filas. */}
                    <p className="text-[12px] text-[color:var(--color-text-muted)]">
                      {groupedRows.length} zona
                      {groupedRows.length === 1 ? '' : 's'} · {orderedRows.length} subzona
                      {orderedRows.length === 1 ? '' : 's'} · {metrics.length} métrica
                      {metrics.length === 1 ? '' : 's'}
                    </p>
                  </div>
                  <div className="ml-auto flex items-center gap-2">
                    {type !== 'intensityProfile' && intensityProfiles.rows.length > 0 && (
                      <select
                        className="h-9 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[12px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60"
                        onChange={(e) => {
                          handleLoadProfile(e.target.value);
                          e.target.value = '';
                        }}
                        defaultValue=""
                        disabled={isBusy}
                      >
                        <option value="" disabled>
                          Cargar perfil de intensidad...
                        </option>
                        {intensityProfiles.rows.map((profile) => (
                          <option key={profile.id} value={profile.id}>
                            {profile.name}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={() => addZoneGroup()}
                      disabled={isBusy}
                      className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[color:var(--color-primary)] px-3 text-[12px] font-semibold tracking-tight transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:cursor-not-allowed disabled:opacity-60"
                      style={{ color: 'var(--color-on-primary)' }}
                    >
                      <Icon name="plus" size={13} strokeWidth={2.5} />
                      {t.intensityZones.addZone}
                    </button>
                  </div>
                </div>

                {/*
                  HUECOS Y SOLAPES. Una tabla de zonas donde Z1 acaba en 20 y Z2 empieza
                  en 30 tiene un agujero: un valor de 25 no cae en ninguna zona y el
                  cálculo lo descarta en silencio. Antes esto no se veía hasta que los
                  números salían mal semanas después; ahora se dice aquí, con nombre y
                  apellidos, sin bloquear el guardado — puede ser intencionado.
                */}
                {(() => {
                  const issues = findRangeIssues(groupedRows, metrics, metricDisplayById);
                  if (issues.length === 0) return null;
                  return (
                    <div className="flex flex-col gap-1.5 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-4 py-3">
                      <p className="text-[12px] font-semibold text-[color:var(--color-text-strong)]">
                        Revisa estos saltos entre zonas
                      </p>
                      <ul className="flex flex-col gap-0.5">
                        {issues.map((issue) => (
                          <li
                            key={issue}
                            className="text-[12px] text-[color:var(--color-text-muted)]"
                          >
                            · {issue}
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })()}

                {orderedRows.length === 0 ? (
                  <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-4 py-8 text-center">
                    <div className="max-w-xl space-y-2">
                      <p className="font-semibold text-[color:var(--color-text-strong)]">
                        {t.intensityZones.emptyTitle}
                      </p>
                      <p className="text-[12.5px] leading-relaxed text-[color:var(--color-text-muted)]">
                        {t.intensityZones.emptyBody}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => addZoneGroup()}
                      className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[color:var(--color-primary)] px-3 text-[12px] font-semibold tracking-tight transition-colors hover:bg-[color:var(--color-primary-deep)]"
                      style={{ color: 'var(--color-on-primary)' }}
                    >
                      <Icon name="plus" size={13} strokeWidth={2.5} />
                      {t.intensityZones.addZone}
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {groupedRows.map((group, index) => {
                      const expanded = expandedZones[group.zoneNumber] ?? index === 0;
                      const zoneLabel = formatZoneHeader(group.zoneNumber);
                      return (
                        <section
                          key={group.zoneNumber}
                          className="overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]"
                        >
                          <div className="flex items-stretch gap-0 border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]">
                            <button
                              type="button"
                              onClick={() => toggleZone(group.zoneNumber)}
                              className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-[color:var(--color-surface)]"
                            >
                              <span
                                className={cn(
                                  'flex h-7 w-7 items-center justify-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] transition-transform',
                                  expanded && 'rotate-90',
                                )}
                              >
                                <Icon name="chevron" size={13} strokeWidth={2.2} />
                              </span>
                              {/*
                                La zona se identifica por una pastilla con RAMPA DE
                                INTENSIDAD: cuanto más alta la zona, más oscura. Se deriva
                                de un token existente con color-mix, así que no inventa
                                colores nuevos ni pinta un arcoíris de cinco tonos — el
                                dato es la intensidad, y la intensidad es una escala.
                              */}
                              <span
                                className="flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-[12px] font-bold"
                                style={{
                                  backgroundColor: zoneRamp(group.zoneNumber),
                                  color:
                                    group.zoneNumber >= 4
                                      ? 'var(--color-surface)'
                                      : 'var(--color-text-strong)',
                                }}
                              >
                                {zoneLabel}
                              </span>
                              <div className="min-w-0 flex-1">
                                <span className="text-[12.5px] text-[color:var(--color-text-muted)]">
                                  {group.rows.length} subzona
                                  {group.rows.length === 1 ? '' : 's'}
                                </span>
                              </div>
                            </button>
                            <div className="flex items-center px-4 py-3">
                              <button
                                type="button"
                                onClick={() => addSubzone(group.zoneNumber)}
                                disabled={isBusy}
                                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[11px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                <Icon name="plus" size={12} strokeWidth={2.4} />
                                {t.intensityZones.addSubzone}
                              </button>
                            </div>
                          </div>

                          {expanded && (
                            <div className="overflow-x-auto">
                              <table className="w-full min-w-[780px] text-[12px]">
                                <thead className="bg-[color:var(--color-surface-muted)]">
                                  <tr>
                                    <th className="px-4 py-2 text-left font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                                      Subzona
                                    </th>
                                    {metrics.map((metric) => (
                                      <th
                                        key={metric.id}
                                        className="px-3 py-2 text-left font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
                                      >
                                        <div className="flex flex-col">
                                          <span>
                                            {metric.name} (
                                            <span className="font-normal normal-case tracking-normal text-[color:var(--color-text-faint)]">
                                              {metricDisplayById.get(metric.id) ?? metric.measure}
                                            </span>
                                            )
                                          </span>
                                        </div>
                                      </th>
                                    ))}
                                    <th className="px-3 py-2 text-right font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                                      {t.intensityZones.columns.actions}
                                    </th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {group.rows.map((row) => (
                                    <tr
                                      key={row.id}
                                      className="border-t border-[color:var(--color-border-soft)]"
                                    >
                                      <td className="px-4 py-3 align-top">
                                        {/*
                                          Antes cada fila repetía su chapa ("Subzona A") y la
                                          MISMA explicación de cómo se asigna la letra. Con
                                          siete subzonas, la aclaración salía siete veces y la
                                          columna pesaba más que los datos. La letra ya está en
                                          el nombre (Z1A), así que la chapa sobra; la
                                          explicación se dice una vez, arriba.
                                        */}
                                        <span className="font-semibold text-[color:var(--color-text-strong)]">
                                          {formatRowLabel(row.zoneNumber, row.subzoneCode)}
                                        </span>
                                      </td>
                                      {metrics.map((metric) => {
                                        const isActive =
                                          activeCell?.rowId === row.id &&
                                          activeCell.metricId === metric.id;
                                        const currentValue = row.metricValues[metric.id] ?? {
                                          from: '',
                                          to: '',
                                        };
                                        return (
                                          <td key={metric.id} className="px-3 py-3 align-top">
                                            <RangeCell
                                              active={isActive}
                                              value={isActive ? activeDraft : currentValue}
                                              metricName={`${metric.name} (${
                                                metricDisplayById.get(metric.id) ?? metric.measure
                                              })`}
                                              onOpen={() => startEditingCell(row.id, metric.id)}
                                              onChange={(next) => setActiveDraft(next)}
                                              onApply={() => commitEditingCell()}
                                              onCancel={cancelEditingCell}
                                            />
                                          </td>
                                        );
                                      })}
                                      <td className="px-3 py-3 text-right align-top">
                                        {/* Icono con nombre accesible: "Eliminar fila" repetido en
                                            cada línea robaba una columna entera de ancho a los
                                            datos, que es lo que se viene a leer. */}
                                        <button
                                          type="button"
                                          onClick={() => removeRow(row.id)}
                                          title={t.intensityZones.form.removeRow}
                                          aria-label={`${t.intensityZones.form.removeRow} ${formatRowLabel(
                                            row.zoneNumber,
                                            row.subzoneCode,
                                          )}`}
                                          className="inline-flex size-8 items-center justify-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-danger)] hover:text-[color:var(--color-danger)]"
                                        >
                                          <Icon name="trash" size={13} strokeWidth={2.2} />
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </section>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {fieldError && (
              <p role="alert" className="text-[12px] font-medium text-[color:var(--color-danger)]">
                {fieldError}
              </p>
            )}
            {error && !loading && (
              <div
                role="alert"
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12.5px] text-[color:var(--color-text)]"
              >
                {error}
              </div>
            )}
          </div>

          <footer className="flex items-center justify-end gap-2 border-t border-[color:var(--color-border-soft)] px-5 py-4">
            <Dialog.Close asChild>
              <button
                type="button"
                disabled={saving}
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[12px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-text-muted)] disabled:opacity-60"
              >
                {t.intensityZones.form.cancel}
              </button>
            </Dialog.Close>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={isBusy || !hasMetrics || orderedRows.length === 0}
              className="rounded-md bg-[color:var(--color-primary)] px-4 py-2 text-[12px] font-semibold tracking-tight shadow-[var(--shadow-cta)] transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:cursor-not-allowed disabled:opacity-60"
              style={{ color: 'var(--color-on-primary)' }}
            >
              {saving ? t.intensityZones.form.saving : t.intensityZones.form.save}
            </button>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function RangeCell({
  active,
  value,
  metricName,
  onOpen,
  onChange,
  onApply,
  onCancel,
}: {
  active: boolean;
  value: ZoneMetricDraft;
  metricName: string;
  onOpen: () => void;
  onChange: (next: ZoneMetricDraft) => void;
  onApply: () => void;
  onCancel: () => void;
}) {
  const rangeState = getRangeState(value);

  if (!active) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className="flex h-full min-h-[52px] w-full flex-col justify-center rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-left transition-colors hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-surface)]"
      >
        <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
          {metricName}
        </span>
        <span
          className={cn(
            'mt-1 font-semibold text-[color:var(--color-text-strong)]',
            !value.from || !value.to ? 'text-[color:var(--color-text-muted)]' : '',
          )}
        >
          {formatRange(value)}
        </span>
      </button>
    );
  }

  return (
    <div className="rounded-lg border border-[color:var(--color-primary)] bg-[color:var(--color-surface)] p-3 shadow-[0_0_0_1px_rgba(0,0,0,0.01)]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
          {metricName}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onApply}
            disabled={!rangeState.valid}
            className="inline-flex h-7 items-center rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold transition-colors hover:bg-[color:var(--color-primary-deep)]"
            style={{ color: 'var(--color-on-primary)' }}
          >
            <Icon name="check" size={12} strokeWidth={2.5} />
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-7 items-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[11px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-danger)] hover:text-[color:var(--color-danger)]"
          >
            <Icon name="x" size={12} strokeWidth={2.5} />
          </button>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1">
          <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
            From
          </span>
          <input
            type="number"
            step="any"
            value={value.from}
            onChange={(event) => onChange({ ...value, from: event.target.value })}
            className="h-8 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[12px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)]"
            placeholder="0"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
            To
          </span>
          <input
            type="number"
            step="any"
            value={value.to}
            onChange={(event) => onChange({ ...value, to: event.target.value })}
            className="h-8 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[12px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)]"
            placeholder="0"
          />
        </label>
      </div>
      {!rangeState.valid && (
        <p className="mt-2 text-[10.5px] text-[color:var(--color-danger)]">
          El rango debe cumplir `from &lt; to`.
        </p>
      )}
    </div>
  );
}

function buildDraftRows(view: IntensityZonesView, metrics: Metric[]): ZoneDraftRow[] {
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

function buildBlankRow(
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

function buildMetricValueDraft(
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

function buildDefaultExpandedZones(rows: ZoneDraftRow[]): Record<number, boolean> {
  const groups = groupRows(rows);
  return Object.fromEntries(groups.map((group, index) => [group.zoneNumber, index === 0]));
}

function groupRows(rows: ZoneDraftRow[]): Array<{ zoneNumber: number; rows: ZoneDraftRow[] }> {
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

function sortRows(rows: ZoneDraftRow[]): ZoneDraftRow[] {
  return [...rows].sort(
    (a, b) => a.zoneNumber - b.zoneNumber || a.order - b.order || a.id.localeCompare(b.id),
  );
}

function normalizeRows(rows: ZoneDraftRow[]): ZoneDraftRow[] {
  const normalized: ZoneDraftRow[] = [];

  for (const group of groupRows(sortRows(rows))) {
    if (group.rows.length === 1) {
      normalized.push({
        ...group.rows[0]!,
        subzoneCode: null,
      });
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

/** `Z3`. Va dentro de una pastilla estrecha: "Zona Z3" no cabía y decía lo mismo. */
function formatZoneHeader(zoneNumber: number): string {
  return `Z${zoneNumber}`;
}

/**
 * Fondo de la pastilla de zona: rampa de intensidad, no paleta.
 *
 * Se mezcla el token de texto fuerte sobre la superficie, de 12 % en Z0 hasta 100 %
 * en Z5+. Así la escala se ve como lo que es —de suave a duro— sin inventar cinco
 * colores nuevos ni depender de tokens `--color-zone-*`, que el back-office no tiene.
 */
function zoneRamp(zoneNumber: number): string {
  const step = Math.min(Math.max(zoneNumber, 0), 5);
  const weight = 12 + step * 17;
  return `color-mix(in oklch, var(--color-text-strong) ${weight}%, var(--color-surface))`;
}

/**
 * Huecos y solapes entre zonas consecutivas, por métrica.
 *
 * Una tabla donde Z1 acaba en 20 y Z2 empieza en 30 tiene un agujero: un valor de 25
 * no cae en ninguna zona. Y si Z2 empieza en 18, dos zonas se pelean por el mismo
 * valor. Las dos cosas son invisibles mirando la tabla —hay que ir restando de dos en
 * dos— y las dos ensucian cualquier cálculo posterior. Se avisa, no se bloquea: en
 * algunos deportes el salto es deliberado.
 */
function findRangeIssues(
  groups: Array<{ zoneNumber: number; rows: ZoneDraftRow[] }>,
  metrics: Metric[],
  displayById: Map<string, string>,
): string[] {
  const issues: string[] = [];
  const flat = groups.flatMap((g) => g.rows);

  for (const metric of metrics) {
    const unit = displayById.get(metric.id) ?? metric.measure;
    let previous: { label: string; to: number } | null = null;

    for (const row of flat) {
      const value = row.metricValues[metric.id];
      const from = Number.parseFloat((value?.from ?? '').replace(',', '.'));
      const to = Number.parseFloat((value?.to ?? '').replace(',', '.'));
      if (!Number.isFinite(from) || !Number.isFinite(to)) continue;
      const label = formatRowLabel(row.zoneNumber, row.subzoneCode);

      if (previous) {
        if (from > previous.to) {
          issues.push(
            `${metric.name}: entre ${previous.label} y ${label} quedan valores sueltos (${previous.to} → ${from} ${unit}).`,
          );
        } else if (from < previous.to) {
          issues.push(
            `${metric.name}: ${previous.label} y ${label} se solapan (${from} → ${previous.to} ${unit}).`,
          );
        }
      }
      previous = { label, to };
    }
  }
  return issues.slice(0, 6);
}

function formatRowLabel(zoneNumber: number, subzoneCode: string | null): string {
  return subzoneCode ? `Z${zoneNumber}${subzoneCode.trim().toUpperCase()}` : `Z${zoneNumber}`;
}

function formatRange(value: ZoneMetricDraft): string {
  const from = value.from.trim();
  const to = value.to.trim();
  if (!from && !to) return 'Sin rango';
  if (!from) return `- ${to}`;
  if (!to) return `${from} -`;
  return `${from} - ${to}`;
}

function parseRequiredDecimal(value: string | undefined): number {
  const parsed = Number.parseFloat((value ?? '').trim());
  if (!Number.isFinite(parsed)) {
    throw new Error('invalid_decimal');
  }
  return parsed;
}

function normalizeSubzoneCode(value: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  return trimmed.slice(0, 1).toUpperCase();
}

function nextSubzoneCode(previousCode?: string | null): string {
  const normalized = (previousCode ?? '').trim().toUpperCase();
  if (!normalized) return 'A';
  const next = normalized.charCodeAt(0) + 1;
  return String.fromCharCode(Math.min(next, 'Z'.charCodeAt(0)));
}

function getInitialMetricFrom(previousRow: ZoneDraftRow | undefined, metricId: string): string {
  if (!previousRow) return '0';
  const previousTo = Number.parseFloat(previousRow.metricValues[metricId]?.to ?? '');
  return Number.isFinite(previousTo) ? String(previousTo) : '0';
}

function getInitialMetricTo(previousRow: ZoneDraftRow | undefined, metricId: string): string {
  const fromValue = Number.parseFloat(getInitialMetricFrom(previousRow, metricId));
  if (!Number.isFinite(fromValue)) return '';
  return String(fromValue + 10);
}

function getRangeState(value: ZoneMetricDraft): { valid: boolean } {
  const from = Number.parseFloat(value.from.trim());
  const to = Number.parseFloat(value.to.trim());
  return {
    valid: Number.isFinite(from) && Number.isFinite(to) && from < to,
  };
}

function validateRows(
  rows: ZoneDraftRow[],
  metrics: Metric[],
  t: SportsCatalogStrings,
): string | null {
  if (rows.length === 0) return t.intensityZones.errors.field;

  if (rows[0]?.zoneNumber !== 0) {
    return 'La primera zona debe empezar en Z0.';
  }

  for (const metric of metrics) {
    let previousUpper = 0;
    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index];
      if (!row) {
        return t.intensityZones.errors.field;
      }
      const draft = row.metricValues[metric.id];
      if (!draft) {
        return t.intensityZones.errors.field;
      }
      let from: number;
      let to: number;
      try {
        from = parseRequiredDecimal(draft.from);
        to = parseRequiredDecimal(draft.to);
      } catch {
        return t.intensityZones.errors.field;
      }

      if (index === 0 && from !== 0) {
        return `${t.intensityZones.errors.continuity} ${metric.name}: la primera subzona debe empezar en 0.`;
      }
      if (to < from) {
        return `${t.intensityZones.errors.range} ${metric.name}: ${formatRowLabel(row.zoneNumber, row.subzoneCode)}.`;
      }
      if (index > 0 && from !== previousUpper) {
        const previousRow = rows[index - 1];
        if (!previousRow) {
          return t.intensityZones.errors.field;
        }
        return `${t.intensityZones.errors.continuity} ${metric.name}: ${formatRowLabel(
          previousRow.zoneNumber,
          previousRow.subzoneCode,
        )} -> ${formatRowLabel(row.zoneNumber, row.subzoneCode)}.`;
      }
      previousUpper = to;
    }
  }

  return null;
}

function findLastIndex<T>(items: T[], predicate: (item: T) => boolean): number {
  for (let index = items.length - 1; index >= 0; index -= 1) {
    const item = items[index];
    if (item !== undefined && predicate(item)) return index;
  }
  return -1;
}

function buildPayload(rows: ZoneDraftRow[], metrics: Metric[]) {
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
