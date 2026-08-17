import { Suspense } from 'react';

import { ProgrammingContainer } from '@/features/planning/programming';
import { AutoSkeleton } from '@/shared/ui';

export const metadata = {
  title: 'Semana · Programación · TrainingView',
};

export default function Page() {
  return (
    <Suspense fallback={<AutoSkeleton variant="calendar" className="min-h-[60vh]" />}>
      <ProgrammingContainer activeView="week" />
    </Suspense>
  );
}
