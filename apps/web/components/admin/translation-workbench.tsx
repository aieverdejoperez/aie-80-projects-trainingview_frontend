'use client';

import { Alert } from '@/shared/ui/primitives/alert';
import { Button } from '@/shared/ui/primitives/button';
import {
  Card,
  CardBody,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/shared/ui/primitives/card';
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
    return (
      <Card data-component-id={`${componentPrefix}-Loading`} padding="lg" elevation="sm">
        <div className="flex h-32 items-center justify-center font-mono text-2xs uppercase tracking-widest text-[var(--color-text-faint)]">
          Cargando traducciones…
        </div>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Card data-component-id={`${componentPrefix}-Summary`} padding="lg" elevation="sm">
        <CardHeader>
          <CardTitle>{resourceLabel}</CardTitle>
          <CardDescription>
            Gestiona traducciones por modelo sin mezclar la experiencia con el CRUD base.
          </CardDescription>
        </CardHeader>

        <CardBody>
          <div className="grid gap-3 md:grid-cols-4">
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
            <div className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3 text-sm text-[var(--color-text-muted)]">
              <span className="font-mono text-2xs uppercase tracking-widest text-[var(--color-text-faint)]">
                Contexto
              </span>
              <p className="mt-1">{modelContext}</p>
            </div>
          )}
        </CardBody>
      </Card>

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

      <Card data-component-id={`${componentPrefix}-Toolbar`} padding="md" elevation="sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="flex min-w-[220px] flex-1 flex-col gap-1.5">
            <label
              htmlFor={`${componentPrefix}-locale-mode`}
              className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-text-faint)]"
            >
              Filtro de locale
            </label>
            <select
              id={`${componentPrefix}-locale-mode`}
              value={localeMode}
              onChange={(event) => onLocaleModeChange(event.target.value as string | 'all')}
              className="h-10 rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm text-[var(--color-text)] outline-none focus-visible:border-[var(--color-primary)]"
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
              className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-text-faint)]"
            >
              Buscar clave o valor
            </label>
            <Input
              id={`${componentPrefix}-search`}
              type="search"
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="auth.login, planning.session.create…"
              size="md"
            />
          </div>

          <div className="flex items-center gap-2 self-start rounded-md border border-[var(--color-border)] bg-[var(--color-surface-muted)] px-3 py-2">
            <span className="font-mono text-2xs uppercase tracking-widest text-[var(--color-text-faint)]">
              {filteredEntries.length} visibles
            </span>
            <span className="text-[var(--color-text-faint)]">·</span>
            <span className="font-mono text-2xs uppercase tracking-widest text-[var(--color-text-faint)]">
              {supportedLocales.length} locales
            </span>
          </div>
        </div>
      </Card>

      {localeMode === 'all' && !allLocalesConfirmed ? (
        <Card data-component-id={`${componentPrefix}-Locked`} padding="lg" elevation="sm">
          <div className="rounded-md border border-dashed border-[var(--color-border)] bg-[var(--color-surface-muted)] p-4 text-sm text-[var(--color-text-muted)]">
            La vista completa queda bloqueada hasta que confirmes la carga de todos los locales. El
            objetivo es evitar exposiciones accidentales de un catálogo completo de traducciones.
          </div>
        </Card>
      ) : (
        <Card data-component-id={`${componentPrefix}-Table`} padding="none" elevation="sm">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-xs">
              <thead className="border-b border-[var(--color-border)] bg-[var(--color-surface-muted)]">
                <tr>
                  <th className="px-3 py-2 font-mono text-3xs font-semibold uppercase tracking-widest text-[var(--color-text-faint)]">
                    Clave
                  </th>
                  {activeLocales.map((locale) => (
                    <th
                      key={locale}
                      className="px-3 py-2 font-mono text-3xs font-semibold uppercase tracking-widest text-[var(--color-text-faint)]"
                    >
                      {locale.toUpperCase()}
                    </th>
                  ))}
                  {localeMode === 'all' && (
                    <th className="px-3 py-2 font-mono text-3xs font-semibold uppercase tracking-widest text-[var(--color-text-faint)]">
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
                          className="border-b border-[var(--color-border)] bg-[var(--color-surface-muted)]"
                        >
                          <th
                            scope="colgroup"
                            colSpan={totalColumns}
                            className="px-3 py-2 text-left font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-text-strong)]"
                          >
                            {moduleName}
                            <span className="ml-2 font-normal text-[var(--color-text-faint)]">
                              · {moduleKeyCount} claves
                            </span>
                          </th>
                        </tr>
                      )}
                      <tr
                        key={entry.key}
                        className="border-b border-[var(--color-border)] last:border-b-0 hover:bg-[var(--color-surface-muted)]"
                      >
                        <td className="px-3 py-2 align-top">
                          <div className="flex flex-col gap-1">
                            <code className="font-mono text-2xs font-semibold text-[var(--color-text-strong)]">
                              {entry.key}
                            </code>
                            <span className="font-mono text-3xs uppercase tracking-widest text-[var(--color-text-faint)]">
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
                                  'justify-start px-2 py-2 text-left font-normal',
                                  isMissing &&
                                    'border border-dashed border-[var(--color-primary-deep)] bg-[color-mix(in_oklch,var(--color-primary-deep)_8%,transparent)] text-[var(--color-primary-deep)]',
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
                                    <span className="w-8 font-mono text-2xs uppercase tracking-widest text-[var(--color-text-faint)]">
                                      {locale}
                                    </span>
                                    <div className="h-1.5 flex-1 overflow-hidden rounded bg-[var(--color-surface-muted)]">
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
                      className="px-3 py-8 text-center font-mono text-2xs uppercase tracking-widest text-[var(--color-text-faint)]"
                    >
                      Sin resultados
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {editing && editingEntry && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[color-mix(in_oklch,var(--color-text) 50%,transparent)] p-4"
          role="dialog"
          aria-modal="true"
          data-component-id={`${componentPrefix}-EditModal`}
        >
          <Card className="w-full max-w-2xl" padding="lg" elevation="lg">
            <CardHeader>
              <CardTitle>Editar traducción</CardTitle>
              <CardDescription>
                {editing.key} · {editing.locale.toUpperCase()}
              </CardDescription>
            </CardHeader>

            <CardBody>
              <div className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3">
                <span className="font-mono text-3xs uppercase tracking-widest text-[var(--color-text-faint)]">
                  Referencia {defaultLocale.toUpperCase()}
                </span>
                <p className="mt-1 text-sm text-[var(--color-text)]">
                  {editingEntry.values[defaultLocale] ?? '—'}
                </p>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor={`${componentPrefix}-edit-text`}
                  className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-text-faint)]"
                >
                  Valor traducido
                </label>
                <textarea
                  id={`${componentPrefix}-edit-text`}
                  value={editing.value}
                  onChange={(event) => setEditing({ ...editing, value: event.target.value })}
                  className="min-h-[120px] resize-y rounded-md border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-2 text-sm text-[var(--color-text)] outline-none focus-visible:border-[var(--color-primary)]"
                  placeholder="Escribe la traducción…"
                  autoFocus
                />
              </div>
            </CardBody>

            <CardFooter>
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
            </CardFooter>
          </Card>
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
    <div className="rounded-md border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3">
      <div className="font-mono text-3xs font-semibold uppercase tracking-widest text-[var(--color-text-faint)]">
        {label}
      </div>
      <div
        className={cn(
          'mt-1 font-[family-name:var(--font-display)] text-lg font-semibold leading-none tracking-tight',
          tone === 'warn'
            ? 'text-[color:var(--color-text-strong)]'
            : 'text-[var(--color-text-strong)]',
        )}
      >
        {value}
      </div>
    </div>
  );
}
