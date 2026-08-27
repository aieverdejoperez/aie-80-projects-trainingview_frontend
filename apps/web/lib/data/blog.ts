// Blog Categories and Types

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
  coverSrc?: string;
  content: string;
  featured?: boolean;
  published?: boolean;
}
