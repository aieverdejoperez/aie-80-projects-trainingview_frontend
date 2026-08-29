'use client';

// CMP-R001.C001-LND-Pricing — Figma Sec-Pricing (13960:8761).
// Actualizado: más features por plan, toggle anual/mensual, garantía, posicionamiento claro.

import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { Icon, SectionHeader, SectionShell } from '@/shared/ui';
import { useState } from 'react';

interface Plan {
  name: string;
  monthlyPrice: string;
  annualPrice: string;
  priceSuffix: string;
  tagline: string;
  forWho: string;
  features: string[];
  ctaLabel: string;
  ctaHref: string;
  featured: boolean;
  badge?: string;
}

const PLANS: Plan[] = [
  {
    name: 'FREE',
    monthlyPrice: '€0',
    annualPrice: '€0',
    priceSuffix: 'para siempre',
    tagline: 'Para empezar sin compromisos',
    forWho: 'Ideal si quieres probar TrainingView sin tarjeta.',
    features: [
      '1 deporte activo',
      'Historial de 30 días',
      'Sincronización Garmin / Strava',
      'Seguimiento de sesiones',
      'Feed de comunidad',
    ],
    ctaLabel: 'Empezar gratis',
    ctaHref: ROUTES.auth.signUp(),
    featured: false,
  },
  {
    name: 'PRO',
    monthlyPrice: '€9',
    annualPrice: '€7',
    priceSuffix: '/mes',
    tagline: 'El copiloto que necesitas',
    forWho: 'Para atletas que quieren entrenar de forma inteligente.',
    features: [
      'Deportes ilimitados (8)',
      'SIKU AI — análisis y recomendaciones diarias',
      'Calendario inteligente con ajuste automático',
      'Analítica completa: Carga NM/CV/MET, potencia',
      'Sincronización ilimitada de dispositivos',
      'Soporte prioritario en español',
    ],
    ctaLabel: 'Elegir PRO',
    ctaHref: ROUTES.auth.signUp(),
    featured: true,
    badge: 'POPULAR',
  },
  {
    name: 'ELITE',
    monthlyPrice: '€19',
    annualPrice: '€15',
    priceSuffix: '/mes',
    tagline: 'IA avanzada + coach humano',
    forWho: 'Para atletas serios que quieren el máximo nivel sin gastar €200/mes en coach.',
    features: [
      'Todo lo incluido en PRO',
      'SIKU AI avanzado — ajuste automático de plan',
      'Sesión mensual 1:1 con coach certificado',
      'Informes de temporada a medida',
      'Exportación avanzada + API access',
      'Acceso anticipado a nuevas funciones',
    ],
    ctaLabel: 'Elegir ELITE',
    ctaHref: ROUTES.auth.signUp(),
    featured: false,
  },
];

