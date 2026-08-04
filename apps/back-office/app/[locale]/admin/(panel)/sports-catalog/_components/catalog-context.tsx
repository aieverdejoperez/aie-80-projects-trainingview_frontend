'use client';

import {
  type Discipline,
  type Exercise,
  type ExerciseDefinition,
  type ExerciseVariant,
  type Factor,
  type FactorCategory,
  type Metric,
  type MetricUnitDefinition,
  type Sport,
  type SupportedLocale,
  fetchDisciplines,
  fetchExerciseDefinitions,
  fetchExerciseVariants,
  fetchExercises,
  fetchFactorCategories,
  fetchFactors,
  fetchMetricUnitDefinitions,
  fetchMetrics,
  fetchSports,
  fetchSupportedLocales,
} from '@/features/admin/api/contracts/sports-catalog.contract';
import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

// Context local del Catálogo de deportes. Lo provee el `layout.tsx` del catálogo
// (carga las 4 listas + categorías UNA vez, expone lookups id→nombre y el estado/
// acciones del modal create/edit). Cada sub-ruta (sports/disciplines/exercises/
// factors) lo consume para renderizar SOLO su tabla sin re-fetchear. El modal
// (controlado por este context) lo monta el layout, no las páginas.

export type CatalogEntity = 'sport' | 'discipline' | 'exercise' | 'metric' | 'factor' | 'category' | 'exerciseDefinition' | 'exerciseVariant';
export type CatalogRow = Sport | Discipline | Exercise | Metric | Factor | FactorCategory | ExerciseDefinition | ExerciseVariant;

export interface CatalogList<T> {
  rows: T[];
  loading: boolean;
  error: boolean;
  errorMessage: string | null;
  reload: () => void;
}

