'use client';

import { sportsCatalogDict, useDict } from '@/lib/i18n-admin';
import { ExerciseVariantEditor } from '../_components/exercise-variant-editor';

// Sub-ruta `/es/admin/sports-catalog/exercises` — editor master-detail de ejercicios.
// A diferencia de las otras 3 sub-rutas (tabla simple + modal compartido), los
// ejercicios usan un editor enriquecido (lista + detalle + selección de factores
// filtrada por compatibilidad con el deporte). Reusa el CatalogProvider del layout
// (datos ya cargados) y MI contrato único (createExercise/updateExercise).
export default function ExercisesTabPage() {
  const t = useDict(sportsCatalogDict);
  return <ExerciseVariantEditor t={t} />;
}