export function PricingSection() {
  const [annual, setAnnual] = useState(false);

  return (
    <SectionShell
      id="precios"
      className="bg-[var(--color-surface)]"
      data-component-id="CMP-R001.C001-LND-Pricing"
      data-figma-node="13960:8761"
    >
      <SectionHeader
        eyebrow="Precios"
        title="El precio de tu café. El nivel de tu coach."
        subtitle="Sin tarjeta para empezar. 14 días de Premium gratis."
      />

      {/* Toggle mensual/anual */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setAnnual(false)}
          className={`text-sm font-semibold transition-colors ${
            !annual ? 'text-[color:var(--color-text-strong)]' : 'text-[var(--color-text-faint)]'
          }`}
        >
          Mensual
        </button>
        <button
          type="button"
          role="switch"
          aria-checked={annual}
          aria-label="Facturación anual"
          onClick={() => setAnnual((v) => !v)}
          className={`relative inline-flex h-6 w-11 items-center rounded-full border-2 transition-colors ${
            annual
              ? 'border-[var(--color-primary)] bg-[var(--color-primary)]'
              : 'border-[var(--color-border)] bg-[var(--color-surface-muted)]'
          }`}
        >
          <span
            className={`inline-block h-4 w-4 rounded-full bg-[var(--color-text-strong)] transition-transform ${
              annual ? 'translate-x-5' : 'translate-x-0.5'
            }`}
          />
        </button>
        <span className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setAnnual(true)}
            className={`text-sm font-semibold transition-colors ${
              annual ? 'text-[color:var(--color-text-strong)]' : 'text-[var(--color-text-faint)]'
            }`}
          >
            Anual
          </button>
          <span className="inline-flex items-center rounded-full bg-[var(--color-primary)] px-2 py-0.5 text-2xs font-semibold text-[var(--color-on-primary)]">
            −20%
          </span>
        </span>
      </div>

      <div className="grid w-full grid-cols-1 items-start gap-6 md:grid-cols-3">
        {PLANS.map((plan, idx) => (
          <article
            key={plan.name}
            className={`relative flex h-full w-full flex-col gap-5 rounded-[var(--radius-xl)] motion-safe:tv-fade-up ${
              plan.featured
                ? 'border-[1.5px] border-[var(--color-olive)] bg-[var(--color-primary-soft)] px-7 py-[34px] shadow-[var(--shadow-lg)]'
                : 'border border-[var(--color-border)] bg-[var(--color-surface)] p-7 shadow-[var(--shadow-md)]'
            }`}
            style={{ animationDelay: `${idx * 60}ms` }}
          >
            {plan.badge && (
              <span className="inline-flex w-fit items-center rounded-full bg-[var(--color-primary)] px-3 py-1 text-2xs font-semibold uppercase tracking-[1px] text-[var(--color-on-primary)]">
                {plan.badge}
              </span>
            )}
            <div className="flex flex-col gap-1">
              <h3 className="text-sm font-semibold uppercase tracking-[1px] text-[var(--color-text-muted)]">
                {plan.name}
              </h3>
              <p className="text-[13px] leading-[1.4] text-[var(--color-text-muted)]">
                {plan.tagline}
              </p>
            </div>

            <div className="flex items-baseline gap-1">
              <span className="font-[family-name:var(--font-display)] text-[44px] font-extrabold leading-none tracking-[-1.32px] text-[color:var(--color-text-strong)]">
                {annual ? plan.annualPrice : plan.monthlyPrice}
              </span>
              <span className="text-base text-[var(--color-text-muted)]">{plan.priceSuffix}</span>
            </div>

            {annual && plan.name !== 'FREE' && (
              <p className="text-xs text-[var(--color-text-faint)]">
                Facturado anualmente · ahorra 2 meses
              </p>
            )}

            <p className="text-[13px] leading-[1.5] text-[var(--color-text-muted)]">
              {plan.forWho}
            </p>

            <ul className="flex flex-col gap-3 border-t border-[var(--color-border)]/40 pt-4">
              {plan.features.map((f) => (
                <li
                  key={f}
                  className="flex items-start gap-2.5 text-[15px] leading-normal text-[var(--color-text)]"
                >
                  <Icon
                    name="check"
                    size={16}
                    className="mt-0.5 shrink-0 text-[var(--color-olive)]"
                    strokeWidth={2.5}
                  />
                  <span className="flex-1">{f}</span>
                </li>
              ))}
            </ul>

            <Link
              href={plan.ctaHref}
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

      {/* Garantía y risk reversal */}
      <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
        {[
          '14 días Premium gratis',
          'Sin tarjeta de crédito',
          'Cancela cuando quieras',
          'Datos seguros · RGPD',
        ].map((item) => (
          <span
            key={item}
            className="flex items-center gap-1.5 text-sm text-[var(--color-text-faint)]"
          >
            <Icon name="check" size={14} className="text-[var(--color-olive)]" />
            {item}
          </span>
        ))}
      </div>
    </SectionShell>
  );
}
