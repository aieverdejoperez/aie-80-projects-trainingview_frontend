'use client';

import { useMemo, useState } from 'react';
import { type FaqCategory, FAQ_CATEGORIES, FAQ_ITEMS, type FaqItem } from '@/lib/data/faq';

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
      className="flex h-[440px] flex-col items-center justify-center gap-[20px] bg-[#fbfbf9] px-[80px]"
      data-component-id="CMP-R001.C004-LND-FAQHero"
      data-figma-node="8464:18"
    >
      <span className="font-mono text-[12px] font-semibold uppercase tracking-[0.16em] text-[#1e3575]">
        FAQ
      </span>
      <h1 className="max-w-[28ch] text-center font-[family-name:var(--font-display)] text-[44px] font-bold leading-[1.15] text-[#1e3575]">
        Preguntas frecuentes
      </h1>
      <p className="max-w-[80ch] text-center text-[15px] leading-[1.55] text-[#404040]">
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
      return (
        item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q)
      );
    });
  }, [query, activeCategory]);

  return (
    <>
      <section
        className="flex flex-col items-center bg-[#fbfbf9] px-[80px] pb-[40px]"
        data-component-id="CMP-R001.C004-LND-FAQSearchBar"
      >
        <form
          onSubmit={(e) => e.preventDefault()}
          className="flex h-[56px] w-[640px] items-center gap-[8px] rounded-[12px] border border-[#e5e5e5] bg-white pl-[20px] pr-[8px]"
        >
          <span aria-hidden="true" className="text-[18px] text-[#737373]">
            🔍
          </span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Busca tu pregunta..."
            aria-label="Buscar en preguntas frecuentes"
            className="flex-1 bg-transparent text-[14px] text-[#171717] placeholder:text-[#a3a3a3] focus-visible:outline-none"
          />
          <button
            type="submit"
            className="flex h-[40px] w-[140px] items-center justify-center rounded-[8px] bg-[#1e3575] text-[14px] font-semibold text-white transition-colors duration-150 ease-out hover:bg-[#0F1E4D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40"
          >
            Buscar
          </button>
        </form>
      </section>

      <section
        className="flex flex-col items-center bg-white px-[80px] py-[24px]"
        data-component-id="CMP-R001.C004-LND-FAQCategoryChips"
      >
        <ul role="tablist" aria-label="Filtrar por categoría" className="flex w-full max-w-[1280px] flex-wrap items-center justify-center gap-[8px]">
          {FAQ_CATEGORIES.map((c) => {
            const active = c.id === activeCategory;
            return (
              <li key={c.id}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveCategory(c.id)}
                  className={`flex h-[32px] items-center rounded-[8px] px-[14px] text-[12px] font-semibold transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40 ${
                    active
                      ? 'bg-[#1e3575] text-white'
                      : 'border border-[#e5e5e5] bg-white text-[#404040] hover:border-[#1e3575]/40'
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
        className="flex flex-col items-center bg-white px-[80px] pb-[80px] pt-[24px]"
        data-component-id="CMP-R001.C004-LND-FAQList"
      >
        {filtered.length === 0 ? (
          <p className="max-w-[60ch] text-center text-[14px] text-[#737373]">
            No se han encontrado preguntas para «{query}». Prueba con otra palabra o cambia
            la categoría.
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

function FaqItemRow({ item, isOpen, onToggle }: { item: FaqItem; isOpen: boolean; onToggle: () => void }) {
  return (
    <li
      className="overflow-hidden rounded-[12px] border border-[#e5e5e5] bg-white"
      data-component-id="CMP-R001.C004-LND-FAQItem"
      data-faq-id={item.id}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-controls={`${item.id}-panel`}
        className="flex w-full items-start gap-[16px] px-[32px] py-[20px] text-left transition-colors duration-150 ease-out hover:bg-[#fbfbf9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40"
      >
        <span className="flex h-[20px] w-[52px] shrink-0 items-center justify-center rounded-[4px] bg-[#5eead4] text-[12px] font-bold text-[#142452]">
          {CATEGORY_LABEL[item.category]}
        </span>
        <span className="flex-1 text-[17px] font-bold text-[#1e3575]">{item.question}</span>
        <span
          className="text-[24px] font-bold text-[#1e3575] transition-transform duration-200 ease-out"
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
          className="border-t border-[#e5e5e5] px-[32px] pb-[20px] pt-[16px] text-[13px] leading-[1.5] text-[#404040]"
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
      className="flex h-[200px] items-center justify-center gap-[40px] bg-[#fbfbf9] px-[80px]"
      data-component-id="CMP-R001.C004-LND-FAQContactCTA"
    >
      <div className="flex max-w-[780px] flex-1 flex-col gap-[8px]">
        <h2 className="font-[family-name:var(--font-display)] text-[22px] font-bold text-[#1e3575]">
          ¿No encuentras tu pregunta?
        </h2>
        <p className="text-[13px] text-[#404040]">
          Contacta con nuestro equipo y te respondemos en &lt;24h laborables.
        </p>
      </div>
      <a
        href="/contact"
        className="flex h-[48px] w-[200px] items-center justify-center rounded-[8px] bg-[#1e3575] text-[15px] font-semibold text-white transition-colors duration-150 ease-out hover:bg-[#0F1E4D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40"
      >
        Contactar soporte
      </a>
    </section>
  );
}
