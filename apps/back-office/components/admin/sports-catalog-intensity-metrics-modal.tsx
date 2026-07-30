'use client';

import { useCatalog } from '@/app/[locale]/admin/(panel)/sports-catalog/_components/catalog-context';
import {
  type Discipline,
  type Metric,
  fetchMetrics,
  updateDiscipline,
} from '@/features/admin/api/contracts/sports-catalog.contract';
import { sportsCatalogDict, useDict } from '@/lib/i18n-admin';
import { logError } from '@/lib/log-error';
import * as Dialog from '@radix-ui/react-dialog';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useCallback, useEffect, useId, useMemo, useState } from 'react';

interface SportsCatalogIntensityMetricsModalProps {
  discipline: Discipline;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function SportsCatalogIntensityMetricsModal({
  discipline,
  open,
  onOpenChange,
  onSaved,
}: SportsCatalogIntensityMetricsModalProps) {
  const t = useDict(sportsCatalogDict);
  const { metricUnitDisplayByCode } = useCatalog();
  const titleId = useId();

  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [selectedMetricIds, setSelectedMetricIds] = useState<string[]>(discipline.metricIds);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const assignedMetrics = useMemo(
    () => metrics.filter((metric) => selectedMetricIds.includes(metric.id)),
    [metrics, selectedMetricIds],
  );
  const availableMetrics = useMemo(() => {
    const q = query.trim().toLowerCase();
    return metrics.filter(
      (metric) =>
        !selectedMetricIds.includes(metric.id) &&
        (!q ||
          metric.name.toLowerCase().includes(q) ||
          metric.measure.toLowerCase().includes(q) ||
          (metricUnitDisplayByCode.get(metric.measure)?.toLowerCase().includes(q) ?? false)),
    );
  }, [metricUnitDisplayByCode, metrics, query, selectedMetricIds]);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await fetchMetrics();
      setMetrics(items);
      setSelectedMetricIds((current) =>
        current.filter((metricId) => items.some((metric) => metric.id === metricId)),
      );
    } catch (err) {
      logError('sports-catalog-intensity-metrics-load', err);
      setError(t.intensityMetrics.errors.load);
    } finally {
      setLoading(false);
    }
  }, [t.intensityMetrics.errors.load]);

  useEffect(() => {
    if (!open) return;
    setMetrics([]);
    setSelectedMetricIds(discipline.metricIds);
    setQuery('');
    setError(null);
    void reload();
  }, [discipline.metricIds, open, reload]);

  function toggleMetric(metricId: string) {
    setSelectedMetricIds((current) =>
      current.includes(metricId) ? current.filter((id) => id !== metricId) : [...current, metricId],
    );
    setError(null);
  }

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      await updateDiscipline({
        id: discipline.id,
        sportId: discipline.sportId,
        name: discipline.name,
        code: discipline.code,
        exerciseIds: discipline.exerciseIds,
        metricIds: selectedMetricIds,
      });
      onSaved();
      onOpenChange(false);
    } catch (err) {
      logError('sports-catalog-intensity-metrics-save', err);
      setError(err instanceof Error ? err.message : t.intensityMetrics.errors.save);
    } finally {
      setSaving(false);
    }
  }

  const isBusy = loading || saving;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/40 backdrop-blur-[2px]" />
        <Dialog.Content
          aria-labelledby={titleId}
          aria-describedby={undefined}
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[90vh] w-[min(1120px,calc(100vw-24px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)]"
          data-component-id="CMP-SportsCatalogIntensityMetricsModal"
        >
          <header className="flex items-start justify-between gap-3 border-b border-[color:var(--color-border-soft)] px-5 py-3.5">
            <div className="min-w-0">
              <Dialog.Title
                id={titleId}
                className="font-[family-name:var(--font-display)] text-[17px] font-semibold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]"
              >
                {t.intensityMetrics.title}
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-[12.5px] text-[color:var(--color-text-muted)]">
                {discipline.name}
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

          <div className="grid gap-4 overflow-y-auto px-5 py-4 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
            <section className="flex min-h-0 flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-4">
              <div className="flex flex-col gap-0.5">
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                  {t.intensityMetrics.assignedTitle}
                </span>
                <span className="text-[12.5px] text-[color:var(--color-text-muted)]">
                  {t.intensityMetrics.assignedSubtitle}
                </span>
              </div>

              {assignedMetrics.length === 0 && !loading ? (
                <div className="flex min-h-[180px] items-center justify-center rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-6 text-center">
                  <div className="max-w-sm space-y-2">
                    <p className="font-semibold text-[color:var(--color-text-strong)]">
                      {t.intensityMetrics.emptyAssignedTitle}
                    </p>
                    <p className="text-[12.5px] leading-relaxed text-[color:var(--color-text-muted)]">
                      {t.intensityMetrics.emptyAssignedBody}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]">
                  <table className="w-full text-[12px]">
                    <thead className="bg-[color:var(--color-surface-muted)]">
                      <tr>
                        <th className="px-3 py-2 text-left font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                          {t.intensityMetrics.columns.name}
                        </th>
                        <th className="px-3 py-2 text-left font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                          {t.intensityMetrics.columns.measure}
                        </th>
                        <th className="px-3 py-2 text-right font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                          {t.intensityMetrics.columns.actions}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {assignedMetrics.map((metric) => (
                        <tr
                          key={metric.id}
                          className="border-t border-[color:var(--color-border-soft)]"
                        >
                          <td className="px-3 py-2 font-semibold text-[color:var(--color-text-strong)]">
                            {metric.name}
                          </td>
                          <td className="px-3 py-2 text-[color:var(--color-text-muted)]">
                            {metric.measure}
                          </td>
                          <td className="px-3 py-2 text-right">
                            <button
                              type="button"
                              onClick={() => toggleMetric(metric.id)}
                              disabled={isBusy}
                              className="inline-flex h-7 items-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[11px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-danger)] hover:text-[color:var(--color-danger)] disabled:opacity-60"
                            >
                              Quitar
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="flex min-h-0 flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-4">
              <div className="flex flex-col gap-0.5">
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                  {t.intensityMetrics.availableTitle}
                </span>
                <span className="text-[12.5px] text-[color:var(--color-text-muted)]">
                  {t.intensityMetrics.availableSubtitle}
                </span>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
                  {t.intensityMetrics.searchPlaceholder}
                </span>
                <input
                  type="search"
                  value={query}
                  disabled={isBusy}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={t.intensityMetrics.searchPlaceholder}
                  className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[13px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)] disabled:opacity-60"
                />
              </label>

              {loading ? (
                <div className="space-y-2 rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-8">
                  <div className="h-3.5 w-44 animate-pulse rounded bg-[color:var(--color-border-soft)]" />
                  <div className="h-3.5 w-full animate-pulse rounded bg-[color:var(--color-border-soft)]" />
                  <div className="h-3.5 w-5/6 animate-pulse rounded bg-[color:var(--color-border-soft)]" />
                </div>
              ) : availableMetrics.length === 0 ? (
                <div className="flex min-h-[180px] items-center justify-center rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-6 text-center">
                  <div className="max-w-sm space-y-2">
                    <p className="font-semibold text-[color:var(--color-text-strong)]">
                      {t.intensityMetrics.emptyAvailableTitle}
                    </p>
                    <p className="text-[12.5px] leading-relaxed text-[color:var(--color-text-muted)]">
                      {t.intensityMetrics.emptyAvailableBody}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]">
                  <table className="w-full text-[12px]">
                    <thead className="bg-[color:var(--color-surface-muted)]">
                      <tr>
                        <th className="px-3 py-2 text-left font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                          {t.intensityMetrics.columns.name}
                        </th>
                        <th className="px-3 py-2 text-left font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                          {t.intensityMetrics.columns.measure}
                        </th>
                        <th className="px-3 py-2 text-right font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                          {t.intensityMetrics.columns.actions}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {availableMetrics.map((metric) => {
                        const active = selectedMetricIds.includes(metric.id);
                        return (
                          <tr
                            key={metric.id}
                            className={cn(
                              'border-t border-[color:var(--color-border-soft)]',
                              active && 'bg-[color:var(--color-surface-muted)]',
                            )}
                          >
                            <td className="px-3 py-2 font-semibold text-[color:var(--color-text-strong)]">
                              {metric.name}
                            </td>
                            <td className="px-3 py-2 text-[color:var(--color-text-muted)]">
                              {metricUnitDisplayByCode.get(metric.measure) ?? metric.measure}
                            </td>
                            <td className="px-3 py-2 text-right">
                              <button
                                type="button"
                                onClick={() => toggleMetric(metric.id)}
                                disabled={isBusy}
                                className="inline-flex h-7 items-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[11px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)] disabled:opacity-60"
                              >
                                Añadir
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          {error && (
            <div className="mx-5 mb-2 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12.5px] text-[color:var(--color-danger)]">
              {error}
            </div>
          )}

          <footer className="mt-auto flex justify-end gap-2 border-t border-[color:var(--color-border-soft)] px-5 py-3.5">
            <Dialog.Close asChild>
              <button
                type="button"
                disabled={isBusy}
                className="flex h-9 items-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12.5px] font-semibold transition-colors hover:border-[color:var(--color-text-muted)] disabled:opacity-60"
              >
                {t.intensityMetrics.form.cancel}
              </button>
            </Dialog.Close>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleSave()}
              className="flex h-9 items-center rounded-md bg-[color:var(--color-primary)] px-4 text-[12.5px] font-semibold tracking-tight shadow-[var(--shadow-cta)] transition-all hover:bg-[color:var(--color-primary-deep)] disabled:cursor-not-allowed disabled:opacity-60"
              style={{ color: 'var(--color-on-primary)' }}
            >
              {saving ? t.intensityMetrics.form.saving : t.intensityMetrics.form.save}
            </button>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
