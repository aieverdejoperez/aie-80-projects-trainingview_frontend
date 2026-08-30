import { SeasonsContainer } from '@/features/planning/seasons';
import { AutoSkeleton } from '@/shared/ui';
import { Suspense } from 'react';

// /season/seasons — LISTADO de temporadas (board de coach). Es a donde apunta
// «Ver mis temporadas» del inicio (features/home).
//
// Antes esta page era un puente que redirigía a /season/<seasonSlug>/plan, o sea
// al board de UNA temporada. Con la lista de cinco en el store la pantalla se
// quedaba en el estado vacío «Aún no hay temporadas» porque el redirect no tenía
// slug al que ir y `SeasonPathRedirect` cae en `SeasonEmptyState`. El listado
// SÍ existía (`seasons-view.tsx`) y no lo montaba ningún contenedor.
//
// `SeasonsContainer` ramifica por slug: sin slug (esta ruta) monta el listado;
// con slug (/season/[seasonSlug]/plan) monta el board de esa temporada.
export const metadata = {
  title: 'Temporadas · TrainingView',
};

export default function Page() {
  // Suspense: el container lee `useSearchParams` para ramificar listado ↔ detalle
  // y Next 15 lo exige envuelto para el prerender.
  return (
    <Suspense fallback={<AutoSkeleton variant="calendar" className="min-h-[60vh]" />}>
      <SeasonsContainer />
    </Suspense>
  );
}
