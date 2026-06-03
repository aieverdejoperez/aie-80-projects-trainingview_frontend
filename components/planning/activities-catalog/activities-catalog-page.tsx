'use client';

import { ROUTES } from '@/lib/routes/gen';
// R011 Calendar — catálogo completo de actividades. Página /planning/actividades.
// Estructura: hero header con búsqueda + nav lateral de categorías (sticky) +
// listado de actividades por categoría en grid responsive. Pulsando una
// actividad regresa al calendario con la pre-selección aplicada.

import { ActivityIcon } from '@/components/ui/sport-icon';
import {
  CATALOG_ACTIVITIES,
  CATALOG_CATEGORIES,
  type CatalogActivity,
  type CatalogCategoryId,
  getCategoryActivities,
} from '@/lib/data/activities-catalog';
import { Link } from '@/lib/i18n/link';
import { getActivityCustomIcon } from '@/lib/onboarding/sport-icon-assets';
import { cn } from '@/lib/utils/cn';
import { ArrowLeft, Search, X } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';

// Color único por actividad — distribución golden-ratio en el círculo cromático
// (137.508°) garantiza máxima distancia angular entre vecinos. Lightness y
// chroma rotan en pasos cortos para evitar que dos hues cercanos coincidan
// también en luminosidad. Resultado: 70 colores perceptualmente distintos.
const ACTIVITY_COLOR_BY_ID: ReadonlyMap<string, string> = (() => {
  const out = new Map<string, string>();
  CATALOG_ACTIVITIES.forEach((a, idx) => {
    const hue = (idx * 137.508) % 360;
    const l = 0.56 + (idx % 5) * 0.04; // 0.56, 0.60, 0.64, 0.68, 0.72
    const c = 0.16 + (idx % 3) * 0.02; // 0.16, 0.18, 0.20
    out.set(a.id, `oklch(${l.toFixed(2)} ${c.toFixed(2)} ${hue.toFixed(1)})`);
  });
  return out;
})();

export function ActivitiesCatalogPage() {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<CatalogCategoryId | 'all'>('all');
  const searchParams = useSearchParams();
  const returnDate = searchParams.get('date') ?? undefined;
  const cameFromCalendar = searchParams.get('from') === 'calendar';
  const calendarHref = returnDate
    ? `${ROUTES.app.planning.calendar()}?date=${encodeURIComponent(returnDate)}`
    : ROUTES.app.planning.calendar();

  const normalizedQuery = query.trim().toLowerCase();
  const totalCount = CATALOG_ACTIVITIES.length;

  const filteredByCategory = useMemo(() => {
    return CATALOG_CATEGORIES.map((cat) => {
      const items = getCategoryActivities(cat.id).filter((a) =>
        normalizedQuery === ''
          ? true
          : a.label.toLowerCase().includes(normalizedQuery) ||
            a.description.toLowerCase().includes(normalizedQuery) ||
            (a.facet ?? '').toLowerCase().includes(normalizedQuery),
      );
      return { cat, items };
    });
  }, [normalizedQuery]);

  const visibleSections = useMemo(() => {
    if (activeCategory === 'all') {
      return filteredByCategory.filter((s) => s.items.length > 0);
    }
    return filteredByCategory.filter((s) => s.cat.id === activeCategory && s.items.length > 0);
  }, [filteredByCategory, activeCategory]);

  const totalFiltered = visibleSections.reduce((acc, s) => acc + s.items.length, 0);

  return (
    <div
      data-page-id="PAGE-R011.C002-ActivitiesCatalog"
      data-figma-frame="R011.C002"
      className="flex flex-col gap-6"
    >
      {/* Hero header */}
      <header className="flex flex-col gap-4 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-6 py-5 shadow-[var(--shadow-sm)]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href={calendarHref}
              aria-label="Volver al calendario"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[color:var(--color-border-soft)] text-[color:var(--color-text-muted)] transition hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)] focus-visible:outline-2 focus-visible:outline-[color:var(--color-primary)]"
            >
              <ArrowLeft size={15} strokeWidth={2} />
            </Link>
            <div>
              <h1 className="font-[family-name:var(--font-display)] text-[26px] font-bold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                Catálogo de actividades
              </h1>
              <p className="mt-0.5 text-[13px] text-[color:var(--color-text-muted)]">
                {cameFromCalendar && returnDate
                  ? `Selecciona una actividad para programar el ${formatReturnDate(returnDate)}.`
                  : `${totalCount} actividades · ${CATALOG_CATEGORIES.length} categorías · programa cualquier disciplina, sesión profesional, recuperación o pauta nutricional.`}
              </p>
            </div>
          </div>
          <div className="relative w-[280px] shrink-0">
            <Search
              size={14}
              strokeWidth={1.75}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[color:var(--color-text-faint)]"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar actividad, deporte…"
              className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] pl-9 pr-9 text-[13px] text-[color:var(--color-text)] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Limpiar búsqueda"
                className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)]"
              >
                <X size={13} strokeWidth={2} />
              </button>
            )}
          </div>
        </div>

        {/* Tabs categoría */}
        <div
          role="tablist"
          aria-label="Filtrar por categoría"
          className="-mx-1 flex flex-wrap items-center gap-0.5"
        >
          <CategoryTab
            label="Todas"
            count={totalFiltered}
            active={activeCategory === 'all'}
            onClick={() => setActiveCategory('all')}
          />
          {CATALOG_CATEGORIES.map((cat) => {
            const sectionItems = filteredByCategory.find((s) => s.cat.id === cat.id);
            const count = sectionItems?.items.length ?? 0;
            return (
              <CategoryTab
                key={cat.id}
                label={cat.label}
                count={count}
                accent={cat.accent}
                active={activeCategory === cat.id}
                onClick={() => setActiveCategory(cat.id)}
              />
            );
          })}
        </div>
      </header>

      {/* Sections */}
      {totalFiltered === 0 ? (
        <div className="flex min-h-[200px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 p-8 text-center">
          <p className="text-[14px] font-semibold text-[color:var(--color-text-strong)]">
            Sin resultados
          </p>
          <p className="text-[12.5px] text-[color:var(--color-text-muted)]">
            No encontramos actividades que coincidan con &laquo;{query}&raquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setActiveCategory('all');
            }}
            className="mt-2 text-[12.5px] font-semibold text-[color:var(--color-primary)] hover:underline"
          >
            Restablecer filtros
          </button>
        </div>
      ) : (
        visibleSections.map((s) => (
          <CategorySection
            key={s.cat.id}
            cat={s.cat}
            items={s.items}
            query={normalizedQuery}
            returnDate={returnDate}
          />
        ))
      )}
    </div>
  );
}

