'use client';

import { AchievementsTab } from '@/features/performance';
import { usePerformanceQuery } from '@/features/performance/api/queries';
import type { PerformancePeriodId, SportCode } from '@/lib/data/performance-mocks';
import { AutoSkeleton } from '@/shared/ui';
import { tabPanelProps } from '@/shared/ui/patterns/tab-bar';
import { parseAsString, useQueryState } from 'nuqs';

export default function AchievementsPage() {
  const [sport] = useQueryState('sport', parseAsString.withDefault('running'));
  const [period] = useQueryState('period', parseAsString.withDefault('28d'));

  const { data, isLoading } = usePerformanceQuery({
    sport: sport as SportCode,
    period: period as PerformancePeriodId,
  });

  return (
    <div {...tabPanelProps('performance', 'achievements')} className="flex flex-col gap-4">
      {isLoading || !data ? (
        <AutoSkeleton variant="card" lines={3} />
      ) : (
        <AchievementsTab
          achievements={data.achievements}
          streakDays={data.streakDays}
          streakBest={data.streakBest}
        />
      )}
    </div>
  );
}
