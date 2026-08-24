import { FeatureBlock } from '@/components/marketing/feature-block';
import {
  MockCalendarFeature,
  MockMultiSportFeature,
  MockPerformanceFeature,
  MockSikuFeature,
  MockSocialFeature,
  MockTrainLinkFeature,
} from '@/components/marketing/mockups/feature-mockups';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';

// PAGE-R001.C003-features-default — Hero + 6 FeatureBlock alternados + CTA final.
//
// El copy de esta página se revisó contra el inventario de features del handbook y
// contra el código real. Se retiraron las afirmaciones que la propia doctrina desmiente:
//
//   · "Stripe Connect · Comisión 5%" — Connect está descartado en MVP por ADR-003, y la
//     comisión no es única: va del 3% al 8% según plan. Anunciar una sola cifra y un
//     método de cobro inexistente es un problema, no una imprecisión.
//   · "Apple Health, Zwift, Elitechip" — las tres son anti-features `Won't` o post-MVP.
//     El enum real de proveedores es garmin/strava/apple_health/google_fit/polar/wahoo,
//     y de esos solo Garmin y Strava tienen OAuth y webhook implementados.
//   · "Roadmap 12 deportes en 2027" — el roadmap fija 8 y declara que no pone fechas.
//   · "Lenguaje natural ES/EN/CA" — los diccionarios de SIKU en en/ca son copia literal
//     del español a la espera de traducción real.
//   · "Histórico de prompts reusables" — no existe esa entidad en el modelo.
//   · "…y senderismo" en el bloque multi-deporte — el catálogo no sirve senderismo. Los
//     ocho `code` canónicos están enumerados en shared/sports-catalog/sport-presentation.ts
//     (con un test que obliga a cubrirlos todos) y son ciclismo, ciclismo-indoor, gimnasio,
//     natacion, piraguismo, running, trailrunning y triatlon. La lista antigua venía del
//     PRD en inglés. GET /api/v1/sports-catalog/sports responde 401 sin sesión: existe,
//     pero no se puede leer desde la landing, así que la fuente es el módulo del catálogo.
//
// Lo que las sustituye no es marketing suave: es lo que el producto sí hace y casi nadie
// promete (confirmación humana obligatoria, razonamiento citando la carga real, y SIKU
// funcionando sin conexión en el navegador).

export const metadata = {
  title: 'TrainingView — Funcionalidades · Una plataforma única para todo tu flujo deportivo',
  description:
    'Planificación con SIKU AI, calendario inteligente, análisis de carga, red profesional Train-Link, comunidad y multi-deporte real.',
};

