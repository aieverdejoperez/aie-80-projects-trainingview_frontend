'use client';

import { FAQ_CATEGORIES, FAQ_ITEMS, type FaqCategory, type FaqItem } from '@/lib/data/faq';
import { ROUTES } from '@/lib/routes/gen';
import { useDebounce } from '@/shared/utils/use-debounce';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';

// CMP-R001.C004-LND-FAQ* — réplica fiel del Figma 8454:18.
// SearchBar 640×56 + Filter chips strip + accordion 12 items.

const CATEGORY_LABEL: Record<Exclude<FaqCategory, 'all'>, string> = {
  cuenta: 'Cuenta',
  integraciones: 'Integraciones',
  'siku-ai': 'SIKU AI',
  planes: 'Entrenamientos',
  facturacion: 'Facturación',
  'train-link': 'Train-Link',
  privacidad: 'Privacidad',
  soporte: 'Soporte',
};

export function FaqHero() {
  return (
    <section
      className="flex h-[440px] flex-col items-center justify-center gap-5 bg-[var(--color-bg)] px-20"
      data-component-id="CMP-R001.C004-LND-FAQHero"
      data-figma-node="8464:18"
    >
      <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[color:var(--color-text-strong)]">
        FAQ
      </span>
      <h1 className="max-w-[28ch] text-center font-[family-name:var(--font-display)] text-5xl font-bold leading-tight text-[color:var(--color-text-strong)]">
        Preguntas frecuentes
      </h1>
      <p className="max-w-[80ch] text-center text-md leading-normal text-[var(--color-text)]">
        Las dudas más comunes sobre TrainingView, SIKU AI, planes, Train-Link y más.
      </p>
    </section>
  );
}

interface FaqAccordionProps {
  initialCategory?: FaqCategory;
}

