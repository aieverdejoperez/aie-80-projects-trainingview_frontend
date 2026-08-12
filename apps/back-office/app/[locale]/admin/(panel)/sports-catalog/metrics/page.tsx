'use client';

import { SportsCatalogCsvActions } from '@/components/admin/sports-catalog-csv-actions';
import { type Metric, deleteMetric } from '@/features/admin/api/contracts/sports-catalog.contract';
import { sportsCatalogDict, useDict } from '@/lib/i18n-admin';
import { logError } from '@/lib/log-error';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useCatalog } from '../_components/catalog-context';
import {
  ActionsCell,
  CatalogTable,
  NameCell,
  RowActionButton,
  Th,
} from '../_components/catalog-table';

export default function MetricsTabPage() {
  const t = useDict(sportsCatalogDict);
  const { metrics, metricUnitDisplayByCode, openCreate, openEdit, openTranslations } = useCatalog();
  const { rows, loading, error, errorMessage } = metrics;
  const router = useRouter();
  const pathname = usePathname();

  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const filtered = q
    ? rows.filter(
        (metric) =>
          metric.name.toLowerCase().includes(q) ||
          metric.measure.toLowerCase().includes(q) ||
          (metricUnitDisplayByCode.get(metric.measure)?.toLowerCase().includes(q) ?? false),
      )
    : rows;

  async function handleDelete(metric: Metric) {
    if (!window.confirm(`Eliminar la métrica "${metric.name}"?`)) return;
    try {
      await deleteMetric(metric.id);
      metrics.reload();
      if (!pathname.endsWith('/pro')) {
        const base = pathname.split('/sports-catalog')[0];
        router.push(`${base}/sports-catalog/pro`);
      }
    } catch (err) {
      logError('sports-catalog-metrics-delete', err);
      window.alert(err instanceof Error ? err.message : 'No se pudo eliminar la métrica.');
    }
  }

  return (
    <CatalogTable
      t={t}
      count={filtered.length}
      searchValue={query}
      onSearchChange={setQuery}
      searchPlaceholder={t.search.placeholder}
      loading={loading}
      error={error}
      errorMessage={errorMessage}
      createLabel={t.create.metric}
      toolbarActions={
        <div className="flex flex-col gap-2">
          <SportsCatalogCsvActions entity="metric" mode="catalog" onCompleted={metrics.reload} />
          <SportsCatalogCsvActions
            entity="metric"
            mode="translations"
            onCompleted={metrics.reload}
          />
        </div>
      }
      onCreate={() => openCreate('metric')}
      head={
        <>
          <Th>{t.columns.name}</Th>
          <Th>{t.columns.measure}</Th>
          <Th align="right">{t.columns.actions}</Th>
        </>
      }
    >
      {filtered.map((metric) => (
        <tr key={metric.id} className="border-t border-[color:var(--color-border-soft)]">
          <NameCell onClick={() => openEdit('metric', metric)}>{metric.name}</NameCell>
          <td className="px-3 py-2 text-[color:var(--color-text-muted)]">
            {metricUnitDisplayByCode.get(metric.measure) ?? metric.measure}
          </td>
          <ActionsCell>
            <div className="flex justify-end gap-2">
              <RowActionButton onClick={() => openEdit('metric', metric)} label={t.actions.edit} />
              <RowActionButton
                onClick={() => openTranslations('metric', metric)}
                label={t.actions.translations}
              />
              <RowActionButton onClick={() => void handleDelete(metric)} label={t.actions.delete} />
            </div>
          </ActionsCell>
        </tr>
      ))}
    </CatalogTable>
  );
}
