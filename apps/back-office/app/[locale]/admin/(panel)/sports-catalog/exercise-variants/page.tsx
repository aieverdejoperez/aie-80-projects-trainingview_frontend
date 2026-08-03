'use client';

import { sportsCatalogDict, useDict } from '@/lib/i18n-admin';
import { ExerciseEditor } from '../_components/exercise-editor';

// Sub-ruta `/es/admin/sports-catalog/exercise-variants` — Editor master-detail de ejercicios y sus variantes asociadas.
export default function ExerciseVariantsTabPage() {
  const t = useDict(sportsCatalogDict);
  return <ExerciseEditor t={t} />;
}
