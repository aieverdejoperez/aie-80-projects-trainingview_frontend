'use client';

import {
  type Discipline,
  type Exercise,
  type ExerciseVariant,
  type Factor,
  type FactorCategory,
  type IntensityProfile,
  type Metric,
  type MetricUnitDefinition,
  type Sport,
  fetchDisciplines,
  fetchExerciseVariants,
  fetchExercises,
  fetchFactorCategories,
  fetchFactors,
  fetchIntensityProfiles,
  fetchMetricUnitDefinitions,
  fetchMetrics,
  fetchSports,
} from '@/features/admin/api/contracts/sports-catalog.contract';
import { type ReactNode, createContext, useCallback, useContext, useMemo } from 'react';
import { type CatalogList, useCatalogList } from './use-catalog-list';
import {
  type CatalogIntensityMetricsModalState,
  type CatalogIntensityZonesModalState,
  type CatalogModalState,
  type CatalogTranslationModalState,
  useCatalogModals,
} from './use-catalog-modals';

export type CatalogEntity =
  | 'sport'
  | 'discipline'
  | 'exercise'
  | 'metric'
  | 'factor'
  | 'category'
  | 'exerciseVariant'
  | 'intensityProfile';

export type CatalogRow =
  | Sport
  | Discipline
  | Exercise
  | Metric
  | Factor
  | FactorCategory
  | ExerciseVariant
  | IntensityProfile;

interface CatalogContextValue {
  sports: CatalogList<Sport>;
  disciplines: CatalogList<Discipline>;
  exercises: CatalogList<Exercise>;
  exerciseVariants: CatalogList<ExerciseVariant>;
  metrics: CatalogList<Metric>;
  metricUnitDefinitions: CatalogList<MetricUnitDefinition>;
  factors: CatalogList<Factor>;
  categories: CatalogList<FactorCategory>;
  intensityProfiles: CatalogList<IntensityProfile>;

  sportNameById: Map<string, string>;
  categoryNameById: Map<string, string>;
  metricUnitDisplayByCode: Map<string, string>;

  modalState: CatalogModalState;
  translationModalState: CatalogTranslationModalState;
  intensityMetricsModalState: CatalogIntensityMetricsModalState;
  intensityZonesModalState: CatalogIntensityZonesModalState;

  openCreate: (entity: CatalogEntity, initialData?: Partial<CatalogRow>) => void;
  openEdit: (entity: CatalogEntity, row: CatalogRow, actionContext?: string) => void;
  openTranslations: (entity: CatalogEntity, row: CatalogRow) => void;
  openIntensityMetrics: (discipline: Discipline) => void;
  openIntensityZones: (
    target: Discipline | Exercise | IntensityProfile,
    type: 'discipline' | 'exercise' | 'intensityProfile',
  ) => void;

  closeModal: () => void;
  closeTranslationModal: () => void;
  closeIntensityMetricsModal: () => void;
  closeIntensityZonesModal: () => void;

  handleSaved: () => void;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

export function CatalogProvider({ children }: { children: ReactNode }) {
  const sports = useCatalogList<Sport>(fetchSports);
  const disciplines = useCatalogList<Discipline>(fetchDisciplines);
  const exercises = useCatalogList<Exercise>(fetchExercises);
  const exerciseVariants = useCatalogList<ExerciseVariant>(fetchExerciseVariants);
  const metrics = useCatalogList<Metric>(fetchMetrics);
  const metricUnitDefinitions = useCatalogList<MetricUnitDefinition>(fetchMetricUnitDefinitions);
  const factors = useCatalogList<Factor>(fetchFactors);
  const categories = useCatalogList<FactorCategory>(fetchFactorCategories);
  const intensityProfiles = useCatalogList<IntensityProfile>(fetchIntensityProfiles);

  const modals = useCatalogModals();

  const sportNameById = useMemo(
    () => new Map(sports.rows.map((s) => [s.id, s.name])),
    [sports.rows],
  );
  const categoryNameById = useMemo(
    () => new Map(categories.rows.map((c) => [c.id, c.name])),
    [categories.rows],
  );
  const metricUnitDisplayByCode = useMemo(
    () => new Map(metricUnitDefinitions.rows.map((unit) => [unit.unitCode, unit.displayUnit])),
    [metricUnitDefinitions.rows],
  );

  const handleSaved = useCallback(() => {
    sports.reload();
    disciplines.reload();
    exercises.reload();
    exerciseVariants.reload();
    metrics.reload();
    factors.reload();
    categories.reload();
    intensityProfiles.reload();
  }, [
    sports,
    disciplines,
    exercises,
    exerciseVariants,
    metrics,
    factors,
    categories,
    intensityProfiles,
  ]);

  const value = useMemo<CatalogContextValue>(
    () => ({
      sports,
      disciplines,
      exercises,
      exerciseVariants,
      metrics,
      metricUnitDefinitions,
      factors,
      categories,
      intensityProfiles,
      sportNameById,
      categoryNameById,
      metricUnitDisplayByCode,
      modalState: modals.modal,
      translationModalState: modals.translationModal,
      intensityMetricsModalState: modals.intensityMetricsModal,
      intensityZonesModalState: modals.intensityZonesModal,
      openCreate: modals.openCreate,
      openEdit: modals.openEdit,
      openTranslations: modals.openTranslations,
      openIntensityMetrics: modals.openIntensityMetrics,
      openIntensityZones: modals.openIntensityZones,
      closeModal: modals.close,
      closeTranslationModal: modals.closeTranslation,
      closeIntensityMetricsModal: modals.closeIntensityMetrics,
      closeIntensityZonesModal: modals.closeIntensityZones,
      handleSaved,
    }),
    [
      sports,
      disciplines,
      exercises,
      exerciseVariants,
      metrics,
      metricUnitDefinitions,
      factors,
      categories,
      intensityProfiles,
      sportNameById,
      categoryNameById,
      metricUnitDisplayByCode,
      modals,
      handleSaved,
    ],
  );

  return <CatalogContext.Provider value={value}>{children}</CatalogContext.Provider>;
}

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) {
    throw new Error('useCatalog debe usarse dentro de <CatalogProvider> (layout del catálogo).');
  }
  return ctx;
}
