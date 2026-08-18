// Blog data — Hub C019 (8455:6) + Article example C020 (8455:10).

export type BlogCategory =
  | 'all'
  | 'siku-ai'
  | 'periodizacion'
  | 'casos-de-exito'
  | 'producto'
  | 'industria'
  | 'tutoriales';

export const BLOG_CATEGORIES: ReadonlyArray<{
  id: BlogCategory;
  label: string;
}> = [
  { id: 'all', label: 'Todos' },
  { id: 'siku-ai', label: 'SIKU AI' },
  { id: 'periodizacion', label: 'Periodización' },
  { id: 'casos-de-exito', label: 'Casos de éxito' },
  { id: 'producto', label: 'Producto' },
  { id: 'industria', label: 'Industria' },
  { id: 'tutoriales', label: 'Tutoriales' },
];

export interface BlogPost {
  slug: string;
  category: Exclude<BlogCategory, 'all'>;
  categoryLabel: string;
  title: string;
  excerpt: string;
  author: string;
  date: string;
  readMin: number;
  featured?: boolean;
}

export const FEATURED_POST: BlogPost = {
  slug: 'siku-vs-chatgpt',
  category: 'siku-ai',
  categoryLabel: 'SIKU AI',
  title: 'Por qué construimos SIKU desde cero en lugar de usar ChatGPT',
  excerpt:
    'Tras 6 meses de pruebas con entrenadores reales, descubrimos que GPT-4 falla en lo que más importa: periodización fisiológica. Esta es la historia técnica de SIKU.',
  author: 'Marti Verdejo',
  date: '18 abril 2026',
  readMin: 8,
  featured: true,
};

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'plantillas-siku-triatlon',
    category: 'siku-ai',
    categoryLabel: 'SIKU AI',
    title: '5 plantillas SIKU para coaches de triatlón',
    excerpt: 'Plantillas listas para usar con prompts validados.',
    author: 'Marti Verdejo',
    date: '12 abril 2026',
    readMin: 6,
  },
  {
    slug: 'bloque-base-half-ironman',
    category: 'periodizacion',
    categoryLabel: 'Periodización',
    title: 'Bloque base de 8 semanas para Half-Ironman',
    excerpt: 'Estructura semanal completa con CTL/ATL targets.',
    author: 'Sport Lab',
    date: '8 abril 2026',
    readMin: 9,
  },
  {
    slug: 'train-link-reviews',
    category: 'producto',
    categoryLabel: 'Producto',
    title: 'Train-Link: nuevo sistema de reviews bidireccional',
    excerpt: 'Coaches y atletas pueden revisarse mutuamente con anti-fraud.',
    author: 'Producto TV',
    date: '5 abril 2026',
    readMin: 3,
  },
  {
    slug: 'club-nautico-levante-caso',
    category: 'casos-de-exito',
    categoryLabel: 'Casos de éxito',
    title: 'Cómo el Club Náutico Levante redujo 70% el tiempo de gestión',
    excerpt: 'De Excel + WhatsApp a una plataforma única en 6 semanas.',
    author: 'Equipo TV',
    date: '1 abril 2026',
    readMin: 7,
  },
  {
    slug: 'sport-tech-2026',
    category: 'industria',
    categoryLabel: 'Industria',
    title: 'Estado del sport-tech 2026: 5 tendencias',
    excerpt: 'IA aplicada, multi-deporte, ecosistemas conectados.',
    author: 'Industria',
    date: '28 marzo 2026',
    readMin: 11,
  },
  {
    slug: 'conecta-garmin-90s',
    category: 'tutoriales',
    categoryLabel: 'Tutoriales',
    title: 'Conecta tu Garmin Forerunner en 90 segundos',
    excerpt: 'Webhook real-time, sync bidireccional, FAQ común.',
    author: 'Soporte',
    date: '25 marzo 2026',
    readMin: 2,
  },
];

export const FEATURED_POST_TOC = [
  { id: 'el-problema', label: '1. El problema' },
  { id: 'por-que-no-gpt4', label: '2. Por qué no GPT-4 directo' },
  { id: 'arquitectura-siku', label: '3. Arquitectura SIKU' },
  { id: 'datos-entrenamiento', label: '4. Datos y entrenamiento' },
  { id: 'resultados-q1', label: '5. Resultados primer trimestre' },
  { id: 'roadmap', label: '6. Roadmap' },
];
