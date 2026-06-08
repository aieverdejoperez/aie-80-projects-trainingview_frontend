'use client';

import { AdminShell } from '@/components/admin/admin-shell';
import {
  type SportCatalogItem,
  SportCatalogUpsertRequestSchema,
  createSportCatalogItem,
  fetchSportsCatalog,
  updateSportCatalogItem,
} from '@/features/admin/api/contracts/sports.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useHasPermission, useRequirePermission } from '@/lib/admin/use-require-permission';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';

type SportFormMode = 'create' | 'edit';

export default function AdminCatalogosPage() {
  useRequirePermission('dictionaries.read');

  const canWrite = useHasPermission('dictionaries.write');
  const [sports, setSports] = useState<SportCatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mode, setMode] = useState<SportFormMode | null>(null);
  const [draftName, setDraftName] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSportsCatalog();
      const sorted = [...data].sort((a, b) => a.name.localeCompare(b.name, 'es'));
      setSports(sorted);
      setSelectedId((current) =>
        current && sorted.some((sport) => sport.id === current) ? current : (sorted[0]?.id ?? null),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el catálogo.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  const filteredSports = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const filtered = !needle
      ? sports
      : sports.filter((sport) => sport.name.toLowerCase().includes(needle));
    return [...filtered].sort((a, b) => a.name.localeCompare(b.name, 'es'));
  }, [search, sports]);

  const selectedSport = sports.find((sport) => sport.id === selectedId) ?? null;
  const isEditing = mode === 'edit';
  const isCreating = mode === 'create';
  const activeFormSport = isEditing ? selectedSport : null;

  function startCreate() {
    if (!canWrite) return;
    setMode('create');
    setSelectedId(null);
    setDraftName('');
    setFormError(null);
  }

  function startEdit(sport: SportCatalogItem) {
    if (!canWrite) return;
    setMode('edit');
    setSelectedId(sport.id);
    setDraftName(sport.name);
    setFormError(null);
  }

  function cancelForm() {
    setMode(null);
    setSelectedId(sports[0]?.id ?? null);
    setDraftName('');
    setFormError(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canWrite || saving) return;

    setFormError(null);
    const parsed = SportCatalogUpsertRequestSchema.safeParse({
      name: draftName,
    });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? 'Revisa el formulario.');
      return;
    }

    setSaving(true);
    try {
      if (isEditing && activeFormSport) {
        const updated = await updateSportCatalogItem(activeFormSport.id, parsed.data);
        await emitAudit({
          action: 'admin.catalogos.sport.update',
          entity: { type: 'sport_catalog', id: updated.id },
          severity: 'INFO',
          reason: `Sport catalog updated: ${activeFormSport.name} → ${updated.name}`,
          before: { name: activeFormSport.name },
          after: { name: updated.name },
        });
        setSelectedId(updated.id);
      } else {
        const created = await createSportCatalogItem(parsed.data);
        await emitAudit({
          action: 'admin.catalogos.sport.create',
          entity: { type: 'sport_catalog', id: created.id },
          severity: 'INFO',
          reason: `Sport catalog created: ${created.name}`,
          after: { name: created.name },
        });
        setSelectedId(created.id);
      }
      setMode(null);
      setDraftName('');
      await reload();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'No se pudo guardar el deporte.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <AdminShell pageTitle="Catálogo de deportes" crumb="TV-454">
      <div
        className="flex flex-col gap-4"
        data-component-id="CMP-TV454-SportsCatalog"
        data-page-id="PAGE-TV-454-sports-catalog"
      >
        <header className="flex items-center gap-3">
          <div>
            <h1 className="font-[family-name:var(--font-display)] text-[22px] font-semibold tracking-[-0.03em] text-[color:var(--color-text-strong)]">
              Catálogo de deportes
            </h1>
            <p className="text-[12.5px] text-[color:var(--color-text-muted)]">
              Gestión del modelo vigente: nombre del deporte. Sin traducciones ni columnas extra.
            </p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
              {loading ? 'Cargando…' : `${sports.length} deportes`}
            </span>
            <button
              type="button"
              onClick={startCreate}
              disabled={!canWrite || loading}
              className={cn(
                'inline-flex h-8 items-center gap-2 rounded-md px-3 text-[11.5px] font-semibold transition-colors',
                canWrite && !loading
                  ? 'bg-[color:var(--color-primary)] text-white hover:bg-[color:var(--color-primary-deep)]'
                  : 'cursor-not-allowed bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-faint)]',
              )}
              data-component-id="CMP-TV454-CreateSportBtn"
            >
              <Icon name="plus" size={12} strokeWidth={2.4} />
              Crear deporte
            </button>
          </div>
        </header>

        {error && (
          <div
            role="alert"
            className="flex items-center gap-3 rounded-lg border border-[color:var(--color-danger)] bg-[color-mix(in_srgb,var(--color-danger)_6%,transparent)] px-3 py-2 text-[12px] text-[color:var(--color-text-strong)]"
            data-component-id="CMP-TV454-LoadError"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void reload()}
              className="ml-auto rounded-md border border-[color:var(--color-border)] px-2 py-1 text-[10.5px] font-semibold uppercase tracking-[0.08em] hover:border-[color:var(--color-primary)]"
            >
              Reintentar
            </button>
          </div>
        )}

        <div className="grid grid-cols-[420px_1fr] gap-4">
          <section className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]">
            <div className="flex items-center gap-2 border-b border-[color:var(--color-border-soft)] px-3 py-3">
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Buscar deporte…"
                className="h-8 flex-1 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-bg)] px-3 text-[12px] outline-none placeholder:text-[color:var(--color-text-faint)]"
                data-component-id="CMP-TV454-SportSearch"
              />
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                {filteredSports.length}
              </span>
            </div>

            <div className="max-h-[calc(100vh-300px)] overflow-y-auto p-2">
              {loading ? (
                <div className="flex h-40 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                  Cargando deportes…
                </div>
              ) : filteredSports.length === 0 ? (
                <div className="flex h-40 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                  Sin resultados
                </div>
              ) : (
                <ul className="flex flex-col gap-1">
                  {filteredSports.map((sport) => {
                    const active = sport.id === selectedId && mode !== 'create';
                    return (
                      <li key={sport.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(sport.id);
                            setMode('edit');
                            setDraftName(sport.name);
                            setFormError(null);
                          }}
                          className={cn(
                            'flex w-full items-center gap-3 rounded-lg border px-3 py-2 text-left transition-colors',
                            active
                              ? 'border-[color:var(--color-primary)] bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)]'
                              : 'border-[color:var(--color-border-soft)] hover:border-[color:var(--color-border)] hover:bg-[color:var(--color-surface-muted)]',
                          )}
                          data-component-id={`CMP-TV454-SportItem-${sport.id}`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-[13px] font-semibold text-[color:var(--color-text-strong)]">
                              {sport.name}
                            </div>
                            <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
                              ID {sport.id}
                            </div>
                          </div>
                          <span className="rounded-md border border-[color:var(--color-border-soft)] px-2 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
                            Editar
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>

          <section className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
            {isCreating || isEditing ? (
              <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                    {isEditing ? 'Editar deporte' : 'Crear deporte'}
                  </div>
                  <h2 className="mt-1 text-[18px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
                    {isEditing ? (activeFormSport?.name ?? 'Deporte') : 'Nuevo deporte'}
                  </h2>
                  <p className="mt-1 text-[12.5px] text-[color:var(--color-text-muted)]">
                    Solo se edita `name`. La traducción se gestiona en TV-517.
                  </p>
                </div>

                <label className="flex flex-col gap-2">
                  <span className="text-[12px] font-semibold text-[color:var(--color-text-strong)]">
                    Nombre
                  </span>
                  <input
                    type="text"
                    value={draftName}
                    onChange={(event) => {
                      setDraftName(event.target.value);
                      setFormError(null);
                    }}
                    disabled={!canWrite || saving}
                    placeholder="Ej. Running"
                    maxLength={80}
                    className="h-10 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-bg)] px-3 text-[13px] outline-none placeholder:text-[color:var(--color-text-faint)] disabled:cursor-not-allowed disabled:opacity-70"
                    data-component-id="CMP-TV454-SportNameInput"
                  />
                </label>

                {formError && (
                  <div
                    role="alert"
                    className="rounded-lg border border-[color:var(--color-danger)] bg-[color-mix(in_srgb,var(--color-danger)_6%,transparent)] px-3 py-2 text-[12px] text-[color:var(--color-text-strong)]"
                    data-component-id="CMP-TV454-FormError"
                  >
                    {formError}
                  </div>
                )}

                {!canWrite && (
                  <output className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12px] text-[color:var(--color-text-muted)]">
                    Tu rol solo permite lectura en este catálogo.
                  </output>
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={!canWrite || saving}
                    className={cn(
                      'inline-flex h-9 items-center justify-center rounded-md px-4 text-[12px] font-semibold transition-colors',
                      canWrite && !saving
                        ? 'bg-[color:var(--color-primary)] text-white hover:bg-[color:var(--color-primary-deep)]'
                        : 'cursor-not-allowed bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-faint)]',
                    )}
                    data-component-id="CMP-TV454-SportSaveBtn"
                  >
                    {saving ? 'Guardando…' : 'Guardar'}
                  </button>
                  <button
                    type="button"
                    onClick={cancelForm}
                    className="inline-flex h-9 items-center justify-center rounded-md border border-[color:var(--color-border)] px-4 text-[12px] font-semibold text-[color:var(--color-text-strong)] transition-colors hover:border-[color:var(--color-primary)]"
                    data-component-id="CMP-TV454-SportCancelBtn"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex h-full min-h-[320px] flex-col items-center justify-center gap-3 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--color-primary)_10%,transparent)] text-[color:var(--color-primary)]">
                  <Icon name="library" size={22} strokeWidth={2} />
                </div>
                <div>
                  <h2 className="text-[17px] font-semibold text-[color:var(--color-text-strong)]">
                    Selecciona un deporte
                  </h2>
                  <p className="mt-1 max-w-[360px] text-[12.5px] text-[color:var(--color-text-muted)]">
                    Usa el panel izquierdo para editar un deporte existente o crea uno nuevo para
                    mantener el catálogo al día.
                  </p>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
