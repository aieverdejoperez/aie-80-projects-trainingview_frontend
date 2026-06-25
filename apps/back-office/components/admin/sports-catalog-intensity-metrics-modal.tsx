'use client';

import {
  CreateIntensityMetricRequestSchema,
  type Discipline,
  type IntensityMetric,
  createIntensityMetric,
  fetchIntensityMetrics,
  updateIntensityMetric,
} from '@/features/admin/api/contracts';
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
}

export function SportsCatalogIntensityMetricsModal({
  discipline,
  open,
  onOpenChange,
}: SportsCatalogIntensityMetricsModalProps) {
  const t = useDict(sportsCatalogDict);
  const titleId = useId();

  const [metrics, setMetrics] = useState<IntensityMetric[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedMetricId, setSelectedMetricId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [measureType, setMeasureType] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedMetric = useMemo(
    () => metrics.find((metric) => metric.id === selectedMetricId) ?? null,
    [metrics, selectedMetricId],
  );

  const reload = useCallback(
    async (preferredMetricId?: string) => {
      setLoading(true);
      setError(null);
      try {
        const items = await fetchIntensityMetrics(discipline.id);
        setMetrics(items);
        setSelectedMetricId((current) => {
          if (preferredMetricId && items.some((metric) => metric.id === preferredMetricId)) {
            return preferredMetricId;
          }
          if (current && items.some((metric) => metric.id === current)) {
            return current;
          }
          return items[0]?.id ?? null;
        });
      } catch (err) {
        logError('sports-catalog-intensity-metrics-load', err);
        setError(t.intensityMetrics.errors.load);
      } finally {
        setLoading(false);
      }
    },
    [discipline.id, t.intensityMetrics.errors.load],
  );

  useEffect(() => {
    if (!open) return;
    setMetrics([]);
    setSelectedMetricId(null);
    setName('');
    setMeasureType('');
    setFieldError(null);
    setError(null);
    void reload();
  }, [open, reload]);

  useEffect(() => {
    if (!open) return;
    if (selectedMetric) {
      setName(selectedMetric.name);
      setMeasureType(selectedMetric.measureType);
    } else {
      setName('');
      setMeasureType('');
    }
    setFieldError(null);
  }, [open, selectedMetric]);

  function startCreate() {
    setSelectedMetricId(null);
    setName('');
    setMeasureType('');
    setFieldError(null);
  }

  function selectMetric(metricId: string) {
    setSelectedMetricId(metricId);
  }

  async function handleSubmit() {
    setSubmitting(true);
    setFieldError(null);
    setError(null);

    try {
      const payload = CreateIntensityMetricRequestSchema.parse({ name, measureType });
      if (selectedMetric) {
        const updated = await updateIntensityMetric({
          disciplineId: discipline.id,
          id: selectedMetric.id,
          ...payload,
        });
        await reload(updated.id);
      } else {
        const created = await createIntensityMetric({
          disciplineId: discipline.id,
          ...payload,
        });
        await reload(created.id);
      }
    } catch (err) {
      if (err && typeof err === 'object' && 'issues' in err) {
        const issues = err as { issues?: Array<{ message: string }> };
        setFieldError(issues.issues?.[0]?.message ?? t.intensityMetrics.errors.field);
      } else {
        logError('sports-catalog-intensity-metrics-save', err);
        setError(t.intensityMetrics.errors.save);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const isBusy = loading || submitting;
  const heading = t.intensityMetrics.title;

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
                {heading}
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

          <div className="grid gap-4 overflow-y-auto px-5 py-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
            <section className="flex min-h-0 flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-col gap-0.5">
                  <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                    {t.intensityMetrics.listTitle}
                  </span>
                  <span className="text-[12.5px] text-[color:var(--color-text-muted)]">
                    {t.intensityMetrics.listSubtitle}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={startCreate}
                  disabled={isBusy}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[color:var(--color-primary)] px-3 text-[12px] font-semibold tracking-tight transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:cursor-not-allowed disabled:opacity-60"
                  style={{ color: 'var(--color-on-primary)' }}
                >
                  <Icon name="plus" size={13} strokeWidth={2.5} />
                  {t.intensityMetrics.newMetric}
                </button>
              </div>

              {loading ? (
                <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-4 py-8">
                  <div className="space-y-2">
                    <div className="h-3.5 w-48 animate-pulse rounded bg-[color:var(--color-border-soft)]" />
                    <div className="h-3.5 w-full animate-pulse rounded bg-[color:var(--color-border-soft)]" />
                    <div className="h-3.5 w-5/6 animate-pulse rounded bg-[color:var(--color-border-soft)]" />
                  </div>
                </div>
              ) : error ? (
                <div className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-4 py-4">
                  <div className="text-[13px] text-[color:var(--color-danger)]">{error}</div>
                  <button
                    type="button"
                    onClick={() => void reload()}
                    className="inline-flex h-9 items-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12.5px] font-semibold transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)]"
                  >
                    {t.intensityMetrics.retry}
                  </button>
                </div>
              ) : metrics.length === 0 ? (
                <div className="flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-4 py-8 text-center">
                  <div className="max-w-md space-y-2">
                    <p className="font-semibold text-[color:var(--color-text-strong)]">
                      {t.intensityMetrics.emptyTitle}
                    </p>
                    <p className="text-[12.5px] leading-relaxed text-[color:var(--color-text-muted)]">
                      {t.intensityMetrics.emptyBody}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={startCreate}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[color:var(--color-primary)] px-3 text-[12px] font-semibold tracking-tight transition-colors hover:bg-[color:var(--color-primary-deep)]"
                    style={{ color: 'var(--color-on-primary)' }}
                  >
                    <Icon name="plus" size={13} strokeWidth={2.5} />
                    {t.intensityMetrics.newMetric}
                  </button>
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
                          {t.intensityMetrics.columns.measureType}
                        </th>
                        <th className="px-3 py-2 text-right font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                          {t.intensityMetrics.columns.actions}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {metrics.map((metric) => {
                        const active = metric.id === selectedMetricId;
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
                              {metric.measureType}
                            </td>
                            <td className="px-3 py-2 text-right">
                              <button
                                type="button"
                                onClick={() => selectMetric(metric.id)}
                                className="inline-flex h-7 items-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[11px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)]"
                              >
                                {t.actions.edit}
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

            <aside className="flex min-h-0 flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-4">
              <div className="flex flex-col gap-0.5">
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                  {selectedMetric
                    ? t.intensityMetrics.form.editTitle
                    : t.intensityMetrics.form.createTitle}
                </span>
                <span className="text-[12.5px] text-[color:var(--color-text-muted)]">
                  {selectedMetric
                    ? t.intensityMetrics.form.editSubtitle
                    : t.intensityMetrics.form.createSubtitle}
                </span>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
                  {t.intensityMetrics.form.name}
                </span>
                <input
                  type="text"
                  value={name}
                  disabled={isBusy}
                  onChange={(event) => setName(event.target.value)}
                  placeholder={t.intensityMetrics.form.namePlaceholder}
                  className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[13px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)] disabled:opacity-60"
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
                  {t.intensityMetrics.form.measureType}
                </span>
                <input
                  type="text"
                  value={measureType}
                  disabled={isBusy}
                  onChange={(event) => setMeasureType(event.target.value)}
                  placeholder={t.intensityMetrics.form.measureTypePlaceholder}
                  className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[13px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)] disabled:opacity-60"
                />
              </label>

              {selectedMetric && (
                <button
                  type="button"
                  onClick={startCreate}
                  disabled={isBusy}
                  className="inline-flex h-9 items-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12.5px] font-semibold transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)] disabled:opacity-60"
                >
                  {t.intensityMetrics.form.reset}
                </button>
              )}

              {fieldError && (
                <p
                  role="alert"
                  className="text-[12px] font-medium text-[color:var(--color-danger)]"
                >
                  {fieldError}
                </p>
              )}
              {error && !loading && (
                <div
                  role="alert"
                  className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[12.5px] text-[color:var(--color-text)]"
                >
                  {error}
                </div>
              )}

              <div className="mt-auto flex justify-end gap-2 border-t border-[color:var(--color-border-soft)] pt-3">
                <Dialog.Close asChild>
                  <button
                    type="button"
                    disabled={submitting}
                    className="inline-flex h-9 items-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12.5px] font-semibold transition-colors hover:border-[color:var(--color-text-muted)] disabled:opacity-60"
                  >
                    {t.intensityMetrics.form.cancel}
                  </button>
                </Dialog.Close>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => void handleSubmit()}
                  className="inline-flex h-9 items-center rounded-md bg-[color:var(--color-primary)] px-4 text-[12.5px] font-semibold tracking-tight shadow-[var(--shadow-cta)] transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:cursor-not-allowed disabled:opacity-60"
                  style={{ color: 'var(--color-on-primary)' }}
                >
                  {submitting
                    ? t.intensityMetrics.form.saving
                    : selectedMetric
                      ? t.intensityMetrics.form.submitEdit
                      : t.intensityMetrics.form.submitCreate}
                </button>
              </div>
            </aside>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
