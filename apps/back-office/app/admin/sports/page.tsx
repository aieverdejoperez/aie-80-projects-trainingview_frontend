'use client';

import { AdminShell } from '@/components/admin/admin-shell';
import {
  type SportCatalogItem,
  SportCatalogUpsertRequestSchema,
  createSportCatalogItem,
  fetchSportsCatalog,
  updateSportCatalogItem,
} from '@/features/admin/api/contracts/sports-catalog';
import { emitAudit } from '@/lib/admin/audit-client';
import { useHasPermission, useRequirePermission } from '@/lib/admin/use-require-permission';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useCallback, useEffect, useMemo, useState } from 'react';

type SportFormMode = 'create' | 'edit';

interface SportFormState {
  name: string;
}

interface SportFormErrors {
  name?: string;
  form?: string;
}

export default function AdminSportsPage() {
  useRequirePermission('dictionaries.read');
  const canWrite = useHasPermission('dictionaries.write');

  const [sports, setSports] = useState<SportCatalogItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<SportCatalogItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<SportFormMode>('create');
  const [formSeed, setFormSeed] = useState<SportFormState>({
    name: '',
  });
  const [formSaving, setFormSaving] = useState(false);
  const [formErrors, setFormErrors] = useState<SportFormErrors>({});

  const reloadCatalog = useCallback(async (nextSelectedId?: string | null) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSportsCatalog();
      const sorted = [...data].sort((a, b) => a.name.localeCompare(b.name, 'es'));
      setSports(sorted);
      setSelectedId((current) => {
        if (nextSelectedId && sorted.some((sport) => sport.id === nextSelectedId)) {
          return nextSelectedId;
        }
        if (current && sorted.some((sport) => sport.id === current)) {
          return current;
        }
        return sorted[0]?.id ?? null;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el catálogo.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reloadCatalog();
  }, [reloadCatalog]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }

    let alive = true;
    setLoadingDetail(true);
    const selected = sports.find((sport) => sport.id === selectedId) ?? null;

    Promise.resolve(selected)
      .then((sport) => {
        if (!alive) return;
        setDetail(sport);
      })
      .catch(() => {
        if (!alive) return;
        setDetail(null);
      })
      .finally(() => {
        if (alive) setLoadingDetail(false);
      });

    return () => {
      alive = false;
    };
  }, [selectedId, sports]);

  const filteredSports = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const filtered = !needle
      ? sports
      : sports.filter((sport) => sport.name.toLowerCase().includes(needle));
    return [...filtered].sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [search, sports]);

  const selectedSport = detail ?? sports.find((sport) => sport.id === selectedId) ?? null;
  const isEditing = formMode === 'edit';

  function openCreate() {
    if (!canWrite) return;
    setFormMode('create');
    setFormSeed({ name: '' });
    setFormErrors({});
    setFormOpen(true);
  }

  function openEdit() {
    if (!canWrite || !selectedSport) return;
    setFormMode('edit');
    setFormSeed({ name: selectedSport.name });
    setFormErrors({});
    setFormOpen(true);
  }

  function closeForm() {
    setFormOpen(false);
    setFormErrors({});
  }

  async function handleSubmit(form: SportFormState) {
    const nextErrors = validateForm(form);
    if (Object.keys(nextErrors).length > 0) {
      setFormErrors(nextErrors);
      return;
    }

    setFormSaving(true);
    try {
      const parsed = SportCatalogUpsertRequestSchema.parse({
        name: form.name,
      });

      if (formMode === 'edit') {
        if (!selectedSport) return;
        const updated = await updateSportCatalogItem(selectedSport.id, parsed);
        await emitAudit({
          action: 'admin.sports.update',
          entity: { type: 'sport_catalog', id: updated.id },
          severity: 'INFO',
          reason: `Sport catalog updated: ${selectedSport.name} → ${updated.name}`,
          before: { name: selectedSport.name },
          after: { name: updated.name },
        });
        setSelectedId(updated.id);
        setDetail(updated);
        await reloadCatalog(updated.id);
      } else {
        const created = await createSportCatalogItem(parsed);
        await emitAudit({
          action: 'admin.sports.create',
          entity: { type: 'sport_catalog', id: created.id },
          severity: 'INFO',
          reason: `Sport catalog created: ${created.name}`,
          after: { name: created.name },
        });
        setSelectedId(created.id);
        setDetail(created);
        await reloadCatalog(created.id);
      }

      closeForm();
    } catch (err) {
      setFormErrors({
        form: err instanceof Error ? err.message : 'No se pudo guardar el deporte.',
      });
    } finally {
      setFormSaving(false);
    }
  }

  return (
    <AdminShell pageTitle="Deportes" crumb="TV-447">
      <div
        className="flex flex-col gap-4"
        data-component-id="CMP-TV447-Sports"
        data-page-id="PAGE-TV-447-sports"
      >
        <header className="rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-sm)]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h1 className="font-[family-name:var(--font-display)] text-[26px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
                Deportes del catálogo
              </h1>
              <p className="mt-1 max-w-3xl text-[13px] leading-relaxed text-[color:var(--color-text-muted)]">
                Gestiona los deportes disponibles del catálogo.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={openCreate}
                disabled={!canWrite || loading}
                className={cn(
                  'inline-flex h-9 items-center gap-2 rounded-md px-3 text-[12px] font-semibold transition-colors',
                  canWrite && !loading
                    ? 'bg-[color:var(--color-primary)] text-white hover:bg-[color:var(--color-primary-deep)]'
                    : 'cursor-not-allowed bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-faint)]',
                )}
                data-component-id="CMP-TV447-CreateSportBtn"
              >
                <Icon name="plus" size={12} strokeWidth={2.5} />
                Nuevo deporte
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3">
            <Metric label="Deportes" value={`${sports.length}`} />
            <Metric label="Filtrados" value={`${filteredSports.length}`} />
            <Metric label="Seleccionado" value={selectedSport ? selectedSport.name : 'Ninguno'} />
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-3 rounded-lg border border-[color:var(--color-danger)] bg-[color-mix(in_srgb,var(--color-danger)_6%,transparent)] px-3 py-2 text-[12px] text-[color:var(--color-text-strong)]"
            data-component-id="CMP-TV447-LoadError"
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

        <div className="grid grid-cols-[1.1fr_0.9fr] gap-4">
          <section className="flex min-h-[660px] flex-col rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]">
            <div className="flex flex-wrap items-center gap-2 border-b border-[color:var(--color-border-soft)] px-4 py-3">
              <div className="relative">
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar deporte…"
                  className="h-8 w-[260px] rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[12px] outline-none transition focus:border-[color:var(--color-primary)]"
                />
              </div>
              <span className="ml-auto font-mono text-[10.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                {loading ? 'Cargando…' : `${filteredSports.length} resultados`}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <LoadingState label="Cargando catálogo…" />
              ) : filteredSports.length === 0 ? (
                <EmptyState
                  title="Sin resultados"
                  body="No se encontraron deportes con los filtros actuales."
                />
              ) : (
                <ul className="flex flex-col">
                  {filteredSports.map((sport) => {
                    const active = sport.id === selectedId;
                    return (
                      <li key={sport.id}>
                        <button
                          type="button"
                          onClick={() => setSelectedId(sport.id)}
                          className={cn(
                            'flex w-full items-center gap-3 border-b border-[color:var(--color-border-soft)] px-4 py-3 text-left transition-colors hover:bg-[color:var(--color-surface-muted)]',
                            active && 'bg-[color-mix(in_srgb,var(--color-primary)_7%,transparent)]',
                          )}
                          data-component-id={`CMP-TV447-SportItem-${sport.id}`}
                        >
                          <span
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[color-mix(in_srgb,var(--color-primary)_10%,transparent)] text-[color:var(--color-primary)]"
                            aria-hidden
                          >
                            <Icon name="library" size={16} strokeWidth={2} />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[13px] font-semibold text-[color:var(--color-text-strong)]">
                              {sport.name}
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
            ) : selectedSport ? (
              <div className="flex h-full flex-col">
                <div className="border-b border-[color:var(--color-border-soft)] px-5 py-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-[color-mix(in_srgb,var(--color-primary)_10%,transparent)] text-[color:var(--color-primary)]">
                      <Icon name="bookopen" size={17} strokeWidth={2} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h2 className="truncate font-[family-name:var(--font-display)] text-[18px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
                          {selectedSport.name}
                        </h2>
                      </div>
                      <p className="mt-1 text-[12.5px] text-[color:var(--color-text-muted)]">
                        Detalle del deporte seleccionado.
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
                  <DetailField label="Nombre">{selectedSport.name}</DetailField>
                  <DetailField label="Estado">
                    <span className="rounded-full bg-[color:var(--color-accent)]/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-accent)]">
                      Activo
                    </span>
                  </DetailField>
                </div>

                <div className="mt-auto border-t border-[color:var(--color-border-soft)] px-5 py-4">
                  <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-muted)]">
                    Catálogo
                  </h3>
                  <p className="mt-2 text-[12px] text-[color:var(--color-text-muted)]">
                    El deporte se crea y modifica desde este panel. El listado de la izquierda te
                    permite cambiar de selección.
                  </p>
                </div>
              </div>
            ) : (
              <EmptyState
                title="Selecciona un deporte"
                body="El detalle aparece aquí cuando seleccionas un deporte del listado."
              />
            )}
          </aside>
        </div>
      </div>

      {formOpen && (
        <SportFormDialog
          mode={formMode}
          seed={formSeed}
          saving={formSaving}
          errors={formErrors}
          onClose={closeForm}
          onSubmit={async (form) => {
            await handleSubmit(form);
          }}
        />
      )}
    </AdminShell>
  );
}

