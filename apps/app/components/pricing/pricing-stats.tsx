import { PRICING_STATS } from '@/lib/data/pricing';
import { Star } from 'lucide-react';

// CMP-R001.C002-Stats — banda "Miles ya entrenan con TrainingView" (Figma 13394:7080).
// 4 métricas: valor grande (display) + label. Responsive 2→4 columnas.

export function PricingStats() {
  return (
    <div
      className="flex w-full max-w-[1280px] flex-col items-center gap-10"
      data-component-id="CMP-R001.C002-Stats"
      data-figma-node="13394:7080"
    >
      <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[var(--color-training)]">
        Miles ya entrenan con TrainingView
      </span>
      <div className="grid w-full grid-cols-2 gap-8 md:grid-cols-4">
        {PRICING_STATS.map((s) => (
          <div key={s.label} className="flex flex-col items-center gap-1.5 text-center">
            <span className="flex items-center gap-1 font-[family-name:var(--font-display)] text-4xl font-bold leading-none text-[color:var(--color-text-strong)] lg:text-5xl">
              {s.value}
              {s.star && (
                <Star
                  size={26}
                  strokeWidth={1.6}
                  fill="currentColor"
                  aria-hidden="true"
                  className="text-[var(--color-primary-deep)]"
                />
              )}
            </span>
            <span className="text-sm text-[var(--color-text-muted)]">{s.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
