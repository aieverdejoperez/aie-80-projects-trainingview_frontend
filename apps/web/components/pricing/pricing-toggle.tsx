'use client';

import type { BillingInterval } from '@/lib/data/pricing';

// CMP-R001.C002-PricingMonthlyAnnualToggle — Toggle billing en el Hero.
// Layout: 360×52 radius 26 padding 6 · btn Mensual 160×40 · btn Anual 180×40 con badge -17%.

interface PricingMonthlyAnnualToggleProps {
  interval: BillingInterval;
  onChange: (i: BillingInterval) => void;
}

export function PricingMonthlyAnnualToggle({
  interval,
  onChange,
}: PricingMonthlyAnnualToggleProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Intervalo de facturación"
      className="flex h-[52px] w-full max-w-[360px] items-center gap-0 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg)] p-1.5"
      data-component-id="CMP-R001.C002-PricingMonthlyAnnualToggle"
    >
      {/* biome-ignore lint/a11y/useSemanticElements: control segmentado. El patron
          WAI-ARIA correcto aqui es radiogroup + role="radio" con aria-checked; un
          <input type="radio"> no puede llevar el estilo de pastilla sin envolverlo
          en un label y rehacer el componente. */}
      <button
        type="button"
        role="radio"
        aria-checked={interval === 'monthly'}
        onClick={() => onChange('monthly')}
        className={`flex h-[40px] flex-1 items-center justify-center rounded-xl text-base font-semibold transition-colors duration-150 ease-out ${
          interval === 'monthly'
            ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
            : 'text-[var(--color-text)] hover:text-[color:var(--color-text-strong)]'
        } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40`}
      >
        Mensual
      </button>
      {/* biome-ignore lint/a11y/useSemanticElements: ver la nota del boton anterior. */}
      <button
        type="button"
        role="radio"
        aria-checked={interval === 'annual'}
        onClick={() => onChange('annual')}
        className={`flex h-[40px] flex-1 items-center justify-center gap-2 rounded-xl text-base font-semibold transition-colors duration-150 ease-out ${
          interval === 'annual'
            ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
            : 'text-[var(--color-text)] hover:text-[color:var(--color-text-strong)]'
        } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40`}
      >
        Anual
        <span
          className={`flex h-[18px] items-center rounded-md px-2 text-2xs font-bold ${
            interval === 'annual'
              ? 'bg-[var(--color-training)] text-[color:var(--color-surface)]'
              : 'bg-[var(--color-accent)] text-[var(--color-on-primary)]'
          }`}
        >
          -17%
        </span>
      </button>
    </div>
  );
}
