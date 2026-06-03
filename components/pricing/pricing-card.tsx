import {
  type BillingInterval,
  type PricingPlan,
  formatPrice,
  getPriceSuffix,
} from '@/lib/data/pricing';
import { Link } from '@/lib/i18n/link';

// CMP-R001.C002-PricingCard — réplica fiel de las cards Figma 8458:301/334/373 (etc).
// Layout: 410×720 radius xl padding 32. Featured: border 2px navy + scale 1.02 + shadow-lg + badge top-right.
// Single card variant: 600×720 (used in Health).

interface PricingCardProps {
  plan: PricingPlan;
  interval: BillingInterval;
  variant?: 'standard' | 'wide';
}

export function PricingCard({ plan, interval, variant = 'standard' }: PricingCardProps) {
  const featured = plan.badge !== null;
  const price = formatPrice(plan, interval);
  const suffix = getPriceSuffix(plan, interval);
  const widthClass = variant === 'wide' ? 'w-[600px]' : 'w-[410px]';

  return (
    <article
      className={`relative flex h-[720px] ${widthClass} flex-col rounded-[var(--radius-xl)] bg-[var(--color-surface)] p-[32px] ${
        featured
          ? 'border-[2px] border-[var(--color-primary)] shadow-[0_24px_48px_0_rgba(26,38,77,0.12)]'
          : 'border border-[var(--color-border)]'
      }`}
      data-component-id="CMP-R001.C002-PricingCard"
      data-plan={plan.slug}
    >
      {plan.badge && (
        <span className="absolute -top-[14px] right-[28px] flex h-[28px] items-center rounded-[14px] bg-[var(--color-primary)] px-[12px] text-[11px] font-semibold uppercase tracking-[0.08em] text-white">
          {plan.badge}
        </span>
      )}

      <div className="flex flex-col gap-[8px]">
        <h3 className="text-[22px] font-semibold text-[var(--color-primary)]">{plan.name}</h3>
        <p className="text-[14px] leading-[18px] text-[var(--color-text-muted)]">{plan.tagline}</p>
      </div>

      <div className="mt-[24px] flex items-baseline gap-[6px]">
        <span className="font-[family-name:var(--font-display)] text-[44px] font-bold leading-none text-[var(--color-primary)]">
          {price}
        </span>
        <span className="text-[13px] text-[var(--color-text-muted)]">{suffix}</span>
      </div>

      <Link
        href={plan.ctaHref}
        className={`mt-[24px] flex h-[48px] items-center justify-center rounded-[var(--radius-md)] px-[24px] text-[15px] font-semibold transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
          featured
            ? 'bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-deep)]'
            : 'border-[1.5px] border-[var(--color-primary)] bg-[var(--color-surface)] text-[var(--color-primary)] hover:bg-[var(--color-primary)]/5'
        }`}
      >
        {plan.ctaLabel}
      </Link>

      <div className="my-[24px] h-px bg-[var(--color-border)]" />

      <ul className="flex flex-col gap-[12px]">
        {plan.features.map((f) => (
          <li
            key={f}
            className="flex items-start gap-[10px] text-[13px] leading-[18px] text-[var(--color-text)]"
          >
            <span
              className="mt-[2px] flex h-[16px] w-[16px] shrink-0 items-center justify-center rounded-full bg-[var(--color-training)]/12 text-[var(--color-training)]"
              aria-hidden="true"
            >
              ✓
            </span>
            <span>{f}</span>
          </li>
        ))}
      </ul>
    </article>
  );
}
