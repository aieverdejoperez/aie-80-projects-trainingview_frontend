// CMP-R001.C001-LND-Pricing — réplica fiel del Figma Sec-Pricing (13960:8761).
// Sec: bg var(--color-bg) · py-80 px-48 · gap-40 · header (eyebrow PRECIOS texto plano + H2 38px + subhead 18px) · grid 3 planes.
// FREE / PRO / ELITE. PRO destacado: bg primary-soft (#f8ffd6) + borde lima 1.5px + badge "POPULAR"
// arriba a la izquierda + más alto por mayor padding vertical (py-[34px] vs p-[28px], no negative margin).
// Precio 44px extrabold/track--1.32. FREE/ELITE con sombra suave (shadow-md); PRO con shadow-lg.
// Checks <Icon name="check"> sobre texto muted. CTAs: PRO lima relleno (ELEGIR PRO); FREE/ELITE outline oscuro.

import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { Icon, SectionHeader, SectionShell } from '@/shared/ui';

interface Plan {
  name: string;
  price: string;
  features: string[];
  ctaLabel: string;
  featured: boolean;
  badge?: string;
}

const PLANS: Plan[] = [
  {
    name: 'FREE',
    price: '€0',
    features: ['1 deporte activo', 'Historial de 30 días', 'Comunidad y feed'],
    ctaLabel: 'Elegir',
    featured: false,
  },
  {
    name: 'PRO',
    price: '€9',
    features: [
      'Deportes ilimitados',
      'Analítica avanzada',
      'Planes y calendario',
      'Soporte prioritario',
    ],
    ctaLabel: 'ELEGIR PRO',
    featured: true,
    badge: 'POPULAR',
  },
  {
    name: 'ELITE',
    price: '€19',
    features: [
      'Todo lo de Pro',
      'Coach 1:1 mensual',
      'Integración dispositivos',
      'Informes a medida',
    ],
    ctaLabel: 'Elegir',
    featured: false,
  },
];

export function PricingSection() {
  return (
    <SectionShell
      id="precios"
      className="bg-[var(--color-surface)]"
      data-component-id="CMP-R001.C001-LND-Pricing"
      data-figma-node="13960:8761"
    >
      <SectionHeader
        eyebrow="PRECIOS"
        title="Empieza gratis. Crece cuando quieras."
        subtitle="Sin tarjeta para empezar. 14 días de Premium gratis."
      />

      <div className="grid w-full grid-cols-1 items-start gap-6 md:grid-cols-3">
        {PLANS.map((plan, idx) => (
          <article
            key={plan.name}
            className={`relative flex h-full w-full flex-col gap-[18px] rounded-[var(--radius-xl)] motion-safe:tv-fade-up ${
              plan.featured
                ? 'border-[1.5px] border-[var(--color-primary)] bg-[var(--color-primary-soft)] px-7 py-[34px] shadow-[var(--shadow-lg)]'
                : 'border border-[var(--color-border)] bg-[var(--color-surface)] p-7 shadow-[var(--shadow-md)]'
            }`}
            style={{ animationDelay: `${idx * 60}ms` }}
          >
            {plan.badge && (
              <span className="inline-flex w-fit items-center rounded-full bg-[var(--color-primary)] px-3 py-1 text-2xs font-semibold uppercase tracking-[1px] text-[var(--color-on-primary)]">
                {plan.badge}
              </span>
            )}
            <h3 className="text-sm font-semibold uppercase tracking-[1px] text-[var(--color-text-muted)]">
              {plan.name}
            </h3>
            <div className="flex items-baseline gap-1">
              <span className="font-[family-name:var(--font-display)] text-[44px] font-extrabold leading-none tracking-[-1.32px] text-[color:var(--color-text-strong)]">
                {plan.price}
              </span>
              <span className="text-base text-[var(--color-text-muted)]">/mes</span>
            </div>

            <ul className="flex flex-col gap-3 pb-1.5 pt-1">
              {plan.features.map((f) => (
                <li
                  key={f}
                  className="flex items-center gap-2.5 text-md leading-normal text-[var(--color-text)]"
                >
                  <Icon
                    name="check"
                    size={18}
                    className="shrink-0 text-[color:var(--color-text-strong)]"
                    strokeWidth={2.5}
                  />
                  <span className="flex-1">{f}</span>
                </li>
              ))}
            </ul>

            <Link
              href={ROUTES.auth.signUp()}
              className={`mt-auto flex w-full items-center justify-center rounded-full px-6 py-[13px] text-base font-semibold transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
                plan.featured
                  ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-deep)]'
                  : 'border-[1.5px] border-[var(--color-text-strong)] bg-transparent text-[color:var(--color-text-strong)] hover:bg-[var(--color-text-strong)]/5'
              }`}
            >
              {plan.ctaLabel}
            </Link>
          </article>
        ))}
      </div>
    </SectionShell>
  );
}
