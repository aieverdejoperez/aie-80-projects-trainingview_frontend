'use client';

import { PerformanceTab } from '@/features/performance';
import { usePerformanceQuery } from '@/features/performance/api/queries';
import type { PerformancePeriodId, SportCode } from '@/lib/data/performance-mocks';
import { AutoSkeleton } from '@/shared/ui';
import { tabPanelProps } from '@/shared/ui/patterns/tab-bar';
import { parseAsBoolean, parseAsString, useQueryState } from 'nuqs';

export default function PerformanceOverviewPage() {
  const [sport, setSport] = useQueryState('sport', parseAsString.withDefault('running'));
  const [period, setPeriod] = useQueryState('period', parseAsString.withDefault('28d'));
  const [compare, setCompare] = useQueryState('compare', parseAsBoolean.withDefault(false));

  const { data, isLoading } = usePerformanceQuery({
    sport: sport as SportCode,
    period: period as PerformancePeriodId,
  });

  return (
    <div {...tabPanelProps('performance', 'performance')} className="flex flex-col gap-4">
      {isLoading || !data ? (
        <AutoSkeleton variant="card" lines={6} />
      ) : (
        <PerformanceTab
          data={data}
          sport={sport as SportCode}
          onSportChange={(s: SportCode) => setSport(s)}
          period={period as PerformancePeriodId}
          onPeriodChange={(p: PerformancePeriodId) => setPeriod(p)}
          compare={compare}
          onCompareChange={(c: boolean) => setCompare(c)}
        />
      )}
    </div>
  );
}
