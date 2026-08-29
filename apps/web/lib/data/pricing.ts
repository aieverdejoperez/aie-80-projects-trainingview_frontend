// PRICING — datos canónicos Figma fiel (decisión 2026-04-25 user OQ-LOTE1A-001).
// Replicación exacta del modelo Free/Pro/Elite mostrado en Figma frames 8454:10/50/54/58.
// IMPORTANTE: estos datos divergen del Q&A old D-15-058 (12 SKUs canonical).
// Cuando negocio actualice Figma o Q&A, alinear ambos. Por ahora frontend = Figma fiel.

import type { PricingAddonGlyphName } from '@/components/pricing/pricing-addon-glyph';
import { DEPORTISTAS_BETA } from '@/lib/data/company';
import { ROUTES } from '@/lib/routes/gen';

export type PricingSegment = 'athlete' | 'coach' | 'org' | 'health';
export type BillingInterval = 'monthly' | 'annual';

export interface PricingPlan {
  /** Internal slug used in URLs / analytics. NO es el `code` SQL canonical (que tiene 12 valores). */
  slug: string;
  /** Display name (literal Figma). */
  name: string;
  /** Tagline (literal Figma). */
  tagline: string;
  /** Precios en EUR. priceMonthly null = "A medida" (Enterprise). */
  priceMonthly: number | null;
  priceAnnual: number | null;
  /** Sufijo del precio (literal Figma): "siempre", "/mes (anual)", "A medida", etc. */
  priceSuffix: string;
  /** Features literal del Figma (uno por línea). */
  features: string[];
  /** Lista incluidos (✓) + excluidos (✕) — fiel al rediseño 13419. Si existe, prevalece sobre `features`. */
  featureMatrix?: { label: string; included: boolean }[];
  /** Badge "MÁS POPULAR" / "RECOMENDADO" / "PLAN ÚNICO MVP" / null. */
  badge: string | null;
  /** CTA literal Figma. */
  ctaLabel: string;
  /** CTA href con query params apropiados. */
  ctaHref: string;
}

// ──────────────────────────────────────────────────────────────────────
// SEGMENTS
// ──────────────────────────────────────────────────────────────────────

export const SEGMENT_LABELS: Record<PricingSegment, string> = {
  athlete: 'Deportistas',
  coach: 'Entrenadores',
  org: 'Clubs y Centros',
  health: 'Profesionales Salud',
};

export const SEGMENTS_ORDER: PricingSegment[] = ['athlete', 'coach', 'org', 'health'];

// ──────────────────────────────────────────────────────────────────────
// PLANES POR SEGMENTO (literal Figma)
// ──────────────────────────────────────────────────────────────────────

