import type { CatalogEntity } from '@/app/[locale]/admin/(panel)/sports-catalog/_components/catalog-context';
import {
  CreateDisciplineRequestSchema,
  CreateExerciseRequestSchema,
  CreateExerciseVariantRequestSchema,
  CreateFactorRequestSchema,
  CreateMetricRequestSchema,
  CreateSportRequestSchema,
  type Discipline,
  type Exercise,
  type ExerciseVariant,
  type Factor,
  type FactorCategory,
  type Metric,
  SPORT_COLOR_CLEAR,
  type Sport,
  createDiscipline,
  createExercise,
  createExerciseVariant,
  createFactor,
  createMetric,
  createSport,
  updateDiscipline,
  updateExercise,
  updateExerciseVariant,
  updateFactor,
  updateMetric,
  updateSport,
} from '@/features/admin/api/contracts/sports-catalog.contract';
import {
  CreateIntensityProfileRequestSchema,
  type IntensityProfile,
  createIntensityProfile,
  updateIntensityProfile,
} from '@/features/admin/api/contracts/sports-catalog/intensity-profiles.contract';
import {
  CreateFactorCategoryRequestSchema,
  createFactorCategory,
  updateFactorCategory,
} from '@/features/admin/api/contracts/training-factor-categories.contract';

export async function submitCatalogForm({
  entity,
  editing,
  name,
  code,
  colorHex,
  type,
  sportId,
  categoryId,
  disciplineId,
  exerciseId,
  measure,
  multi,
  disciplineIds,
  metricIds,
}: {
  entity: CatalogEntity;
  editing:
    | Sport
    | Discipline
    | Exercise
    | Metric
    | Factor
    | FactorCategory
    | ExerciseVariant
    | IntensityProfile
    | null;
  name: string;
  code: string;
  colorHex: string | null;
  type: 'Deportiva' | 'Generica' | 'Profesional';
  sportId: string;
  categoryId: string;
  disciplineId: string;
  exerciseId: string;
  measure: string;
  multi: string[];
  disciplineIds: string[];
  metricIds: string[];
}) {
  if (entity === 'sport') {
    const input = CreateSportRequestSchema.parse({
      name,
      code,
      colorHex,
      type,
    });
    if (editing) {
      await updateSport({
        ...input,
        id: editing.id,
        colorHex: input.colorHex ?? SPORT_COLOR_CLEAR,
      });
    } else await createSport(input);
  } else if (entity === 'discipline') {
    const input = CreateDisciplineRequestSchema.parse({
      sportId,
      name,
      code,
      exerciseIds: multi,
      metricIds,
    });
    if (editing) await updateDiscipline({ ...input, id: editing.id });
    else await createDiscipline(input);
  } else if (entity === 'exercise') {
    const input = CreateExerciseRequestSchema.parse({
      sportId,
      name,
      requiredFactorIds: [], // ADR: Los factores van en la variante, no en el ejercicio
    });
    if (editing) await updateExercise({ ...input, id: editing.id });
    else await createExercise(input);
  } else if (entity === 'factor') {
    const input = CreateFactorRequestSchema.parse({
      categoryId,
      name,
      applicableSportIds: multi,
    });
    if (editing) await updateFactor({ ...input, id: editing.id });
    else await createFactor(input);
  } else if (entity === 'metric') {
    const input = CreateMetricRequestSchema.parse({
      name,
      measure,
    });
    if (editing) await updateMetric({ ...input, id: editing.id });
    else await createMetric(input);
  } else if (entity === 'exerciseVariant') {
    const input = CreateExerciseVariantRequestSchema.parse({
      exerciseId,
      name,
      requiredFactorIds: multi,
      disciplineIds,
    });
    if (editing) await updateExerciseVariant({ ...input, id: editing.id });
    else await createExerciseVariant(input);
  } else if (entity === 'intensityProfile') {
    const input = CreateIntensityProfileRequestSchema.parse({ name });
    if (editing) await updateIntensityProfile({ ...input, id: editing.id });
    else await createIntensityProfile(input);
  } else {
    const input = CreateFactorCategoryRequestSchema.parse({ name });
    if (editing) await updateFactorCategory({ ...input, id: editing.id });
    else await createFactorCategory(input);
  }
}
