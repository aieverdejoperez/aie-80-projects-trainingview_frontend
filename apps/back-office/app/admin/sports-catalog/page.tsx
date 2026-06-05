'use client';

import { AdminShell } from '@/components/admin/admin-shell';
import {
  type SportsCatalogDiscipline,
  type SportsCatalogDisciplineTranslations,
  type SportsCatalogSport,
  createSportsCatalogDiscipline,
  fetchSportsCatalogDiscipline,
  fetchSportsCatalogDisciplineTranslations,
  fetchSportsCatalogDisciplines,
  fetchSportsCatalogSports,
  updateSportsCatalogDiscipline,
} from '@/features/admin/api/contracts/sports-catalog.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useHasPermission, useRequirePermission } from '@/lib/admin/use-require-permission';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { type ReactNode, useEffect, useMemo, useState } from 'react';

// TV-657 · Modalidades del sports catalog.

type DisciplineFormMode = 'create' | 'edit';

interface DisciplineFormState {
  sportId: string;
  name: string;
}

interface DisciplineFormErrors {
  sportId?: string;
  name?: string;
  form?: string;
}

export default function AdminSportsCatalogPage() {
  useRequirePermission('dictionaries.read');
  const canWrite = useHasPermission('dictionaries.write');

  const [sports, setSports] = useState<SportsCatalogSport[]>([]);
  const [disciplines, setDisciplines] = useState<SportsCatalogDiscipline[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<SportsCatalogDiscipline | null>(null);
  const [translations, setTranslations] = useState<SportsCatalogDisciplineTranslations | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [search, setSearch] = useState('');
  const [sportFilter, setSportFilter] = useState<'all' | string>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<DisciplineFormMode>('create');
  const [formSeed, setFormSeed] = useState<DisciplineFormState>({ sportId: '', name: '' });
  const [formSaving, setFormSaving] = useState(false);
  const [formErrors, setFormErrors] = useState<DisciplineFormErrors>({});

  const sportNameById = useMemo(() => {
    const map = new Map<string, string>();
    sports.forEach((sport) => map.set(sport.id, sport.name));
    return map;
  }, [sports]);

  const filteredDisciplines = useMemo(() => {
    const q = search.trim().toLowerCase();
    return disciplines.filter((discipline) => {
      const matchesFilter = sportFilter === 'all' || discipline.sportId === sportFilter;
      const sportName = sportNameById.get(discipline.sportId) ?? '';
      const matchesSearch =
        !q ||
        discipline.name.toLowerCase().includes(q) ||
        sportName.toLowerCase().includes(q) ||
        discipline.id.toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [disciplines, search, sportFilter, sportNameById]);

  const selected = detail ?? disciplines.find((discipline) => discipline.id === selectedId) ?? null;

  async function reloadCatalog(nextSelectedId?: string | null) {
    setLoading(true);
    try {
      const [sportsData, disciplinesData] = await Promise.all([
        fetchSportsCatalogSports(),
        fetchSportsCatalogDisciplines(),
      ]);
      setSports(sportsData);
      setDisciplines(disciplinesData);
      setSelectedId((current) => {
        if (
          nextSelectedId &&
          disciplinesData.some((discipline) => discipline.id === nextSelectedId)
        ) {
          return nextSelectedId;
        }
        if (current && disciplinesData.some((discipline) => discipline.id === current)) {
          return current;
        }
        return disciplinesData[0]?.id ?? null;
      });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reloadCatalog();
  }, []);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      setTranslations(null);
      return;
    }

    let alive = true;
    setLoadingDetail(true);
    Promise.all([
      fetchSportsCatalogDiscipline(selectedId),
      fetchSportsCatalogDisciplineTranslations(selectedId),
    ])
      .then(([discipline, translationData]) => {
        if (!alive) return;
        setDetail(discipline);
        setTranslations(translationData);
      })
      .catch(() => {
        if (!alive) return;
        setDetail(null);
        setTranslations(null);
      })
      .finally(() => {
        if (alive) setLoadingDetail(false);
      });

    return () => {
      alive = false;
    };
  }, [selectedId]);

  function openCreate() {
    setFormMode('create');
    setFormSeed({
      sportId: sports[0]?.id ?? '',
      name: '',
    });
    setFormErrors({});
    setFormOpen(true);
  }

  function openEdit() {
    if (!selected) return;
    setFormMode('edit');
    setFormSeed({
      sportId: selected.sportId,
      name: selected.name,
    });
    setFormErrors({});
    setFormOpen(true);
  }

  async function handleSubmit(form: DisciplineFormState) {
    const nextErrors = validateForm(form);
    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      return;
    }

    setFormSaving(true);
    try {
      if (formMode === 'create') {
        const created = await createSportsCatalogDiscipline({
          sportId: form.sportId,
          name: form.name,
        });
        await emitAudit({
          action: 'admin.sports_catalog.create',
          entity: { type: 'discipline', id: created.id },
          severity: 'INFO',
          reason: `Creada modalidad "${created.name}"`,
          after: created,
        });
        setFormOpen(false);
        await reloadCatalog(created.id);
        return;
      }

      if (!selected) return;
      const updated = await updateSportsCatalogDiscipline(selected.id, {
        sportId: form.sportId,
        name: form.name,
      });
      await emitAudit({
        action: 'admin.sports_catalog.update',
        entity: { type: 'discipline', id: updated.id },
        severity: 'INFO',
        reason: `Actualizada modalidad "${updated.name}"`,
        before: selected,
        after: updated,
      });
      setFormOpen(false);
      await reloadCatalog(updated.id);
    } finally {
      setFormSaving(false);
    }
  }

  return (
    <AdminShell pageTitle="Modalidades" crumb="TV-657">
      <div className="flex flex-col gap-4">
        <header className="rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-sm)]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="font-[family-name:var(--font-display)] text-[26px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
                Modalidades del catálogo
              </h1>
              <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-[color:var(--color-text-muted)]">
                Gestiona las modalidades del sports catalog
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openCreate}
                disabled={!canWrite}
                className="inline-flex h-9 items-center gap-2 rounded-md bg-[color:var(--color-primary)] px-3 text-[12px] font-semibold text-white transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:cursor-not-allowed disabled:opacity-45"
                data-component-id="CMP-R025.C20-CreateBtn"
              >
                <Icon name="plus" size={12} strokeWidth={2.5} />
                Nueva modalidad
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-4 gap-3">
            <Metric label="Modalidades" value={`${disciplines.length}`} />
            <Metric label="Deportes" value={`${sports.length}`} />
            <Metric label="Visibles" value={`${filteredDisciplines.length}`} />
            <Metric label="Edición" value={canWrite ? 'Habilitada' : 'Solo lectura'} />
          </div>
        </header>

        <div className="grid grid-cols-[1.1fr_0.9fr] gap-4">
          <section className="flex min-h-[660px] flex-col rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]">
            <div className="flex flex-wrap items-center gap-2 border-b border-[color:var(--color-border-soft)] px-4 py-3">
              <div className="relative">
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar nombre o id…"
                  className="h-8 w-[260px] rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[12px] outline-none transition focus:border-[color:var(--color-primary)]"
                />
              </div>
              <select
                value={sportFilter}
                onChange={(e) => setSportFilter(e.target.value)}
                className="h-8 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[12px] outline-none transition focus:border-[color:var(--color-primary)]"
              >
                <option value="all">Todos los deportes</option>
                {sports.map((sport) => (
                  <option key={sport.id} value={sport.id}>
                    {sport.name}
                  </option>
                ))}
              </select>
              <span className="ml-auto font-mono text-[10.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                {loading ? 'Cargando…' : `${filteredDisciplines.length} resultados`}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <LoadingState label="Cargando catálogo…" />
              ) : filteredDisciplines.length === 0 ? (
                <EmptyState
                  title="Sin resultados"
                  body="No se encontraron modalidades con los filtros actuales."
                />
              ) : (
                <ul className="flex flex-col">
                  {filteredDisciplines.map((discipline) => {
                    const active = discipline.id === selectedId;
                    const sportName =
                      sportNameById.get(discipline.sportId) ?? 'Deporte desconocido';
                    return (
                      <li key={discipline.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(discipline.id)}
                          className={cn(
                            'flex w-full items-center gap-3 border-b border-[color:var(--color-border-soft)] px-4 py-3 text-left transition-colors hover:bg-[color:var(--color-surface-muted)]',
                            active && 'bg-[color-mix(in_srgb,var(--color-primary)_7%,transparent)]',
                          )}
                          data-component-id={`CMP-R025.C20-Row-${discipline.id}`}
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
                                {discipline.name}
                              </span>
                              <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
                                {sportName}
                              </span>
                            </div>
                            <div className="mt-0.5 flex items-center gap-2 text-[11px] text-[color:var(--color-text-muted)]">
                              <code className="font-mono">{discipline.id}</code>
                              <span>·</span>
                              <span>{discipline.exerciseIds.length} ejercicios vinculados</span>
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
                            {active ? 'Seleccionada' : 'Ver'}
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
            ) : selected ? (
              <div className="flex h-full flex-col">
                <div className="border-b border-[color:var(--color-border-soft)] px-5 py-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--color-primary)_10%,transparent)] text-[color:var(--color-primary)]">
                      <Icon name="bookopen" size={17} strokeWidth={2} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h2 className="truncate font-[family-name:var(--font-display)] text-[18px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
                          {selected.name}
                        </h2>
                        <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
                          {sportNameById.get(selected.sportId) ?? 'Deporte desconocido'}
                        </span>
                      </div>
                      <p className="mt-1 text-[12.5px] text-[color:var(--color-text-muted)]">
                        Detalle de la modalidad y sus traducciones canónicas.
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
                    <button
                      type="button"
                      onClick={openCreate}
                      disabled={!canWrite}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[color:var(--color-border)] px-2.5 py-1.5 text-[11.5px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-surface-muted)] disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      <Icon name="plus" size={11} strokeWidth={2.3} />
                      Nueva
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 px-5 py-4">
                  <DetailField label="ID">{selected.id}</DetailField>
                  <DetailField label="Deporte padre">
                    {sportNameById.get(selected.sportId) ?? selected.sportId}
                  </DetailField>
                  <DetailField label="Ejercicios vinculados">
                    {selected.exerciseIds.length}
                  </DetailField>
                  <DetailField label="Estado">
                    <span className="rounded-full bg-[color:var(--color-accent)]/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-accent)]">
                      Activa
                    </span>
                  </DetailField>
                </div>

                <div className="border-t border-[color:var(--color-border-soft)] px-5 py-4">
                  <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-muted)]">
                    Traducciones
                  </h3>
                  {translations?.items?.length ? (
                    <div className="mt-3 overflow-hidden rounded-xl border border-[color:var(--color-border-soft)]">
                      <table className="w-full text-[12px]">
                        <thead className="bg-[color:var(--color-surface-muted)]">
                          <tr>
                            <Th>Locale</Th>
                            <Th>Nombre</Th>
                            <Th>Fuente</Th>
                            <Th>Actualizado</Th>
                          </tr>
                        </thead>
                        <tbody>
                          {translations.items.map((item) => (
                            <tr
                              key={`${item.entityId}-${item.locale}`}
                              className="border-t border-[color:var(--color-border-soft)]"
                            >
                              <td className="px-3 py-2 font-mono text-[11px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
                                {item.locale}
                              </td>
                              <td className="px-3 py-2 text-[12px] text-[color:var(--color-text-strong)]">
                                {item.name}
                              </td>
                              <td className="px-3 py-2">
                                {item.isSource ? (
                                  <span className="rounded-full bg-[color:var(--color-primary)]/10 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-primary)]">
                                    Source
                                  </span>
                                ) : (
                                  <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
                                    Translation
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-2 font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                                {new Date(item.updatedAt).toLocaleString('es-ES')}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <EmptyState
                      title="Sin traducciones"
                      body="La modalidad no tiene traducciones registradas todavía."
                    />
                  )}
                </div>

                <div className="mt-auto border-t border-[color:var(--color-border-soft)] px-5 py-4">
                  <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-muted)]">
                    Ejercicios
                  </h3>
                  {selected.exerciseIds.length ? (
                    <ul className="mt-2 flex flex-col gap-1.5">
                      {selected.exerciseIds.map((exerciseId) => (
                        <li
                          key={exerciseId}
                          className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-2 font-mono text-[11px] text-[color:var(--color-text-muted)]"
                        >
                          {exerciseId}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-[12px] text-[color:var(--color-text-muted)]">
                      Sin vínculos de ejercicio en esta vista.
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <EmptyState
                title="Selecciona una modalidad"
                body="El panel de detalle muestra deporte padre, traducciones y vínculos cuando eliges una fila."
              />
            )}
          </aside>
        </div>
      </div>

      {formOpen && (
        <DisciplineFormDialog
          mode={formMode}
          sports={sports}
          seed={formSeed}
          saving={formSaving}
          errors={formErrors}
          onClose={() => {
            setFormOpen(false);
            setFormErrors({});
          }}
          onSubmit={async (form) => {
            await handleSubmit(form);
          }}
        />
      )}
    </AdminShell>
  );
}

function DisciplineFormDialog({
  mode,
  sports,
  seed,
  saving,
  errors,
  onClose,
  onSubmit,
}: {
  mode: DisciplineFormMode;
  sports: SportsCatalogSport[];
  seed: DisciplineFormState;
  saving: boolean;
  errors: DisciplineFormErrors;
  onClose: () => void;
  onSubmit: (form: DisciplineFormState) => Promise<void>;
}) {
  const [form, setForm] = useState<DisciplineFormState>(seed);

  useEffect(() => {
    setForm(seed);
  }, [seed]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[color:var(--color-text-strong)]/40 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-2xl rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)]">
        <div className="flex items-start justify-between gap-3 border-b border-[color:var(--color-border-soft)] px-5 py-4">
          <div>
            <h3 className="font-[family-name:var(--font-display)] text-[18px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
              {mode === 'create' ? 'Nueva modalidad' : 'Editar modalidad'}
            </h3>
            <p className="mt-1 text-[12.5px] text-[color:var(--color-text-muted)]">
              El formulario valida el deporte padre y el nombre antes de enviar.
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

        <div className="grid grid-cols-2 gap-4 px-5 py-4">
          <Field label="Deporte padre" error={errors.sportId}>
            <select
              value={form.sportId}
              onChange={(e) => setForm((prev) => ({ ...prev, sportId: e.target.value }))}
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
              placeholder="Ej. Aguas abiertas"
              maxLength={200}
              className={fieldClass(Boolean(errors.name))}
            />
          </Field>
        </div>

        <div className="px-5 pb-4">
          <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-3 text-[12px] text-[color:var(--color-text-muted)]">
            Los vínculos de ejercicios existen en el modelo backend, pero en esta iteración se
            mantienen fuera del formulario para no mezclar lógica de catálogo con reglas operativas.
          </div>
          {errors.form && (
            <p className="mt-2 text-[12px] font-medium text-[color:var(--color-primary-deep)]">
              {errors.form}
            </p>
          )}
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
            {saving ? 'Guardando…' : mode === 'create' ? 'Crear modalidad' : 'Guardar cambios'}
          </button>
        </div>
      </div>
    </div>
  );
}

function validateForm(form: DisciplineFormState): DisciplineFormErrors {
  const errors: DisciplineFormErrors = {};
  if (!form.sportId) {
    errors.sportId = 'Selecciona un deporte padre.';
  }
  const normalizedName = form.name.trim();
  if (normalizedName.length < 2) {
    errors.name = 'El nombre debe tener al menos 2 caracteres.';
  } else if (normalizedName.length > 200) {
    errors.name = 'El nombre no puede superar 200 caracteres.';
  }
  return errors;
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
    <label className="flex flex-col gap-1.5">
      <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
        {label}
      </span>
      {children}
      {error && (
        <span className="text-[11.5px] text-[color:var(--color-primary-deep)]">{error}</span>
      )}
    </label>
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

function Th({ children }: { children: ReactNode }) {
  return (
    <th className="px-3 py-2 font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
      {children}
    </th>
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
