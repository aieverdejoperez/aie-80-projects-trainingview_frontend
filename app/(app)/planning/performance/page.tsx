import dynamic from 'next/dynamic';

import { Spinner } from '@/shared/ui';

// PerformancePage es ~2k LOC con charts. Dynamic import lo separa del
// bundle inicial del route group y reduce el First Load JS de esta ruta.
// El componente es 'use client', así que el chunk solo evalúa en cliente.
const PerformancePage = dynamic(
  () =>
    import('@/components/performance/performance-page').then((m) => ({
      default: m.PerformancePage,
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
  return <PerformancePage />;
}
