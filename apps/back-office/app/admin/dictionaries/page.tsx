'use client';

import { AdminShell } from '@/components/admin/admin-shell';
import {
  type DictionaryEntry,
  type DictionaryType,
  dictionaryApproveCustom,
  dictionaryToggleActive,
  fetchDictionary,
} from '@/features/admin/api/contracts/dictionaries.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import * as Tabs from '@radix-ui/react-tabs';
import { Icon } from '@shared/ui';
import { Button } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import Link from 'next/link';
import { useEffect, useState } from 'react';

// PAGE-R025.C08-dictionaries — 8 diccionarios canónicos + moderación user_custom_exercises.

const TABS: Array<{ id: DictionaryType; label: string }> = [
  { id: 'sports', label: 'Sports' },
  { id: 'exercise_types', label: 'Exercise types' },
  { id: 'equipment', label: 'Equipment' },
  { id: 'metrics', label: 'Metrics' },
  { id: 'intensity_zones', label: 'Intensity zones' },
  { id: 'test_protocols', label: 'Test protocols' },
  { id: 'chip_categories', label: 'Chip categories' },
  { id: 'user_custom_exercises', label: 'User custom (moderation)' },
];

export default function AdminDictionariesPage() {
  useRequirePermission('dictionaries.read');
  const [tab, setTab] = useState<DictionaryType>('sports');

  return (
    <AdminShell pageTitle="Diccionarios deportivos" crumb="R025 · C08">
      <Tabs.Root
        value={tab}
        onValueChange={(v) => setTab(v as DictionaryType)}
        className="flex flex-col gap-4"
      >
        <Tabs.List
          className="flex flex-wrap gap-1 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-1"
          data-component-id="CMP-R025.C08-TabsList"
        >
          {TABS.map((t) => (
            <Tabs.Trigger
              key={t.id}
              value={t.id}
              className={cn(
                'rounded-md px-3 py-1.5 text-[11.5px] font-semibold transition-colors',
                'data-[state=active]:bg-[color:var(--color-primary)]',
                'data-[state=inactive]:text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]',
              )}
              style={{
                color: tab === t.id ? 'rgb(255 255 255)' : undefined,
              }}
              data-component-id={`CMP-R025.C08-Tab-${t.id}`}
            >
              {t.label}
            </Tabs.Trigger>
          ))}
        </Tabs.List>

        {TABS.map((t) => (
          <Tabs.Content key={t.id} value={t.id}>
            {t.id === 'user_custom_exercises' ? (
              <CustomExercisesQueue />
            ) : (
              <DictionaryTable type={t.id} />
            )}
          </Tabs.Content>
        ))}
      </Tabs.Root>
    </AdminShell>
  );
}