const FEATURES = [
  {
    id: 'siku',
    direction: 'text-left' as const,
    eyebrow: 'SIKU AI',
    title: 'Un copiloto, no un piloto automático',
    body: 'SIKU lee tu carga real —forma, fondo y fatiga— y propone el ajuste del día en lenguaje natural, citando siempre en qué se basa. Nunca escribe en tu plan por su cuenta: cada cambio se te muestra como una propuesta que tú apruebas o descartas.',
    bullets: [
      'Toda propuesta pasa por tu confirmación',
      'Explica en qué dato se apoya, siempre',
      'Sigue funcionando sin conexión, en tu navegador',
      'Te avisa cuando algo debe verlo un profesional',
    ],
    mockup: <MockSikuFeature />,
    bgWarm: false,
  },
  {
    id: 'calendar',
    direction: 'visual-left' as const,
    eyebrow: 'Calendario inteligente',
    title: 'Planifica, registra y visualiza',
    body: 'Vista semanal, mensual y de temporada completa. Arrastra sesiones entre días, duplica una semana entera y edita sin salir del calendario. Las actividades entran solas desde Garmin y Strava.',
    bullets: [
      'Semana, mes y temporada en la misma vista',
      'Arrastrar y soltar entre días',
      'Duplicar la semana anterior de una vez',
      'Un calendario por equipo o por grupo',
    ],
    mockup: <MockCalendarFeature />,
    bgWarm: true,
  },
  {
    id: 'performance',
    direction: 'text-left' as const,
    eyebrow: 'Análisis de carga',
    title: 'Entiende tu forma, no solo tus datos',
    body: 'Fondo acumulado (CTL), fatiga reciente (ATL) y la forma que resulta de restarlas (TSB), sobre la misma curva. Comparativas entre periodos, zonas de intensidad por deporte y récords personales detectados solos.',
    bullets: [
      'Curva de forma con fondo y fatiga',
      'Zonas de intensidad propias de cada deporte',
      'Comparativas entre semanas, meses y temporadas',
      'Récords personales detectados automáticamente',
    ],
    mockup: <MockPerformanceFeature />,
    bgWarm: false,
  },
  {
    id: 'train-link',
    direction: 'visual-left' as const,
    eyebrow: 'Train-Link',
    title: 'Profesionales verificados de verdad',
    body: 'Entrenadores, fisioterapeutas, nutricionistas y psicólogos deportivos que pasan una verificación en tres capas antes de aparecer: identidad, titulación y colegiación. Cada acuerdo genera un contrato con hash inmutable, auditable por las dos partes.',
    bullets: [
      'Verificación en tres capas antes de publicar perfil',
      'Contrato con hash inmutable en cada acuerdo',
      'Permisos por rol: tú decides qué ve cada profesional',
      'Reseñas solo de clientes con contrato verificado',
    ],
    mockup: <MockTrainLinkFeature />,
    bgWarm: true,
  },
  {
    id: 'social',
    direction: 'text-left' as const,
    eyebrow: 'Comunidad',
    title: 'Comunidad sin ruido',
    body: 'Comparte rutas, logros y entrenamientos. Sigue a otros atletas, comenta, da kudos. Grupos públicos y privados. Feed en orden cronológico, sin algoritmo que decida por ti qué mereces ver.',
    bullets: [
      'Orden cronológico, sin algoritmo de enganche',
      'Grupos públicos y privados',
      'Nunca se publican tus datos de salud',
      'Chat contextual dentro de cada sesión',
    ],
    mockup: <MockSocialFeature />,
    bgWarm: false,
  },
  {
    id: 'multi-sport',
    direction: 'visual-left' as const,
    eyebrow: 'Multi-deporte real',
    title: '8 deportes sobre un mismo modelo',
    body: 'Natación, ciclismo, ciclismo indoor, running, trail, fuerza, triatlón y piragüismo. Un único modelo de datos con las métricas propias de cada disciplina —potencia, ritmo por 100 m, desnivel— en lugar de ocho aplicaciones cosidas.',
    bullets: [
      'Los 8 deportes desde el lanzamiento',
      'Métricas propias de cada disciplina',
      'Exportación .FIT estándar: tus datos son tuyos',
      'Sincronización con Garmin y Strava',
    ],
    mockup: <MockMultiSportFeature />,
    bgWarm: true,
  },
];

export default function FeaturesPage() {
  return (
    <div data-page-id="PAGE-R001.C003-features-default" data-figma-frame="R001.C003">
      <FeaturesHero />
      {FEATURES.map((f) => (
        <FeatureBlock key={f.id} {...f} />
      ))}
      <FeaturesCta />
    </div>
  );
}

function FeaturesHero() {
  return (
    <section
      className="flex h-auto min-h-[280px] flex-col items-center justify-center gap-4 bg-[var(--color-bg)] px-5 py-16 sm:px-8 md:px-12 lg:h-[360px] lg:px-20 lg:py-0"
      data-component-id="CMP-R001.C003-LND-FeaturesHero"
      data-figma-node="8458:557"
    >
      <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-[color:var(--color-text-strong)] sm:text-xs">
        Producto · 8 deportes · 1 plataforma
      </span>
      <h1 className="max-w-[24ch] text-center font-[family-name:var(--font-display)] text-3xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-4xl lg:text-5xl">
        Una plataforma única para todo tu flujo deportivo.
      </h1>
      <p className="max-w-[80ch] text-center text-[15px] leading-normal text-[var(--color-text)] sm:text-md">
        Planificación con IA, registro multi-fuente, análisis de carga, red profesional y comunidad.
        Todo en uno.
      </p>
    </section>
  );
}

function FeaturesCta() {
  return (
    <section
      className="flex h-auto min-h-[220px] flex-col items-center justify-center gap-5 bg-[var(--color-bg)] px-5 py-14 sm:px-8 md:px-12 lg:h-[280px] lg:px-20 lg:py-0"
      data-component-id="CMP-R001.C003-LND-FeaturesCTA"
      data-figma-node="8458:723"
    >
      <h2 className="max-w-[20ch] text-center font-[family-name:var(--font-display)] text-3xl font-bold leading-tight text-[color:var(--color-text-strong)] sm:text-4xl lg:text-5xl">
        Pruébalo. 14 días Pro gratis.
      </h2>
      <p className="text-center text-[15px] text-[var(--color-text)] sm:text-md">
        Sin tarjeta. Cancela cuando quieras.
      </p>
      <Link
        href={ROUTES.auth.signUp()}
        className="flex h-[52px] w-full max-w-[280px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-6 text-md font-semibold text-[var(--color-on-primary)] transition-[background-color,transform,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:bg-[var(--color-primary-deep)] hover:shadow-[var(--shadow-lg)] active:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40 sm:w-[200px]"
      >
        Empieza gratis
      </Link>
    </section>
  );
}
