'use client';

import { SportsCatalogCsvActions } from '@/components/admin/sports-catalog-csv-actions';
import {
  CreateExerciseRequestSchema,
  type Exercise,
  type Factor,
  createExercise,
  createExerciseVariant,
  isFactorApplicableToSport,
  updateExercise,
} from '@/features/admin/api/contracts/sports-catalog.contract';
import type { SportsCatalogDict } from '@/lib/i18n-admin';
import { logError } from '@/lib/log-error';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { useCatalog } from './catalog-context';
import { RowActionButton } from './catalog-table';

interface ExerciseFormState {
  sportId: string;
  name: string;
  requiredFactorIds: string[];
}

type FormMode = 'create' | 'edit';

// Editor master-detail de ejercicios y variantes.
export function ExerciseEditor({ t }: { t: SportsCatalogDict }) {
  const {
    exercises,
    exerciseVariants,
    sports,
    factors,
    sportNameById,
    categoryNameById,
    openTranslations,
  } = useCatalog();
  const e = t.exerciseEditor;

  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<FormMode>('create');
  const [addVariantOpen, setAddVariantOpen] = useState(false);
  const [newVariantName, setNewVariantName] = useState('');
  const [formSeed, setFormSeed] = useState<ExerciseFormState>({
    sportId: '',
    name: '',
    requiredFactorIds: [],
  });

  const exerciseRows = exercises.rows;
  const factorById = useMemo(() => new Map(factors.rows.map((f) => [f.id, f])), [factors.rows]);

  // Mantiene seleccionada una fila válida cuando cambia la lista (tras crear/editar).
  useEffect(() => {
    const first = exerciseRows[0];
    if (!first) {
      setSelectedId(null);
      return;
    }
    setSelectedId((current) =>
      current && exerciseRows.some((x) => x.id === current) ? current : first.id,
    );
  }, [exerciseRows]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const list = !needle
      ? exerciseRows
      : exerciseRows.filter((x) => {
          const sportName = sportNameById.get(x.sportId) ?? '';
          return x.name.toLowerCase().includes(needle) || sportName.toLowerCase().includes(needle);
        });
    return [...list].sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [exerciseRows, search, sportNameById]);

  const selected = useMemo(
    () => exerciseRows.find((x) => x.id === selectedId) ?? null,
    [exerciseRows, selectedId],
  );

  const selectedFactors = useMemo<Factor[]>(
    () =>
      selected
        ? selected.requiredFactorIds
            .map((id) => factorById.get(id))
            .filter((f): f is Factor => Boolean(f))
        : [],
    [selected, factorById],
  );

  function handleCreate() {
    setFormMode('create');
    setFormSeed({
      sportId: sports.rows[0]?.id ?? '',
      name: '',
      requiredFactorIds: [],
    });
    setFormOpen(true);
  }

  function handleEdit(exercise: Exercise) {
    setFormMode('edit');
    setFormSeed({
      sportId: exercise.sportId,
      name: exercise.name,
      requiredFactorIds: [...exercise.requiredFactorIds],
    });
    setFormOpen(true);
  }

  async function handleSubmit(form: ExerciseFormState): Promise<string | null> {
    // De-duplica + valida con el schema Zod del contrato (nombre 2-200, sin dups).
    const requiredFactorIds = [...new Set(form.requiredFactorIds)];
    const parsed = CreateExerciseRequestSchema.safeParse({
      sportId: form.sportId,
      name: form.name,
      requiredFactorIds: requiredFactorIds.length ? requiredFactorIds : undefined,
    });
    if (!parsed.success) {
      return parsed.error.issues[0]?.message ?? e.errors.generic;
    }

    // Regla de negocio: todo factor requerido debe aplicar al deporte elegido.
    const incompatible = requiredFactorIds.some((id) => {
      const factor = factorById.get(id);
      return !factor || !isFactorApplicableToSport(factor, form.sportId);
    });
    if (incompatible) {
      return e.errors.incompatibleFactors;
    }

    try {
      if (formMode === 'edit' && selected) {
        const updated = await updateExercise({
          ...parsed.data,
          id: selected.id,
        });
        setSelectedId(updated.id);
      } else {
        const created = await createExercise(parsed.data);
        setSelectedId(created.id);
      }
    } catch (err) {
      logError('sports-catalog-exercise-editor', err);
      return e.errors.generic;
    }

    exercises.reload();
    factors.reload();
    setFormOpen(false);
    return null;
  }

  return (
    <div className="flex flex-col gap-4" data-component-id="CMP-SportsCatalog-ExerciseEditor">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Lista (master) */}
        <section className="flex min-h-[480px] flex-col overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]">
          <div className="flex flex-wrap items-center gap-2 border-b border-[color:var(--color-border-soft)] px-4 py-3">
            <div className="relative w-full max-w-[300px] flex-1">
              <span className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-2.5 text-[color:var(--color-text-faint)]">
                <Icon name="search" size={14} strokeWidth={2} />
              </span>
              <input
                type="search"
                value={search}
                onChange={(ev) => setSearch(ev.target.value)}
                placeholder={e.searchPlaceholder}
                aria-label={e.searchPlaceholder}
                className="h-9 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] pr-3 pl-8 text-[12px] text-[color:var(--color-text-strong)] outline-none transition-colors placeholder:text-[color:var(--color-text-faint)] focus:border-[color:var(--color-primary)]"
                data-component-id="CMP-SportsCatalog-ExerciseSearch"
              />
            </div>
            <div className="flex flex-col gap-2">
              <SportsCatalogCsvActions
                entity="exercise"
                mode="catalog"
                onCompleted={() => {
                  exercises.reload();
                  factors.reload();
                }}
              />
              <SportsCatalogCsvActions
                entity="exercise"
                mode="translations"
                onCompleted={() => {
                  exercises.reload();
                }}
              />
            </div>
            <span className="ml-auto font-mono text-[10.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
              {exercises.loading ? t.states.loading : e.results(filtered.length)}
            </span>
            <button
              type="button"
              onClick={handleCreate}
              disabled={sports.rows.length === 0}
              className="flex h-9 items-center gap-1.5 rounded-md bg-[color:var(--color-primary)] px-3 text-[12px] font-semibold tracking-tight shadow-[var(--shadow-cta)] transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:cursor-not-allowed disabled:opacity-60"
              style={{ color: 'var(--color-on-primary)' }}
              data-component-id="CMP-SportsCatalog-Create"
            >
              <Icon name="plus" size={13} strokeWidth={2.5} />
              {t.create.exercise}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {exercises.loading ? (
              <ListSkeleton />
            ) : exercises.error ? (
              <CenteredState title={exercises.errorMessage ?? t.states.error} body="" />
            ) : filtered.length === 0 ? (
              <CenteredState title={e.noResultsTitle} body={e.noResultsBody} />
            ) : (
              <ul className="flex flex-col">
                {filtered.map((x) => {
                  const active = x.id === selectedId;
                  const sportName = sportNameById.get(x.sportId) ?? '-';
                  return (
                    <li key={x.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedId(x.id)}
                        aria-pressed={active}
                        className={cn(
                          'flex w-full items-center gap-3 border-b border-[color:var(--color-border-soft)] px-4 py-3 text-left transition-colors hover:bg-[color:var(--color-surface-muted)]',
                          active && 'bg-[color-mix(in_srgb,var(--color-primary)_7%,transparent)]',
                        )}
                      >
                        <span
                          aria-hidden
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md text-[color:var(--color-primary)]"
                          style={{
                            background: 'color-mix(in srgb, var(--color-primary) 10%, transparent)',
                          }}
                        >
                          <Icon name="library" size={16} strokeWidth={2} />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-[13px] font-semibold text-[color:var(--color-text-strong)]">
                              {x.name}
                            </span>
                            <span className="shrink-0 rounded-full bg-[color:var(--color-surface-muted)] px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
                              {sportName}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[11px] text-[color:var(--color-text-muted)]">
                            {e.requiredFactorsCount(x.requiredFactorIds.length)}
                          </div>
                        </div>
                        <span
                          className={cn(
                            'shrink-0 rounded-full px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.08em]',
                            active
                              ? 'bg-[color:var(--color-primary)]'
                              : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]',
                          )}
                          style={active ? { color: 'var(--color-on-primary)' } : undefined}
                        >
                          {active ? e.selected : e.view}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>

        {/* Detalle (detail) */}
        <aside className="flex min-h-[480px] flex-col overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]">
          {selected ? (
            <div className="flex h-full flex-col">
              <div className="border-b border-[color:var(--color-border-soft)] px-5 py-4">
                <div className="flex items-start gap-3">
                  <span
                    aria-hidden
                    className="flex h-11 w-11 items-center justify-center rounded-lg text-[color:var(--color-primary)]"
                    style={{
                      background: 'color-mix(in srgb, var(--color-primary) 10%, transparent)',
                    }}
                  >
                    <Icon name="bookopen" size={17} strokeWidth={2} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate font-[family-name:var(--font-display)] text-[18px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
                      {selected.name}
                    </h2>
                    <p className="mt-1 text-[12.5px] text-[color:var(--color-text-muted)]">
                      {e.detailSubtitle}
                    </p>
                  </div>
                </div>
                <div className="mt-3">
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleEdit(selected)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[color:var(--color-border)] px-2.5 py-1.5 text-[11.5px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)]"
                      data-component-id="CMP-SportsCatalog-Edit"
                    >
                      <Icon name="cog" size={11} strokeWidth={2.3} />
                      {t.actions.edit}
                    </button>
                    <RowActionButton
                      onClick={() => openTranslations('exercise', selected)}
                      label={t.actions.translations}
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 px-5 py-4">
                <DetailField label={e.fields.sport}>
                  {sportNameById.get(selected.sportId) ?? '-'}
                </DetailField>
                <DetailField label={e.fields.requiredFactors}>
                  {selected.requiredFactorIds.length}
                </DetailField>
              </div>

              <div className="border-t border-[color:var(--color-border-soft)] px-5 py-4">
                <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-muted)]">
                  {e.factorsHeading}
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
                    {e.noFactors}
                  </p>
                )}
              </div>

              {/* Sección de Variantes (TV-938) */}
              <div className="border-t border-[color:var(--color-border-soft)] px-5 py-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-muted)]">
                    Variantes de este Ejercicio
                  </h3>
                  <button
                    type="button"
                    onClick={() => setAddVariantOpen((prev) => !prev)}
                    className="inline-flex h-6 items-center gap-1 rounded bg-[color:var(--color-surface-muted)] px-2 text-[10.5px] font-semibold text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-primary)] hover:text-[#1a1c1d]"
                  >
                    <Icon name="plus" size={10} strokeWidth={2.5} />
                    Añadir variante
                  </button>
                </div>

                {addVariantOpen && (
                  <form
                    onSubmit={async (ev) => {
                      ev.preventDefault();
                      if (!newVariantName.trim() || !selected) return;
                      try {
                        await createExerciseVariant({
                          exerciseId: selected.id,
                          name: newVariantName.trim(),
                          requiredFactorIds: [],
                          disciplineIds: [],
                        });
                        setNewVariantName('');
                        setAddVariantOpen(false);
                        exerciseVariants.reload();
                      } catch (err) {
                        logError('add-variant', err);
                      }
                    }}
                    className="mt-3 flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={newVariantName}
                      onChange={(ev) => setNewVariantName(ev.target.value)}
                      placeholder="Nombre de variante (ej. Series Cortas 400m)"
                      className="h-8 flex-1 rounded border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[12px] outline-none focus:border-[color:var(--color-primary)]"
                    />
                    <button
                      type="submit"
                      disabled={!newVariantName.trim()}
                      className="h-8 rounded bg-[color:var(--color-primary)] px-3 text-[11.5px] font-semibold text-[#1a1c1d] disabled:opacity-50"
                    >
                      Guardar
                    </button>
                  </form>
                )}

                {exerciseVariants.rows.filter((v) => v.exerciseId === selected.id).length ? (
                  <div className="mt-3 flex flex-col gap-2">
                    {exerciseVariants.rows
                      .filter((v) => v.exerciseId === selected.id)
                      .map((variant) => (
                        <div
                          key={variant.id}
                          className="flex items-center justify-between rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12px]"
                        >
                          <div>
                            <span className="font-semibold text-[color:var(--color-text-strong)]">
                              {variant.name}
                            </span>
                            <div className="text-[10.5px] text-[color:var(--color-text-muted)]">
                              {variant.requiredFactorIds.length} factores requeridos
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="mt-2 text-[12px] text-[color:var(--color-text-muted)]">
                    Sin variantes registradas para este ejercicio.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <CenteredState title={e.emptyTitle} body={e.emptyBody} />
          )}
        </aside>
      </div>

      {formOpen && (
        <ExerciseFormDialog
          t={t}
          mode={formMode}
          seed={formSeed}
          sports={sports.rows}
          factors={factors.rows}
          categoryNameById={categoryNameById}
          onClose={() => setFormOpen(false)}
          onSubmit={handleSubmit}
        />
      )}
    </div>
  );
}

// â”€â”€ Form dialog rico (deporte + nombre + factores filtrados por compatibilidad) â”€â”€

function ExerciseFormDialog({
  t,
  mode,
  seed,
  sports,
  factors,
  categoryNameById,
  onClose,
  onSubmit,
}: {
  t: SportsCatalogDict;
  mode: FormMode;
  seed: ExerciseFormState;
  sports: { id: string; name: string }[];
  factors: Factor[];
  categoryNameById: Map<string, string>;
  onClose: () => void;
  onSubmit: (form: ExerciseFormState) => Promise<string | null>;
}) {
  const e = t.exerciseEditor;
  const [form, setForm] = useState<ExerciseFormState>(seed);
  const [factorSearch, setFactorSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setForm(seed);
    setFactorSearch('');
    setError(null);
  }, [seed]);

  const availableFactors = useMemo(() => {
    const needle = factorSearch.trim().toLowerCase();
    const sportId = form.sportId;
    return factors
      .filter((f) => {
        if (!sportId) return false;
        if (!isFactorApplicableToSport(f, sportId)) return false;
        if (!needle) return true;
        const categoryName = categoryNameById.get(f.categoryId) ?? '';
        return f.name.toLowerCase().includes(needle) || categoryName.toLowerCase().includes(needle);
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [categoryNameById, factorSearch, factors, form.sportId]);

  const selectedFactors = useMemo(
    () =>
      form.requiredFactorIds
        .map((id) => factors.find((f) => f.id === id))
        .filter((f): f is Factor => Boolean(f)),
    [factors, form.requiredFactorIds],
  );

  // Cambiar de deporte purga los factores que dejan de aplicar al nuevo deporte.
  function setSportId(nextSportId: string) {
    setForm((prev) => ({
      ...prev,
      sportId: nextSportId,
      requiredFactorIds: prev.requiredFactorIds.filter((id) => {
        const factor = factors.find((f) => f.id === id);
        return factor ? isFactorApplicableToSport(factor, nextSportId) : false;
      }),
    }));
  }

  function toggleFactor(factor: Factor) {
    setForm((prev) => {
      const isSelected = prev.requiredFactorIds.includes(factor.id);
      if (!isSelected && !isFactorApplicableToSport(factor, prev.sportId)) {
        return prev; // incompatible -> no se puede añadir
      }
      return {
        ...prev,
        requiredFactorIds: isSelected
          ? prev.requiredFactorIds.filter((id) => id !== factor.id)
          : [...prev.requiredFactorIds, factor.id],
      };
    });
  }

  async function submit() {
    if (saving) return;
    setSaving(true);
    setError(null);
    const message = await onSubmit(form);
    if (message) setError(message);
    setSaving(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[color:var(--color-text-strong)]/40 p-4 backdrop-blur-[2px]">
      <div
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)]"
        data-component-id="CMP-SportsCatalog-ExerciseFormDialog"
      >
        <header className="flex items-start justify-between gap-3 border-b border-[color:var(--color-border-soft)] px-5 py-4">
          <div>
            <h3 className="font-[family-name:var(--font-display)] text-[18px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
              {mode === 'create' ? e.form.createTitle : e.form.editTitle}
            </h3>
            <p className="mt-1 text-[12.5px] text-[color:var(--color-text-muted)]">
              {e.form.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={e.form.cancel}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-primary)]"
          >
            <Icon name="x" size={13} strokeWidth={2.5} />
          </button>
        </header>

        <div className="grid max-h-[calc(92vh-148px)] grid-cols-1 overflow-hidden md:grid-cols-[0.9fr_1.1fr]">
          {/* Columna izquierda: deporte + nombre + chips seleccionados */}
          <div className="overflow-y-auto border-b border-[color:var(--color-border-soft)] px-5 py-4 md:border-r md:border-b-0">
            <div className="flex flex-col gap-4">
              <Field label={e.fields.sport}>
                <select
                  value={form.sportId}
                  onChange={(ev) => setSportId(ev.target.value)}
                  className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[13px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)]"
                >
                  <option value="">{e.form.sportPlaceholder}</option>
                  {sports.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label={t.columns.name}>
                <input
                  type="text"
                  value={form.name}
                  maxLength={200}
                  onChange={(ev) => setForm((prev) => ({ ...prev, name: ev.target.value }))}
                  placeholder={e.form.namePlaceholder}
                  className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[13px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)]"
                  data-component-id="CMP-SportsCatalog-ExerciseName"
                />
              </Field>
            </div>

            <p className="mt-4 rounded-md border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-3 text-[12px] text-[color:var(--color-text-muted)]">
              {e.form.incompatibleHint}
            </p>

            <div className="mt-4">
              <h4 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-muted)]">
                {e.form.selectedFactors}
              </h4>
              {selectedFactors.length ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  {selectedFactors.map((factor) => (
                    <button
                      key={factor.id}
                      type="button"
                      onClick={() => toggleFactor(factor)}
                      className="inline-flex items-center gap-1 rounded-full border border-[color:var(--color-primary)] px-2.5 py-1 text-[11px] font-medium text-[color:var(--color-primary)]"
                      style={{
                        background: 'color-mix(in srgb, var(--color-primary) 8%, transparent)',
                      }}
                    >
                      {factor.name}
                      <Icon name="x" size={10} strokeWidth={2.5} />
                    </button>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-[12px] text-[color:var(--color-text-muted)]">
                  {e.form.noSelectedFactors}
                </p>
              )}
            </div>

            {error && (
              <p
                role="alert"
                className="mt-3 text-[12px] font-medium text-[color:var(--color-danger)]"
              >
                {error}
              </p>
            )}
          </div>

          {/* Columna derecha: buscador + lista de factores con compatibilidad */}
          <div className="flex min-h-0 flex-col">
            <div className="border-b border-[color:var(--color-border-soft)] px-5 py-3">
              <input
                type="search"
                value={factorSearch}
                onChange={(ev) => setFactorSearch(ev.target.value)}
                placeholder={e.form.factorSearchPlaceholder}
                aria-label={e.form.factorSearchPlaceholder}
                className="h-9 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)]"
              />
            </div>
            <div className="flex-1 overflow-y-auto px-5 py-4">
              {availableFactors.length === 0 ? (
                <CenteredState title={e.form.noFactorsTitle} body={e.form.noFactorsBody} />
              ) : (
                <div className="flex flex-col gap-2">
                  {availableFactors.map((factor) => {
                    const selected = form.requiredFactorIds.includes(factor.id);
                    const scopeLabel = factor.appliesToAllSports
                      ? t.scope.allSports
                      : t.scope.someSports(factor.applicableSportIds.length);
                    const categoryName = categoryNameById.get(factor.categoryId) ?? '—';
                    return (
                      <button
                        key={factor.id}
                        type="button"
                        onClick={() => toggleFactor(factor)}
                        aria-pressed={selected}
                        className={cn(
                          'flex items-start gap-3 rounded-lg border px-3 py-3 text-left transition-colors',
                          selected
                            ? 'border-[color:var(--color-primary)]'
                            : 'border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] hover:bg-[color:var(--color-surface-muted)]',
                        )}
                        style={
                          selected
                            ? {
                                background:
                                  'color-mix(in srgb, var(--color-primary) 7%, transparent)',
                              }
                            : undefined
                        }
                      >
                        <span
                          aria-hidden
                          className={cn(
                            'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-sm border',
                            selected
                              ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary)]'
                              : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)]',
                          )}
                          style={selected ? { color: 'var(--color-on-primary)' } : undefined}
                        >
                          {selected && <Icon name="check" size={11} strokeWidth={3} />}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-[12.5px] font-semibold text-[color:var(--color-text-strong)]">
                              {factor.name}
                            </span>
                          </div>
                          <div className="mt-1 text-[11px] text-[color:var(--color-text-muted)]">
                            <span>{categoryName}</span>
                            <span className="mx-1.5">·</span>
                            <span>{scopeLabel}</span>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-[color:var(--color-border-soft)] px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[12px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-text-muted)] disabled:opacity-60"
          >
            {e.form.cancel}
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={saving}
            className="rounded-md bg-[color:var(--color-primary)] px-4 py-2 text-[12px] font-semibold tracking-tight shadow-[var(--shadow-cta)] transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:cursor-not-allowed disabled:opacity-60"
            style={{ color: 'var(--color-on-primary)' }}
            data-component-id="CMP-SportsCatalog-ExerciseSubmit"
          >
            {saving ? e.form.saving : mode === 'create' ? e.form.submitCreate : e.form.submitEdit}
          </button>
        </footer>
      </div>
    </div>
  );
}

// ── Sub-componentes locales (tokens · sin primitivas nuevas) ────────────────

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
        {label}
      </span>
      {children}
    </label>
  );
}

function DetailField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3">
      <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
        {label}
      </div>
      <div className="mt-1 text-[12.5px] text-[color:var(--color-text-strong)]">{children}</div>
    </div>
  );
}

function CenteredState({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex h-full min-h-[200px] items-center justify-center p-6 text-center">
      <div className="max-w-md">
        <div className="font-[family-name:var(--font-display)] text-[16px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
          {title}
        </div>
        {body && (
          <p className="mt-1 text-[12.5px] leading-relaxed text-[color:var(--color-text-muted)]">
            {body}
          </p>
        )}
      </div>
    </div>
  );
}

function ListSkeleton() {
  return (
    <ul className="flex flex-col">
      {Array.from({ length: 6 }).map((_, i) => (
        <li
          // eslint-disable-next-line react/no-array-index-key
          key={i}
          className="flex items-center gap-3 border-b border-[color:var(--color-border-soft)] px-4 py-3"
        >
          <div className="h-10 w-10 shrink-0 animate-pulse rounded-md bg-[color:var(--color-surface-muted)]" />
          <div className="h-3.5 w-full max-w-[280px] animate-pulse rounded-sm bg-[color:var(--color-surface-muted)]" />
        </li>
      ))}
    </ul>
  );
}
