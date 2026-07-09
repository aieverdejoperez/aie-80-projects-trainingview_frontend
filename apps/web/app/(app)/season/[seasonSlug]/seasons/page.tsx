import { SeasonsToPlanRedirect } from '@/features/planning/seasons';

// Legacy: /season/<seasonSlug>/seasons → /season/<seasonSlug>/plan. El board de
// una temporada es su PLANIFICACIÓN (doctrina Temporada≠Planificación — Carles
// 2026-07-09). Preserva slug y query (?id= del detalle).
export const metadata = {
  title: 'Planificación · TrainingView',
};

export default function Page() {
  return <SeasonsToPlanRedirect />;
}
