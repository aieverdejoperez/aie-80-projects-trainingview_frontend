'use client';

import {
  type BackofficeCatalogSyncStatus,
  type PermissionCatalogTextRecord,
  type PermissionCatalogTranslation,
  type RoleCatalogTextRecord,
  type RoleCatalogTranslation,
  fetchCatalogSyncStatus,
  fetchPermissionCatalog,
  fetchRoleCatalog,
  syncCatalog,
  updatePermissionDescription,
  updateRoleDescription,
  upsertPermissionTranslation,
  upsertRoleTranslation,
} from '@/features/admin/api/contracts/identity-catalog.contract';
import {
  type SupportedLocale,
  fetchSupportedLocales,
} from '@/features/admin/api/contracts/sports-catalog.contract';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { logError } from '@/lib/log-error';
import * as Dialog from '@radix-ui/react-dialog';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';

type TabKey = 'roles' | 'permissions';
type EditorKind = 'role' | 'permission';
type EditorMode = 'description' | 'translation';

const BACKOFFICE_ROLE_CODES = new Set([
  'super_admin',
  'platform_admin',
  'compliance_officer',
  'dpo',
  'media_ops',
  'partner_ops',
  'sales_internal',
]);

interface EditorState {
  kind: EditorKind;
  mode: EditorMode;
  id: number;
  code: string;
  label: string;
  currentValue: string;
  locale?: string;
  translationValues: Record<string, string>;
  sourceLocale: string;
}