function SportFormDialog({
  mode,
  seed,
  saving,
  errors,
  onClose,
  onSubmit,
}: {
  mode: SportFormMode;
  seed: SportFormState;
  saving: boolean;
  errors: SportFormErrors;
  onClose: () => void;
  onSubmit: (form: SportFormState) => Promise<void>;
}) {
  const [form, setForm] = useState<SportFormState>(seed);

  useEffect(() => {
    setForm(seed);
  }, [seed]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[color:var(--color-text-strong)]/40 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-2xl rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)]">
        <div className="flex items-start justify-between gap-3 border-b border-[color:var(--color-border-soft)] px-5 py-4">
          <div>
            <h3 className="font-[family-name:var(--font-display)] text-[18px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
              {mode === 'create' ? 'Nuevo deporte' : 'Modificar Deporte'}
            </h3>
            <p className="mt-1 text-[12.5px] text-[color:var(--color-text-muted)]">
              Completa el nombre del deporte para continuar.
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

        <div className="px-5 py-4">
          <Field label="Nombre" error={errors.name}>
            <input
              type="text"
              value={form.name}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, name: e.target.value }));
              }}
              placeholder="Ej. Running"
              maxLength={80}
              className={fieldClass(Boolean(errors.name))}
            />
          </Field>
        </div>

        <div className="px-5 pb-4">
          <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-3 text-[12px] text-[color:var(--color-text-muted)]">
            Solo se edita el nombre del deporte.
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
            {saving ? 'Guardando…' : mode === 'create' ? 'Crear deporte' : 'Guardar cambios'}
          </button>
        </div>
      </div>
    </div>
  );
}

function validateForm(form: SportFormState): SportFormErrors {
  const errors: SportFormErrors = {};
  const normalizedName = form.name.trim();
  if (normalizedName.length < 1) {
    errors.name = 'El nombre es obligatorio.';
  } else if (normalizedName.length > 80) {
    errors.name = 'El nombre no puede superar 80 caracteres.';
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
  children: React.ReactNode;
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
  children: React.ReactNode;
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
      <div className="mt-1 truncate font-[family-name:var(--font-display)] text-[18px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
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
