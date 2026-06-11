'use client';

import {
  type Discipline,
  type Exercise,
  type Factor,
  type FactorCategory,
  type Sport,
  fetchDisciplines,
  fetchExercises,
  fetchFactorCategories,
  fetchFactors,
  fetchSports,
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

export type CatalogEntity = 'sport' | 'discipline' | 'exercise' | 'factor';
export type CatalogRow = Sport | Discipline | Exercise | Factor;

export interface CatalogList<T> {
  rows: T[];
  loading: boolean;
  error: boolean;
  reload: () => void;
}

function useCatalogList<T>(loader: () => Promise<T[]>): CatalogList<T> {
  const [rows, setRows] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const reload = useCallback(() => {
    setLoading(true);
    setError(false);
    loader()
      .then((data) => setRows(data))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [loader]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { rows, loading, error, reload };
}

interface CatalogContextValue {
  // Listas (read) — pobladas una vez en el layout.
  sports: CatalogList<Sport>;
  disciplines: CatalogList<Discipline>;
  exercises: CatalogList<Exercise>;
  factors: CatalogList<Factor>;
  categories: CatalogList<FactorCategory>;
  // Lookups id→nombre para resolver columnas de relación a nombre legible.
  sportNameById: Map<string, string>;
  categoryNameById: Map<string, string>;
  // Editor: abrir creación / edición desde cualquier tabla.
  openCreate: (entity: CatalogEntity) => void;
  openEdit: (entity: CatalogEntity, row: CatalogRow) => void;
}

const CatalogContext = createContext<CatalogContextValue | null>(null);

interface CatalogModalState {
  entity: CatalogEntity | null;
  editing: CatalogRow | null;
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
    open: boolean;
    close: () => void;
    onSaved: () => void;
    sports: Sport[];
    exercises: Exercise[];
    factors: Factor[];
    categories: FactorCategory[];
  }) => ReactNode;
}) {
  const sports = useCatalogList<Sport>(fetchSports);
  const disciplines = useCatalogList<Discipline>(fetchDisciplines);
  const exercises = useCatalogList<Exercise>(fetchExercises);
  const factors = useCatalogList<Factor>(fetchFactors);
  const categories = useCatalogList<FactorCategory>(fetchFactorCategories);

  const sportNameById = useMemo(
    () => new Map(sports.rows.map((s) => [s.id, s.name])),
    [sports.rows],
  );
  const categoryNameById = useMemo(
    () => new Map(categories.rows.map((c) => [c.id, c.name])),
    [categories.rows],
  );

  const [modal, setModal] = useState<CatalogModalState>({ entity: null, editing: null });

  const openCreate = useCallback((entity: CatalogEntity) => {
    setModal({ entity, editing: null });
  }, []);
  const openEdit = useCallback((entity: CatalogEntity, row: CatalogRow) => {
    setModal({ entity, editing: row });
  }, []);
  const close = useCallback(() => {
    setModal((prev) => ({ entity: null, editing: prev.editing }));
  }, []);

  // Tras crear/editar refrescamos la lista mutada + las que pueblan selects.
  const handleSaved = useCallback(() => {
    sports.reload();
    disciplines.reload();
    exercises.reload();
    factors.reload();
    categories.reload();
  }, [sports, disciplines, exercises, factors, categories]);

  const value = useMemo<CatalogContextValue>(
    () => ({
      sports,
      disciplines,
      exercises,
      factors,
      categories,
      sportNameById,
      categoryNameById,
      openCreate,
      openEdit,
    }),
    [
      sports,
      disciplines,
      exercises,
      factors,
      categories,
      sportNameById,
      categoryNameById,
      openCreate,
      openEdit,
    ],
  );

  return (
    <CatalogContext.Provider value={value}>
      {children}
      {renderModal({
        entity: modal.entity,
        editing: modal.editing,
        open: modal.entity !== null,
        close,
        onSaved: handleSaved,
        sports: sports.rows,
        exercises: exercises.rows,
        factors: factors.rows,
        categories: categories.rows,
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
