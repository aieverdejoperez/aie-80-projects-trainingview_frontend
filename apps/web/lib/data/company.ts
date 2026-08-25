// Company data — Empresa About + Carreras (jobs) + Press kit + Cases.
// Literal Figma C015 (8454:62) + C016/C017 (8454:66/70) + C022 (8455:18) + C021 (8455:14).

import type { CompanyPillarGlyphName } from '@/components/marketing/company-pillar-glyph';

export interface TeamMember {
  initials: string;
  name: string;
  role: string;
  bio: string;
  /**
   * Retrato en `public/team/<slug>.png`. Los siete son los mismos que publica
   * aieverdejoperez.com, descargados de ahí y reescalados a 600x800.
   */
  photo: string;
}

/**
 * El equipo REAL, tal como lo publica la propia AIE en aieverdejoperez.com/es bajo
 * «Las personas detrás del proyecto».
 *
 * Antes había ocho fichas y cinco no eran personas: «Marketing Lead», «AI Science Lead»,
 * «Ops Lead», «Growth Lead» y «Data Lead», con las iniciales sacadas del propio título
 * del puesto (MD, AS, OP, GR, DT) y una bio que describía funciones. Un visitante contaba
 * ocho personas donde había tres.
 *
 * Ahora son siete personas con nombre, cargo y cara. Faltaban Marcus Cooper, Pablo R.,
 * Xisco V. y Luis Montis.
 */
export const TEAM: TeamMember[] = [
  {
    initials: 'MV',
    name: 'Martí V.',
    role: 'CEO · Fundador',
    bio: 'Dirección de la agrupación y del proyecto.',
    photo: '/team/marti.png',
  },
  {
    initials: 'MC',
    name: 'Marcus Cooper',
    role: 'Project Ambassador',
    bio: 'Representación del proyecto ante el ecosistema deportivo.',
    photo: '/team/marcus.png',
  },
  {
    initials: 'PR',
    name: 'Pablo R.',
    role: 'Co-fundador',
    bio: 'Co-fundación y desarrollo del proyecto.',
    photo: '/team/pablo.png',
  },
  {
    initials: 'CS',
    name: 'Carles S.',
    role: 'CTO · Product Owner',
    bio: 'Tecnología y producto. Arquitectura de la plataforma.',
    photo: '/team/carles.png',
  },
  {
    initials: 'LO',
    name: 'Laurentiu O.',
    role: 'CDO · Director Creativo',
    bio: 'Dirección de diseño y de marca. Design system y accesibilidad.',
    photo: '/team/laurentiu.png',
  },
  {
    initials: 'XV',
    name: 'Xisco V.',
    role: 'I+D',
    bio: 'Investigación y desarrollo.',
    photo: '/team/xisco.png',
  },
  {
    initials: 'LM',
    name: 'Luis Montis',
    role: 'Legal',
    bio: 'Asesoría jurídica y cumplimiento.',
    photo: '/team/luis.png',
  },
];

export interface Pillar {
  icon: CompanyPillarGlyphName;
  title: string;
  body: string;
}

export const PILLARS: Pillar[] = [
  {
    icon: 'intelligence',
    title: 'Inteligencia aplicada',
    body: 'SIKU AI no es un chatbot. Es un agente entrenado en periodización, zonas de intensidad, notación técnica y especificidades de cada deporte. Convierte lenguaje natural en sesiones estructuradas.',
  },
  {
    icon: 'ecosystem',
    title: 'Ecosistema conectado',
    body: 'Train-Link, red social, chat contextual, gamificación, gestión de equipos. No es una herramienta más: es donde convergen todos los actores del ecosistema deportivo.',
  },
  {
    icon: 'multisport',
    title: 'Multi-deporte real',
    // Se retiran Apple Health y Zwift, igual que en /features: el enum real de
    // proveedores las contempla, pero solo Garmin y Strava tienen OAuth y webhook
    // implementados. Anunciar como "nativa" una integracion que no existe no es
    // una imprecision de copy, es una promesa que el producto no cumple.
    body: 'Modelo de datos unificado desde el origen. Soporta 8 deportes al lanzamiento con métricas específicas. Integraciones nativas con Garmin y Strava.',
  },
  {
    icon: 'privacy',
    title: 'Privacidad por diseño',
    body: 'RGPD desde el primer commit. Datos cifrados, control granular de visibilidad y propiedad real del deportista sobre su información. La confianza es parte del producto.',
  },
];

export interface Job {
  slug: string;
  title: string;
  area: 'engineering' | 'design' | 'marketing' | 'sales' | 'operations';
  areaLabel: string;
  location: 'remote' | 'hybrid-palma';
  locationLabel: string;
  type: string;
  meta: string;
  salary: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  benefits: string[];
}

export const JOBS: Job[] = [];

export const JOB_AREAS = [
  { id: 'all', label: 'Todas las áreas' },
  { id: 'engineering', label: 'Engineering' },
  { id: 'design', label: 'Design' },
  { id: 'marketing', label: 'Marketing' },
  { id: 'sales', label: 'Sales' },
  { id: 'operations', label: 'Operations' },
  { id: 'remote', label: 'Remoto' },
  { id: 'hybrid-palma', label: 'On-site Palma de Mallorca' },
] as const;

export type PressAssetIcon = 'logo' | 'screenshots' | 'factsheet' | 'bios' | 'brand';

export interface PressAsset {
  icon: PressAssetIcon;
  title: string;
  desc: string;
}

