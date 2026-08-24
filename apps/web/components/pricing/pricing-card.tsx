import { Icon } from '@/components/ui/icon';
import {
  type BillingInterval,
  type PricingPlan,
  formatPrice,
  getPriceSuffix,
} from '@/lib/data/pricing';
import { Link } from '@/lib/i18n/link';

// CMP-R001.C002-PricingCard — fiel al rediseño Figma 13419:7092/7121/7157.
// Estructura: label olive · precio (€X /mes) · tagline · lista incluidos(✓ círculo lima)/
// excluidos(✕ círculo gris) · botón abajo. Destacado (PRO) = borde lima + botón lima.

interface PricingCardProps {
  plan: PricingPlan;
  interval: BillingInterval;
  variant?: 'standard' | 'wide';
}

export function PricingCard({ plan, interval, variant = 'standard' }: PricingCardProps) {
  const featured = plan.badge !== null;
  const price = formatPrice(plan, interval);
  const suffix = getPriceSuffix(plan, interval);
  const maxWidthClass = variant === 'wide' ? 'max-w-[600px]' : 'max-w-[400px]';
  const items = plan.featureMatrix ?? plan.features.map((label) => ({ label, included: true }));

  return (
    <article
      className={`relative flex w-full ${maxWidthClass} flex-col gap-5 rounded-[var(--radius-xl)] p-8 ${
        featured
          ? 'border-[1.5px] border-[var(--color-primary)] bg-[var(--color-accent-soft)] shadow-[var(--shadow-lg)]'
          : 'border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[var(--shadow-sm)]'
      }`}
      data-component-id="CMP-R001.C002-PricingCard"
      data-plan={plan.slug}
    >
      {plan.badge && (
        <span className="flex h-[26px] w-fit items-center rounded-full bg-[var(--color-primary)] px-3 text-2xs font-semibold uppercase tracking-widest text-[var(--color-on-primary)]">
          {plan.badge}
        </span>
      )}

      <div className="flex flex-col gap-3">
        <span className="text-xs font-semibold uppercase tracking-widest text-[var(--color-olive)]">
          {plan.name}
        </span>
        <div className="flex items-baseline gap-1.5">
          <span className="font-[family-name:var(--font-display)] text-5xl font-extrabold leading-none tracking-tight text-[color:var(--color-text-strong)]">
            {price}
          </span>
          <span className="text-base text-[var(--color-text-muted)]">{suffix}</span>
        </div>
        <p
          className={`text-sm leading-normal ${featured ? 'text-[color:var(--color-text-strong)]' : 'text-[var(--color-text-muted)]'}`}
        >
          {plan.tagline}
        </p>
      </div>

      <ul className="flex flex-1 flex-col gap-3.5">
        {items.map((it) => (
          <li
            key={it.label}
            className="flex items-center gap-3 text-sm leading-snug text-[var(--color-text-muted)]"
          >
            <span
              aria-hidden="true"
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-2xs font-bold ${
                it.included
                  ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                  : 'bg-[var(--color-border)] text-[var(--color-text-faint)]'
              }`}
            >
              <Icon name={it.included ? 'check' : 'x'} size={11} strokeWidth={3} />
            </span>
            <span>{it.label}</span>
          </li>
        ))}
      </ul>

      <Link
        href={plan.ctaHref}
        className={`flex h-12 items-center justify-center rounded-full px-6 text-sm font-semibold transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
          featured
            ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-deep)]'
            : 'border-[1.5px] border-[var(--color-border)] text-[color:var(--color-text-strong)] hover:border-[var(--color-text-strong)]'
        }`}
      >
        {plan.ctaLabel}
      </Link>
    </article>
  );
}
