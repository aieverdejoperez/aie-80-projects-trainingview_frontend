// Soporte HelpHub data — C018 (8455:2).

export type HelpCategoryIcon =
  | 'start'
  | 'siku'
  | 'calendar'
  | 'performance'
  | 'integrations'
  | 'billing';

export interface HelpCategory {
  slug: string;
  icon: HelpCategoryIcon;
  title: string;
  desc: string;
  count: number;
}

export const HELP_CATEGORIES: HelpCategory[] = [
  {
    slug: 'empezar',
    icon: 'start',
    title: 'Empezar',
    desc: 'Crea tu cuenta y configura tu primer entrenamiento.',
    count: 24,
  },
  {
    slug: 'siku-ai',
    icon: 'siku',
    title: 'SIKU AI',
    desc: 'Cómo generar sesiones con lenguaje natural.',
    count: 18,
  },
  {
    slug: 'calendario',
    icon: 'calendar',
    title: 'Calendario',
    desc: 'Planifica, edita y comparte sesiones.',
    count: 22,
  },
  {
    slug: 'performance',
    icon: 'performance',
    title: 'Performance',
    desc: 'CTL/ATL/TSB, PRs, análisis de carga.',
    count: 15,
  },
  {
    slug: 'integraciones',
    icon: 'integrations',
    title: 'Integraciones',
    desc: 'Garmin, Strava, Apple Health, Zwift, FIT.',
    count: 12,
  },
  {
    slug: 'cuenta-facturacion',
    icon: 'billing',
    title: 'Cuenta y facturación',
    desc: 'Planes, pagos, cancelación, facturas.',
    count: 19,
  },
];

export interface PopularArticle {
  slug: string;
  title: string;
  category: string;
  readMin: number;
  views: string;
}

export const POPULAR_ARTICLES: PopularArticle[] = [
  {
    slug: 'conectar-garmin',
    title: 'Cómo conectar Garmin Connect (paso a paso)',
    category: 'Integraciones',
    readMin: 4,
    views: '12.4k',
  },
  {
    slug: 'primer-entrenamiento-siku',
    title: 'Mi primer entrenamiento con SIKU AI',
    category: 'SIKU AI',
    readMin: 6,
    views: '9.8k',
  },
  {
    slug: 'cancelar-cambiar-plan',
    title: 'Cancelar o cambiar mi plan de suscripción',
    category: 'Cuenta y facturación',
    readMin: 2,
    views: '7.2k',
  },
  {
    slug: 'interpretar-ctl-atl-tsb',
    title: 'Cómo interpretar CTL, ATL y TSB',
    category: 'Performance',
    readMin: 8,
    views: '6.5k',
  },
  {
    slug: 'train-link-encontrar-coach',
    title: 'Train-Link: cómo encontrar un entrenador',
    category: 'Train-Link',
    readMin: 5,
    views: '5.1k',
  },
];
