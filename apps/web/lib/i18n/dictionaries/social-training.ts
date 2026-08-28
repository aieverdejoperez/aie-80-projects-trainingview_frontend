import type { Locale } from '../locales';

// Diccionario de SOCIAL TRAINING.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ EXISTE
//
// Las pantallas de social se construyeron contra el Figma con el copy escrito
// directamente en el JSX. Son textos de usuario, así que su sitio es un diccionario:
// mientras vivan en el componente no se pueden traducir ni revisar sin tocar código.
//
// Se abre aquí, con lo que el guard `view-authoring` señala hoy. NO están todavía todas
// las cadenas de social: quedan las de las demás vistas del módulo, y se dice en vez de
// fingir que el trabajo está cerrado.
//
// Los seis idiomas no-español apuntan al español a propósito, igual que hace
// `laurent-pending.ts`: un alias honesto es mejor que una traducción inventada.

export type SocialTrainingDict = {
  /** Campo de búsqueda de la pantalla «Descubrir». */
  buscar_placeholder: string;
  buscar_etiqueta: string;

  /** El muro (S1, `19135:7401`). */
  muro_titulo: string;
  muro_nav_etiqueta: string;
  muro_pestana_siguiendo: string;
  muro_pestana_club: string;
  muro_pestana_descubrir: string;
  /** Subtítulo: «{total} publicaciones · {hoy} de hoy». */
  muro_resumen_cargando: string;
  muro_resumen_vacio: string;
  muro_resumen_una: string;
  muro_resumen_varias: string;
  muro_resumen_de_hoy: string;
  /** Pie de la lista, cuando ya no hay más que leer. */
  muro_pie: string;
};

const es: SocialTrainingDict = {
  // Dice EXACTAMENTE lo que busca. El Figma prometía también personas, rutas y
  // etiquetas, y de esas tres no hay endpoint de ninguna: un campo que promete buscar
  // algo que no busca es peor que uno que promete menos.
  buscar_placeholder: 'Busca un club, un reto o una quedada',
  buscar_etiqueta: 'Buscar en la comunidad',

  muro_titulo: 'Tu muro',
  muro_nav_etiqueta: 'Vistas de social',
  muro_pestana_siguiendo: 'Siguiendo',
  muro_pestana_club: 'Mi club',
  muro_pestana_descubrir: 'Descubrir',

  // EL SUBTITULO DEL FIGMA DICE «Sigues a 128 personas · 14 actividades nuevas hoy».
  // De esos dos numeros solo uno se puede saber: cuantas publicaciones hay y cuantas son
  // de hoy, que sale de los items ya cargados. A cuanta gente sigo NO esta en ningun
  // contrato —no hay endpoint de seguidos—, asi que no se escribe.
  muro_resumen_cargando: 'Cargando lo último de la gente a la que sigues…',
  muro_resumen_vacio: 'Lo que publique la gente a la que sigues aparecerá aquí.',
  muro_resumen_una: '1 publicación',
  muro_resumen_varias: '{n} publicaciones',
  muro_resumen_de_hoy: '{n} de hoy',

  muro_pie: 'Has visto las novedades de hoy.',
};

export const SOCIAL_TRAINING_DICTIONARIES: Record<Locale, SocialTrainingDict> = {
  es,
  en: es,
  ca: es,
  fr: es,
  de: es,
  it: es,
  pt: es,
};
