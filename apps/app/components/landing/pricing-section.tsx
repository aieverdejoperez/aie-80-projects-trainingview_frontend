// CMP-R001.C001-LND-Pricing — sección de precios inline en la landing.
// Mismo lenguaje visual que features.tsx: bg-[var(--color-bg)] · header chip + H2 display + subhead · grid de cards.
// 3 planes (Free/Pro/Elite); el Pro destacado con borde acento + badge "POPULAR".
// Cards estilo features.tsx: border var(--color-border) · bg surface · rounded-xl · p-8.

import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';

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
    features: ['1 deporte', 'Historial 30 días', 'Comunidad'],
    ctaLabel: 'Elegir',
    featured: false,
  },
  {
    name: 'PRO',
    price: '€9',
    features: [
      'Deportes ilimitados',
      'Analítica avanzada',
      'Planes con SIKU AI',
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
    >
      <header className="flex w-full max-w-[880px] flex-col items-center gap-4">
        <span className="inline-flex items-center justify-center rounded-full bg-[var(--color-accent)] px-3 py-1 text-2xs font-bold text-[var(--color-primary-deep)]">
          PRECIOS
        </span>
        <h2 className="w-full max-w-[880px] text-center font-[family-name:var(--font-display)] text-5xl font-bold leading-[52px] text-[color:var(--color-text-strong)]">
          Empieza gratis. Crece cuando quieras.
        </h2>
        <p className="w-full max-w-[720px] text-center text-md leading-[26px] text-[var(--color-text)]">
          Un plan para cada etapa: del primer entrenamiento al rendimiento de élite. Sin
          permanencia, cambia o cancela cuando quieras.
        </p>
      </header>

      <div className="grid w-full max-w-[1280px] grid-cols-1 items-stretch gap-6 md:grid-cols-3">
        {PLANS.map((plan, idx) => (
          <article
            key={plan.name}
            className={`relative flex w-full flex-col gap-6 rounded-[var(--radius-xl)] bg-[var(--color-surface)] p-8 motion-safe:tv-fade-up ${
              plan.featured
                ? 'border-[2px] border-[var(--color-primary)] shadow-[var(--shadow-lg)]'
                : 'border border-[var(--color-border)]'
            }`}
            style={{ animationDelay: `${idx * 60}ms` }}
          >
            {plan.badge && (
              <span className="absolute -top-[14px] right-[28px] flex h-[28px] items-center rounded-[var(--radius-lg)] bg-[var(--color-primary)] px-3 text-2xs font-semibold uppercase tracking-widest text-[var(--color-on-primary)]">
                {plan.badge}
              </span>
            )}

            <div className="flex flex-col gap-2">
              <h3 className="text-xl font-bold text-[color:var(--color-text-strong)]">
                {plan.name}
              </h3>
              <div className="flex items-baseline gap-1.5">
                <span className="font-[family-name:var(--font-display)] text-5xl font-bold leading-none text-[color:var(--color-text-strong)]">
                  {plan.price}
                </span>
                <span className="text-sm text-[var(--color-text-muted)]">/mes</span>
              </div>
            </div>

            <Link
              href={ROUTES.auth.signUp()}
              className={`flex h-[48px] items-center justify-center rounded-[var(--radius-md)] px-6 text-md font-semibold transition-colors duration-150 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 ${
                plan.featured
                  ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] hover:bg-[var(--color-primary-deep)]'
                  : 'border-[1.5px] border-[var(--color-primary)] bg-[var(--color-surface)] text-[color:var(--color-text-strong)] hover:bg-[var(--color-primary)]/5'
              }`}
            >
              {plan.ctaLabel}
            </Link>

            <div className="h-px bg-[var(--color-border)]" />

            <ul className="flex flex-col gap-3">
              {plan.features.map((f) => (
                <li
                  key={f}
                  className="flex items-start gap-2.5 text-base leading-normal text-[var(--color-text)]"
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
        ))}
      </div>
    </section>
  );
}
