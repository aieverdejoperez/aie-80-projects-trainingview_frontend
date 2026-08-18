'use client';

import { PRICING_FAQ } from '@/lib/data/pricing';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';

// CMP-R001.C002-PricingFAQ — accordion 5 items 880×72 gap 12 (Figma 8458:469).

export function PricingFAQ() {
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <section
      className="flex w-full max-w-[820px] flex-col items-center gap-8"
      data-component-id="CMP-R001.C002-PricingFAQ"
      data-figma-node="13454:7174"
    >
      <header className="flex flex-col items-center gap-3 text-center">
        <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-olive)]">
          Preguntas frecuentes
        </span>
        <h2 className="font-[family-name:var(--font-display)] text-3xl font-bold text-[color:var(--color-text-strong)] sm:text-4xl">
          ¿Aún tienes dudas?
        </h2>
      </header>
      <ul className="flex w-full flex-col gap-3">
        {PRICING_FAQ.map((item) => {
          const isOpen = openId === item.id;
          return (
            <li
              key={item.id}
              className="flex w-full flex-col rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)]"
            >
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : item.id)}
                aria-expanded={isOpen}
                aria-controls={`${item.id}-panel`}
                className="flex min-h-[72px] w-full items-center justify-between gap-4 px-6 py-4 text-left text-md font-semibold text-[color:var(--color-text-strong)] transition-colors duration-150 ease-out hover:bg-[var(--color-bg)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
              >
                {item.question}
                <ChevronDown
                  size={18}
                  className="shrink-0 text-[color:var(--color-text-strong)] transition-transform duration-200 ease-out"
                  style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0)' }}
                  aria-hidden="true"
                />
              </button>
              {isOpen && (
                <div
                  id={`${item.id}-panel`}
                  role="region"
                  className="px-6 pb-5 text-base leading-normal text-[var(--color-text)]"
                >
                  {item.answer}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
