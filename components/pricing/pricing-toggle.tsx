'use client';

import type { BillingInterval } from '@/lib/data/pricing';

// CMP-R001.C002-PricingMonthlyAnnualToggle — Toggle billing en el Hero.
// Layout: 360×52 radius 26 padding 6 · btn Mensual 160×40 · btn Anual 180×40 con badge -17%.

interface PricingMonthlyAnnualToggleProps {
  interval: BillingInterval;
  onChange: (i: BillingInterval) => void;
}

export function PricingMonthlyAnnualToggle({ interval, onChange }: PricingMonthlyAnnualToggleProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Intervalo de facturación"
      className="flex h-[52px] w-[360px] items-center gap-0 rounded-[26px] border border-[#e5e5e5] bg-[#fbfbf9] p-[6px]"
      data-component-id="CMP-R001.C002-PricingMonthlyAnnualToggle"
    >
      <button
        type="button"
        role="radio"
        aria-checked={interval === 'monthly'}
        onClick={() => onChange('monthly')}
        className={`flex h-[40px] w-[160px] items-center justify-center rounded-[20px] text-[14px] font-semibold transition-colors duration-150 ease-out ${
          interval === 'monthly'
            ? 'bg-[#1e3575] text-white'
            : 'text-[#404040] hover:text-[#1e3575]'
        } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40`}
      >
        Mensual
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={interval === 'annual'}
        onClick={() => onChange('annual')}
        className={`flex h-[40px] w-[180px] items-center justify-center gap-2 rounded-[20px] text-[14px] font-semibold transition-colors duration-150 ease-out ${
          interval === 'annual'
            ? 'bg-[#1e3575] text-white'
            : 'text-[#404040] hover:text-[#1e3575]'
        } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1e3575]/40`}
      >
        Anual
        <span
          className={`flex h-[18px] items-center rounded-[9px] px-[8px] text-[10px] font-bold ${
            interval === 'annual' ? 'bg-[#0d9488] text-white' : 'bg-[#5eead4] text-[#142452]'
          }`}
        >
          -17%
        </span>
      </button>
    </div>
  );
}
