import dynamic from 'next/dynamic';

import { Spinner } from '@/shared/ui';

// PlanningSchedulePage es ~440 LOC con timeline + drag&drop + dialogs.
// Dynamic import lo separa del bundle compartido del route group.
// El componente es 'use client', así que el chunk solo evalúa en cliente.
const PlanningSchedulePage = dynamic(
  () =>
    import('@/components/planning/planning-schedule-page').then((m) => ({
      default: m.PlanningSchedulePage,
    })),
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
  return <PlanningSchedulePage />;
}