export const ATHLETE_PLANS: PricingPlan[] = [
  {
    slug: 'free',
    name: 'Free',
    tagline: 'Para empezar a entrenar con cabeza.',
    priceMonthly: 0,
    priceAnnual: 0,
    priceSuffix: '/mes',
    badge: null,
    ctaLabel: 'Elegir Free',
    ctaHref: `${ROUTES.auth.signUp()}?plan=free`,
    features: ['1 deporte activo', 'Historial de 30 días', 'Comunidad y feed', 'App iOS y Android'],
    featureMatrix: [
      { label: '1 deporte activo', included: true },
      { label: 'Historial de 30 días', included: true },
      { label: 'Comunidad y feed', included: true },
      { label: 'App iOS y Android', included: true },
      { label: 'Deportes ilimitados', included: false },
      { label: 'Analítica avanzada', included: false },
      { label: 'Planes y calendario', included: false },
      { label: 'Copiloto SIKU AI', included: false },
      { label: 'Soporte prioritario', included: false },
    ],
  },
  {
    slug: 'athlete-pro',
    name: 'Pro',
    tagline: 'Todo lo que un atleta serio necesita.',
    priceMonthly: 9,
    priceAnnual: 90,
    priceSuffix: '/mes',
    badge: 'MÁS POPULAR',
    ctaLabel: 'Elegir Pro',
    ctaHref: `${ROUTES.auth.signUp()}?plan=athlete-pro&intent=athlete`,
    features: [
      'Deportes ilimitados',
      'Analítica avanzada',
      'Planes y calendario',
      'Copiloto SIKU AI',
      'Soporte prioritario',
    ],
    featureMatrix: [
      { label: 'Deportes ilimitados', included: true },
      { label: 'Analítica avanzada', included: true },
      { label: 'Planes y calendario', included: true },
      { label: 'Copiloto SIKU AI', included: true },
      { label: 'Soporte prioritario', included: true },
      { label: 'Coach 1:1 mensual', included: false },
      { label: 'Integración dispositivos', included: false },
      { label: 'Informes a medida', included: false },
      { label: 'Acceso anticipado', included: false },
    ],
  },
  {
    slug: 'athlete-elite',
    name: 'Elite',
    tagline: 'Para quien busca el máximo rendimiento.',
    priceMonthly: 19,
    priceAnnual: 190,
    priceSuffix: '/mes',
    badge: null,
    ctaLabel: 'Elegir Elite',
    ctaHref: `${ROUTES.auth.signUp()}?plan=athlete-elite&intent=athlete`,
    features: [
      'Todo lo de Pro',
      'Coach 1:1 mensual',
      'Integración dispositivos',
      'Informes a medida',
      'Acceso anticipado',
    ],
    featureMatrix: [
      { label: 'Todo lo de Pro', included: true },
      { label: 'Coach 1:1 mensual', included: true },
      { label: 'Integración dispositivos', included: true },
      { label: 'Informes a medida', included: true },
      { label: 'Acceso anticipado', included: true },
    ],
  },
];

export const COACH_PLANS: PricingPlan[] = [
  {
    slug: 'coach-free',
    name: 'Coach Free',
    tagline: 'Empieza con tus primeros atletas.',
    priceMonthly: 0,
    priceAnnual: 0,
    priceSuffix: 'siempre',
    badge: null,
    ctaLabel: 'Empezar gratis →',
    ctaHref: `${ROUTES.auth.signUp()}?plan=coach-free&intent=coach`,
    features: [
      'Hasta 3 atletas activos',
      'Calendario compartido',
      'Editor básico de sesiones',
      'SIKU AI · 30 generaciones/mes',
      'Comisión Train-Link 8%',
      'Soporte por email',
    ],
  },
  {
    slug: 'coach-pro',
    name: 'Coach Pro',
    tagline: 'Escala tu negocio sin techo.',
    priceMonthly: 29.95,
    priceAnnual: 299,
    priceSuffix: '/mes (anual)',
    badge: 'MÁS POPULAR',
    ctaLabel: 'Empezar Coach Pro →',
    ctaHref: `${ROUTES.auth.signUp()}?plan=coach-pro&intent=coach`,
    features: [
      'Atletas ilimitados',
      'Train-Link Marketplace activo',
      'SIKU AI Pro · 500 generaciones/mes',
      'Editor avanzado + plantillas',
      'Performance dashboard',
      'Facturación automatizada',
      'Comisión Train-Link 5%',
    ],
  },
  {
    slug: 'coach-elite',
    name: 'Coach Elite',
    tagline: 'Para entrenadores high-end y equipos.',
    priceMonthly: 79.95,
    priceAnnual: 799,
    priceSuffix: '/mes (anual)',
    badge: null,
    ctaLabel: 'Empezar Coach Elite →',
    ctaHref: `${ROUTES.auth.signUp()}?plan=coach-elite&intent=coach`,
    features: [
      'Todo Coach Pro +',
      'Multi-coach (sub-cuentas)',
      'SIKU AI ilimitado',
      'API personal + Webhooks',
      'Analytics avanzados ventas',
      'Onboarding 1:1',
      'Comisión Train-Link 3%',
      'Soporte priority + canal Slack',
    ],
  },
];

