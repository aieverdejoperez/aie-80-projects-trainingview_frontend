'use client';

import { AdminShell } from '@/components/admin/admin-shell';
import {
  type ThemeAdminEntry,
  fetchThemesAdmin,
  patchTheme,
} from '@/features/admin/api/contracts/product-config.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { cn } from '@shared/utils/cn';
import { useEffect, useMemo, useState } from 'react';

// PAGE-R025.C10-themes — Editor 19 themes brand · WCAG AA validator · A/B activation por cohorte.

const CATEGORIES = [
  'signature',
  'data',
  'athletic',
  'nature',
  'premium',
  'nocturnal',
  'minimal',
] as const;
type Category = (typeof CATEGORIES)[number] | 'all';

export default function AdminThemesPage() {
  useRequirePermission('themes.read');
  const [themes, setThemes] = useState<ThemeAdminEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCategory, setFilterCategory] = useState<Category>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  async function reload() {
    setLoading(true);
    try {
      const data = await fetchThemesAdmin();
      setThemes(data);
      if (!selectedId && data.length > 0) setSelectedId(data[0]!.id);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(
    () => (filterCategory === 'all' ? themes : themes.filter((t) => t.category === filterCategory)),
    [themes, filterCategory],
  );
  const selected = themes.find((t) => t.id === selectedId);
  const totalAdoption = themes.reduce((sum, t) => sum + t.adoptionPct, 0);
  const wcagFailCount = themes.filter((t) => !t.wcagAaPass).length;
  const activeCount = themes.filter((t) => t.isActive).length;

  async function handleToggleActive(id: string, isActive: boolean) {
    await patchTheme(id, { isActive });
    await emitAudit({
      action: isActive ? 'admin.theme.activate' : 'admin.theme.deactivate',
      entity: { type: 'theme', id },
      severity: 'INFO',
      reason: `Tema ${id} ${isActive ? 'activado' : 'desactivado'} para usuarios`,
    });
    void reload();
  }

  if (loading) {
    return (
      <AdminShell pageTitle="Themes" crumb="R025 · C10">
        <div className="flex h-32 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
          Cargando…
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminShell pageTitle="Themes" crumb="R025 · C10">
      <div className="flex flex-col gap-4">
        {/* Resumen */}
        <div className="grid grid-cols-4 gap-3" data-component-id="CMP-R025.C10-Summary">
          <Metric label="Themes totales" value={`${themes.length}`} />
          <Metric label="Activos" value={`${activeCount}`} />
          <Metric
            label="WCAG AA fail"
            value={`${wcagFailCount}`}
            tone={wcagFailCount > 0 ? 'danger' : 'neutral'}
          />
          <Metric label="Cobertura adopción" value={`${totalAdoption.toFixed(0)}%`} />
        </div>

        {/* Filtro categoría */}
        <div
          className="flex flex-wrap items-center gap-2 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-2"
          data-component-id="CMP-R025.C10-CategoryFilter"
        >
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
            Categoría:
          </span>
          {(['all', ...CATEGORIES] as Category[]).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setFilterCategory(c)}
              className={cn(
                'rounded-md border px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] transition-colors',
                filterCategory === c
                  ? 'border-[color:var(--color-primary)] bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)] text-[color:var(--color-primary-deep)]'
                  : 'border-[color:var(--color-border)] text-[color:var(--color-text-muted)] hover:border-[color:var(--color-text-muted)]',
              )}
              data-component-id={`CMP-R025.C10-CategoryBtn-${c}`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-[1fr_360px] gap-4">
          {/* Grid de themes */}
          <div className="grid grid-cols-3 gap-3" data-component-id="CMP-R025.C10-ThemeGrid">
            {filtered.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(t.id)}
                className={cn(
                  'group flex flex-col gap-2 rounded-xl border bg-[color:var(--color-surface)] p-3 text-left transition-colors',
                  selectedId === t.id
                    ? 'border-[color:var(--color-primary)] shadow-[var(--shadow-md)]'
                    : 'border-[color:var(--color-border-soft)] hover:border-[color:var(--color-text-muted)]',
                )}
                data-component-id={`CMP-R025.C10-ThemeCard-${t.id}`}
              >
                <div className="grid h-16 grid-cols-2 overflow-hidden rounded-md ring-1 ring-[color:var(--color-border-soft)]">
                  <div style={{ background: t.primary }} />
                  <div style={{ background: t.accent }} />
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-[family-name:var(--font-display)] text-[13px] font-semibold tracking-[-0.01em] text-[color:var(--color-text-strong)]">
                    {t.name}
                  </span>
                  {!t.isActive && (
                    <span
                      className="rounded-sm bg-[color:var(--color-surface-muted)] px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]"
                      data-component-id={`CMP-R025.C10-Inactive-${t.id}`}
                    >
                      INACTIVO
                    </span>
                  )}
                  {t.abCohort && (
                    <span
                      className="rounded-sm bg-[color:var(--color-primary)] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.06em]"
                      style={{ color: 'rgb(255 255 255)' }}
                    >
                      A/B
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between">
                  <code className="font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
                    {t.category}
                  </code>
                  <span
                    className={cn(
                      'rounded-sm px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.06em]',
                      t.wcagAaPass
                        ? 'bg-[color:var(--color-accent)]'
                        : 'bg-[color:var(--color-primary-deep)]',
                    )}
                    style={{ color: 'rgb(255 255 255)' }}
                    data-component-id={`CMP-R025.C10-Wcag-${t.id}`}
                  >
                    {t.wcagAaPass ? 'AA ✓' : 'AA ✗'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-md bg-[color:var(--color-surface-muted)]">
                    <div
                      className="h-full rounded-md"
                      style={{
                        width: `${t.adoptionPct}%`,
                        background: 'var(--color-primary)',
                      }}
                    />
                  </div>
                  <span className="font-mono text-[10px] tabular-nums text-[color:var(--color-text-muted)]">
                    {t.adoptionPct}%
                  </span>
                </div>
              </button>
            ))}
          </div>

          {/* Detalle selected */}
          <aside
            className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]"
            data-component-id="CMP-R025.C10-Detail"
          >
            {selected ? (
              <>
                <div>
                  <h3 className="font-[family-name:var(--font-display)] text-[16px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                    {selected.name}
                  </h3>
                  <p className="mt-0.5 text-[12px] text-[color:var(--color-text-muted)]">
                    {selected.description}
                  </p>
                  <code className="mt-1 inline-block font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
                    {selected.id}
                  </code>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1 rounded-md border border-[color:var(--color-border-soft)] p-2">
                    <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                      Primary
                    </span>
                    <div className="flex items-center gap-2">
                      <div
                        className="h-6 w-6 rounded ring-1 ring-[color:var(--color-border-soft)]"
                        style={{ background: selected.primary }}
                      />
                      <code className="font-mono text-[11px] tabular-nums">{selected.primary}</code>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1 rounded-md border border-[color:var(--color-border-soft)] p-2">
                    <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                      Accent
                    </span>
                    <div className="flex items-center gap-2">
                      <div
                        className="h-6 w-6 rounded ring-1 ring-[color:var(--color-border-soft)]"
                        style={{ background: selected.accent }}
                      />
                      <code className="font-mono text-[11px] tabular-nums">{selected.accent}</code>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 rounded-md bg-[color:var(--color-surface-muted)] p-3">
                  <Row label="Categoría" value={selected.category} />
                  <Row
                    label="Estado"
                    value={selected.isActive ? 'Activo (escogible)' : 'Inactivo'}
                  />
                  <Row label="A/B cohort" value={selected.abCohort ?? '—'} />
                  <Row label="Adopción" value={`${selected.adoptionPct}% usuarios`} />
                  <Row
                    label="WCAG AA"
                    value={
                      selected.wcagAaPass ? 'PASS contraste 4.5:1+' : 'FAIL contraste insuficiente'
                    }
                    tone={selected.wcagAaPass ? 'ok' : 'danger'}
                  />
                </div>

                <button
                  type="button"
                  onClick={() => void handleToggleActive(selected.id, !selected.isActive)}
                  className={cn(
                    'rounded-md px-3 py-2 text-[12.5px] font-semibold transition-colors',
                    selected.isActive
                      ? 'border border-[color:var(--color-primary-deep)] text-[color:var(--color-primary-deep)] hover:bg-[color-mix(in_srgb,var(--color-primary-deep)_8%,transparent)]'
                      : 'bg-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-deep)]',
                  )}
                  style={selected.isActive ? undefined : { color: 'rgb(255 255 255)' }}
                  data-component-id="CMP-R025.C10-ToggleActiveBtn"
                >
                  {selected.isActive ? 'Desactivar para usuarios' : 'Activar para usuarios'}
                </button>

                {!selected.wcagAaPass && (
                  <div
                    className="rounded-md border border-[color:var(--color-primary-deep)] bg-[color-mix(in_srgb,var(--color-primary-deep)_6%,transparent)] p-2.5 text-[11.5px] text-[color:var(--color-primary-deep)]"
                    role="alert"
                  >
                    <strong className="block font-mono text-[10px] uppercase tracking-[0.12em]">
                      ⚠ WCAG AA fail
                    </strong>
                    <p className="mt-1 leading-snug">
                      Contraste insuficiente en pares text/bg críticos. Activar puede vulnerar
                      accesibilidad legal.
                    </p>
                  </div>
                )}
              </>
            ) : (
              <span className="text-[12px] text-[color:var(--color-text-muted)]">
                Selecciona un tema…
              </span>
            )}
          </aside>
        </div>
      </div>
    </AdminShell>
  );
}

function Metric({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  tone?: 'neutral' | 'danger';
}) {
  const color = tone === 'danger' ? 'var(--color-primary-deep)' : 'var(--color-text-strong)';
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

function Row({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  tone?: 'neutral' | 'ok' | 'danger';
}) {
  const color =
    tone === 'ok'
      ? 'var(--color-accent)'
      : tone === 'danger'
        ? 'var(--color-primary-deep)'
        : 'var(--color-text)';
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
        {label}
      </span>
      <span className="text-[11.5px] font-semibold tabular-nums" style={{ color }}>
        {value}
      </span>
    </div>
  );
}
