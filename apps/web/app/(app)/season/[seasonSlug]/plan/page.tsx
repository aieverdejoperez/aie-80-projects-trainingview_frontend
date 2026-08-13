import { PlanRedirect } from '@/features/planning/seasons';

// Redirige /season/[seasonSlug]/plan a la planificación activa /season/[seasonSlug]/plan/[planId]
export const metadata = {
  title: 'Planificación · TrainingView',
};

export default function Page() {
  return <PlanRedirect />;
}
