'use client';

// season-detail-container.tsx — wiring estable del DETALLE de temporada (lectura, F1c).
//
// Cablea usePlanningDetailQuery (GET planning/:id, MSW en dev) y pasa el planning
// detallado tipado al SeasonDetailView. El `onBack` limpia el `?id=` para volver al
// listado (el container raíz ramifica list/detalle según el searchParam `id`).
//
// Nota de fase: F1c es SOLO LECTURA. La edición del árbol, crear/reordenar y el Gantt
// de 52 semanas llegan en F2 (usarán useUpdatePlanningMutation, ya disponible).

import { ROUTES } from '@/lib/routes/gen';
import { useRouter } from 'next/navigation';

import { usePlanningDetailQuery } from '../api/queries';
import { SeasonDetailView } from './season-detail-view';

export function SeasonDetailContainer({ id }: { id: string }) {
  const router = useRouter();
  const { data, isPending, isError } = usePlanningDetailQuery(id);

  const onBack = () => router.push(ROUTES.app.planning.seasons());

  return <SeasonDetailView planning={data} loading={isPending} error={isError} onBack={onBack} />;
}
