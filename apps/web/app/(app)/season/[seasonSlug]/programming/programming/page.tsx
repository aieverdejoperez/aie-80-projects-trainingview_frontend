import { Suspense } from 'react';

import { CalendarContainer } from '@/features/planning/calendar';
import { Spinner } from '@/shared/ui/primitives/spinner';

export const metadata = {
  title: 'Programación · TrainingView',
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <div
          className="flex min-h-[60vh] items-center justify-center"
          role="status"
          aria-label="Cargando programación"
        >
          <Spinner size="lg" />
        </div>
      }
    >
      <CalendarContainer activeView="programming" />
    </Suspense>
  );
}
