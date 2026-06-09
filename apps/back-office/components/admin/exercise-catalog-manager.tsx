'use client';

import {
  type SportsCatalogExercise,
  type SportsCatalogExerciseUpsert,
  type SportsCatalogFactor,
  type SportsCatalogSport,
  createSportsCatalogExercise,
  fetchSportsCatalogExercise,
  fetchSportsCatalogExercises,
  fetchSportsCatalogFactors,
  fetchSportsCatalogSports,
  updateSportsCatalogExercise,
} from '@/features/admin/api/contracts/sports-catalog';
import { emitAudit } from '@/lib/admin/audit-client';
import { useHasPermission, useRequirePermission } from '@/lib/admin/use-require-permission';
import { refreshSession } from '@/lib/auth/refresh-session';
import { getAccessToken } from '@/lib/auth/session';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react';

type ExerciseFormMode = 'create' | 'edit';

interface ExerciseFormState {
  sportId: string;
  name: string;
  requiredFactorIds: string[];
}

interface ExerciseFormErrors {
  sportId?: string;
  name?: string;
  requiredFactorIds?: string;
  form?: string;
}

type AuthState =
  | { status: 'checking' }
  | { status: 'ready' }
  | { status: 'error'; message: string };

export function ExerciseCatalogManager() {
  useRequirePermission('dictionaries.read');
  const canWrite = useHasPermission('dictionaries.write');

  const [authState, setAuthState] = useState<AuthState>({ status: 'checking' });
  const [sports, setSports] = useState<SportsCatalogSport[]>([]);
  const [factors, setFactors] = useState<SportsCatalogFactor[]>([]);
  const [exercises, setExercises] = useState<SportsCatalogExercise[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<SportsCatalogExercise | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<ExerciseFormMode>('create');
  const [formSeed, setFormSeed] = useState<ExerciseFormState>({
    sportId: '',
    name: '',
    requiredFactorIds: [],
  });
  const [formSaving, setFormSaving] = useState(false);
  const [formErrors, setFormErrors] = useState<ExerciseFormErrors>({});

  const sportNameById = useMemo(
    () => new Map(sports.map((sport) => [sport.id, sport.name])),
    [sports],
  );
  const factorById = useMemo(
    () => new Map(factors.map((factor) => [factor.id, factor])),
    [factors],
  );

  function openCreate() {
    if (!canWrite) return;
    setFormMode('create');
    setFormSeed({
      sportId: sports[0]?.id ?? '',
      name: '',
      requiredFactorIds: [],
    });
    setFormErrors({});
    setFormOpen(true);
  }

  function openEdit() {
    if (!canWrite || !selectedExercise) return;
    setFormMode('edit');
    setFormSeed({
      sportId: selectedExercise.sportId,
      name: selectedExercise.name,
      requiredFactorIds: [...selectedExercise.requiredFactorIds],
    });
    setFormErrors({});
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setFormErrors({});
  }

  const bootstrapAuth = useCallback(async (): Promise<boolean> => {
    if (getAccessToken()) {
      setAuthState({ status: 'ready' });
      return true;
    }

    const refreshed = await refreshSession().catch(() => false);
    if (refreshed && getAccessToken()) {
      setAuthState({ status: 'ready' });
      return true;
    }

    setAuthState({
      status: 'error',
      message: 'No se pudo validar el bearer token de la sesión. Vuelve a iniciar sesión.',
    });
    return false;
  }, []);

  const reloadCatalog = useCallback(async (nextSelectedId?: string | null) => {
    setLoading(true);
    setError(null);
    try {
      const [sportsData, factorsData, exercisesData] = await Promise.all([
        fetchSportsCatalogSports(),
        fetchSportsCatalogFactors(),
        fetchSportsCatalogExercises(),
      ]);

      const sortedSports = [...sportsData].sort((a, b) => a.name.localeCompare(b.name, 'es'));
      const sortedFactors = [...factorsData].sort((a, b) => a.name.localeCompare(b.name, 'es'));
      const sortedExercises = [...exercisesData].sort((a, b) => a.name.localeCompare(b.name, 'es'));

      setSports(sortedSports);
      setFactors(sortedFactors);
      setExercises(sortedExercises);
      setSelectedId((current) => {
        if (nextSelectedId && sortedExercises.some((exercise) => exercise.id === nextSelectedId)) {
          return nextSelectedId;
        }
        if (current && sortedExercises.some((exercise) => exercise.id === current)) {
          return current;
        }
        return sortedExercises[0]?.id ?? null;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el catálogo de ejercicios.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let alive = true;

    void (async () => {
      const ok = await bootstrapAuth();
      if (!alive || !ok) return;
      await reloadCatalog();
    })();

    return () => {
      alive = false;
    };
  }, [bootstrapAuth, reloadCatalog]);

  useEffect(() => {
    if (!selectedId) {
      setSelectedDetail(null);
      return;
    }

    let alive = true;
    setLoadingDetail(true);

    fetchSportsCatalogExercise(selectedId)
      .then((detail) => {
        if (!alive) return;
        setSelectedDetail(detail);
      })
      .catch(() => {
        if (!alive) return;
        setSelectedDetail(exercises.find((exercise) => exercise.id === selectedId) ?? null);
      })
      .finally(() => {
        if (alive) setLoadingDetail(false);
      });

    return () => {
      alive = false;
    };
  }, [selectedId, exercises]);

  const filteredExercises = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const filtered = !needle
      ? exercises
      : exercises.filter((exercise) => {
          const sportName = sportNameById.get(exercise.sportId) ?? '';
          return (
            exercise.name.toLowerCase().includes(needle) ||
            sportName.toLowerCase().includes(needle) ||
            exercise.id.toLowerCase().includes(needle)
          );
        });
    return [...filtered].sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [exercises, search, sportNameById]);

  const selectedExercise =
    selectedDetail ?? exercises.find((exercise) => exercise.id === selectedId) ?? null;
  const selectedSportName = selectedExercise ? sportNameById.get(selectedExercise.sportId) : null;
  const selectedFactors = selectedExercise
    ? selectedExercise.requiredFactorIds
        .map((factorId) => factorById.get(factorId))
        .filter((factor): factor is SportsCatalogFactor => Boolean(factor))
    : [];

  async function handleSubmit(form: ExerciseFormState) {
    const normalized = {
      sportId: form.sportId,
      name: form.name.trim(),
      requiredFactorIds: uniqueIds(form.requiredFactorIds),
    };

    const nextErrors = validateExerciseForm(normalized, factors);
    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      return;
    }

    setFormSaving(true);
    try {
      const payload: SportsCatalogExerciseUpsert = {
        sportId: normalized.sportId,
        name: normalized.name,
        requiredFactorIds: normalized.requiredFactorIds.length
          ? normalized.requiredFactorIds
          : undefined,
      };

      if (formMode === 'edit') {
        if (!selectedExercise) return;
        const updated = await updateSportsCatalogExercise(selectedExercise.id, payload);
        await emitAudit({
          action: 'admin.exercises.update',
          entity: { type: 'exercise_catalog', id: updated.id },
          severity: 'INFO',
          reason: `Exercise catalog updated: ${selectedExercise.name} → ${updated.name}`,
          before: {
            sportId: selectedExercise.sportId,
            name: selectedExercise.name,
            requiredFactorIds: selectedExercise.requiredFactorIds,
          },
          after: {
            sportId: updated.sportId,
            name: updated.name,
            requiredFactorIds: updated.requiredFactorIds,
          },
        });
        setSelectedId(updated.id);
        setSelectedDetail(updated);
        await reloadCatalog(updated.id);
      } else {
        const created = await createSportsCatalogExercise(payload);
        await emitAudit({
          action: 'admin.exercises.create',
          entity: { type: 'exercise_catalog', id: created.id },
          severity: 'INFO',
          reason: `Exercise catalog created: ${created.name}`,
          after: {
            sportId: created.sportId,
            name: created.name,
            requiredFactorIds: created.requiredFactorIds,
          },
        });
        setSelectedId(created.id);
        setSelectedDetail(created);
        await reloadCatalog(created.id);
      }

      closeForm();
    } catch (err) {
      setFormErrors({
        form: err instanceof Error ? err.message : 'No se pudo guardar el ejercicio.',
      });
    } finally {
      setFormSaving(false);
    }
  }

  if (authState.status === 'checking') {
    return <LoadingState label="Validando bearer token…" />;
  }

  if (authState.status === 'error') {
    return (
      <ErrorState
        title="Sesión no validada"
        body={authState.message}
        actionLabel="Revalidar sesión"
        onAction={() => {
          setAuthState({ status: 'checking' });
          void (async () => {
            const ok = await bootstrapAuth();
            if (ok) {
              await reloadCatalog();
            }
          })();
        }}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4" data-component-id="CMP-TV658-ExerciseCatalog">
      <header className="rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-sm)]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-[family-name:var(--font-display)] text-[26px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
              Ejercicios del catálogo
            </h1>
            <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-[color:var(--color-text-muted)]">
              Gestiona ejercicios, su deporte asociado y la lista de factores requeridos desde una
              sola pieza de UI.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={openCreate}
              disabled={!canWrite || loading || sports.length === 0}
              className={cn(
                'inline-flex h-9 items-center gap-2 rounded-md px-3 text-[12px] font-semibold transition-colors',
                canWrite && !loading && sports.length > 0
                  ? 'bg-[color:var(--color-primary)] text-white hover:bg-[color:var(--color-primary-deep)]'
                  : 'cursor-not-allowed bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-faint)]',
              )}
            >
              <Icon name="plus" size={12} strokeWidth={2.5} />
              Nuevo ejercicio
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-4 gap-3">
          <Metric label="Ejercicios" value={`${exercises.length}`} />
          <Metric label="Filtrados" value={`${filteredExercises.length}`} />
          <Metric label="Deportes" value={`${sports.length}`} />
          <Metric label="Factores" value={`${factors.length}`} />
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-3 rounded-lg border border-[color:var(--color-danger)] bg-[color-mix(in_srgb,var(--color-danger)_6%,transparent)] px-3 py-2 text-[12px] text-[color:var(--color-text-strong)]"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void reloadCatalog()}
            className="ml-auto rounded-md border border-[color:var(--color-border)] px-2 py-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] hover:border-[color:var(--color-primary)]"
          >
            Reintentar
          </button>
        </div>
      )}

      <div className="grid grid-cols-[1.15fr_0.85fr] gap-4">
        <section className="flex min-h-[660px] flex-col rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]">
          <div className="flex flex-wrap items-center gap-2 border-b border-[color:var(--color-border-soft)] px-4 py-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar ejercicio, deporte o ID…"
              className="h-8 w-[280px] rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[12px] outline-none transition focus:border-[color:var(--color-primary)]"
            />
            <span className="ml-auto font-mono text-[10.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
              {loading ? 'Cargando…' : `${filteredExercises.length} resultados`}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <LoadingState label="Cargando catálogo…" />
            ) : filteredExercises.length === 0 ? (
              <EmptyState
                title="Sin resultados"
                body="No se encontraron ejercicios con los filtros actuales."
              />
            ) : (
              <ul className="flex flex-col">
                {filteredExercises.map((exercise) => {
                  const active = exercise.id === selectedId;
                  const sportName = sportNameById.get(exercise.sportId) ?? 'Deporte desconocido';
                  return (
                    <li key={exercise.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(exercise.id)}
                        className={cn(
                          'flex w-full items-center gap-3 border-b border-[color:var(--color-border-soft)] px-4 py-3 text-left transition-colors hover:bg-[color:var(--color-surface-muted)]',
                          active && 'bg-[color-mix(in_srgb,var(--color-primary)_7%,transparent)]',
                        )}
                      >
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[color-mix(in_srgb,var(--color-primary)_10%,transparent)] text-[color:var(--color-primary)]"
                          aria-hidden
                        >
                          <Icon name="library" size={16} strokeWidth={2} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-[13px] font-semibold text-[color:var(--color-text-strong)]">
                              {exercise.name}
                            </span>
                            <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
                              {sportName}
                            </span>
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[color:var(--color-text-muted)]">
                            <span>{exercise.requiredFactorIds.length} factores requeridos</span>
                          </div>
                        </div>
                        <span
                          className={cn(
                            'rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.08em]',
                            active
                              ? 'bg-[color:var(--color-primary)] text-white'
                              : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]',
                          )}
                        >
                          {active ? 'Seleccionado' : 'Ver'}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        <aside className="flex min-h-[660px] flex-col rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]">
          {loadingDetail ? (
            <LoadingState label="Cargando detalle…" />
          ) : selectedExercise ? (
            <div className="flex h-full flex-col">
              <div className="border-b border-[color:var(--color-border-soft)] px-5 py-4">
                <div className="flex items-start gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--color-primary)_10%,transparent)] text-[color:var(--color-primary)]">
                    <Icon name="bookopen" size={17} strokeWidth={2} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h2 className="truncate font-[family-name:var(--font-display)] text-[18px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
                        {selectedExercise.name}
                      </h2>
                    </div>
                    <p className="mt-1 text-[12.5px] text-[color:var(--color-text-muted)]">
                      Detalle del ejercicio seleccionado.
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={openEdit}
                    disabled={!canWrite}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[color:var(--color-border)] px-2.5 py-1.5 text-[11.5px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-surface-muted)] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    <Icon name="cog" size={11} strokeWidth={2.3} />
                    Editar
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 px-5 py-4">
                <DetailField label="Deporte">
                  {selectedSportName ?? selectedExercise.sportId}
                </DetailField>
                <DetailField label="Factores requeridos">
                  {selectedExercise.requiredFactorIds.length}
                </DetailField>
                <DetailField label="Estado">
                  <span className="rounded-full bg-[color:var(--color-accent)]/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-accent)]">
                    Activo
                  </span>
                </DetailField>
                <DetailField label="ID">
                  <span className="font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                    {selectedExercise.id}
                  </span>
                </DetailField>
              </div>

              <div className="border-t border-[color:var(--color-border-soft)] px-5 py-4">
                <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-muted)]">
                  Factores requeridos
                </h3>
                {selectedFactors.length ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {selectedFactors.map((factor) => (
                      <span
                        key={factor.id}
                        className="rounded-full border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-1 text-[11px] text-[color:var(--color-text-strong)]"
                      >
                        {factor.name}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-[12px] text-[color:var(--color-text-muted)]">
                    El ejercicio no tiene factores requeridos.
                  </p>
                )}
              </div>

              <div className="mt-auto border-t border-[color:var(--color-border-soft)] px-5 py-4">
                <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-muted)]">
                  Relación
                </h3>
                <p className="mt-2 text-[12px] text-[color:var(--color-text-muted)]">
                  El formulario valida el deporte y los factores requeridos antes de guardar.
                </p>
              </div>
            </div>
          ) : (
            <EmptyState
              title="Selecciona un ejercicio"
              body="El detalle aparece aquí cuando seleccionas una fila del listado."
            />
          )}
        </aside>
      </div>

      {formOpen && (
        <ExerciseFormDialog
          mode={formMode}
          sports={sports}
          factors={factors}
          seed={formSeed}
          saving={formSaving}
          errors={formErrors}
          onClose={closeForm}
          onSubmit={async (form) => {
            await handleSubmit(form);
          }}
        />
      )}
    </div>
  );
}

function ExerciseFormDialog({
  mode,
  sports,
  factors,
  seed,
  saving,
  errors,
  onClose,
  onSubmit,
}: {
  mode: ExerciseFormMode;
  sports: SportsCatalogSport[];
  factors: SportsCatalogFactor[];
  seed: ExerciseFormState;
  saving: boolean;
  errors: ExerciseFormErrors;
  onClose: () => void;
  onSubmit: (form: ExerciseFormState) => Promise<void>;
}) {
  const [form, setForm] = useState<ExerciseFormState>(seed);
  const [factorSearch, setFactorSearch] = useState('');

  useEffect(() => {
    setForm(seed);
    setFactorSearch('');
  }, [seed]);

  const sportNameById = useMemo(
    () => new Map(sports.map((sport) => [sport.id, sport.name])),
    [sports],
  );

  const availableFactors = useMemo(() => {
    const needle = factorSearch.trim().toLowerCase();
    return factors
      .filter((factor) => {
        if (!needle) return true;
        return (
          factor.name.toLowerCase().includes(needle) ||
          factor.id.toLowerCase().includes(needle) ||
          factor.categoryId.toLowerCase().includes(needle)
        );
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [factorSearch, factors]);

  const selectedFactors = useMemo(
    () =>
      form.requiredFactorIds
        .map((factorId) => factors.find((factor) => factor.id === factorId))
        .filter((factor): factor is SportsCatalogFactor => Boolean(factor)),
    [factors, form.requiredFactorIds],
  );

  function isFactorSelectable(factor: SportsCatalogFactor, sportId: string): boolean {
    return factor.appliesToAllSports || factor.applicableSportIds.includes(sportId);
  }

  function setSportId(nextSportId: string) {
    setForm((prev) => {
      const nextFactorIds = prev.requiredFactorIds.filter((factorId) => {
        const factor = factors.find((candidate) => candidate.id === factorId);
        return factor ? isFactorSelectable(factor, nextSportId) : false;
      });
      return {
        ...prev,
        sportId: nextSportId,
        requiredFactorIds: nextFactorIds,
      };
    });
  }

  function toggleFactor(factor: SportsCatalogFactor) {
    setForm((prev) => {
      const selected = prev.requiredFactorIds.includes(factor.id);
      if (!selected && !isFactorSelectable(factor, prev.sportId)) {
        return prev;
      }

      return {
        ...prev,
        requiredFactorIds: selected
          ? prev.requiredFactorIds.filter((factorId) => factorId !== factor.id)
          : [...prev.requiredFactorIds, factor.id],
      };
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[color:var(--color-text-strong)]/40 p-4 backdrop-blur-[1px]">
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)]">
        <div className="flex items-start justify-between gap-3 border-b border-[color:var(--color-border-soft)] px-5 py-4">
          <div>
            <h3 className="font-[family-name:var(--font-display)] text-[18px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
              {mode === 'create' ? 'Nuevo ejercicio' : 'Editar ejercicio'}
            </h3>
            <p className="mt-1 text-[12.5px] text-[color:var(--color-text-muted)]">
              Selecciona el deporte y administra la lista visual de factores requeridos.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)]"
            aria-label="Cerrar"
          >
            <Icon name="x" size={12} strokeWidth={2.5} />
          </button>
        </div>

        <div className="grid max-h-[calc(92vh-132px)] grid-cols-[0.9fr_1.1fr] gap-0 overflow-hidden">
          <div className="overflow-y-auto border-r border-[color:var(--color-border-soft)] px-5 py-4">
            <div className="grid grid-cols-1 gap-4">
              <Field label="Deporte" error={errors.sportId}>
                <select
                  value={form.sportId}
                  onChange={(e) => setSportId(e.target.value)}
                  className={fieldClass(Boolean(errors.sportId))}
                >
                  <option value="">Selecciona un deporte…</option>
                  {sports.map((sport) => (
                    <option key={sport.id} value={sport.id}>
                      {sport.name}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="Nombre" error={errors.name}>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="Ej. Saltos pliométricos"
                  maxLength={200}
                  className={fieldClass(Boolean(errors.name))}
                />
              </Field>
            </div>

            <div className="mt-4 rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-3 text-[12px] text-[color:var(--color-text-muted)]">
              Los factores incompatibles con el deporte elegido se bloquean y se eliminan al cambiar
              la relación principal.
            </div>

            <div className="mt-4">
              <h4 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-muted)]">
                Factores seleccionados
              </h4>
              {selectedFactors.length ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {selectedFactors.map((factor) => (
                    <button
                      key={factor.id}
                      type="button"
                      onClick={() => toggleFactor(factor)}
                      className="inline-flex items-center gap-1 rounded-full border border-[color:var(--color-primary)] bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)] px-2.5 py-1 text-[11px] font-medium text-[color:var(--color-primary-deep)]"
                    >
                      {factor.name}
                      <Icon name="x" size={10} strokeWidth={2.5} />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-[12px] text-[color:var(--color-text-muted)]">
                  No hay factores seleccionados todavía.
                </p>
              )}
            </div>

            {errors.requiredFactorIds && (
              <p className="mt-3 text-[12px] font-medium text-[color:var(--color-primary-deep)]">
                {errors.requiredFactorIds}
              </p>
            )}
            {errors.form && (
              <p className="mt-2 text-[12px] font-medium text-[color:var(--color-primary-deep)]">
                {errors.form}
              </p>
            )}
          </div>

          <div className="flex flex-col">
            <div className="flex items-center gap-3 border-b border-[color:var(--color-border-soft)] px-5 py-3">
              <input
                type="search"
                placeholder="Buscar factor por nombre o ID…"
                value={factorSearch}
                onChange={(e) => setFactorSearch(e.target.value)}
                className="h-8 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[12px] outline-none transition focus:border-[color:var(--color-primary)]"
              />
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">
              <div className="grid grid-cols-1 gap-2">
                {availableFactors.length === 0 ? (
                  <EmptyState
                    title="Sin factores"
                    body="No hay factores que coincidan con el filtro actual."
                  />
                ) : (
                  availableFactors.map((factor) => {
                    const selected = form.requiredFactorIds.includes(factor.id);
                    const selectable = isFactorSelectable(factor, form.sportId);
                    const sportScopeLabel = factor.appliesToAllSports
                      ? 'Todos los deportes'
                      : `${factor.applicableSportIds.length} deportes`;

                    return (
                      <button
                        key={factor.id}
                        type="button"
                        onClick={() => toggleFactor(factor)}
                        disabled={!selectable && !selected}
                        className={cn(
                          'flex items-start gap-3 rounded-xl border px-3 py-3 text-left transition-colors',
                          selected
                            ? 'border-[color:var(--color-primary)] bg-[color-mix(in_srgb,var(--color-primary)_7%,transparent)]'
                            : 'border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] hover:bg-[color:var(--color-surface-muted)]',
                          !selectable &&
                            !selected &&
                            'cursor-not-allowed opacity-50 hover:bg-[color:var(--color-surface)]',
                        )}
                      >
                        <span
                          className={cn(
                            'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border',
                            selected
                              ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary)] text-white'
                              : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-transparent',
                          )}
                          aria-hidden
                        >
                          <Icon name="check" size={10} strokeWidth={3} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-[12.5px] font-semibold text-[color:var(--color-text-strong)]">
                              {factor.name}
                            </span>
                            {!selectable && !selected && (
                              <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
                                No aplica
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-[color:var(--color-text-muted)]">
                            <span>{sportScopeLabel}</span>
                            <span className="font-mono text-[10px] uppercase tracking-[0.08em]">
                              {factor.categoryId}
                            </span>
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[color:var(--color-border-soft)] px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[color:var(--color-border)] px-3 py-2 text-[12px] font-semibold text-[color:var(--color-text)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => void onSubmit(form)}
            disabled={saving}
            className="rounded-md bg-[color:var(--color-primary)] px-3 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            {saving ? 'Guardando…' : mode === 'create' ? 'Crear ejercicio' : 'Guardar cambios'}
          </button>
        </div>
      </div>
    </div>
  );
}

function validateExerciseForm(
  form: ExerciseFormState,
  factors: SportsCatalogFactor[],
): ExerciseFormErrors {
  const errors: ExerciseFormErrors = {};

  if (!form.sportId) {
    errors.sportId = 'Selecciona un deporte.';
  }

  if (form.name.trim().length < 2) {
    errors.name = 'El nombre debe tener al menos 2 caracteres.';
  } else if (form.name.trim().length > 200) {
    errors.name = 'El nombre no puede superar 200 caracteres.';
  }

  if (form.requiredFactorIds.length !== uniqueIds(form.requiredFactorIds).length) {
    errors.requiredFactorIds = 'La lista de factores no puede contener duplicados.';
  }

  if (form.sportId) {
    const invalidFactor = uniqueIds(form.requiredFactorIds).find((factorId) => {
      const factor = factors.find((candidate) => candidate.id === factorId);
      if (!factor) return true;
      return !factor.appliesToAllSports && !factor.applicableSportIds.includes(form.sportId);
    });

    if (invalidFactor) {
      errors.requiredFactorIds =
        'Hay factores que no aplican al deporte seleccionado. Ajusta la relación.';
    }
  }

  return errors;
}

function uniqueIds(ids: string[]): string[] {
  return [...new Set(ids)];
}

function fieldClass(hasError: boolean): string {
  return cn(
    'h-9 w-full rounded-md border bg-[color:var(--color-surface)] px-3 text-[12px] outline-none transition',
    hasError
      ? 'border-[color:var(--color-primary-deep)] focus:border-[color:var(--color-primary-deep)]'
      : 'border-[color:var(--color-border)] focus:border-[color:var(--color-primary)]',
  );
}

function Field({
  label,
  children,
  error,
}: {
  label: string;
  children: ReactNode;
  error?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
        {label}
      </span>
      {children}
      {error && (
        <span className="text-[11.5px] text-[color:var(--color-primary-deep)]">{error}</span>
      )}
    </div>
  );
}

function DetailField({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3">
      <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
        {label}
      </div>
      <div className="mt-1 text-[12.5px] text-[color:var(--color-text-strong)]">{children}</div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-3">
      <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
        {label}
      </div>
      <div className="mt-1 font-[family-name:var(--font-display)] text-[18px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
        {value}
      </div>
    </div>
  );
}

function LoadingState({ label }: { label: string }) {
  return (
    <div className="flex h-full items-center justify-center p-6 text-center">
      <div className="flex flex-col items-center gap-3">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-[color:var(--color-primary)] border-t-transparent" />
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
          {label}
        </span>
      </div>
    </div>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex h-full items-center justify-center p-6 text-center">
      <div className="max-w-md">
        <div className="font-[family-name:var(--font-display)] text-[16px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
          {title}
        </div>
        <p className="mt-1 text-[12.5px] leading-relaxed text-[color:var(--color-text-muted)]">
          {body}
        </p>
      </div>
    </div>
  );
}

function ErrorState({
  title,
  body,
  actionLabel,
  onAction,
}: {
  title: string;
  body: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <div className="flex min-h-[420px] items-center justify-center rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-6 text-center shadow-[var(--shadow-sm)]">
      <div className="max-w-md">
        <div className="font-[family-name:var(--font-display)] text-[18px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
          {title}
        </div>
        <p className="mt-2 text-[12.5px] leading-relaxed text-[color:var(--color-text-muted)]">
          {body}
        </p>
        <button
          type="button"
          onClick={onAction}
          className="mt-4 rounded-md bg-[color:var(--color-primary)] px-3 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[color:var(--color-primary-deep)]"
        >
          {actionLabel}
        </button>
      </div>
    </div>
  );
}