export const HEALTH_PLAN: PricingPlan = {
  slug: 'health-pro',
  name: 'Health Pro',
  tagline: 'Plan especializado salud deportiva.',
  priceMonthly: 49.95,
  priceAnnual: 499,
  priceSuffix: '/mes (anual)',
  badge: 'PLAN ÚNICO MVP',
  ctaLabel: 'Empezar Health Pro →',
  ctaHref: `${ROUTES.auth.signUp()}?plan=health-pro&intent=health_professional`,
  features: [
    'Pacientes-deportistas ilimitados',
    'Acceso a datos acuteLoadéticos compartidos',
    'Notas clínicas cifradas AES-256',
    'Cumplimiento RGPD Art. 9',
    'KYC + verificación titulación',
    'Train-Link Health (perfil destacado)',
    'Facturación profesional',
    'Calendario citas integrado',
    'Recetas/planes nutricionales',
    'Cumplimiento AEPD',
    'Backup diario cifrado',
    'Soporte priority',
  ],
};

export const ORG_PLANS: PricingPlan[] = [
  {
    slug: 'org-starter',
    name: 'Starter',
    tagline: 'Para clubs pequeños y centros locales.',
    priceMonthly: 99,
    priceAnnual: 990,
    priceSuffix: '/mes (anual)',
    badge: null,
    ctaLabel: 'Empezar Starter →',
    ctaHref: `${ROUTES.auth.signUp()}?plan=org-starter&intent=business_owner`,
    features: [
      'Hasta 50 socios activos',
      '1 sede / 1 equipo',
      'Cuotas y pagos automatizados',
      'Reporting básico',
      'Soporte email',
      'Comisión TrainingView 5%',
    ],
  },
  {
    slug: 'org-business',
    name: 'Business',
    tagline: 'Para clubs medianos y multi-equipo.',
    priceMonthly: 249,
    priceAnnual: 2490,
    priceSuffix: '/mes (anual)',
    badge: 'MÁS POPULAR',
    ctaLabel: 'Empezar Business →',
    ctaHref: `${ROUTES.auth.signUp()}?plan=org-business&intent=business_owner`,
    features: [
      'Hasta 500 socios activos',
      'Multi-sede + multi-equipo',
      'Cuotas escalables + descuentos familia',
      'Reporting avanzado por equipo',
      'Comunicación masiva (email + push)',
      'Booking instalaciones',
      'SIKU AI compartido',
      'Soporte prioritario',
      'Comisión TrainingView 4%',
    ],
  },
  {
    slug: 'org-enterprise',
    name: 'Enterprise',
    tagline: 'Federaciones y grandes centros.',
    priceMonthly: null,
    priceAnnual: null,
    priceSuffix: 'A medida',
    badge: null,
    ctaLabel: 'Hablemos →',
    ctaHref: `${ROUTES.landing.contact()}?reason=enterprise&source=pricing_clubs`,
    features: [
      'Socios ilimitados',
      'Multi-tenant (federación)',
      'SLA 99,95% uptime',
      'API personal + Webhooks',
      'Onboarding dedicado 4 semanas',
      'Account Manager asignado',
      'Personalización white-label',
      'Integración SSO/SAML',
      'Comisión TrainingView 3% (negociable)',
      'Auditoría seguridad anual',
    ],
  },
];

// ──────────────────────────────────────────────────────────────────────
// ADDONS (Figma 8458:409 — 5 cards)
// ──────────────────────────────────────────────────────────────────────

export interface PricingAddon {
  slug: string;
  icon: PricingAddonGlyphName;
  name: string;
  desc: string;
  pricePerMonth: number;
}

export const ADDONS: PricingAddon[] = [
  {
    slug: 'coach-pack',
    icon: 'coach',
    name: 'Coach Pack',
    desc: 'Gestión de cartera de atletas + Train-Link Pro + facturación.',
    pricePerMonth: 19,
  },
  {
    slug: 'club-pack',
    icon: 'club',
    name: 'Club Pack',
    desc: 'Gestión de equipos + cuotas + reporting agregado multi-equipo.',
    pricePerMonth: 29,
  },
  {
    slug: 'health-pack',
    icon: 'health',
    name: 'Health Pack',
    desc: 'KYC verificado + RGPD Art. 9 + AES-256 + facturación profesional.',
    pricePerMonth: 15,
  },
  {
    slug: 'siku-extra',
    icon: 'siku',
    name: 'SIKU Extra',
    desc: '+500 generaciones IA/mes adicionales sobre tu cuota base.',
    pricePerMonth: 9,
  },
  {
    slug: 'train-link-pro',
    icon: 'trainlink',
    name: 'Train-Link Pro',
    desc: 'Comisión reducida 3% + perfil destacado + analytics ventas.',
    pricePerMonth: 12,
  },
];

