'use client';

import { FAQ_CATEGORIES, FAQ_ITEMS, type FaqCategory, type FaqItem } from '@/lib/data/faq';
import { ROUTES } from '@/lib/routes/gen';
import { useMemo, useState } from 'react';

// CMP-R001.C004-LND-FAQ* — réplica fiel del Figma 8454:18.
// SearchBar 640×56 + Filter chips strip + accordion 12 items.

const CATEGORY_LABEL: Record<Exclude<FaqCategory, 'all'>, string> = {
  cuenta: 'Cuenta',
  planes: 'Planes',
  'siku-ai': 'SIKU AI',
  integraciones: 'Integraciones',
  'train-link': 'Train-Link',
  privacidad: 'Privacidad',
};

export function FaqHero() {
  return (
    <section
      className="flex h-[440px] flex-col items-center justify-center gap-[20px] bg-[var(--color-bg)] px-[80px]"
      data-component-id="CMP-R001.C004-LND-FAQHero"
      data-figma-node="8464:18"
    >
      <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.16em] text-[var(--color-primary)]">
        FAQ
      </span>
      <h1 className="max-w-[28ch] text-center font-[family-name:var(--font-display)] text-[44px] font-bold leading-[1.15] text-[var(--color-primary)]">
        Preguntas frecuentes
      </h1>
      <p className="max-w-[80ch] text-center text-[15px] leading-[1.55] text-[var(--color-text)]">
        Las dudas más comunes sobre TrainingView, SIKU AI, planes, Train-Link y más.
      </p>
    </section>
  );
}

interface FaqAccordionProps {
  initialCategory?: FaqCategory;
}

export function FaqAccordion({ initialCategory = 'all' }: FaqAccordionProps) {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<FaqCategory>(initialCategory);
  const [openId, setOpenId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      const matchCat = activeCategory === 'all' || item.category === activeCategory;
      if (!matchCat) return false;
      if (!q) return true;
      return item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q);
    });
  }, [query, activeCategory]);

  return (
    <>
      <section
        className="flex flex-col items-center bg-[var(--color-bg)] px-[80px] pb-[40px]"
        data-component-id="CMP-R001.C004-LND-FAQSearchBar"
      >
        <form
          onSubmit={(e) => e.preventDefault()}
          className="flex h-[56px] w-[640px] items-center gap-[8px] rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] pl-[20px] pr-[8px]"
        >
          <span aria-hidden="true" className="text-[18px] text-[var(--color-text-muted)]">
            🔍
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Busca tu pregunta..."
            aria-label="Buscar en preguntas frecuentes"
            className="flex-1 bg-transparent text-[14px] text-[var(--color-text-strong)] placeholder:text-[var(--color-text-faint)] focus-visible:outline-none"
          />
          <button
            type="submit"
            className="flex h-[40px] w-[140px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[14px] font-semibold text-white transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
          >
            Buscar
          </button>
        </form>
      </section>

      <section
        className="flex flex-col items-center bg-[var(--color-surface)] px-[80px] py-[24px]"
        data-component-id="CMP-R001.C004-LND-FAQCategoryChips"
      >
        <ul
          role="tablist"
          aria-label="Filtrar por categoría"
          className="flex w-full max-w-[1280px] flex-wrap items-center justify-center gap-[8px]"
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
                  className={`flex h-[32px] items-center rounded-[var(--radius-md)] px-[14px] text-[12px] font-semibold transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
                    active
                      ? 'bg-[var(--color-primary)] text-white'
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
        className="flex flex-col items-center bg-[var(--color-surface)] px-[80px] pb-[80px] pt-[24px]"
        data-component-id="CMP-R001.C004-LND-FAQList"
      >
        {filtered.length === 0 ? (
          <p className="max-w-[60ch] text-center text-[14px] text-[var(--color-text-muted)]">
            No se han encontrado preguntas para «{query}». Prueba con otra palabra o cambia la
            categoría.
          </p>
        ) : (
          <ul className="flex w-full max-w-[1280px] flex-col gap-[12px]">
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
        className="flex w-full items-start gap-[16px] px-[32px] py-[20px] text-left transition-colors duration-150 ease-out hover:bg-[var(--color-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
      >
        <span className="flex h-[20px] w-[52px] shrink-0 items-center justify-center rounded-[4px] bg-[var(--color-accent)] text-[12px] font-bold text-[var(--color-primary-deep)]">
          {CATEGORY_LABEL[item.category]}
        </span>
        <span className="flex-1 text-[17px] font-bold text-[var(--color-primary)]">
          {item.question}
        </span>
        <span
          className="text-[24px] font-bold text-[var(--color-primary)] transition-transform duration-200 ease-out"
          style={{ transform: isOpen ? 'rotate(45deg)' : 'rotate(0)' }}
          aria-hidden="true"
        >
          +
        </span>
      </button>
      {isOpen && (
        <div
          id={`${item.id}-panel`}
          role="region"
          className="border-t border-[var(--color-border)] px-[32px] pb-[20px] pt-[16px] text-[13px] leading-[1.5] text-[var(--color-text)]"
        >
          {item.answer}
        </div>
      )}
    </li>
  );
}

export function FaqContactCta() {
  return (
    <section
      className="flex h-[200px] items-center justify-center gap-[40px] bg-[var(--color-bg)] px-[80px]"
      data-component-id="CMP-R001.C004-LND-FAQContactCTA"
    >
      <div className="flex max-w-[780px] flex-1 flex-col gap-[8px]">
        <h2 className="font-[family-name:var(--font-display)] text-[22px] font-bold text-[var(--color-primary)]">
          ¿No encuentras tu pregunta?
        </h2>
        <p className="text-[13px] text-[var(--color-text)]">
          Contacta con nuestro equipo y te respondemos en &lt;24h laborables.
        </p>
      </div>
      <a
        href={ROUTES.landing.contact()}
        className="flex h-[48px] w-[200px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[15px] font-semibold text-white transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
      >
        Contactar soporte
      </a>
    </section>
  );
}