function CategoryTab({
  label,
  count,
  active,
  accent,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  accent?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        'flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[12.5px] font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]',
        active
          ? 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary)]'
          : 'text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)]',
      )}
    >
      {accent && (
        <span
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ background: accent }}
          aria-hidden
        />
      )}
      <span>{label}</span>
      <span
        className={cn(
          'rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none',
          active
            ? 'bg-[color:var(--color-primary)]/15 text-[color:var(--color-primary)]'
            : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-faint)]',
        )}
      >
        {count}
      </span>
    </button>
  );
}

function CategorySection({
  cat,
  items,
  query,
  returnDate,
}: {
  cat: (typeof CATALOG_CATEGORIES)[number];
  items: CatalogActivity[];
  query: string;
  returnDate?: string;
}) {
  const Icon = cat.icon;
  return (
    <section
      id={`category-${cat.id}`}
      data-component-id={`CMP-R011.C002-ACT-Section-${cat.id}`}
      className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-6 py-5 shadow-[var(--shadow-sm)]"
    >
      <header className="mb-4 flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
            style={{ background: cat.surface, color: cat.accent }}
            aria-hidden
          >
            <Icon size={18} strokeWidth={1.85} />
          </span>
          <div>
            <h2
              className="text-[15.5px] font-semibold leading-tight tracking-tight"
              style={{ color: cat.accent }}
            >
              {cat.label}
            </h2>
            <p className="mt-0.5 max-w-[640px] text-[12.5px] leading-snug text-[color:var(--color-text-muted)]">
              {cat.description}
            </p>
          </div>
        </div>
        <span
          className="shrink-0 rounded-full px-2 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em]"
          style={{ background: cat.surface, color: cat.accent }}
        >
          {items.length} {items.length === 1 ? 'actividad' : 'actividades'}
        </span>
      </header>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {items.map((a) => (
          <ActivityCard key={a.id} activity={a} highlight={query} returnDate={returnDate} />
        ))}
      </div>
    </section>
  );
}

function ActivityCard({
  activity,
  highlight,
  returnDate,
}: {
  activity: CatalogActivity;
  highlight: string;
  returnDate?: string;
}) {
  const accent = ACTIVITY_COLOR_BY_ID.get(activity.id) ?? 'var(--color-text-muted)';
  const query: Record<string, string> = {
    newSession: activity.mapsTo,
    prefill: activity.label,
  };
  if (returnDate) query.date = returnDate;
  return (
    <Link
      href={{ pathname: ROUTES.app.planning.calendar(), query }}
      data-component-id={`CMP-R011.C002-ACT-Card-${activity.id}`}
      className="group flex h-11 items-stretch gap-2 overflow-hidden rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] py-1 pl-1 pr-2.5 transition outline-none hover:-translate-y-px hover:border-[color:var(--color-border)] hover:bg-[color:var(--color-surface-muted)] hover:shadow-[var(--shadow-sm)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
      style={{ borderLeftColor: accent, borderLeftWidth: 2 }}
    >
      <span
        className="flex w-[52px] shrink-0 items-center justify-center self-stretch rounded-md"
        style={{
          background: `color-mix(in oklch, ${accent} 16%, transparent)`,
          color: accent,
        }}
        aria-hidden
      >
        <ActivityIcon
          icon={activity.icon}
          customSportIcon={getActivityCustomIcon(activity.id)}
          fill
          size={20}
          strokeWidth={2}
        />
      </span>
      <div className="min-w-0 flex-1 self-center">
        <div className="truncate text-[12.5px] font-semibold leading-tight text-[color:var(--color-text-strong)]">
          {highlightText(activity.label, highlight)}
        </div>
        <div className="truncate text-[10.5px] leading-tight text-[color:var(--color-text-muted)]">
          {highlightText(activity.description, highlight)}
        </div>
      </div>
    </Link>
  );
}

function formatReturnDate(iso: string): string {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

function highlightText(text: string, query: string): React.ReactNode {
  if (!query) return text;
  const lower = text.toLowerCase();
  const idx = lower.indexOf(query);
  if (idx === -1) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded bg-[color:var(--color-primary-soft)] px-0.5 text-[color:var(--color-primary)]">
        {text.slice(idx, idx + query.length)}
      </mark>
      {text.slice(idx + query.length)}
    </>
  );
}