function DictionaryTable({ type }: { type: DictionaryType }) {
  const [entries, setEntries] = useState<DictionaryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    setLoading(true);
    fetchDictionary(type)
      .then(setEntries)
      .finally(() => setLoading(false));
  }, [type]);

  async function toggleActive(entry: DictionaryEntry) {
    await dictionaryToggleActive(type, entry.id, !entry.isActive);
    setEntries((prev) =>
      prev.map((e) => (e.id === entry.id ? { ...e, isActive: !e.isActive } : e)),
    );
    await emitAudit({
      action: 'admin.dictionaries.toggle_active',
      entity: { type: `dict_${type}`, id: entry.id },
      severity: 'INFO',
      reason: `Toggle ${entry.name} → ${!entry.isActive ? 'active' : 'inactive'}`,
    });
  }

  const filtered = entries.filter(
    (e) =>
      !search ||
      e.name.toLowerCase().includes(search.toLowerCase()) ||
      e.slug.includes(search.toLowerCase()),
  );

  return (
    <div className="flex flex-col gap-3" data-component-id={`CMP-R025.C08-Section-${type}`}>
      <div className="flex items-center gap-3">
        <input
          type="search"
          placeholder="Buscar nombre o slug…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="h-7 min-w-[240px] rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[11.5px]"
          data-component-id={`CMP-R025.C08-SearchInput-${type}`}
        />
        <span className="ml-auto font-mono text-[10.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
          {loading ? 'Cargando…' : `${filtered.length} entradas`}
        </span>
        <button
          type="button"
          className="flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11px] font-semibold transition-colors hover:bg-[color:var(--color-primary-deep)]"
          style={{ color: 'rgb(255 255 255)' }}
          data-component-id={`CMP-R025.C08-CreateBtn-${type}`}
        >
          <Icon name="plus" size={11} strokeWidth={2.5} />
          Crear entrada
        </button>
        <Button
          asChild
          eventId="backoffice.translation.open"
          variant="secondary"
          size="sm"
          className="h-7 px-2.5 text-[11px]"
        >
          <Link href={`${ADMIN_ROUTES.i18n()}?model=${type}`}>
            <Icon name="globe" size={11} strokeWidth={2.5} />
            Traducir
          </Link>
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)]">
        <table className="w-full text-[12px]" data-component-id={`CMP-R025.C08-Table-${type}`}>
          <thead className="bg-[color:var(--color-surface-muted)]">
            <tr>
              <th className="px-3 py-2 text-left font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                Nombre
              </th>
              <th className="px-3 py-2 text-left font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                Slug
              </th>
              <th className="px-3 py-2 text-left font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                Categoría
              </th>
              <th className="px-3 py-2 text-left font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                Estado
              </th>
              <th className="px-3 py-2 text-right font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                Acciones
              </th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((e) => (
              <tr
                key={e.id}
                className={cn(
                  'border-t border-[color:var(--color-border-soft)]',
                  !e.isActive && 'opacity-60',
                )}
              >
                <td className="px-3 py-2 font-semibold text-[color:var(--color-text-strong)]">
                  {e.name}
                </td>
                <td className="px-3 py-2 font-mono text-[11px] text-[color:var(--color-text-muted)]">
                  {e.slug}
                </td>
                <td className="px-3 py-2 font-mono text-[11px] text-[color:var(--color-text-muted)]">
                  {e.category ?? '—'}
                </td>
                <td className="px-3 py-2">
                  <span
                    className="rounded-sm px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.06em]"
                    style={{
                      background: e.isActive
                        ? 'color-mix(in srgb, var(--color-accent) 14%, transparent)'
                        : 'color-mix(in srgb, var(--color-text-muted) 14%, transparent)',
                      color: e.isActive ? 'var(--color-accent)' : 'var(--color-text-muted)',
                    }}
                  >
                    {e.isActive ? 'Activo' : 'Inactivo'}
                  </span>
                </td>
                <td className="px-3 py-2 text-right">
                  <button
                    type="button"
                    onClick={() => void toggleActive(e)}
                    className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 text-[10.5px] font-semibold transition-colors hover:border-[color:var(--color-primary)]"
                    data-component-id={`CMP-R025.C08-ToggleBtn-${e.id}`}
                  >
                    {e.isActive ? 'Desactivar' : 'Reactivar'}
                  </button>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && !loading && (
              <tr>
                <td
                  colSpan={5}
                  className="px-3 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
                >
                  Sin resultados
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CustomExercisesQueue() {
  const [entries, setEntries] = useState<DictionaryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  async function reload() {
    setLoading(true);
    try {
      const data = await fetchDictionary('user_custom_exercises');
      setEntries(data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
  }, []);

  async function decide(entry: DictionaryEntry, approved: boolean) {
    await dictionaryApproveCustom(entry.id, approved);
    await emitAudit({
      action: approved ? 'admin.dictionaries.approve_custom' : 'admin.dictionaries.reject_custom',
      entity: { type: 'user_custom_exercise', id: entry.id },
      severity: approved ? 'INFO' : 'WARN',
      reason: `${approved ? 'Aprobado' : 'Rechazado'} ejercicio "${entry.name}" de ${entry.authorEmail}`,
    });
    setEntries((prev) => prev.filter((e) => e.id !== entry.id));
  }

  return (
    <div className="flex flex-col gap-3" data-component-id="CMP-R025.C08-CustomExercisesQueue">
      <div className="rounded-md border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-3 text-[12.5px]">
        <strong className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[color:var(--color-primary)]">
          Cola moderación
        </strong>
        <p className="mt-1 text-[12px] text-[color:var(--color-text-muted)]">
          Ejercicios creados por usuarios marcados{' '}
          <code className="font-mono">visibility=marketplace</code> requieren aprobación admin antes
          de ser visibles en el catálogo público (PRD §16.RN-16-006).
        </p>
      </div>

      {loading ? (
        <div className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-4 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
          Cargando…
        </div>
      ) : entries.length === 0 ? (
        <div className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-4 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
          Cola vacía · todo aprobado o rechazado
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {entries.map((e) => (
            <li
              key={e.id}
              className="flex items-center gap-3 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-3"
              data-component-id={`CMP-R025.C08-CustomItem-${e.id}`}
            >
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-semibold">{e.name}</span>
                  {e.category && (
                    <span className="font-mono text-[10px] uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
                      {e.category}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[12px] text-[color:var(--color-text)]">{e.description}</p>
                <div className="mt-1 font-mono text-[10.5px] text-[color:var(--color-text-faint)]">
                  Autor: {e.authorEmail} · {new Date(e.createdAt).toLocaleString('es-ES')}
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={() => void decide(e, true)}
                  className="flex items-center gap-1 rounded-md border border-[color:var(--color-accent)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[10.5px] font-semibold text-[color:var(--color-accent)] transition-colors hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,transparent)]"
                  data-component-id={`CMP-R025.C08-ApproveBtn-${e.id}`}
                >
                  <Icon name="check" size={10} strokeWidth={2.5} />
                  Aprobar
                </button>
                <button
                  type="button"
                  onClick={() => void decide(e, false)}
                  className="flex items-center gap-1 rounded-md border border-[color:var(--color-primary-deep)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[10.5px] font-semibold text-[color:var(--color-primary-deep)] transition-colors hover:bg-[color-mix(in_srgb,var(--color-primary-deep)_8%,transparent)]"
                  data-component-id={`CMP-R025.C08-RejectBtn-${e.id}`}
                >
                  <Icon name="x" size={10} strokeWidth={2.5} />
                  Rechazar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