export function FaqAccordion({ initialCategory = 'all' }: FaqAccordionProps) {
  // El centro de ayuda enlaza aquí con `?cat=<categoría>`. Se lee en el cliente, como
  // en /pricing con `?segment=`, para que la página siga siendo un server component y
  // conserve su `metadata`. Una categoría desconocida cae a 'all' en vez de romper.
  const searchParams = useSearchParams();
  const catParam = searchParams?.get('cat') ?? '';
  const catInicial: FaqCategory = FAQ_CATEGORIES.some((c) => c.id === catParam)
    ? (catParam as FaqCategory)
    : initialCategory;

  // `q` llega del buscador del centro de ayuda, que antes apuntaba a /support/buscar
  // —una ruta que no existe— y daba 404. `open` permite que un artículo destacado
  // abra directamente su respuesta en vez de dejar al usuario buscándola.
  const qParam = searchParams?.get('q') ?? '';
  const openParam = searchParams?.get('open') ?? '';
  const abrirInicial = FAQ_ITEMS.some((f) => f.id === openParam) ? openParam : null;

  const [query, setQuery] = useState(qParam);
  const [activeCategory, setActiveCategory] = useState<FaqCategory>(catInicial);
  const [openId, setOpenId] = useState<string | null>(abrirInicial);

  // El input se mantiene bound a `query` (responsivo); solo el FILTRADO se
  // debouncea ~250ms para no recorrer la lista en cada pulsación de tecla.
  const debouncedQuery = useDebounce(query, 250);

  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      const matchCat = activeCategory === 'all' || item.category === activeCategory;
      if (!matchCat) return false;
      if (!q) return true;
      return item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q);
    });
  }, [debouncedQuery, activeCategory]);

  return (
    <>
      <section
        className="flex flex-col items-center bg-[var(--color-bg)] px-20 pb-10"
        data-component-id="CMP-R001.C004-LND-FAQSearchBar"
      >
        <form
          onSubmit={(e) => e.preventDefault()}
          className="flex h-[56px] w-[640px] items-center gap-2 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] pl-5 pr-2"
        >
          <span aria-hidden="true" className="text-lg text-[var(--color-text-muted)]">
            🔍
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Busca tu pregunta..."
            aria-label="Buscar en preguntas frecuentes"
            className="flex-1 bg-transparent text-base text-[var(--color-text-strong)] placeholder:text-[var(--color-text-faint)] focus-visible:outline-none"
          />
          <button
            type="submit"
            className="flex h-[40px] w-[140px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-base font-semibold text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
          >
            Buscar
          </button>
        </form>
      </section>

      <section
        className="flex flex-col items-center bg-[var(--color-surface)] px-20 py-6"
        data-component-id="CMP-R001.C004-LND-FAQCategoryChips"
      >
        <ul
          role="tablist"
          aria-label="Filtrar por categoría"
          className="flex w-full max-w-[1280px] flex-wrap items-center justify-center gap-2"
        >
          {FAQ_CATEGORIES.map((c) => {
            const active = c.id === activeCategory;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(c.id)}
                  className={`flex h-[32px] items-center rounded-[var(--radius-md)] px-3.5 text-xs font-semibold transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
                    active
                      ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                      : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-[var(--color-primary)]/40'
                  }`}
                >
                  {c.label}
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section
        className="flex flex-col items-center bg-[var(--color-surface)] px-20 pb-20 pt-6"
        data-component-id="CMP-R001.C004-LND-FAQList"
      >
        {filtered.length === 0 ? (
          <p className="max-w-[60ch] text-center text-base text-[var(--color-text-muted)]">
            No se han encontrado preguntas para «{debouncedQuery}». Prueba con otra palabra o cambia
            la categoría.
          </p>
        ) : (
          <ul className="flex w-full max-w-[1280px] flex-col gap-3">
            {filtered.map((item) => (
              <FaqItemRow
                key={item.id}
                item={item}
                isOpen={openId === item.id}
                onToggle={() => setOpenId(openId === item.id ? null : item.id)}
              />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function FaqItemRow({
  item,
  isOpen,
  onToggle,
}: { item: FaqItem; isOpen: boolean; onToggle: () => void }) {
  return (
    <li
      className="overflow-hidden rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)]"
      data-component-id="CMP-R001.C004-LND-FAQItem"
      data-faq-id={item.id}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={`${item.id}-panel`}
        className="flex w-full items-start gap-4 px-8 py-5 text-left transition-colors duration-150 ease-out hover:bg-[var(--color-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
      >
        <span className="flex h-[20px] w-[52px] shrink-0 items-center justify-center rounded-sm bg-[var(--color-accent)] text-xs font-bold text-[var(--color-on-primary)]">
          {CATEGORY_LABEL[item.category]}
        </span>
        <span className="flex-1 text-md font-bold text-[color:var(--color-text-strong)]">
          {item.question}
        </span>
        <span
          className="text-2xl font-bold text-[color:var(--color-text-strong)] transition-transform duration-200 ease-out"
          style={{ transform: isOpen ? 'rotate(45deg)' : 'rotate(0)' }}
          aria-hidden="true"
        >
          +
        </span>
      </button>
      {isOpen && (
        <section
          id={`${item.id}-panel`}
          className="border-t border-[var(--color-border)] px-8 pb-5 pt-4 text-sm leading-normal text-[var(--color-text)]"
        >
          {item.answer}
        </section>
      )}
    </li>
  );
}

export function FaqContactCta() {
  return (
    <section
      className="flex h-[200px] items-center justify-center gap-10 bg-[var(--color-bg)] px-20"
      data-component-id="CMP-R001.C004-LND-FAQContactCTA"
    >
      <div className="flex max-w-[780px] flex-1 flex-col gap-2">
        <h2 className="font-[family-name:var(--font-display)] text-xl font-bold text-[color:var(--color-text-strong)]">
          ¿No encuentras tu pregunta?
        </h2>
        <p className="text-sm text-[var(--color-text)]">
          Contacta con nuestro equipo y te respondemos en &lt;24h laborables.
        </p>
      </div>
      <a
        href={ROUTES.landing.contact()}
        className="flex h-[48px] w-[200px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-md font-semibold text-[var(--color-on-primary)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
      >
        Contactar soporte
      </a>
    </section>
  );
}
