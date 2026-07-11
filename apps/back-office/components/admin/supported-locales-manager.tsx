'use client';

import {
  type CreateSupportedLocaleRequest,
  type SupportedLocale,
  type UpdateSupportedLocaleRequest,
  createSupportedLocale,
  disableSupportedLocale,
  updateSupportedLocale,
} from '@/features/admin/api/contracts/sports-catalog.contract';
import { logError } from '@/lib/log-error';
import * as Dialog from '@radix-ui/react-dialog';
import { Icon } from '@shared/ui';
import { useMemo, useState } from 'react';

interface SupportedLocalesManagerProps {
  supportedLocales: SupportedLocale[];
  onChanged: () => Promise<void> | void;
  canManage?: boolean;
  loading?: boolean;
}

type LocaleDraft = {
  code: string;
  label: string;
  fallbackLocale: string;
  isActive: boolean;
  isSource: boolean;
  sortOrder: string;
};

const EMPTY_DRAFT: LocaleDraft = {
  code: '',
  label: '',
  fallbackLocale: '',
  isActive: true,
  isSource: false,
  sortOrder: '0',
};

export function SupportedLocalesManager({
  supportedLocales,
  onChanged,
  canManage = true,
  loading = false,
}: SupportedLocalesManagerProps) {
  const [open, setOpen] = useState(false);
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [draft, setDraft] = useState<LocaleDraft>(EMPTY_DRAFT);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [destructiveCode, setDestructiveCode] = useState<string | null>(null);
  const sourceLocale = useMemo(
    () => supportedLocales.find((locale) => locale.isSource) ?? null,
    [supportedLocales],
  );

  const sortedLocales = useMemo(
    () =>
      [...supportedLocales].sort(
        (a, b) => a.sortOrder - b.sortOrder || a.code.localeCompare(b.code),
      ),
    [supportedLocales],
  );

  function openCreate() {
    setEditingCode(null);
    setDraft({
      ...EMPTY_DRAFT,
      fallbackLocale: sourceLocale?.code ?? '',
      sortOrder: String(sortedLocales.length),
    });
    setError(null);
    setOpen(true);
  }

  function openEdit(locale: SupportedLocale) {
    setEditingCode(locale.code);
    setDraft({
      code: locale.code,
      label: locale.label,
      fallbackLocale: locale.fallbackLocale ?? '',
      isActive: locale.isActive,
      isSource: locale.isSource,
      sortOrder: String(locale.sortOrder),
    });
    setError(null);
    setOpen(true);
  }

  async function handleSave() {
    const normalizedCode = normalizeLocaleCode(draft.code);
    const normalizedFallback = normalizeLocaleCode(draft.fallbackLocale);
    const sortOrder = Number(draft.sortOrder);
    const label = draft.label.trim();

    if (editingCode === null && !normalizedCode) {
      setError('El código del locale es obligatorio.');
      return;
    }
    if (editingCode === null && !isSupportedLocaleCode(normalizedCode)) {
      setError('Usa un código BCP 47 válido, por ejemplo `es-ES` o `en-US`.');
      return;
    }
    if (!label) {
      setError('La etiqueta del locale es obligatoria.');
      return;
    }
    if (!Number.isInteger(sortOrder) || sortOrder < 0) {
      setError('El orden debe ser un entero no negativo.');
      return;
    }

    if (normalizedFallback && normalizedFallback.toLowerCase() === normalizedCode.toLowerCase()) {
      setError('El locale de fallback no puede ser el mismo que el locale principal.');
      return;
    }

    if (draft.isSource && !draft.isActive) {
      setError('Un locale fuente debe permanecer activo.');
      return;
    }

    const payloadFallback = draft.isSource ? null : normalizedFallback || null;

    setSaving(true);
    setError(null);
    try {
      if (editingCode === null) {
        const body: CreateSupportedLocaleRequest = {
          code: normalizedCode,
          label,
          fallbackLocale: payloadFallback,
          isActive: draft.isActive,
          isSource: draft.isSource,
          sortOrder,
        };
        await createSupportedLocale(body);
      } else {
        const body: UpdateSupportedLocaleRequest = {
          label,
          fallbackLocale: payloadFallback,
          isActive: draft.isActive,
          isSource: draft.isSource,
          sortOrder,
        };
        await updateSupportedLocale(editingCode, body);
      }
      await onChanged();
      setOpen(false);
    } catch (err) {
      logError('supported-locales-manager-save', err);
      setError(err instanceof Error ? err.message : 'No se pudo guardar el locale soportado.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDisable(locale: SupportedLocale) {
    setDestructiveCode(locale.code);
    setError(null);
    try {
      await disableSupportedLocale(locale.code);
      await onChanged();
    } catch (err) {
      logError('supported-locales-manager-disable', err);
      setError(err instanceof Error ? err.message : 'No se pudo desactivar el locale.');
    } finally {
      setDestructiveCode(null);
    }
  }

  return (
    <section className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-1">
          <h2 className="font-[family-name:var(--font-display)] text-[15px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
            Idiomas soportados
          </h2>
          <p className="max-w-3xl text-[12px] leading-relaxed text-[color:var(--color-text-muted)]">
            Gestiona el catálogo de locales usados por las traducciones del catálogo. El código se
            normaliza con BCP 47 y se recomienda usar formato regional como <code>es-ES</code>.
          </p>
        </div>

        {canManage && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex h-9 items-center rounded-md bg-[color:var(--color-primary)] px-3 text-[12px] font-semibold tracking-tight transition-colors hover:bg-[color:var(--color-primary-deep)]"
            style={{ color: 'var(--color-on-primary)' }}
          >
            Añadir idioma
          </button>
        )}
      </div>

      {error && (
        <div className="mt-3 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-4 py-3 text-[12.5px] text-[color:var(--color-danger)]">
          {error}
        </div>
      )}

      <div className="mt-4 overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]">
        {loading ? (
          <div className="px-4 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
            Cargando locales soportados...
          </div>
        ) : (
          <table className="w-full min-w-[760px] text-[12px]">
            <thead className="bg-[color:var(--color-surface-muted)]">
              <tr>
                <th className="px-3 py-2 text-left font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                  Código
                </th>
                <th className="px-3 py-2 text-left font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                  Etiqueta
                </th>
                <th className="px-3 py-2 text-left font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                  Fallback
                </th>
                <th className="px-3 py-2 text-left font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                  Estado
                </th>
                <th className="px-3 py-2 text-left font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                  Orden
                </th>
                <th className="px-3 py-2 text-right font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedLocales.map((locale) => (
                <tr key={locale.code} className="border-t border-[color:var(--color-border-soft)]">
                  <td className="px-3 py-2 align-top font-mono text-[11.5px] font-semibold text-[color:var(--color-text-strong)]">
                    {locale.code}
                  </td>
                  <td className="px-3 py-2 align-top">
                    <div className="font-semibold text-[color:var(--color-text-strong)]">
                      {locale.label}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[color:var(--color-text-faint)]">
                      {locale.isSource ? 'Idioma fuente' : 'Idioma traducido'}
                    </div>
                  </td>
                  <td className="px-3 py-2 align-top text-[color:var(--color-text-muted)]">
                    {locale.fallbackLocale ?? '—'}
                  </td>
                  <td className="px-3 py-2 align-top">
                    <StatusPill active={locale.isActive} source={locale.isSource} />
                  </td>
                  <td className="px-3 py-2 align-top font-mono text-[11.5px] text-[color:var(--color-text-muted)]">
                    {locale.sortOrder}
                  </td>
                  <td className="px-3 py-2 align-top">
                    <div className="flex justify-end gap-2">
                      {canManage && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEdit(locale)}
                            className="rounded-md border border-[color:var(--color-border)] px-2.5 py-1 font-semibold text-[11px] text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-text-strong)]"
                          >
                            Editar
                          </button>
                          {!locale.isSource && (
                            <button
                              type="button"
                              onClick={() => void handleDisable(locale)}
                              disabled={destructiveCode === locale.code}
                              className="rounded-md border border-[color:var(--color-primary-deep)] px-2.5 py-1 font-semibold text-[11px] text-[color:var(--color-primary-deep)] transition-colors hover:bg-[color:var(--color-surface-muted)] disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              {destructiveCode === locale.code ? 'Desactivando...' : 'Desactivar'}
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/40 backdrop-blur-[2px]" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 flex w-full max-w-[680px] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)]">
            <header className="flex items-start justify-between gap-3 border-b border-[color:var(--color-border-soft)] px-5 py-3.5">
              <div>
                <Dialog.Title className="font-[family-name:var(--font-display)] text-[17px] font-semibold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                  {editingCode === null ? 'Nuevo idioma' : `Editar ${editingCode}`}
                </Dialog.Title>
                <Dialog.Description className="mt-1 text-[12.5px] text-[color:var(--color-text-muted)]">
                  El backend valida el locale y lo canoniza antes de persistirlo.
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

            <div className="grid gap-4 px-5 py-4 lg:grid-cols-2">
              <Field
                label="Código"
                helper="BCP 47: es-ES, en-US"
                value={draft.code}
                onChange={(value) => setDraft((current) => ({ ...current, code: value }))}
                placeholder="es-ES"
                disabled={editingCode !== null}
              />
              <Field
                label="Etiqueta"
                helper="Nombre visible para administradores"
                value={draft.label}
                onChange={(value) => setDraft((current) => ({ ...current, label: value }))}
                placeholder="Español"
              />
              <Field
                label="Fallback"
                helper="Se usa si falta una traducción"
                value={draft.fallbackLocale}
                onChange={(value) => setDraft((current) => ({ ...current, fallbackLocale: value }))}
                placeholder={sourceLocale?.code ?? 'en'}
                asSelect
                options={[
                  { value: '', label: 'Sin fallback' },
                  ...sortedLocales
                    .filter((locale) => locale.code !== editingCode)
                    .map((locale) => ({
                      value: locale.code,
                      label: `${locale.code} · ${locale.label}`,
                    })),
                ]}
              />
              <Field
                label="Orden"
                helper="Menor valor = primero"
                value={draft.sortOrder}
                onChange={(value) => setDraft((current) => ({ ...current, sortOrder: value }))}
                placeholder="0"
                type="number"
              />
            </div>

            <div className="grid gap-3 border-t border-[color:var(--color-border-soft)] px-5 py-4 lg:grid-cols-2">
              <ToggleField
                label="Activo"
                checked={draft.isActive}
                onChange={(checked) => setDraft((current) => ({ ...current, isActive: checked }))}
                helper="Disponible para traducciones y selección."
              />
              <ToggleField
                label="Idioma fuente"
                checked={draft.isSource}
                onChange={(checked) => setDraft((current) => ({ ...current, isSource: checked }))}
                helper="Solo puede haber un idioma fuente activo."
              />
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[color:var(--color-border-soft)] px-5 py-3.5">
              <div className="text-[12px] text-[color:var(--color-text-muted)]">
                {editingCode === null
                  ? 'Se creará un nuevo locale soportado.'
                  : 'La edición conserva el código original.'}
              </div>
              <div className="flex gap-2">
                <Dialog.Close asChild>
                  <button
                    type="button"
                    className="h-9 rounded-md border border-[color:var(--color-border)] px-3 text-[12px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
                  >
                    Cancelar
                  </button>
                </Dialog.Close>
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  disabled={saving}
                  className="h-9 rounded-md bg-[color:var(--color-primary)] px-3 text-[12px] font-semibold transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:cursor-not-allowed disabled:opacity-60"
                  style={{ color: 'var(--color-on-primary)' }}
                >
                  {saving ? 'Guardando...' : 'Guardar'}
                </button>
              </div>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </section>
  );
}

function Field({
  label,
  helper,
  value,
  onChange,
  placeholder,
  disabled = false,
  type = 'text',
  asSelect = false,
  options = [],
}: {
  label: string;
  helper: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  type?: string;
  asSelect?: boolean;
  options?: Array<{ value: string; label: string }>;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
          {label}
        </span>
        <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
          {helper}
        </span>
      </div>
      {asSelect ? (
        <select
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          className="h-10 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12.5px] outline-none transition-colors focus:border-[color:var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {options.map((option) => (
            <option key={option.value || '__empty__'} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          type={type}
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          className="h-10 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12.5px] outline-none transition-colors focus:border-[color:var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60"
        />
      )}
    </label>
  );
}

function ToggleField({
  label,
  helper,
  checked,
  onChange,
}: {
  label: string;
  helper: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-start gap-3 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-2.5">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-1 h-4 w-4 rounded border-[color:var(--color-border)] text-[color:var(--color-primary)]"
      />
      <div className="space-y-0.5">
        <div className="text-[12px] font-semibold text-[color:var(--color-text-strong)]">
          {label}
        </div>
        <div className="text-[11px] text-[color:var(--color-text-muted)]">{helper}</div>
      </div>
    </label>
  );
}

function StatusPill({ active, source }: { active: boolean; source: boolean }) {
  if (source) {
    return (
      <span className="rounded-full bg-[color:var(--color-primary)] px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-on-primary)]">
        Fuente
      </span>
    );
  }
  return (
    <span
      className="rounded-full px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.08em]"
      style={{
        background: active
          ? 'color-mix(in srgb, var(--color-success) 12%, transparent)'
          : 'var(--color-surface-muted)',
        color: active ? 'var(--color-success)' : 'var(--color-text-muted)',
      }}
    >
      {active ? 'Activo' : 'Desactivado'}
    </span>
  );
}

function normalizeLocaleCode(value: string): string {
  const trimmed = value.trim().replace(/_/g, '-');
  if (!trimmed) return '';
  try {
    return Intl.getCanonicalLocales(trimmed)[0] ?? trimmed;
  } catch {
    return trimmed;
  }
}

function isSupportedLocaleCode(value: string): boolean {
  if (!value) return false;
  return /^[a-z]{2}(?:-[A-Z]{2})?$/.test(value);
}
