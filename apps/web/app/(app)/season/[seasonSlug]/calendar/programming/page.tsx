import { Suspense } from 'react';

import { CalendarContainer } from '@/features/planning/calendar';
import { Spinner } from '@/shared/ui/primitives/spinner';

export const metadata = {
  title: 'Programación · Calendario · TrainingView',
};

export default function Page() {
  return (
    <Suspense
      fallback={
        <div
          className="flex min-h-[60vh] items-center justify-center"
          role="status"
          aria-label="Cargando calendario"
        >
          <Spinner size="lg" />
        </div>
      }
    >
      <CalendarContainer activeView="programming" />
    </Suspense>
  );
}
