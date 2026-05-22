'use client';

import { type PricingSegment, SEGMENTS_ORDER, SEGMENT_LABELS } from '@/lib/data/pricing';

// CMP-R001.C002-PricingTabsBar — réplica fiel del PHero tabs en Figma C012/C013/C014.
// Layout: 880×48 radius 24 padding 6 · 4 tabs gap 0.

interface PricingTabsBarProps {
  active: PricingSegment;
  onChange: (s: PricingSegment) => void;
}

export function PricingTabsBar({ active, onChange }: PricingTabsBarProps) {
  return (
    <div
      role="tablist"
      aria-label="Segmento de plan"
      className="flex h-[48px] w-[880px] items-center gap-0 rounded-[24px] border border-[var(--color-border)] bg-[var(--color-bg)] p-[6px]"
      data-component-id="CMP-R001.C002-PricingTabsBar"
    >
      {SEGMENTS_ORDER.map((seg) => {
        const isActive = seg === active;
        return (
          <button
            key={seg}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(seg)}
            className={`flex h-[36px] flex-1 items-center justify-center rounded-[18px] text-[13px] font-semibold transition-colors duration-150 ease-out ${
              isActive
                ? 'bg-[var(--color-primary)] text-white'
                : 'bg-transparent text-[var(--color-text)] hover:text-[var(--color-primary)]'
            } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40`}
          >
            {SEGMENT_LABELS[seg]}
          </button>
        );
      })}
    </div>
  );
}
