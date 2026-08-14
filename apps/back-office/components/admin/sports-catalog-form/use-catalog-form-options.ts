import type { CatalogEntity } from '@/app/[locale]/admin/(panel)/sports-catalog/_components/catalog-context';
import type {
  Exercise,
  Factor,
  FactorCategory,
  Metric,
  MetricUnitDefinition,
  Sport,
} from '@/features/admin/api/contracts/sports-catalog.contract';
import { useMemo } from 'react';
import type { Option } from './fields';

export function useCatalogFormOptions({
  entity,
  sportId,
  exerciseId,
  exercises,
  factors,
  sports,
  metrics,
  metricUnitDefinitions,
  metricUnitDisplayByCode,
  categories,
}: {
  entity: CatalogEntity;
  sportId: string;
  exerciseId: string;
  exercises: Exercise[];
  factors: Factor[];
  sports: Sport[];
  metrics: Metric[];
  categories: FactorCategory[];
  metricUnitDefinitions: { rows: MetricUnitDefinition[] };
  metricUnitDisplayByCode: Map<string, string>;
}) {
  const multiOptions: Option[] = useMemo(() => {
    if (entity === 'discipline')
      return exercises
        .filter((e) => !sportId || e.sportId === sportId)
        .map((e) => ({ value: e.id, label: e.name }));
    if (entity === 'exercise') return factors.map((f) => ({ value: f.id, label: f.name }));
    if (entity === 'factor') return sports.map((s) => ({ value: s.id, label: s.name }));
    if (entity === 'exerciseVariant') {
      const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
      return factors.map((f) => ({
        value: f.id,
        label: f.name,
        categoryId: f.categoryId,
        categoryName: categoryMap.get(f.categoryId) || 'Sin categoría',
      }));
    }
    return [];
  }, [entity, exercises, factors, sports, sportId, exerciseId, categories]);

  const disciplineMetricOptions: Option[] = useMemo(() => {
    if (entity !== 'discipline') return [];
    return metrics.map((metric) => ({
      value: metric.id,
      label: `${metric.name} · ${metricUnitDisplayByCode.get(metric.measure) ?? metric.measure}`,
    }));
  }, [entity, metricUnitDisplayByCode, metrics]);

  const metricUnitOptions: Option[] = useMemo(
    () =>
      metricUnitDefinitions.rows.map((unit) => ({
        value: unit.unitCode,
        label: `${unit.displayUnit}`,
      })),
    [metricUnitDefinitions.rows],
  );

  return {
    multiOptions,
    disciplineMetricOptions,
    metricUnitOptions,
  };
}
