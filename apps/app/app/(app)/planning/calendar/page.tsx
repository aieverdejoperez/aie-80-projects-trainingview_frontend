import { Suspense } from 'react';

import { CalendarContainer } from '@/features/planning/calendar';
import { Spinner } from '@/shared/ui';

export const metadata = {
  title: 'Calendario · TrainingView',
};

export default function Page() {
  // Suspense boundary: el container lee `useSearchParams` (newSession/prefill/date);
  // Next 15 lo exige envuelto en Suspense para el prerender (mismo patrón que
  // planning/seasons/page.tsx).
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
      <CalendarContainer />
    </Suspense>
  );
}
