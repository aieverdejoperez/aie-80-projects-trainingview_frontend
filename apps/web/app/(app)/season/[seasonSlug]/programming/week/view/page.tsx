import { Suspense } from 'react';

import { CalendarContainer } from '@/features/planning/calendar';
import { AutoSkeleton } from '@/shared/ui';

export const metadata = {
  title: 'Semana · Programación · TrainingView',
};

export default function Page() {
  return (
    <Suspense fallback={<AutoSkeleton variant="calendar" className="min-h-[60vh]" />}>
      <CalendarContainer activeView="week" />
    </Suspense>
  );
}
