import dynamic from 'next/dynamic';

import { Spinner } from '@/shared/ui';

// La pantalla seasons (timeline + drag&drop + editor + gráfica) es pesada.
// Dynamic import del container lo separa del bundle compartido del route group.
// El container es 'use client', así que el chunk solo evalúa en cliente.
const SeasonsContainer = dynamic(
  () => import('@/features/planning/seasons').then((m) => ({ default: m.SeasonsContainer })),
  {
    loading: () => (
      <div
        className="flex min-h-[60vh] items-center justify-center"
        role="status"
        aria-label="Cargando temporadas"
      >
        <Spinner size="lg" />
      </div>
    ),
  },
);

export const metadata = {
  title: 'Temporadas · TrainingView',
};

export default function Page() {
  return <SeasonsContainer />;
}
