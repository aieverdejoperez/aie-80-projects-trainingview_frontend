'use client';

import { AchievementsTab } from '@/features/performance';
import { tabPanelProps } from '@/shared/ui/patterns/tab-bar';

export default function AchievementsPage() {
  return (
    <div {...tabPanelProps('performance', 'achievements')} className="flex flex-col gap-4">
      <AchievementsTab />
    </div>
  );
}