function useCatalogList<T>(loader: () => Promise<T[]>): CatalogList<T> {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const reload = useCallback(() => {
    setLoading(true);
    setError(false);
    setErrorMessage(null);
    loader()
      .then((data) => setRows(data))
      .catch((err) => {
        setError(true);
        setErrorMessage(err instanceof Error ? err.message : null);
      })
      .finally(() => setLoading(false));
  }, [loader]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { rows, loading, error, errorMessage, reload };
}

interface CatalogContextValue {
  // Listas (read) — pobladas una vez en el layout.
  sports: CatalogList<Sport>;
  disciplines: CatalogList<Discipline>;
  exercises: CatalogList<Exercise>;
  exerciseDefinitions: CatalogList<ExerciseDefinition>;
  exerciseVariants: CatalogList<ExerciseVariant>;
  metrics: CatalogList<Metric>;
  metricUnitDefinitions: CatalogList<MetricUnitDefinition>;
  factors: CatalogList<Factor>;
  categories: CatalogList<FactorCategory>;
  // Lookups id→nombre para resolver columnas de relación a nombre legible.
  sportNameById: Map<string, string>;
  categoryNameById: Map<string, string>;
  metricUnitDisplayByCode: Map<string, string>;
  // Editor: abrir creación / edición desde cualquier tabla.
  openCreate: (entity: CatalogEntity, initialData?: Partial<CatalogRow>) => void;
  openEdit: (entity: CatalogEntity, row: CatalogRow, actionContext?: string) => void;
  openTranslations: (entity: CatalogEntity, row: CatalogRow) => void;
  openIntensityMetrics: (discipline: Discipline) => void;
  openIntensityZones: (discipline: Discipline) => void;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

interface CatalogModalState {
  entity: CatalogEntity | null;
  editing: CatalogRow | null;
  initialData?: Partial<CatalogRow> | null;
  actionContext?: string;
}

interface CatalogTranslationModalState {
  entity: CatalogEntity | null;
  row: CatalogRow | null;
}

interface CatalogIntensityMetricsModalState {
  discipline: Discipline | null;
}

interface CatalogIntensityZonesModalState {
  discipline: Discipline | null;
}

/**
 * Provider del catálogo. Renderiza `children` y, vía render-prop `renderModal`,
 * deja que el layout monte el `<SportsCatalogFormModal>` con el estado del editor
 * (entidad activa, fila en edición, listas para selects, handlers open/close/saved).
 */
export function CatalogProvider({
  children,
  renderModal,
}: {
  children: ReactNode;
  renderModal: (modal: {
    entity: CatalogEntity | null;
    editing: CatalogRow | null;
    initialData?: Partial<CatalogRow> | null;
    actionContext?: string;
    open: boolean;
    close: () => void;
    onSaved: () => void;
    sports: Sport[];
    exercises: Exercise[];
    metrics: Metric[];
    factors: Factor[];
    categories: FactorCategory[];
    disciplines: Discipline[];
    exerciseDefinitions: ExerciseDefinition[];
    supportedLocales: SupportedLocale[];
    translationEntity: CatalogEntity | null;
    translationRow: CatalogRow | null;
    translationOpen: boolean;
    closeTranslation: () => void;
    onTranslationSaved: () => void;
    intensityMetricsDiscipline: Discipline | null;
    intensityMetricsOpen: boolean;
    closeIntensityMetrics: () => void;
    onIntensityMetricsSaved: () => void;
    intensityZonesDiscipline: Discipline | null;
    intensityZonesOpen: boolean;
    closeIntensityZones: () => void;
  }) => ReactNode;
}) {
  const sports = useCatalogList<Sport>(fetchSports);
  const disciplines = useCatalogList<Discipline>(fetchDisciplines);
  const exercises = useCatalogList<Exercise>(fetchExercises);
  const exerciseDefinitions = useCatalogList<ExerciseDefinition>(fetchExerciseDefinitions);
  const exerciseVariants = useCatalogList<ExerciseVariant>(fetchExerciseVariants);
  const metrics = useCatalogList<Metric>(fetchMetrics);
  const metricUnitDefinitions = useCatalogList<MetricUnitDefinition>(fetchMetricUnitDefinitions);
  const factors = useCatalogList<Factor>(fetchFactors);
  const categories = useCatalogList<FactorCategory>(fetchFactorCategories);
  const supportedLocales = useCatalogList<SupportedLocale>(fetchSupportedLocales);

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

  const [modal, setModal] = useState<CatalogModalState>({
    entity: null,
    editing: null,
  });
  const [translationModal, setTranslationModal] = useState<CatalogTranslationModalState>({
    entity: null,
    row: null,
  });
  const [intensityMetricsModal, setIntensityMetricsModal] =
    useState<CatalogIntensityMetricsModalState>({
      discipline: null,
    });
  const [intensityZonesModal, setIntensityZonesModal] = useState<CatalogIntensityZonesModalState>({
    discipline: null,
  });

  const openCreate = useCallback((entity: CatalogEntity, initialData?: Partial<CatalogRow>) => {
    setTranslationModal({ entity: null, row: null });
    setModal({ entity, editing: null, initialData });
  }, []);
  const openEdit = useCallback((entity: CatalogEntity, row: CatalogRow, actionContext?: string) => {
    setTranslationModal({ entity: null, row: null });
    setModal({ entity, editing: row, actionContext });
  }, []);
  const openTranslations = useCallback((entity: CatalogEntity, row: CatalogRow) => {
    setModal({ entity: null, editing: null });
    setTranslationModal({ entity, row });
  }, []);
  const openIntensityMetrics = useCallback((discipline: Discipline) => {
    setModal({ entity: null, editing: null });
    setTranslationModal({ entity: null, row: null });
    setIntensityZonesModal({ discipline: null });
    setIntensityMetricsModal({ discipline });
  }, []);
  const openIntensityZones = useCallback((discipline: Discipline) => {
    setModal({ entity: null, editing: null });
    setTranslationModal({ entity: null, row: null });
    setIntensityMetricsModal({ discipline: null });
    setIntensityZonesModal({ discipline });
  }, []);
  const close = useCallback(() => {
    setModal((prev) => ({ entity: null, editing: prev.editing }));
  }, []);
  const closeTranslation = useCallback(() => {
    setTranslationModal({ entity: null, row: null });
  }, []);
  const closeIntensityMetrics = useCallback(() => {
    setIntensityMetricsModal({ discipline: null });
  }, []);
  const closeIntensityZones = useCallback(() => {
    setIntensityZonesModal({ discipline: null });
  }, []);

  // Tras crear/editar refrescamos la lista mutada + las que pueblan selects.
  const handleSaved = useCallback(() => {
    sports.reload();
    disciplines.reload();
    exercises.reload();
    exerciseDefinitions.reload();
    exerciseVariants.reload();
    metrics.reload();
    factors.reload();
    categories.reload();
  }, [sports, disciplines, exercises, exerciseDefinitions, exerciseVariants, metrics, factors, categories]);

  const value = useMemo<CatalogContextValue>(
    () => ({
      sports,
      disciplines,
      exercises,
      exerciseDefinitions,
      exerciseVariants,
      metrics,
      metricUnitDefinitions,
      factors,
      categories,
      sportNameById,
      categoryNameById,
      metricUnitDisplayByCode,
      openCreate,
      openEdit,
      openTranslations,
      openIntensityMetrics,
      openIntensityZones,
    }),
    [
      sports,
      disciplines,
      exercises,
      exerciseDefinitions,
      exerciseVariants,
      metrics,
      metricUnitDefinitions,
      factors,
      categories,
      sportNameById,
      categoryNameById,
      metricUnitDisplayByCode,
      openCreate,
      openEdit,
      openTranslations,
      openIntensityMetrics,
      openIntensityZones,
    ],
  );

  return (
    <CatalogContext.Provider value={value}>
      {children}
      {renderModal({
        entity: modal.entity,
        editing: modal.editing,
        initialData: modal.initialData,
        actionContext: modal.actionContext,
        open: modal.entity !== null,
        close,
        onSaved: handleSaved,
        sports: sports.rows,
        exercises: exercises.rows,
        metrics: metrics.rows,
        factors: factors.rows,
        categories: categories.rows,
        disciplines: disciplines.rows,
        exerciseDefinitions: exerciseDefinitions.rows,
        supportedLocales: supportedLocales.rows,
        translationEntity: translationModal.entity,
        translationRow: translationModal.row,
        translationOpen: translationModal.entity !== null,
        closeTranslation,
        onTranslationSaved: handleSaved,
        intensityMetricsDiscipline: intensityMetricsModal.discipline,
        intensityMetricsOpen: intensityMetricsModal.discipline !== null,
        closeIntensityMetrics,
        onIntensityMetricsSaved: handleSaved,
        intensityZonesDiscipline: intensityZonesModal.discipline,
        intensityZonesOpen: intensityZonesModal.discipline !== null,
        closeIntensityZones,
      })}
    </CatalogContext.Provider>
  );
}

export function useCatalog(): CatalogContextValue {
  const ctx = useContext(CatalogContext);
  if (!ctx) {
    throw new Error('useCatalog debe usarse dentro de <CatalogProvider> (layout del catálogo).');
  }
  return ctx;
}
