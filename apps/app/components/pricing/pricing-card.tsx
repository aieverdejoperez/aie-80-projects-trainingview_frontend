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
      className={`relative flex h-[720px] ${widthClass} flex-col rounded-[var(--radius-xl)] bg-[var(--color-surface)] p-8 ${
        featured
          ? 'border-[2px] border-[var(--color-primary)] shadow-[0_24px_48px_0_rgba(26,38,77,0.12)]'
          : 'border border-[var(--color-border)]'
      }`}
      data-component-id="CMP-R001.C002-PricingCard"
      data-plan={plan.slug}
    >
      {plan.badge && (
        <span className="absolute -top-[14px] right-[28px] flex h-[28px] items-center rounded-lg bg-[var(--color-primary)] px-3 text-2xs font-semibold uppercase tracking-widest text-[var(--color-text-strong)]">
          {plan.badge}
        </span>
      )}

      <div className="flex flex-col gap-2">
        <h3 className="text-xl font-semibold text-[color:var(--color-text-strong)]">{plan.name}</h3>
        <p className="text-base leading-[18px] text-[var(--color-text-muted)]">{plan.tagline}</p>
      </div>

      <div className="mt-6 flex items-baseline gap-1.5">
        <span className="font-[family-name:var(--font-display)] text-5xl font-bold leading-none text-[color:var(--color-text-strong)]">
          {price}
        </span>
        <span className="text-sm text-[var(--color-text-muted)]">{suffix}</span>
      </div>

      <Link
        href={plan.ctaHref}
        className={`mt-6 flex h-[48px] items-center justify-center rounded-[var(--radius-md)] px-6 text-md font-semibold transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
          featured
            ? 'bg-[var(--color-primary)] text-[var(--color-text-strong)] hover:bg-[var(--color-primary-deep)]'
            : 'border-[1.5px] border-[var(--color-primary)] bg-[var(--color-surface)] text-[color:var(--color-text-strong)] hover:bg-[var(--color-primary)]/5'
        }`}
      >
        {plan.ctaLabel}
      </Link>

      <div className="my-6 h-px bg-[var(--color-border)]" />

      <ul className="flex flex-col gap-3">
        {plan.features.map((f) => (
          <li
            key={f}
            className="flex items-start gap-2.5 text-sm leading-[18px] text-[var(--color-text)]"
          >
            <span
              className="mt-0.5 flex h-[16px] w-[16px] shrink-0 items-center justify-center rounded-full bg-[var(--color-training)]/12 text-[var(--color-training)]"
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