export const PRESS_ASSETS: PressAsset[] = [
  {
    icon: 'logo',
    title: 'Logo pack (SVG + PNG)',
    desc: 'Logos full-color, monocromo, sobre fondo claro y oscuro. ZIP 4MB.',
  },
  {
    icon: 'screenshots',
    title: 'Screenshots producto (8 capturas HD)',
    desc: 'Calendario, dashboard, SIKU AI, Train-Link, móvil. ZIP 28MB.',
  },
  {
    icon: 'factsheet',
    title: 'Fact sheet (PDF)',
    desc: 'Datos de producto, modelo de negocio, hitos. PDF 3MB.',
  },
  {
    icon: 'bios',
    title: 'Biografías equipo y founder',
    desc: 'CVs cortos del equipo fundador con foto profesional. ZIP 6MB.',
  },
  {
    icon: 'brand',
    title: 'Guía de marca',
    desc: 'Colores, tipografías, tono de voz, dos and donts. PDF 12MB.',
  },
];

export const PRESS_BOILERPLATE =
  'TrainingView es una plataforma SaaS global de entrenamiento deportivo desarrollada por VERDEJO PEREZ AIE. Integra en un único ecosistema digital la planificación con IA generativa (SIKU AI), el registro multi-fuente, el análisis de rendimiento, el marketplace profesional (Train-Link) y la red social deportiva. Soporta 8 deportes desde el lanzamiento y conecta a deportistas, entrenadores, clubes, profesionales de salud, centros deportivos, organizadores de eventos y marcas en una plataforma única. Fundada en 2025, con sede en Palma de Mallorca (España), TrainingView atiende mercados B2C y B2B en español, inglés y catalán.';

export interface CaseStudy {
  slug: string;
  initials: string;
  name: string;
  sport: string;
  metric: string;
  metricLabel: string;
  quote: string;
  bullets: string[];
}

export const CASES: CaseStudy[] = [
  {
    slug: 'club-nautico-levante',
    initials: 'CN',
    name: 'Club Náutico Levante',
    sport: 'Natación · 320 socios',
    metric: '70%',
    metricLabel: 'Reducción tiempo gestión',
    quote:
      'Pasamos de Excel + WhatsApp + Calendar a una sola plataforma. La generación de planes con SIKU nos ahorra 8h/semana al cuerpo técnico.',
    bullets: [
      'Calendario compartido multi-equipo',
      'Planes generados por SIKU + revisión coach',
      'Comunicación centralizada con padres/atletas',
      'Reporting agregado mensual',
    ],
  },
  {
    slug: 'carlos-m-coaching',
    initials: 'CM',
    name: 'Carlos M. Coaching',
    sport: 'Triatlón · 28 atletas',
    metric: '13h/sem',
    metricLabel: 'Ahorro tiempo administrativo',
    quote:
      'Tenía mi negocio paralizado por el tiempo administrativo. Train-Link y SIKU me devolvieron las tardes para programar de verdad.',
    bullets: [
      'SIKU draft inicial · revisión coach',
      'Contrato con hash inmutable por acuerdo',
      'Pipeline KYC verificado',
      'Panel performance unificado',
    ],
  },
  {
    slug: 'federacion-piraguismo',
    initials: 'FP',
    // Nombre completo: la abreviatura 'Pirag.' venia de que la tarjeta tenia 420 px
    // fijos y no cabia. Ya no los tiene.
    name: 'Federación Española de Piragüismo',
    sport: 'Piragüismo · 6 clubes federados',
    metric: '0',
    metricLabel: 'Formularios manuales',
    quote:
      'Necesitábamos vista cross-club para programa nacional sub-23. TrainingView nos da datos consolidados sin pedir a cada club que rellene formularios.',
    bullets: [
      'Multi-tenant federación',
      'Permisos granulares por club',
      'Export FIT para análisis externo',
      'Métricas específicas piragüismo',
    ],
  },
];

/**
 * La cifra de deportistas vive AQUÍ y en ningún otro sitio.
 *
 * El sitio se contradecía consigo mismo: /pricing y el hero de la home decían
 * «+12.000 atletas activos» y /cases decía «+2.400 deportistas activos beta». Dos
 * números para lo mismo, en páginas que se enlazan entre sí.
 *
 * Se conserva el CONSERVADOR y con su matiz: la empresa está en beta abierta con
 * lanzamiento en 2026 (ver QUICK_FACTS), así que «+12.000 atletas activos» sin más no se
 * sostiene y «+2.400 en beta» sí. Ante dos cifras incompatibles, la que se publica es la
 * que se puede defender.
 */
export const DEPORTISTAS_BETA = '+2.400';

export const HERO_STATS = [
  { value: DEPORTISTAS_BETA, label: 'deportistas activos beta' },
  { value: '+180', label: 'entrenadores certificados' },
  { value: '+27', label: 'clubes y centros' },
  { value: '67%', label: 'tiempo gestión ahorrado' },
];

export const QUICK_FACTS = [
  { title: 'Fundada', value: '2025', sub: 'Verdejo Perez AIE' },
  { title: 'HQ', value: 'Palma de Mallorca, ES', sub: 'Equipo distribuido' },
  { title: 'Sector', value: 'Sport-Tech', sub: 'SaaS B2B/B2C' },
  { title: 'Estado', value: 'Beta abierta', sub: 'Lanzamiento 2026' },
];
