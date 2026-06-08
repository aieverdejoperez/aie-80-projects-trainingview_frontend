// CMP-R001.C001-LND-Pricing — réplica fiel del Figma Sec-Pricing (11139:256).
// h≈711 · bg var(--color-bg) · py-120 px-80 · header (chip PRECIOS + H2 display + subhead) · grid 3 planes.
// FREE / PRO / ELITE. El PRO destacado: card con tinte acento (--color-primary/10) + borde acento + badge "POPULAR"
// arriba a la izquierda + ligeramente elevado (md:-mt-7). Checks con icono <Icon name="check"> en color text-strong.
// CTAs: PRO lime relleno (ELEGIR PRO); FREE/ELITE outline.

import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { Icon } from '@/shared/ui';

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
    <section
      className="flex flex-col items-center gap-16 bg-[var(--color-bg)] px-6 py-[120px] md:px-12 lg:px-20"
      id="precios"
      data-component-id="CMP-R001.C001-LND-Pricing"
      data-figma-node="11139:256"
    >
      <header className="flex w-full max-w-[880px] flex-col items-center gap-4">
        <span className="inline-flex items-center justify-center rounded-full bg-[var(--color-accent)] px-3 py-1 text-2xs font-bold tracking-widest text-[var(--color-primary-deep)]">
          PRECIOS
        </span>
        <h2 className="w-full max-w-[880px] text-center font-[family-name:var(--font-display)] text-5xl font-bold leading-[52px] text-[color:var(--color-text-strong)]">
          Empieza gratis. Crece cuando quieras.
        </h2>
        <p className="w-full max-w-[720px] text-center text-md leading-[26px] text-[var(--color-text)]">
          Sin tarjeta para empezar. 14 días de Premium gratis.
        </p>
      </header>

      <div className="grid w-full max-w-[1280px] grid-cols-1 items-start gap-6 md:grid-cols-3">
        {PLANS.map((plan, idx) => (
          <article
            key={plan.name}
            className={`relative flex w-full flex-col gap-6 rounded-[var(--radius-xl)] p-8 motion-safe:tv-fade-up ${
              plan.featured
                ? 'border-[2px] border-[var(--color-primary)] bg-[var(--color-primary)]/10 shadow-[var(--shadow-lg)] md:-mt-7'
                : 'border border-[var(--color-border)] bg-[var(--color-surface)]'
            }`}
            style={{ animationDelay: `${idx * 60}ms` }}
          >
            <div className="flex flex-col gap-4">
              {plan.badge && (
                <span className="inline-flex w-fit items-center rounded-full bg-[var(--color-primary)] px-3 py-1 text-2xs font-bold uppercase tracking-widest text-[var(--color-on-primary)]">
                  {plan.badge}
                </span>
              )}
              <h3 className="text-md font-bold uppercase tracking-wide text-[color:var(--color-text-strong)]">
                {plan.name}
              </h3>
              <div className="flex items-baseline gap-1.5">
                <span className="font-[family-name:var(--font-display)] text-5xl font-bold leading-none text-[color:var(--color-text-strong)]">
                  {plan.price}
                </span>
                <span className="text-sm text-[var(--color-text-muted)]">/mes</span>
              </div>
            </div>

            <ul className="flex flex-col gap-3">
              {plan.features.map((f) => (
                <li
                  key={f}
                  className="flex items-start gap-3 text-base leading-normal text-[var(--color-text)]"
                >
                  <Icon
                    name="check"
                    size={18}
                    className="mt-0.5 shrink-0 text-[color:var(--color-text-strong)]"
                    strokeWidth={2.5}
                  />
                  <span>{f}</span>
                </li>
              ))}
            </ul>

            <Link
              href={ROUTES.auth.signUp()}
              className={`mt-auto flex h-[44px] items-center justify-center rounded-full px-6 text-md font-semibold transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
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
    </section>
  );
}
