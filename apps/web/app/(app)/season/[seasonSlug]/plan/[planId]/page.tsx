import dynamic from 'next/dynamic';
import { Suspense } from 'react';

import { Spinner } from '@/shared/ui';

// La pantalla seasons (timeline + drag&drop + editor + gráfica) es pesada.
// Dynamic import del container lo separa del bundle compartido del route group.
// El container es 'use client', así que el chunk solo evalúa en cliente.
const SeasonsContainer = dynamic(
  () =>
    import('@/features/planning/seasons').then((m) => ({
      default: m.SeasonsContainer,
    })),
  {
    loading: () => (
      <div
        className="flex min-h-[60vh] items-center justify-center"
        role="status"
        aria-label="Cargando planificación"
      >
        <Spinner size="lg" />
      </div>
    ),
  },
);

export const metadata = {
  title: 'Planificación · TrainingView',
};

export default function Page() {
  // Suspense boundary: el container raíz lee `params` o `useSearchParams` para ramificar
  // listado ↔ detalle; Next 15 lo exige envuelto en Suspense para el prerender.
  return (
    <Suspense
      fallback={
        <div
          className="flex min-h-[60vh] items-center justify-center"
          role="status"
          aria-label="Cargando planificación"
        >
          <Spinner size="lg" />
        </div>
      }
    >
      <SeasonsContainer />
    </Suspense>
  );
}
