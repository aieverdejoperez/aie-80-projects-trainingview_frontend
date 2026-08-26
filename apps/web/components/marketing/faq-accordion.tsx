'use client';

import { Icon } from '@/components/ui/icon';
import { FAQ_CATEGORIES, FAQ_ITEMS, type FaqCategory, type FaqItem } from '@/lib/data/faq';
import { ROUTES } from '@/lib/routes/gen';
import { useDebounce } from '@/shared/utils/use-debounce';
import { useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';

// CMP-R001.C004-LND-FAQ* — buscador + chips de categoría + acordeón.
//
// Se corrigieron tres cosas que el calco del Figma 8454:18 traía dentro:
//
// 1) La pastilla de categoría era h-[20px] w-[52px]: 52 px fijos para un texto que
//    varía. Medido en beta a 360 px, «Integraciones» pide 58, «Entrenamientos» 64 y
//    «Facturación» 54 — los tres se cortaban a media palabra, y son ocho apariciones
//    en la misma página. Ahora manda el contenido (px-2 py-0.5) y no envuelve.
//
// 2) Había un emoji como icono del buscador. Un emoji no es un icono: lo dibuja la
//    fuente del sistema, cambia de forma en cada plataforma, no hereda currentColor
//    y no se puede alinear. Pasa a <Icon name="search">, que es lucide y sí se tiñe
//    con el token. Lo mismo con el «+» del acordeón, que era un carácter de texto
//    rotado 45 grados.
//
// 3) Anchos del artboard metidos en el código: px-20, h-[440px] en el hero y
//    w-[640px] en el buscador. Con overflow-x: clip (app/theme.css:224) eso no
//    encoge: se recorta y desaparece sin dejar barra de scroll.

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
      className="flex h-auto min-h-[300px] flex-col items-center justify-center gap-5 bg-[var(--color-bg)] px-5 py-16 sm:px-8 md:px-12 lg:h-[440px] lg:px-20 lg:py-0"
      data-component-id="CMP-R001.C004-LND-FAQHero"
      data-figma-node="8464:18"
    >
      <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--color-text-strong)] sm:text-xs">
        FAQ
      </span>
      <h1 className="max-w-[28ch] text-center font-[family-name:var(--font-display)] text-3xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-4xl lg:text-5xl">
        Preguntas frecuentes
      </h1>
      <p className="max-w-[80ch] text-center text-[15px] leading-normal text-[var(--color-text)] sm:text-md">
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
        className="flex flex-col items-center bg-[var(--color-bg)] px-5 pb-8 sm:px-8 md:px-12 lg:px-20 lg:pb-10"
        data-component-id="CMP-R001.C004-LND-FAQSearchBar"
      >
        <form
          onSubmit={(e) => e.preventDefault()}
          className="flex h-[56px] w-full max-w-[640px] items-center gap-2 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] pl-4 pr-2 sm:pl-5"
        >
          <Icon name="search" size={18} className="shrink-0 text-[var(--color-text-muted)]" />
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
            className="flex h-[40px] shrink-0 items-center justify-center whitespace-nowrap rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 text-sm font-semibold text-[var(--color-on-primary)] sm:px-6 sm:text-base transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[var(--color-primary-deep)] hover:shadow-[var(--shadow-lg)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
          >
            Buscar
          </button>
        </form>
      </section>

      <section
        className="flex flex-col items-center bg-[var(--color-surface)] px-5 py-5 sm:px-8 md:px-12 lg:px-20 lg:py-6"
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
                      : 'border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:border-[var(--color-primary)]/60 hover:bg-[var(--color-surface-muted)]'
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
        className="flex flex-col items-center bg-[var(--color-surface)] px-5 pb-14 pt-5 sm:px-8 md:px-12 lg:px-20 lg:pb-20 lg:pt-6"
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
        className="flex w-full flex-wrap items-start gap-x-3 gap-y-2 px-5 py-4 text-left transition-colors duration-150 ease-out hover:bg-[var(--color-bg)] sm:flex-nowrap sm:gap-4 sm:px-8 sm:py-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
      >
        <span className="order-1 flex shrink-0 items-center justify-center whitespace-nowrap rounded-sm bg-[var(--color-accent)] px-2 py-0.5 text-[11px] font-bold leading-tight text-[var(--color-on-primary)] sm:text-xs">
          {CATEGORY_LABEL[item.category]}
        </span>
        <span className="order-3 w-full basis-full text-[15px] font-bold leading-snug text-[color:var(--color-text-strong)] sm:order-2 sm:w-auto sm:flex-1 sm:basis-auto sm:text-md">
          {item.question}
        </span>
        <Icon
          name="plus"
          size={20}
          className="order-2 ml-auto shrink-0 text-[color:var(--color-text-strong)] transition-transform duration-200 ease-out sm:order-3 sm:ml-0"
          style={{ transform: isOpen ? 'rotate(45deg)' : 'rotate(0)' }}
        />
      </button>
      {isOpen && (
        <section
          id={`${item.id}-panel`}
          className="border-t border-[var(--color-border)] px-5 pb-5 pt-4 text-sm leading-normal text-[var(--color-text)] sm:px-8"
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
      className="flex h-auto flex-col items-start justify-center gap-5 bg-[var(--color-bg)] px-5 py-12 sm:px-8 md:px-12 lg:h-[200px] lg:flex-row lg:items-center lg:gap-10 lg:px-20 lg:py-0"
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
        className="flex h-[48px] w-full max-w-[280px] shrink-0 items-center justify-center whitespace-nowrap rounded-[var(--radius-md)] bg-[var(--color-primary)] px-6 text-md font-semibold text-[var(--color-on-primary)] lg:w-[200px] transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[var(--color-primary-deep)] hover:shadow-[var(--shadow-lg)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
      >
        Contactar soporte
      </a>
    </section>
  );
}
