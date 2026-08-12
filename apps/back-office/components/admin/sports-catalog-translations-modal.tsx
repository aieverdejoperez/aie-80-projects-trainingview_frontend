'use client';

import type {
  CatalogEntity,
  CatalogRow,
} from '@/app/[locale]/admin/(panel)/sports-catalog/_components/catalog-context';
import {
  type CatalogTranslationItem,
  fetchDisciplineTranslations,
  fetchExerciseTranslations,
  fetchFactorCategoryTranslations,
  fetchFactorTranslations,
  fetchMetricTranslations,
  fetchSportTranslations,
  upsertDisciplineTranslation,
  upsertExerciseTranslation,
  upsertFactorCategoryTranslation,
  upsertFactorTranslation,
  upsertMetricTranslation,
  upsertSportTranslation,
} from '@/features/admin/api/contracts/sports-catalog-translations.contract';
import {
  type SupportedLocale,
  fetchSupportedLocales,
} from '@/features/admin/api/contracts/sports-catalog.contract';
import { logError } from '@/lib/log-error';
import * as Dialog from '@radix-ui/react-dialog';
import { Icon } from '@shared/ui';
import { useCallback, useEffect, useMemo, useState } from 'react';

interface SportsCatalogTranslationsModalProps {
  entity: CatalogEntity;
  row: CatalogRow;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export function SportsCatalogTranslationsModal({
  entity,
  row,
  open,
  onOpenChange,
  onSaved,
}: SportsCatalogTranslationsModalProps) {
  const [supportedLocales, setSupportedLocales] = useState<SupportedLocale[]>([]);
  const [translations, setTranslations] = useState<CatalogTranslationItem[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [savingLocale, setSavingLocale] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [localeItems, translationView] = await Promise.all([
        fetchSupportedLocales(),
        fetchTranslationsByEntity(entity, row.id),
      ]);
      const cleanLocales = deduplicateLocales(localeItems);
      const cleanTranslations = normalizeTranslationItems(translationView?.items ?? []);
      setSupportedLocales(cleanLocales);
      setTranslations(cleanTranslations);
      setDrafts(buildDrafts(cleanLocales, cleanTranslations));
    } catch (err) {
      logError('sports-catalog-translations-modal', err);
      setError('No se pudieron cargar las traducciones.');
    } finally {
      setLoading(false);
    }
  }, [entity, row.id]);

  useEffect(() => {
    if (!open) return;
    void reload();
  }, [open, reload]);

  const sourceLocale =
    translations.find((item) => item.isSource)?.locale ||
    supportedLocales.find((locale) => locale.isSource)?.code ||
    supportedLocales[0]?.code ||
    '';

  const title = `Traducciones de ${entityLabel(entity)}`;

  const localeRows = useMemo(() => {
    const translationByLocale = new Map(translations.map((item) => [item.locale, item]));
    return supportedLocales.map((locale) => {
      const existing = translationByLocale.get(locale.code);
      return {
        code: locale.code,
        label: locale.label,
        isSource: existing?.isSource ?? locale.isSource,
        value: drafts[locale.code] ?? existing?.name ?? '',
        updatedAt: existing?.updatedAt ?? null,
      };
    });
  }, [drafts, supportedLocales, translations]);

  function patchDraft(locale: string, value: string) {
    setDrafts((current) => ({ ...current, [locale]: value }));
  }

  async function saveLocale(locale: string) {
    const value = drafts[locale]?.trim();
    if (!value) return;

    setSavingLocale(locale);
    setError(null);
    try {
      await upsertTranslationForEntity(entity, row.id, {
        locale,
        name: value,
        sourceLocale: sourceLocale || undefined,
      });
      onSaved();
      const translationView = await fetchTranslationsByEntity(entity, row.id);
      const items = translationView?.items ?? [];
      setTranslations(items);
      setDrafts(buildDrafts(supportedLocales, items));
    } catch (err) {
      logError('sports-catalog-translations-modal-save', err);
      setError(err instanceof Error ? err.message : 'No se pudo guardar la traducción.');
    } finally {
      setSavingLocale(null);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/40 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 flex max-h-[90vh] w-full max-w-[760px] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)]">
          <header className="flex items-start justify-between gap-3 border-b border-[color:var(--color-border-soft)] px-5 py-3.5">
            <div>
              <Dialog.Title className="font-[family-name:var(--font-display)] text-[17px] font-semibold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                {title}
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-[12.5px] text-[color:var(--color-text-muted)]">
                {row.name}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Cerrar"
                className="flex h-8 w-8 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-primary)]"
              >
                <Icon name="x" size={14} strokeWidth={2.25} />
              </button>
            </Dialog.Close>
          </header>

          <div className="flex flex-col gap-4 overflow-y-auto px-5 py-4">
            {loading ? (
              <div className="rounded-md border border-dashed border-[color:var(--color-border)] px-4 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                Cargando traducciones...
              </div>
            ) : (
              <>
                <div className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-4 py-3 text-[12.5px] text-[color:var(--color-text-muted)]">
                  El locale fuente es <strong>{sourceLocale.toUpperCase()}</strong>. Guardar ese
                  locale actualiza también el nombre base del catálogo.
                </div>

                {error && (
                  <div className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-4 py-3 text-[12.5px] text-[color:var(--color-danger)]">
                    {error}
                  </div>
                )}

                <div className="overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]">
                  <table className="w-full min-w-[640px] text-[12px]">
                    <thead className="bg-[color:var(--color-surface-muted)]">
                      <tr>
                        <th className="px-3 py-2 text-left font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                          Locale
                        </th>
                        <th className="px-3 py-2 text-left font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                          Estado
                        </th>
                        <th className="px-3 py-2 text-left font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                          Nombre traducido
                        </th>
                        <th className="px-3 py-2 text-right font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                          Acción
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {localeRows.map((localeRow) => (
                        <tr
                          key={localeRow.code}
                          className="border-t border-[color:var(--color-border-soft)]"
                        >
                          <td className="px-3 py-2 align-top font-semibold text-[color:var(--color-text-strong)]">
                            <div className="flex flex-col gap-1">
                              <span>{localeRow.code.toUpperCase()}</span>
                              <span className="text-[11px] font-normal text-[color:var(--color-text-muted)]">
                                {localeRow.label}
                              </span>
                            </div>
                          </td>
                          <td className="px-3 py-2 align-top">
                            {localeRow.isSource ? (
                              <span className="rounded-full bg-[color:var(--color-primary)] px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-on-primary)]">
                                Fuente
                              </span>
                            ) : (
                              <span className="rounded-full bg-[color:var(--color-surface-muted)] px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
                                Traducción
                              </span>
                            )}
                            <div className="mt-1 text-[11px] text-[color:var(--color-text-faint)]">
                              {localeRow.updatedAt
                                ? `Actualizado ${new Date(localeRow.updatedAt).toLocaleDateString('es-ES')}`
                                : 'Sin guardar'}
                            </div>
                          </td>
                          <td className="px-3 py-2 align-top">
                            <input
                              type="text"
                              value={localeRow.value}
                              onChange={(event) => patchDraft(localeRow.code, event.target.value)}
                              className="h-9 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[13px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)]"
                              placeholder="Escribe la traducción..."
                            />
                          </td>
                          <td className="px-3 py-2 text-right align-top">
                            <button
                              type="button"
                              onClick={() => void saveLocale(localeRow.code)}
                              disabled={
                                savingLocale === localeRow.code ||
                                localeRow.value.trim().length === 0
                              }
                              className="inline-flex h-9 items-center rounded-md bg-[color:var(--color-primary)] px-3 text-[12px] font-semibold tracking-tight transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:cursor-not-allowed disabled:opacity-60"
                              style={{ color: 'var(--color-on-primary)' }}
                            >
                              {savingLocale === localeRow.code ? 'Guardando...' : 'Guardar'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function buildDrafts(
  supportedLocales: SupportedLocale[],
  items: CatalogTranslationItem[],
): Record<string, string> {
  const byLocale = new Map(items.map((item) => [item.locale, item.name]));
  return supportedLocales.reduce<Record<string, string>>((acc, locale) => {
    acc[locale.code] = byLocale.get(locale.code) ?? '';
    return acc;
  }, {});
}

async function fetchTranslationsByEntity(entity: CatalogEntity, id: string) {
  switch (entity) {
    case 'sport':
      return fetchSportTranslations(id);
    case 'discipline':
      return fetchDisciplineTranslations(id);
    case 'exercise':
      return fetchExerciseTranslations(id);
    case 'metric':
      return fetchMetricTranslations(id);
    case 'factor':
      return fetchFactorTranslations(id);
    case 'category':
      return fetchFactorCategoryTranslations(id);
    case 'exerciseVariant':
    case 'intensityProfile':
      throw new Error('Traducciones no soportadas para esta entidad en este modal.');
  }
}

async function upsertTranslationForEntity(
  entity: CatalogEntity,
  id: string,
  input: { locale: string; name: string; sourceLocale?: string },
) {
  switch (entity) {
    case 'sport':
      return upsertSportTranslation(id, input);
    case 'discipline':
      return upsertDisciplineTranslation(id, input);
    case 'exercise':
      return upsertExerciseTranslation(id, input);
    case 'metric':
      return upsertMetricTranslation(id, input);
    case 'factor':
      return upsertFactorTranslation(id, input);
    case 'category':
      return upsertFactorCategoryTranslation(id, input);
    case 'exerciseVariant':
    case 'intensityProfile':
      throw new Error('Traducciones no soportadas para esta entidad en este modal.');
  }
}

function entityLabel(entity: CatalogEntity): string {
  switch (entity) {
    case 'sport':
      return 'deporte';
    case 'discipline':
      return 'disciplina';
    case 'exercise':
      return 'ejercicio';
    case 'metric':
      return 'métrica';
    case 'factor':
      return 'factor';
    case 'category':
      return 'categoría';
    case 'exerciseVariant':
      return 'variante de ejercicio';
    case 'intensityProfile':
      return 'perfil de intensidad';
  }
}

function deduplicateLocales(rawItems: SupportedLocale[]): SupportedLocale[] {
  const map = new Map<string, SupportedLocale>();
  for (const item of rawItems) {
    const baseCode = item.code.trim().toLowerCase().split('-')[0] || item.code;
    if (!map.has(baseCode)) {
      map.set(baseCode, {
        ...item,
        code: baseCode,
      });
    }
  }
  return Array.from(map.values());
}

function normalizeTranslationItems(rawItems: CatalogTranslationItem[]): CatalogTranslationItem[] {
  const map = new Map<string, CatalogTranslationItem>();
  for (const item of rawItems) {
    const baseCode = item.locale.trim().toLowerCase().split('-')[0] || item.locale;
    if (!map.has(baseCode)) {
      map.set(baseCode, {
        ...item,
        locale: baseCode,
      });
    }
  }
  return Array.from(map.values());
}
