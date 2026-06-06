import { Footer } from '@/components/landing/footer';
import { TopBar } from '@/components/landing/top-bar';
import { FeatureBlock } from '@/components/marketing/feature-block';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';

// PAGE-R001.C003-features-default — réplica fiel del Figma 8454:14.
// Hero + 6 FeatureBlock alternados + CTA final.

export const metadata = {
  title: 'TrainingView — Funcionalidades · Una plataforma única para todo tu flujo deportivo',
  description:
    'Planificación con SIKU AI, calendario inteligente, performance analytics, Train-Link Marketplace, red social y multi-deporte real.',
};

const FEATURES = [
  {
    id: 'siku',
    direction: 'text-left' as const,
    eyebrow: 'SIKU AI',
    title: 'IA generativa nativa para entrenamiento',
    body: 'Genera sesiones estructuradas a partir de lenguaje natural. SIKU entiende periodización, zonas de intensidad, notación técnica y especificidades de cada deporte. Crea bloques en segundos, ajusta cargas según tu CTL/ATL/TSB y propone progresiones inteligentes.',
    bullets: [
      'Lenguaje natural ES/EN/CA',
      'Comprende todas las zonas',
      'Plantillas por deporte y nivel',
      'Histórico de prompts reusables',
    ],
    visualLabel: '· SIKU · Vista preview',
    bgWarm: false,
  },
  {
    id: 'calendar',
    direction: 'visual-left' as const,
    eyebrow: 'Calendario inteligente',
    title: 'Planifica, registra y visualiza',
    body: 'Vista semanal, mensual y de macrociclo. Drag-and-drop entre días. Sincronización automática con Garmin Connect y Strava. Edición rápida de sesiones, comentarios contextuales y alertas inteligentes de carga.',
    bullets: [
      'Vista S/M/Macro flexible',
      'Sync bidireccional Garmin/Strava',
      'Edición inline rápida',
      'Alertas de carga ACWR',
    ],
    visualLabel: '· Calendar · Vista preview',
    bgWarm: true,
  },
  {
    id: 'performance',
    direction: 'text-left' as const,
    eyebrow: 'Performance Analytics',
    title: 'Toda la telemetría que necesitas',
    body: 'CTL · ATL · TSB · ACWR · PRs por deporte. Gráficas interactivas. Comparativas semana/mes/año. Detección automática de PR. Análisis de tendencia y alertas de sobrecarga.',
    bullets: [
      'CTL/ATL/TSB en tiempo real',
      'PRs automáticos por deporte',
      'Comparativas multi-periodo',
      'Alertas de carga peligrosa',
    ],
    visualLabel: '· Analytics · Vista preview',
    bgWarm: false,
  },
  {
    id: 'train-link',
    direction: 'visual-left' as const,
    eyebrow: 'Train-Link Marketplace',
    title: 'Marketplace profesional integrado',
    body: 'Encuentra entrenadores, fisios, nutricionistas, psicólogos, podólogos certificados. Filtra por especialidad, ubicación y precio. Pagos seguros con Stripe Connect. Comisión 5%.',
    bullets: [
      'Profesionales verificados (KYC)',
      'Filtros avanzados',
      'Pagos integrados PSD2/SCA',
      'Sistema de reviews bidireccional',
    ],
    visualLabel: '· Train-Link · Vista preview',
    bgWarm: true,
  },
  {
    id: 'social',
    direction: 'text-left' as const,
    eyebrow: 'Red social deportiva',
    title: 'Comunidad sin ruido',
    body: 'Comparte rutas, logros y entrenamientos. Sigue a otros atletas, comenta, da kudos. Grupos públicos y privados. Sin algoritmo de engagement adictivo: solo deporte.',
    bullets: [
      'Feed cronológico (sin algoritmo)',
      'Grupos públicos y privados',
      'Compartir rutas con elevación',
      'Chat contextual por sesión',
    ],
    visualLabel: '· Social · Vista preview',
    bgWarm: false,
  },
  {
    id: 'multi-sport',
    direction: 'visual-left' as const,
    eyebrow: 'Multi-deporte real',
    title: '8 deportes desde el día 1',
    body: 'Modelo de datos unificado. Métricas específicas por deporte (potencia, swolf, vert). Exportación FIT estándar. Integración nativa con Garmin, Strava, Apple Health, Zwift, Elitechip.',
    bullets: [
      '8 deportes al lanzamiento',
      'Métricas específicas por deporte',
      'Export FIT estándar',
      'Roadmap 12 deportes en 2027',
    ],
    visualLabel: '· Multi-sport · Vista preview',
    bgWarm: true,
  },
];

export default function FeaturesPage() {
  return (
    <div data-page-id="PAGE-R001.C003-features-default" data-figma-frame="R001.C003">
      <TopBar />
      <main>
        <FeaturesHero />
        {FEATURES.map((f) => (
          <FeatureBlock key={f.id} {...f} />
        ))}
        <FeaturesCta />
      </main>
      <Footer />
    </div>
  );
}

function FeaturesHero() {
  return (
    <section
      className="flex h-[360px] flex-col items-center justify-center gap-4 bg-[var(--color-bg)] px-20"
      data-component-id="CMP-R001.C003-LND-FeaturesHero"
      data-figma-node="8458:557"
    >
      <span className="font-mono text-xs font-semibold uppercase tracking-widest text-[color:var(--color-text-strong)]">
        Producto · 8 deportes · 1 plataforma
      </span>
      <h1 className="max-w-[24ch] text-center font-[family-name:var(--font-display)] text-5xl font-bold leading-tight text-[color:var(--color-text-strong)]">
        Una plataforma única para todo tu flujo deportivo.
      </h1>
      <p className="max-w-[80ch] text-center text-md leading-normal text-[var(--color-text)]">
        Planificación con IA, registro multi-fuente, análisis de rendimiento, marketplace
        profesional y red social. Todo en uno.
      </p>
    </section>
  );
}

function FeaturesCta() {
  return (
    <section
      className="flex h-[280px] flex-col items-center justify-center gap-5 bg-[var(--color-bg)] px-20"
      data-component-id="CMP-R001.C003-LND-FeaturesCTA"
      data-figma-node="8458:723"
    >
      <h2 className="max-w-[20ch] text-center font-[family-name:var(--font-display)] text-5xl font-bold leading-tight text-[color:var(--color-text-strong)]">
        Pruébalo. 14 días Pro gratis.
      </h2>
      <p className="text-md text-[var(--color-text)]">Sin tarjeta. Cancela cuando quieras.</p>
      <Link
        href={ROUTES.auth.signUp()}
        className="flex h-[52px] w-[200px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-6 text-md font-semibold text-[var(--color-text-strong)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
      >
        Empieza gratis
      </Link>
    </section>
  );
}
