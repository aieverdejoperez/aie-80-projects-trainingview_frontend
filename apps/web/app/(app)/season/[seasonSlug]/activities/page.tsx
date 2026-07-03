import { Suspense } from 'react';

import { ActivitiesCatalogContainer } from '@/features/planning/activities';
import { Spinner } from '@/shared/ui';

export const metadata = {
  title: 'Catálogo de actividades · TrainingView',
};

export default function Page() {
  // Suspense boundary: el container lee `useSearchParams` (date/from).
  return (
    <Suspense
      fallback={
        <div
          className="flex min-h-[60vh] items-center justify-center"
          role="status"
          aria-label="Cargando actividades"
        >
          <Spinner size="lg" />
        </div>
      }
    >
      <ActivitiesCatalogContainer />
    </Suspense>
  );
}