// ──────────────────────────────────────────────────────────────────────
// FAQ (5 items inline en C002, literal Figma)
// ──────────────────────────────────────────────────────────────────────

export interface PricingFaqItem {
  id: string;
  question: string;
  answer: string;
}

export const PRICING_FAQ: PricingFaqItem[] = [
  {
    id: 'FAQ-PR-001',
    question: '¿Puedo cambiar de plan cuando quiera?',
    answer:
      'Sí. Puedes subir o bajar de plan en cualquier momento desde tu cuenta. Los cambios se aplican de inmediato y el cobro se prorratea de forma automática.',
  },
  {
    id: 'FAQ-PR-002',
    question: '¿Necesito tarjeta para el plan Free?',
    answer:
      'No. El plan Free no requiere tarjeta. Solo te la pedimos si decides pasar a Pro o Elite.',
  },
  {
    id: 'FAQ-PR-003',
    question: '¿Qué incluye la prueba de Premium?',
    answer:
      '14 días con todas las funciones Pro sin coste. No pedimos tarjeta para empezar y puedes cancelar antes de que termine sin cargo.',
  },
  {
    id: 'FAQ-PR-004',
    question: '¿Hay descuentos para clubes o equipos?',
    answer:
      'Sí. Para clubes, federaciones o equipos de más de 50 cuentas tenemos precios a medida. Escríbenos y lo vemos.',
  },
];

// ──────────────────────────────────────────────────────────────────────
// COMPARATIVA "Todo lo que incluye cada plan" (C002 — Figma 13394:7080)
// boolean = check/—; string = valor literal.
// ──────────────────────────────────────────────────────────────────────

export interface PricingComparisonRow {
  label: string;
  free: string | boolean;
  pro: string | boolean;
  elite: string | boolean;
}

export const PRICING_COMPARISON: PricingComparisonRow[] = [
  { label: 'Deportes', free: '1', pro: '∞', elite: '∞' },
  {
    label: 'Historial de datos',
    free: '30 días',
    pro: 'Ilimitado',
    elite: 'Ilimitado',
  },
  { label: 'Copiloto SIKU AI', free: false, pro: true, elite: true },
  { label: 'Analítica avanzada', free: false, pro: true, elite: true },
  { label: 'Planes y calendario', free: false, pro: true, elite: true },
  { label: 'Sincronización wearables', free: false, pro: true, elite: true },
  { label: 'Coach 1:1 mensual', free: false, pro: false, elite: true },
  { label: 'Informes a medida', free: false, pro: false, elite: true },
  {
    label: 'Soporte',
    free: 'Comunidad',
    pro: 'Prioritario',
    elite: 'Dedicado',
  },
];

// ──────────────────────────────────────────────────────────────────────
// STATS "Miles ya entrenan con TrainingView" (C002 — Figma 13394:7080)
// ──────────────────────────────────────────────────────────────────────

export interface PricingStat {
  value: string;
  label: string;
  /** Muestra una estrella lima tras el valor (valoración). */
  star?: boolean;
}

export const PRICING_STATS: PricingStat[] = [
  // Antes decía '+12.000'. /cases decía '+2.400 deportistas activos beta' para lo mismo:
  // dos números incompatibles en páginas que se enlazan. La cifra vive ahora en un solo
  // sitio (DEPORTISTAS_BETA, en lib/data/company.ts) y se conserva la conservadora, que
  // es la que la fase de beta abierta sostiene.
  { value: DEPORTISTAS_BETA, label: 'Deportistas en beta' },
  { value: '2,4M', label: 'Sesiones registradas' },
  { value: '99,9%', label: 'Uptime del servicio' },
  { value: '4,9', label: 'Valoración media', star: true },
];

// ──────────────────────────────────────────────────────────────────────
// HELPERS
// ──────────────────────────────────────────────────────────────────────

