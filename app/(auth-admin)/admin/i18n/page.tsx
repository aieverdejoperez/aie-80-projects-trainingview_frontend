'use client';

import { AdminShell } from '@/components/admin/admin-shell';
import {
  type I18nEntry,
  type I18nResponse,
  fetchI18n,
  patchI18nEntry,
} from '@/features/admin/api/contracts/product-config.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { cn } from '@/lib/utils/cn';
import { useEffect, useMemo, useState } from 'react';

// PAGE-R025.C11-i18n — Editor diccionario i18n · 6 locales · highlight missing values.

export default function AdminI18nPage() {
  useRequirePermission('i18n.read');
  const [data, setData] = useState<I18nResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [showOnlyMissing, setShowOnlyMissing] = useState(false);
  const [activeLocale, setActiveLocale] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ key: string; locale: string; value: string } | null>(
    null,
  );

  async function reload() {
    setLoading(true);
    try {
      const res = await fetchI18n();
      setData(res);
      if (!activeLocale) setActiveLocale(res.defaultLocale);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const entries = data?.entries ?? [];
  const locales = data?.supportedLocales ?? [];

  const filtered = useMemo(() => {
    return entries.filter((e) => {
      if (filter && !e.key.toLowerCase().includes(filter.toLowerCase())) return false;
      if (showOnlyMissing) {
        const hasMissing = locales.some((l) => !e.values[l]);
        if (!hasMissing) return false;
      }
      return true;
    });
  }, [entries, filter, showOnlyMissing, locales]);

  const completionByLocale = useMemo(() => {
    const out: Record<string, number> = {};
    for (const l of locales) {
      const filled = entries.filter((e) => e.values[l]).length;
      out[l] = entries.length > 0 ? (filled / entries.length) * 100 : 100;
    }
    return out;
  }, [entries, locales]);

  const totalMissing = useMemo(
    () => entries.reduce((sum, e) => sum + locales.filter((l) => !e.values[l]).length, 0),
    [entries, locales],
  );

  async function handleSave() {
    if (!editing) return;
    if (editing.value.trim().length === 0) {
      setEditing(null);
      return;
    }
    await patchI18nEntry(editing.key, editing.locale, editing.value);
    await emitAudit({
      action: 'admin.i18n.update',
      entity: { type: 'i18n_entry', id: editing.key },
      severity: 'INFO',
      reason: `Traducción ${editing.locale} actualizada para clave ${editing.key}`,
    });
    setEditing(null);
    void reload();
  }

  if (loading || !data) {
    return (
      <AdminShell pageTitle="i18n editor" crumb="R025 · C11">
        <div className="flex h-32 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
          Cargando…
        </div>
      </AdminShell>
    );
  }

  const editingEntry = editing ? entries.find((e) => e.key === editing.key) : null;

  return (
    <AdminShell pageTitle="i18n editor" crumb="R025 · C11">
      <div className="flex flex-col gap-4">
        {/* Métricas globales */}
        <div className="grid grid-cols-4 gap-3" data-component-id="CMP-R025.C11-Metrics">
          <Metric label="Claves totales" value={`${entries.length}`} />
          <Metric label="Locales soportados" value={`${locales.length}`} />
          <Metric label="Locale default" value={data.defaultLocale.toUpperCase()} />
          <Metric
            label="Traducciones missing"
            value={`${totalMissing}`}
            tone={totalMissing > 0 ? 'warning' : 'neutral'}
          />
        </div>

        {/* Cobertura por locale */}
        <div
          className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-3 shadow-[var(--shadow-sm)]"
          data-component-id="CMP-R025.C11-Coverage"
        >
          <h3 className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
            Cobertura por locale
          </h3>
          <ul className="mt-2 grid grid-cols-6 gap-2">
            {locales.map((l) => {
              const pct = completionByLocale[l] ?? 0;
              return (
                <li
                  key={l}
                  className="flex flex-col gap-1"
                  data-component-id={`CMP-R025.C11-Locale-${l}`}
                >
                  <div className="flex items-center justify-between">
                    <code className="font-mono text-[11px] font-semibold uppercase">{l}</code>
                    <span className="font-mono text-[10.5px] tabular-nums text-[color:var(--color-text-muted)]">
                      {pct.toFixed(0)}%
                    </span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-md bg-[color:var(--color-surface-muted)]">
                    <div
                      className="h-full rounded-md"
                      style={{
                        width: `${pct}%`,
                        background:
                          pct === 100
                            ? 'var(--color-accent)'
                            : pct >= 80
                              ? 'var(--color-primary)'
                              : 'var(--color-primary-deep)',
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Toolbar filtros */}
        <div
          className="flex flex-wrap items-center gap-3 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-2"
          data-component-id="CMP-R025.C11-Toolbar"
        >
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filtrar por clave (ej. auth.login)…"
            className="flex-1 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12.5px] outline-none focus-visible:border-[color:var(--color-primary)]"
            data-component-id="CMP-R025.C11-FilterInput"
          />
          <label className="flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.08em]">
            <input
              type="checkbox"
              checked={showOnlyMissing}
              onChange={(e) => setShowOnlyMissing(e.target.checked)}
              className="accent-[color:var(--color-primary)]"
              data-component-id="CMP-R025.C11-OnlyMissingCheck"
            />
            Solo claves con missing
          </label>
          <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
            {filtered.length} / {entries.length}
          </span>
        </div>

        {/* Tabla */}
        <div
          className="overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
          data-component-id="CMP-R025.C11-Table"
        >
          <table className="w-full text-left text-[12px]">
            <thead className="border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]">
              <tr>
                <th className="px-3 py-2 font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                  Clave
                </th>
                {locales.map((l) => (
                  <th
                    key={l}
                    className="px-3 py-2 font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
                  >
                    {l}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.map((e) => (
                <I18nRow
                  key={e.key}
                  entry={e}
                  locales={locales}
                  onEdit={(locale) =>
                    setEditing({ key: e.key, locale, value: e.values[locale] ?? '' })
                  }
                />
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={locales.length + 1}
                    className="px-3 py-6 text-center font-mono text-[11px] uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]"
                  >
                    Sin resultados
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Editor inline modal-lite */}
        {editing && editingEntry && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[color-mix(in_srgb,var(--color-text)_50%,transparent)] p-4"
            role="dialog"
            aria-modal="true"
            data-component-id="CMP-R025.C11-EditModal"
          >
            <div className="flex w-full max-w-xl flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-lg)]">
              <div>
                <h3 className="font-[family-name:var(--font-display)] text-[15px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                  Editar traducción
                </h3>
                <code className="mt-1 inline-block font-mono text-[11px] uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
                  {editing.key} · {editing.locale}
                </code>
              </div>
              <div className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-2.5">
                <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                  Referencia ({data.defaultLocale})
                </span>
                <p className="mt-1 text-[12.5px] text-[color:var(--color-text)]">
                  {editingEntry.values[data.defaultLocale] ?? '—'}
                </p>
              </div>
              <textarea
                value={editing.value}
                onChange={(e) => setEditing({ ...editing, value: e.target.value })}
                className="min-h-[100px] resize-y rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[12.5px] outline-none focus-visible:border-[color:var(--color-primary)]"
                placeholder="Traducción…"
                autoFocus
                data-component-id="CMP-R025.C11-EditTextarea"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-md border border-[color:var(--color-border)] px-3 py-1.5 text-[11.5px] font-semibold text-[color:var(--color-text)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
                  data-component-id="CMP-R025.C11-CancelBtn"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => void handleSave()}
                  className="rounded-md bg-[color:var(--color-primary)] px-3 py-1.5 text-[11.5px] font-semibold transition-colors hover:bg-[color:var(--color-primary-deep)]"
                  style={{ color: 'rgb(255 255 255)' }}
                  data-component-id="CMP-R025.C11-SaveBtn"
                >
                  Guardar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminShell>
  );
}

function I18nRow({
  entry,
  locales,
  onEdit,
}: {
  entry: I18nEntry;
  locales: string[];
  onEdit: (locale: string) => void;
}) {
  return (
    <tr
      className="border-b border-[color:var(--color-border-soft)] last:border-b-0 hover:bg-[color:var(--color-surface-muted)]"
      data-component-id={`CMP-R025.C11-Row-${entry.key}`}
    >
      <td className="px-3 py-2 align-top">
        <code className="font-mono text-[11px] font-semibold text-[color:var(--color-text-strong)]">
          {entry.key}
        </code>
      </td>
      {locales.map((l) => {
        const value = entry.values[l];
        const isMissing = !value;
        return (
          <td key={l} className="px-3 py-2 align-top">
            <button
              type="button"
              onClick={() => onEdit(l)}
              className={cn(
                'block max-w-[180px] truncate rounded px-1 py-0.5 text-left text-[11.5px] transition-colors hover:bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)]',
                isMissing
                  ? 'border border-dashed border-[color:var(--color-primary-deep)] bg-[color-mix(in_srgb,var(--color-primary-deep)_6%,transparent)] font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-primary-deep)]'
                  : '',
              )}
              data-component-id={`CMP-R025.C11-Cell-${entry.key}-${l}`}
              data-missing={isMissing ? 'true' : 'false'}
              title={value ?? '⚠ Missing'}
            >
              {value ?? '⚠ missing'}
            </button>
          </td>
        );
      })}
    </tr>
  );
}

function Metric({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  tone?: 'neutral' | 'warning';
}) {
  const color = tone === 'warning' ? 'var(--color-primary)' : 'var(--color-text-strong)';
  return (
    <div className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-3 shadow-[var(--shadow-sm)]">
      <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
        {label}
      </div>
      <div
        className="mt-1 font-[family-name:var(--font-display)] text-[18px] font-semibold leading-none tracking-[-0.015em] tabular-nums"
        style={{ color }}
      >
        {value}
      </div>
    </div>
  );
}