export default function AdminIdentityAccessPage() {
  useRequirePermission('admins.create');

  const [tab, setTab] = useState<TabKey>('roles');
  const [roles, setRoles] = useState<RoleCatalogTextRecord[]>([]);
  const [permissions, setPermissions] = useState<PermissionCatalogTextRecord[]>([]);
  const [syncStatus, setSyncStatus] = useState<BackofficeCatalogSyncStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [editor, setEditor] = useState<EditorState | null>(null);
  const [supportedLocales, setSupportedLocales] = useState<SupportedLocale[]>([]);
  const [draftLocale, setDraftLocale] = useState('');
  const [draftValue, setDraftValue] = useState('');
  const [query, setQuery] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [rolesResponse, permissionsResponse, syncResponse, localesResponse] = await Promise.all(
        [
          fetchRoleCatalog(),
          fetchPermissionCatalog(),
          fetchCatalogSyncStatus(),
          fetchSupportedLocales(),
        ],
      );
      setRoles(rolesResponse);
      setPermissions(permissionsResponse);
      setSyncStatus(syncResponse);
      setSupportedLocales(localesResponse);
    } catch (err) {
      logError('admin-identity-access-load', err);
      setError('No se pudo cargar el catálogo de roles y permisos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const filteredRoles = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = !q
      ? roles
      : roles.filter((role) => {
          const translationMatch = role.translations.some(
            (translation) =>
              translation.locale.toLowerCase().includes(q) ||
              translation.displayName.toLowerCase().includes(q),
          );
          return (
            role.code.toLowerCase().includes(q) ||
            role.displayName.toLowerCase().includes(q) ||
            role.translations.some((translation) => translation.locale.toLowerCase().includes(q)) ||
            translationMatch
          );
        });

    return [...list].sort((a, b) =>
      compareCatalogEntries(getRoleScopeLabel(a.code), a.code, getRoleScopeLabel(b.code), b.code),
    );
  }, [query, roles]);

  const filteredPermissions = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = !q
      ? permissions
      : permissions.filter((permission) => {
          const translationMatch = permission.translations.some(
            (translation) =>
              translation.locale.toLowerCase().includes(q) ||
              translation.description.toLowerCase().includes(q),
          );
          return (
            permission.code.toLowerCase().includes(q) ||
            permission.module.toLowerCase().includes(q) ||
            permission.description.toLowerCase().includes(q) ||
            translationMatch
          );
        });

    return [...list].sort((a, b) => compareCatalogEntries(a.module, a.code, b.module, b.code));
  }, [permissions, query]);

  const activeList = tab === 'roles' ? filteredRoles : filteredPermissions;

  function openDescriptionEditor(item: RoleCatalogTextRecord | PermissionCatalogTextRecord) {
    setEditor({
      kind: 'displayName' in item ? 'role' : 'permission',
      mode: 'description',
      id: item.id,
      code: item.code,
      label: item.code,
      currentValue: 'displayName' in item ? item.displayName : item.description,
      translationValues: {},
      sourceLocale: '',
    });
    setDraftLocale('');
    setDraftValue('displayName' in item ? item.displayName : item.description);
  }

  function openTranslationEditor(
    item: RoleCatalogTextRecord | PermissionCatalogTextRecord,
    locale?: string,
    value?: string,
  ) {
    const translationValues = Object.fromEntries(
      item.translations.map((translation) => [
        translation.locale.trim().toLowerCase(),
        'displayName' in translation ? translation.displayName : translation.description,
      ]),
    );
    const sourceLocale =
      supportedLocales
        .find((supportedLocale) => supportedLocale.isSource)
        ?.code.trim()
        .toLowerCase() ?? '';
    const normalizedLocale = locale?.trim().toLowerCase() ?? sourceLocale;
    const resolvedValue =
      value ??
      (normalizedLocale ? translationValues[normalizedLocale] : undefined) ??
      (sourceLocale ? translationValues[sourceLocale] : undefined) ??
      '';

    setEditor({
      kind: 'displayName' in item ? 'role' : 'permission',
      mode: 'translation',
      id: item.id,
      code: item.code,
      label: item.code,
      currentValue: resolvedValue,
      locale: normalizedLocale || undefined,
      translationValues,
      sourceLocale,
    });
    setDraftLocale(normalizedLocale || '');
    setDraftValue(resolvedValue);
  }

  async function handleSaveEditor() {
    if (!editor) return;
    setSaving(true);
    setError(null);
    try {
      if (editor.kind === 'role' && editor.mode === 'description') {
        await updateRoleDescription(editor.id, { displayName: draftValue });
      } else if (editor.kind === 'role') {
        await upsertRoleTranslation(editor.id, draftLocale, { displayName: draftValue });
      } else if (editor.mode === 'description') {
        await updatePermissionDescription(editor.id, { description: draftValue });
      } else {
        await upsertPermissionTranslation(editor.id, draftLocale, { description: draftValue });
      }
      setEditor(null);
      setStatusMessage('Cambios guardados correctamente.');
      await loadAll();
    } catch (err) {
      logError('admin-identity-access-save', err);
      setError('No se pudieron guardar los cambios.');
    } finally {
      setSaving(false);
    }
  }

  async function handleSync() {
    setSaving(true);
    setError(null);
    try {
      const result = await syncCatalog();
      setStatusMessage(
        `Sync ejecutado: ${result.upsertedRoleCount} roles y ${result.upsertedPermissionCount} permisos revisados.`,
      );
      await loadAll();
    } catch (err) {
      logError('admin-identity-access-sync', err);
      setError('No se pudo ejecutar la sincronización del catálogo.');
    } finally {
      setSaving(false);
    }
  }

  const hasDrift = syncStatus?.hasDrift ?? false;

  useEffect(() => {
    if (editor?.mode !== 'translation') return;
    if (!draftLocale.trim()) return;

    const normalizedLocale = draftLocale.trim().toLowerCase();
    const nextValue =
      editor.translationValues[normalizedLocale] ??
      (normalizedLocale === editor.sourceLocale ? editor.currentValue : '');

    if (nextValue !== draftValue) {
      setDraftValue(nextValue);
    }
  }, [draftLocale, editor]);

  return (
    <div className="flex flex-col gap-4">
      <section className="rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
              <Icon name="shield" size={11} strokeWidth={2.5} />
              TV-837 - Identity access catalog
            </div>
            <h1 className="mt-3 font-[family-name:var(--font-display)] text-[22px] font-semibold leading-tight tracking-[-0.02em] text-[color:var(--color-text-strong)]">
              Catálogo de roles y permisos
            </h1>
            <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-[color:var(--color-text-muted)]">
              Edita descripciones y traducciones de roles y permisos, y sincroniza la definición
              estática cuando el código incorpore nuevos elementos o cambios estructurales.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleSync()}
            disabled={saving || loading}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-[12px] font-semibold transition-colors',
              hasDrift
                ? 'border-[color:var(--color-primary)] bg-[color:color-mix(in_srgb,var(--color-primary)_12%,white)] text-[color:var(--color-primary-deep)] hover:bg-[color:color-mix(in_srgb,var(--color-primary)_18%,white)]'
                : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text)] hover:border-[color:var(--color-primary)]',
              (saving || loading) && 'cursor-not-allowed opacity-60',
            )}
          >
            <Icon name="cog" size={12} strokeWidth={2.5} />
            {saving ? 'Procesando...' : hasDrift ? 'Sync catálogo' : 'Revisar sync'}
          </button>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <MetricCard label="Roles" value={String(roles.length)} helper="Textos editables" />
          <MetricCard
            label="Permisos"
            value={String(permissions.length)}
            helper="Catálogo visible en backoffice"
          />
          <MetricCard
            label="Drift"
            value={hasDrift ? 'Detectado' : 'OK'}
            helper={hasDrift ? 'Hay desalineamiento estructural' : 'Sin diferencias estructurales'}
            tone={hasDrift ? 'warning' : 'success'}
          />
        </div>

        {syncStatus && hasDrift && (
          <div className="mt-4 rounded-xl border border-[color:var(--color-primary)]/25 bg-[color:color-mix(in_srgb,var(--color-primary)_10%,white)] p-3 text-[12px] text-[color:var(--color-text)]">
            <div className="flex items-center gap-2 font-semibold text-[color:var(--color-primary-deep)]">
              <Icon name="privacy" size={12} strokeWidth={2.5} />
              Drift detectado en el catálogo estático
            </div>
            <div className="mt-2 grid gap-2 md:grid-cols-2">
              <DriftList label="Roles faltantes" items={syncStatus.missingRoleCodes} />
              <DriftList label="Permisos faltantes" items={syncStatus.missingPermissionCodes} />
              <DriftList label="Roles con drift" items={syncStatus.driftedRoleCodes} />
              <DriftList label="Permisos con drift" items={syncStatus.driftedPermissionCodes} />
            </div>
          </div>
        )}

        {syncStatus && !hasDrift && (
          <div className="mt-4 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3 text-[12px] text-[color:var(--color-text-muted)]">
            El catálogo persistido está alineado con la definición estática del código.
          </div>
        )}

        {statusMessage && (
          <div className="mt-4 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3 text-[12px] text-[color:var(--color-text)]">
            {statusMessage}
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-xl border border-[color:var(--color-primary)]/25 bg-[color:color-mix(in_srgb,var(--color-primary)_8%,white)] p-3 text-[12px] text-[color:var(--color-primary-deep)]">
            {error}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-[family-name:var(--font-display)] text-[18px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
              Gestión de catálogos
            </h2>
            <p className="mt-1 text-[12.5px] text-[color:var(--color-text-muted)]">
              Edita el texto visible sin tocar el code y añade traducciones por locale.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-1">
              <TabButton active={tab === 'roles'} onClick={() => setTab('roles')} label="Roles" />
              <TabButton
                active={tab === 'permissions'}
                onClick={() => setTab('permissions')}
                label="Permisos"
              />
            </div>
            <label className="flex items-center gap-2 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2">
              <Icon name="search" size={12} strokeWidth={2.5} />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar por code, texto o locale"
                className="min-w-[220px] bg-transparent text-[12px] outline-none placeholder:text-[color:var(--color-text-faint)]"
              />
            </label>
          </div>
        </div>

        {loading ? (
          <div className="rounded-xl border border-dashed border-[color:var(--color-border)] px-4 py-10 text-center text-[12px] text-[color:var(--color-text-muted)]">
            Cargando catálogo...
          </div>
        ) : tab === 'roles' ? (
          <CatalogTable
            kind="role"
            items={filteredRoles}
            onEditDescription={(item) => openDescriptionEditor(item)}
            onEditTranslation={(item, locale, value) => openTranslationEditor(item, locale, value)}
          />
        ) : (
          <CatalogTable
            kind="permission"
            items={filteredPermissions}
            onEditDescription={(item) => openDescriptionEditor(item)}
            onEditTranslation={(item, locale, value) => openTranslationEditor(item, locale, value)}
          />
        )}

        {!loading && activeList.length === 0 && (
          <div className="rounded-xl border border-dashed border-[color:var(--color-border)] px-4 py-10 text-center text-[12px] text-[color:var(--color-text-muted)]">
            Sin resultados.
          </div>
        )}
      </section>

      <TextEditorDialog
        open={editor !== null}
        onOpenChange={(open) => {
          if (!open) setEditor(null);
        }}
        editor={editor}
        supportedLocales={supportedLocales}
        draftLocale={draftLocale}
        draftValue={draftValue}
        onDraftLocaleChange={setDraftLocale}
        onDraftValueChange={setDraftValue}
        onSave={() => void handleSaveEditor()}
        saving={saving}
      />
    </div>
  );
}

function CatalogTable({
  kind,
  items,
  onEditDescription,
  onEditTranslation,
}: {
  kind: EditorKind;
  items: RoleCatalogTextRecord[] | PermissionCatalogTextRecord[];
  onEditDescription: (item: RoleCatalogTextRecord | PermissionCatalogTextRecord) => void;
  onEditTranslation: (
    item: RoleCatalogTextRecord | PermissionCatalogTextRecord,
    locale?: string,
    value?: string,
  ) => void;
}) {
  const getTranslationLabel = (
    translation: RoleCatalogTranslation | PermissionCatalogTranslation,
  ): string =>
    kind === 'role'
      ? (translation as RoleCatalogTranslation).displayName
      : (translation as PermissionCatalogTranslation).description;

  return (
    <div className="overflow-hidden rounded-xl border border-[color:var(--color-border-soft)]">
      <table className="w-full text-[12px]">
        <thead className="bg-[color:var(--color-surface-muted)]">
          <tr>
            <Th>Ámbito</Th>
            <Th>Code</Th>
            <Th>{kind === 'role' ? 'Nombre visible' : 'Descripción'}</Th>
            <Th>Traducciones</Th>
            <Th align="right">Acciones</Th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="border-t border-[color:var(--color-border-soft)]">
              <Td>
                {kind === 'role' ? (
                  <span
                    className={cn(
                      'inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]',
                      BACKOFFICE_ROLE_CODES.has(item.code)
                        ? 'bg-[color:color-mix(in_srgb,var(--color-primary)_12%,transparent)] text-[color:var(--color-primary-deep)]'
                        : 'bg-[color:color-mix(in_srgb,var(--color-accent)_12%,transparent)] text-[color:var(--color-accent)]',
                    )}
                  >
                    {getRoleScopeLabel(item.code)}
                  </span>
                ) : (
                  <span className="inline-flex rounded-full bg-[color:color-mix(in_srgb,var(--color-accent)_12%,transparent)] px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-accent)]">
                    {(item as PermissionCatalogTextRecord).module}
                  </span>
                )}
              </Td>
              <Td className="font-mono text-[11px] text-[color:var(--color-text-muted)]">
                {item.code}
              </Td>
              <Td>
                <div className="flex flex-col gap-1">
                  <span className="font-semibold text-[color:var(--color-text-strong)]">
                    {'displayName' in item ? item.displayName : item.description}
                  </span>
                  {'isDefault' in item && item.isDefault && (
                    <span className="inline-flex w-fit rounded-full bg-[color:color-mix(in_srgb,var(--color-accent)_12%,transparent)] px-2 py-0.5 text-[10px] font-semibold text-[color:var(--color-accent)]">
                      Default
                    </span>
                  )}
                </div>
              </Td>
              <Td>
                <div className="flex flex-wrap gap-1.5">
                  {item.translations.length > 0 ? (
                    item.translations.map((translation) => (
                      <button
                        key={translation.locale}
                        type="button"
                        onClick={() =>
                          onEditTranslation(
                            item,
                            translation.locale,
                            getTranslationLabel(translation),
                          )
                        }
                        className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-2 py-1 text-[10.5px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)]"
                      >
                        <span className="font-mono uppercase">{translation.locale}</span>
                        <span className="ml-1 text-[color:var(--color-text-muted)]">
                          {getTranslationLabel(translation)}
                        </span>
                      </button>
                    ))
                  ) : (
                    <span className="text-[11px] text-[color:var(--color-text-faint)]">
                      Sin traducciones
                    </span>
                  )}
                </div>
              </Td>
              <Td align="right">
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => onEditDescription(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[color:var(--color-border)] px-2.5 py-1.5 text-[11px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)]"
                  >
                    <Icon name="cog" size={11} strokeWidth={2.5} />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditTranslation(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-2.5 py-1.5 text-[11px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)]"
                  >
                    <Icon name="globe" size={11} strokeWidth={2.5} />
                    Traducir
                  </button>
                </div>
              </Td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function compareCatalogEntries(
  scopeA: string,
  codeA: string,
  scopeB: string,
  codeB: string,
): number {
  const scopeComparison = scopeA.localeCompare(scopeB, 'es', { sensitivity: 'base' });
  if (scopeComparison !== 0) {
    return scopeComparison;
  }

  return codeA.localeCompare(codeB, 'es', { sensitivity: 'base' });
}

function getRoleScopeLabel(code: string): string {
  return BACKOFFICE_ROLE_CODES.has(code) ? 'Backoffice' : 'WEB';
}

function TextEditorDialog({
  open,
  onOpenChange,
  editor,
  supportedLocales,
  draftLocale,
  draftValue,
  onDraftLocaleChange,
  onDraftValueChange,
  onSave,
  saving,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editor: EditorState | null;
  supportedLocales: SupportedLocale[];
  draftLocale: string;
  draftValue: string;
  onDraftLocaleChange: (value: string) => void;
  onDraftValueChange: (value: string) => void;
  onSave: () => void;
  saving: boolean;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/40 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[min(92vw,760px)] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)]">
          <div className="flex items-start justify-between gap-4 border-b border-[color:var(--color-border-soft)] px-5 py-4">
            <div>
              <Dialog.Title className="font-[family-name:var(--font-display)] text-[18px] font-semibold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                {editor?.mode === 'description' ? 'Editar texto visible' : 'Editar traducción'}
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-[12.5px] text-[color:var(--color-text-muted)]">
                {editor?.kind === 'role'
                  ? 'El valor se guarda en el catálogo de roles.'
                  : 'El valor se guarda en el catálogo de permisos.'}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                className="rounded-full border border-[color:var(--color-border)] p-2 text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)]"
              >
                <Icon name="x" size={14} strokeWidth={2.25} />
              </button>
            </Dialog.Close>
          </div>

          <div className="grid gap-4 px-5 py-4">
            <div className="grid gap-1.5 text-[12px]">
              <span className="font-semibold text-[color:var(--color-text-strong)]">Code</span>
              <div className="rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-2 font-mono text-[11px] text-[color:var(--color-text-muted)]">
                {editor?.code}
              </div>
            </div>

            {editor?.mode === 'translation' && (
              <label className="grid gap-1.5 text-[12px]">
                <span className="font-semibold text-[color:var(--color-text-strong)]">Locale</span>
                <select
                  value={draftLocale}
                  onChange={(event) => onDraftLocaleChange(event.target.value)}
                  className="h-10 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12px] outline-none ring-0 transition-colors focus:border-[color:var(--color-primary)]"
                >
                  <option value="" disabled>
                    Selecciona un locale
                  </option>
                  {supportedLocales.map((locale) => (
                    <option key={locale.code} value={locale.code}>
                      {locale.code.toUpperCase()} - {locale.label}
                      {locale.isSource ? ' - fuente' : ''}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="grid gap-1.5 text-[12px]">
              <span className="font-semibold text-[color:var(--color-text-strong)]">
                {editor?.kind === 'role' ? 'Nombre visible' : 'Descripción'}
              </span>
              <textarea
                value={draftValue}
                onChange={(event) => onDraftValueChange(event.target.value)}
                rows={5}
                className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[12px] outline-none ring-0 transition-colors placeholder:text-[color:var(--color-text-faint)] focus:border-[color:var(--color-primary)]"
                placeholder={
                  editor?.kind === 'role' ? 'Nombre visible del rol' : 'Descripción del permiso'
                }
              />
            </label>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[color:var(--color-border-soft)] px-5 py-4">
            <span className="text-[11.5px] text-[color:var(--color-text-muted)]">
              {editor?.mode === 'translation'
                ? 'El locale se normaliza en backend.'
                : 'El code no se edita desde esta pantalla.'}
            </span>
            <div className="flex items-center gap-2">
              <Dialog.Close asChild>
                <button
                  type="button"
                  className="rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[12px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)]"
                >
                  Cancelar
                </button>
              </Dialog.Close>
              <button
                type="button"
                onClick={() => void onSave()}
                disabled={
                  saving ||
                  !draftValue.trim() ||
                  (editor?.mode === 'translation' && !draftLocale.trim())
                }
                className={cn(
                  'rounded-lg bg-[color:var(--color-primary)] px-3 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-[color:var(--color-primary-deep)]',
                  (saving ||
                    !draftValue.trim() ||
                    (editor?.mode === 'translation' && !draftLocale.trim())) &&
                    'cursor-not-allowed opacity-60',
                )}
              >
                {saving ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function TabButton({
  active,
  label,
  onClick,
}: {
  active: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-lg px-3 py-1.5 text-[11.5px] font-semibold transition-colors',
        active
          ? 'bg-[color:var(--color-primary)] text-white'
          : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]',
      )}
    >
      {label}
    </button>
  );
}

function MetricCard({
  label,
  value,
  helper,
  tone = 'default',
}: {
  label: string;
  value: string;
  helper: string;
  tone?: 'default' | 'warning' | 'success';
}) {
  const toneClass =
    tone === 'warning'
      ? 'border-[color:var(--color-primary)]/25 bg-[color:color-mix(in_srgb,var(--color-primary)_8%,white)]'
      : tone === 'success'
        ? 'border-[color:var(--color-accent)]/25 bg-[color:color-mix(in_srgb,var(--color-accent)_8%,white)]'
        : 'border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]';

  return (
    <div className={cn('rounded-xl border p-3', toneClass)}>
      <div className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        {label}
      </div>
      <div className="mt-1 text-[19px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
        {value}
      </div>
      <div className="mt-1 text-[11.5px] text-[color:var(--color-text-muted)]">{helper}</div>
    </div>
  );
}

function DriftList({ label, items }: { label: string; items: string[] }) {
  return (
    <div className="rounded-xl border border-[color:var(--color-border-soft)] bg-white/70 p-3">
      <div className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        {label}
      </div>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {items.length > 0 ? (
          items.map((item) => (
            <span
              key={item}
              className="rounded-full bg-[color:color-mix(in_srgb,var(--color-primary)_10%,transparent)] px-2 py-0.5 font-mono text-[10.5px] text-[color:var(--color-primary-deep)]"
            >
              {item}
            </span>
          ))
        ) : (
          <span className="text-[11.5px] text-[color:var(--color-text-muted)]">Sin elementos</span>
        )}
      </div>
    </div>
  );
}

function Th({ children, align = 'left' }: { children: ReactNode; align?: 'left' | 'right' }) {
  return (
    <th
      className={cn(
        'px-3 py-2 text-left font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]',
        align === 'right' && 'text-right',
      )}
    >
      {children}
    </th>
  );
}

function Td({
  children,
  className,
  align = 'left',
}: {
  children: ReactNode;
  className?: string;
  align?: 'left' | 'right';
}) {
  return (
    <td className={cn('px-3 py-2 align-top', align === 'right' && 'text-right', className)}>
      {children}
    </td>
  );
}
