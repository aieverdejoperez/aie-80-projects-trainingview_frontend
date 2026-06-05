import dynamic from 'next/dynamic';

import { Spinner } from '@/shared/ui';

// PerformanceContainer monta un view de ~2k LOC con charts. Dynamic import lo separa
// del bundle inicial del route group y reduce el First Load JS de esta ruta. El
// container es 'use client', así que el chunk solo evalúa en cliente.
const PerformanceContainer = dynamic(
  () =>
    import('@/features/performance').then((m) => ({
      default: m.PerformanceContainer,
    })),
  {
    loading: () => (
      <div
        className="flex min-h-[60vh] items-center justify-center"
        role="status"
        aria-label="Cargando performance"
      >
        <Spinner size="lg" />
      </div>
    ),
  },
);

export const metadata = {
  title: 'Performance · TrainingView',
};

export default function Page() {
  return <PerformanceContainer />;
}
