'use client';

import { Alert } from '@/shared/ui/primitives/alert';
import { AutoSkeleton } from '@/shared/ui/primitives/auto-skeleton';
import { Button } from '@/shared/ui/primitives/button';
import { Input } from '@/shared/ui/primitives/input';
import { cn } from '@/shared/utils/cn';
import { Fragment, useMemo, useState } from 'react';

export interface TranslationEntry {
  key: string;
  values: Record<string, string | null>;
  updatedAt: string;
}

export interface TranslationWorkbenchProps {
  componentPrefix: string;
  modelLabel: string;
  modelContext?: string;
  resourceLabel: string;
  supportedLocales: string[];
  defaultLocale: string;
  localeMode: string | 'all';
  allLocalesConfirmed: boolean;
  entries: TranslationEntry[];
  loading: boolean;
  onLocaleModeChange: (localeMode: string | 'all') => void;
  onConfirmAllLocales: () => void;
  onSaveTranslation: (input: {
    key: string;
    locale: string;
    value: string;
  }) => Promise<void>;
}

export function TranslationWorkbench({
  componentPrefix,
  modelLabel,
  modelContext,
  resourceLabel,
  supportedLocales,
  defaultLocale,
  localeMode,
  allLocalesConfirmed,
  entries,
  loading,
  onLocaleModeChange,
  onConfirmAllLocales,
  onSaveTranslation,
}: TranslationWorkbenchProps) {
  const [filter, setFilter] = useState('');
  const [editing, setEditing] = useState<{
    key: string;
    locale: string;
    value: string;
  } | null>(null);

  const activeLocales = localeMode === 'all' ? supportedLocales : [localeMode];

  const filteredEntries = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    return entries.filter((entry) => {
      if (!needle) return true;
      return (
        entry.key.toLowerCase().includes(needle) ||
        activeLocales.some((locale) => (entry.values[locale] ?? '').toLowerCase().includes(needle))
      );
    });
  }, [activeLocales, entries, filter]);

  const missingCount = useMemo(
    () =>
      filteredEntries.reduce(
        (sum, entry) => sum + activeLocales.filter((locale) => !entry.values[locale]).length,
        0,
      ),
    [activeLocales, filteredEntries],
  );

  const coverageByLocale = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const locale of supportedLocales) {
      const filled = entries.filter((entry) => Boolean(entry.values[locale])).length;
      totals[locale] = entries.length > 0 ? (filled / entries.length) * 100 : 100;
    }
    return totals;
  }, [entries, supportedLocales]);

  const editingEntry = editing ? entries.find((entry) => entry.key === editing.key) : null;

  async function handleSave() {
    if (!editing) return;
    const value = editing.value.trim();
    if (value.length === 0) return;
    await onSaveTranslation({
      key: editing.key,
      locale: editing.locale,
      value,
    });
    setEditing(null);
  }

  if (loading) {
    return <AutoSkeleton variant="table" rows={6} cols={4} />;
  }

  return (
    <div className="flex flex-col gap-4">
      <section
        data-component-id={`${componentPrefix}-Summary`}
        className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-sm)]"
      >
        <div className="mb-4 space-y-1">
          <h2 className="font-[family-name:var(--font-display)] text-[16px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
            {resourceLabel}
          </h2>
          <p className="text-[12.5px] text-[color:var(--color-text-muted)]">
            Gestiona traducciones por modelo sin mezclar la experiencia con el CRUD base.
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4">
            <Metric label="Modelo activo" value={modelLabel} />
            <Metric label="Locales soportados" value={`${supportedLocales.length}`} />
            <Metric label="Locale base" value={defaultLocale.toUpperCase()} />
            <Metric
              label="Missing visibles"
              value={localeMode === 'all' && !allLocalesConfirmed ? 'Pendiente' : `${missingCount}`}
              tone={missingCount > 0 ? 'warn' : 'neutral'}
            />
          </div>
          {modelContext && (
            <div className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3 text-[12.5px] text-[color:var(--color-text-muted)]">
              <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                Contexto
              </span>
              <p className="mt-1">{modelContext}</p>
            </div>
          )}
        </div>
      </section>

      {localeMode === 'all' && !allLocalesConfirmed && (
        <Alert tone="warn" title="Sin filtro de locales">
          Esta consulta puede exponer todos los locales soportados y cargar un volumen alto de
          traducciones. Confirma explícitamente antes de continuar.
          <div className="mt-3 flex flex-wrap gap-2">
            <Button
              eventId="backoffice.translation.load_all"
              variant="primary"
              size="sm"
              onClick={onConfirmAllLocales}
            >
              Confirmar carga total
            </Button>
          </div>
        </Alert>
      )}

      <section
        data-component-id={`${componentPrefix}-Toolbar`}
        className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]"
      >
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="flex min-w-[220px] flex-1 flex-col gap-1.5">
            <label
              htmlFor={`${componentPrefix}-locale-mode`}
              className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
            >
              Filtro de locale
            </label>
            <select
              id={`${componentPrefix}-locale-mode`}
              value={localeMode}
              onChange={(event) => onLocaleModeChange(event.target.value as string | 'all')}
              className="h-9 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12.5px] text-[color:var(--color-text)] outline-none focus-visible:border-[color:var(--color-primary)]"
            >
              <option value="all">Todos los locales</option>
              {supportedLocales.map((locale) => (
                <option key={locale} value={locale}>
                  {locale.toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          <div className="flex min-w-[240px] flex-1 flex-col gap-1.5">
            <label
              htmlFor={`${componentPrefix}-search`}
              className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
            >
              Buscar clave o valor
            </label>
            <Input
              id={`${componentPrefix}-search`}
              type="search"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="auth.login, planning.session.create…"
              className="h-9 text-[12.5px]"
            />
          </div>

          <div className="flex items-center gap-2 self-start rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-2">
            <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
              {filteredEntries.length} visibles
            </span>
            <span className="text-[color:var(--color-text-faint)]">·</span>
            <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
              {supportedLocales.length} locales
            </span>
          </div>
        </div>
      </section>

      {localeMode === 'all' && !allLocalesConfirmed ? (
        <div
          data-component-id={`${componentPrefix}-Locked`}
          className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-6 text-[13px] text-[color:var(--color-text-muted)] shadow-[var(--shadow-sm)]"
        >
          La vista completa queda bloqueada hasta que confirmes la carga de todos los locales. El
          objetivo es evitar exposiciones accidentales de un catálogo completo de traducciones.
        </div>
      ) : (
        <section
          data-component-id={`${componentPrefix}-Table`}
          className="overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
        >
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-[12px]">
              <thead className="bg-[color:var(--color-surface-muted)] border-b border-[color:var(--color-border-soft)]">
                <tr>
                  <th className="px-3 py-2 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                    Clave
                  </th>
                  {activeLocales.map((locale) => (
                    <th
                      key={locale}
                      className="px-3 py-2 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
                    >
                      {locale.toUpperCase()}
                    </th>
                  ))}
                  {localeMode === 'all' && (
                    <th className="px-3 py-2 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                      Cobertura
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {filteredEntries.map((entry, index) => {
                  const moduleName = entry.key.split('.')[0] ?? entry.key;
                  const prevModule =
                    index > 0 ? (filteredEntries[index - 1]?.key.split('.')[0] ?? '') : null;
                  const isModuleStart = moduleName !== prevModule;
                  const moduleKeyCount = filteredEntries.filter(
                    (e) => (e.key.split('.')[0] ?? e.key) === moduleName,
                  ).length;
                  const totalColumns = activeLocales.length + 1 + (localeMode === 'all' ? 1 : 0);
                  return (
                    <Fragment key={entry.key}>
                      {isModuleStart && (
                        <tr
                          key={`module-${moduleName}`}
                          className="bg-[color:var(--color-surface-muted)]/50 border-t border-b border-[color:var(--color-border-soft)]"
                        >
                          <th
                            scope="colgroup"
                            colSpan={totalColumns}
                            className="px-3 py-2 text-left font-mono text-[10.5px] font-bold uppercase tracking-[0.08em] text-[color:var(--color-text-strong)]"
                          >
                            {moduleName}
                            <span className="ml-2 font-normal text-[color:var(--color-text-faint)]">
                              · {moduleKeyCount} claves
                            </span>
                          </th>
                        </tr>
                      )}
                      <tr
                        key={entry.key}
                        className="border-t border-[color:var(--color-border-soft)] hover:bg-[color:var(--color-surface-muted)]"
                      >
                        <td className="px-3 py-2 align-top">
                          <div className="flex flex-col gap-1">
                            <code className="font-mono text-[11px] font-semibold text-[color:var(--color-text-strong)]">
                              {entry.key}
                            </code>
                            <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                              Actualizado {new Date(entry.updatedAt).toLocaleDateString('es-ES')}
                            </span>
                          </div>
                        </td>

                        {activeLocales.map((locale) => {
                          const value = entry.values[locale];
                          const isMissing = !value;
                          return (
                            <td key={locale} className="px-3 py-2 align-top">
                              <Button
                                eventId="backoffice.translation.edit.open"
                                variant="ghost"
                                size="sm"
                                fullWidth
                                className={cn(
                                  'justify-start px-2 py-1.5 text-left font-normal text-[11.5px]',
                                  isMissing &&
                                    'border border-dashed border-[color:var(--color-primary-deep)] bg-[color-mix(in_srgb,var(--color-primary-deep)_8%,transparent)] text-[color:var(--color-primary-deep)]',
                                )}
                                onClick={() =>
                                  setEditing({
                                    key: entry.key,
                                    locale,
                                    value: value ?? '',
                                  })
                                }
                                eventProps={{
                                  key: entry.key,
                                  locale,
                                  model: modelLabel,
                                }}
                              >
                                <span className="block max-w-[260px] truncate">
                                  {value ?? 'Falta traducción'}
                                </span>
                              </Button>
                            </td>
                          );
                        })}

                        {localeMode === 'all' && (
                          <td className="px-3 py-2 align-top">
                            <div className="flex flex-col gap-1">
                              {activeLocales.map((locale) => {
                                const pct = coverageByLocale[locale] ?? 0;
                                return (
                                  <div key={locale} className="flex items-center gap-2">
                                    <span className="w-8 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                                      {locale}
                                    </span>
                                    <div className="h-1.5 flex-1 overflow-hidden rounded bg-[color:var(--color-surface-muted)]">
                                      <div
                                        className="h-full rounded"
                                        style={{
                                          width: `${pct}%`,
                                          background: 'var(--color-primary)',
                                        }}
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </td>
                        )}
                      </tr>
                    </Fragment>
                  );
                })}

                {filteredEntries.length === 0 && (
                  <tr>
                    <td
                      colSpan={activeLocales.length + 1 + (localeMode === 'all' ? 1 : 0)}
                      className="px-3 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
                    >
                      Sin resultados
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {editing && editingEntry && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[color:var(--color-text-strong)]/40 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          data-component-id={`${componentPrefix}-EditModal`}
        >
          <div className="flex w-full max-w-[680px] flex-col overflow-hidden rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)]">
            <header className="flex flex-col gap-1 border-b border-[color:var(--color-border-soft)] px-5 py-4">
              <h3 className="font-[family-name:var(--font-display)] text-[17px] font-semibold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                Editar traducción
              </h3>
              <p className="text-[12.5px] text-[color:var(--color-text-muted)]">
                {editing.key} · {editing.locale.toUpperCase()}
              </p>
            </header>

            <div className="grid gap-4 px-5 py-4">
              <div className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3">
                <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                  Referencia {defaultLocale.toUpperCase()}
                </span>
                <p className="mt-1 text-[13px] text-[color:var(--color-text-strong)]">
                  {editingEntry.values[defaultLocale] ?? '—'}
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor={`${componentPrefix}-edit-text`}
                  className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
                >
                  Valor traducido
                </label>
                <textarea
                  id={`${componentPrefix}-edit-text`}
                  value={editing.value}
                  onChange={(event) => setEditing({ ...editing, value: event.target.value })}
                  className="min-h-[120px] resize-y rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[13px] text-[color:var(--color-text-strong)] outline-none focus-visible:border-[color:var(--color-primary)]"
                  placeholder="Escribe la traducción…"
                  autoFocus
                />
              </div>
            </div>

            <footer className="flex items-center justify-end gap-2 border-t border-[color:var(--color-border-soft)] px-5 py-3.5 bg-[color:var(--color-surface-muted)]/30">
              <Button
                eventId="backoffice.translation.edit.cancel"
                variant="secondary"
                size="sm"
                onClick={() => setEditing(null)}
              >
                Cancelar
              </Button>
              <Button
                eventId="backoffice.translation.edit.save"
                variant="primary"
                size="sm"
                loading={false}
                onClick={() => void handleSave()}
                disabled={editing.value.trim().length === 0}
              >
                Guardar
              </Button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}

function Metric({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  tone?: 'neutral' | 'warn';
}) {
  return (
    <div className="flex flex-col gap-1 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3.5">
      <div className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        {label}
      </div>
      <div
        className={cn(
          'mt-0.5 font-[family-name:var(--font-display)] text-lg font-bold leading-none tracking-tight',
          tone === 'warn'
            ? 'text-[color:var(--color-primary-deep)]'
            : 'text-[color:var(--color-text-strong)]',
        )}
      >
        {value}
      </div>
    </div>
  );
}
