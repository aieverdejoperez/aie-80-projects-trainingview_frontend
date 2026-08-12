'use client';

import { sportsCatalogDict, useDict } from '@/lib/i18n-admin';
import { ExerciseVariantEditor } from '../_components/exercise-variant-editor';

// Sub-ruta `/es/admin/sports-catalog/exercise-variants` — Editor master-detail de ejercicios y sus variantes asociadas.
export default function ExerciseVariantsTabPage() {
  const t = useDict(sportsCatalogDict);
  return <ExerciseVariantEditor t={t} />;
}
