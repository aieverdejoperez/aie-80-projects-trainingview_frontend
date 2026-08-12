'use client';

import { GoalsTab } from '@/features/performance';
import { tabPanelProps } from '@/shared/ui/patterns/tab-bar';

export default function GoalsPage() {
  return (
    <div {...tabPanelProps('performance', 'goals')} className="flex flex-col gap-4">
      <GoalsTab />
    </div>
  );
}