export function getPlansForSegment(segment: PricingSegment): PricingPlan[] {
  switch (segment) {
    case 'athlete':
      return ATHLETE_PLANS;
    case 'coach':
      return COACH_PLANS;
    case 'health':
      return [HEALTH_PLAN];
    case 'org':
      return ORG_PLANS;
  }
}

export function formatPrice(plan: PricingPlan, interval: BillingInterval): string {
  const value = interval === 'annual' ? plan.priceAnnual : plan.priceMonthly;
  if (value === null) return 'A medida';
  if (value === 0) return '€0';
  if (interval === 'annual') {
    const monthly = (value / 12).toFixed(2).replace('.', ',');
    return `€${monthly}`;
  }
  return `€${value.toString().replace('.', ',')}`;
}

export function getPriceSuffix(plan: PricingPlan, interval: BillingInterval): string {
  if (plan.priceMonthly === null) return '';
  if (plan.priceMonthly === 0) return plan.priceSuffix;
  return interval === 'annual' ? '/mes (anual)' : '/mes';
}

export const SEGMENT_HERO: Record<
  PricingSegment,
  {
    kicker: string;
    h1: string;
    sub: string;
    /** Pie bajo el control de segmento (Figma: "Precios para… · IVA incluido"). */
    note?: string;
    finalCtaH2: string;
    finalCtaSub: string;
    finalCtaSource: string;
  }
> = {
  athlete: {
    kicker: 'Precios',
    h1: 'Planes que crecen contigo.',
    sub: 'Empieza gratis y mejora cuando lo necesites. Sin permanencia, sin sorpresas — un plan para cada etapa de tu entrenamiento.',
    note: 'Precios para deportistas individuales · IVA incluido',
    finalCtaH2: '¿Quieres ver una demo personalizada?',
    finalCtaSub: 'Te explicamos cómo TrainingView se adapta a tu modelo de negocio.',
    finalCtaSource: 'pricing_athlete',
  },
  coach: {
    kicker: 'PARA ENTRENADORES',
    h1: 'Planes para entrenadores profesionales',
    sub: 'Gestiona tu cartera de atletas, monetiza con Train-Link y aprovecha SIKU AI Pro para acelerar tus programas.',
    finalCtaH2: '¿Quieres ver una demo personalizada?',
    finalCtaSub: 'Te explicamos cómo TrainingView se adapta a tu modelo de negocio.',
    finalCtaSource: 'pricing_coach',
  },
  health: {
    kicker: 'PARA PROFESIONALES DE SALUD',
    h1: 'Health Pro · KYC verificado · RGPD Art. 9',
    sub: 'Plan único especializado para fisios, nutricionistas, psicólogos, médicos del deporte y podólogos. Cumplimiento RGPD Art. 9 garantizado.',
    finalCtaH2: '¿Quieres ver una demo personalizada?',
    finalCtaSub: 'Te explicamos cómo TrainingView se adapta a tu modelo de negocio.',
    finalCtaSource: 'pricing_health',
  },
  org: {
    kicker: 'PARA CLUBS Y CENTROS',
    h1: 'Planes para clubs deportivos y centros',
    sub: 'Gestiona equipos, temporadas, cuotas y reporting agregado. ROI claro: <2h/mes de gestión por equipo.',
    finalCtaH2: '¿Quieres ver una demo personalizada?',
    finalCtaSub: 'Te explicamos cómo TrainingView se adapta a tu modelo de negocio.',
    finalCtaSource: 'pricing_org',
  },
};

export const SEGMENT_FOOTNOTE: Record<PricingSegment, string> = {
  athlete: '',
  coach:
    // Se retira la mención a la pasarela y a su tarifa: TrainingView NO procesa hoy el
    // pago entre atleta y profesional (ADR-003 lo descarta en MVP), así que no se puede
    // anunciar su comisión. La comisión de TrainingView sí es real y se mantiene.
    'Comisión TrainingView 5% (3% en Elite) sobre los acuerdos de Train-Link. IVA no incluido para B2B.',
  health:
    'KYC obligatorio: titulación oficial + ID + registro profesional. Activación 24-72h. Onboarding 1:1 incluido.',
  org: 'Comisión TrainingView 4% (3% Enterprise) sobre transacciones de cuotas y servicios. ROI calculator disponible bajo demanda.',
};
