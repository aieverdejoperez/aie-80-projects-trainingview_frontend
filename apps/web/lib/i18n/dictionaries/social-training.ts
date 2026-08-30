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
  /** La campana de la cabecera del muro (`19135:7419`). */
  muro_notificaciones: string;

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

  /** Retos y ligas (`challenges-view`) y el detalle de un reto. */
  retos_titulo: string;
  retos_intro: string;
  retos_sin_avance: string;
  retos_apuntarme: string;
  retos_para_llegar: string;
  retos_para_llegar_ayuda: string;
  retos_no_disponible: string;
  retos_no_disponible_detalle: string;
  retos_error: string;
  retos_reintentar: string;
  /** Las dos acciones de la cabecera del S7 (`19150:7774`). */
  retos_como_funcionan: string;
  retos_crear: string;

  /** Las pastillas de filtro de Quedadas (`19154:7922`) y Rutas (`19152:7895`). */
  filtro_todas: string;
  filtro_quedadas_etiqueta: string;
  filtro_rutas_etiqueta: string;
  filtro_rutas_cortas: string;
  filtro_rutas_desnivel: string;

  /** Descubrir (`community-view`). */
  descubrir_titulo: string;
  descubrir_intro: string;
  descubrir_recientes: string;
  descubrir_borrar: string;

  /** Quedadas (`events-view`). */
  quedadas_titulo: string;
  quedadas_intro: string;

  /** Progreso y insignias (`gamification-view`). */
  juego_titulo: string;
  juego_intro: string;
  juego_error: string;
  juego_vacio: string;
  juego_insignias: string;
  juego_sin_insignias: string;
  juego_bloqueada: string;

  /** Clubes (`groups-view`). */
  clubes_titulo: string;
  clubes_intro: string;

  /** Rutas (`routes-view`). */
  rutas_titulo: string;
  rutas_intro: string;
};

const es: SocialTrainingDict = {
  // Dice EXACTAMENTE lo que busca. El Figma prometía también personas, rutas y
  // etiquetas, y de esas tres no hay endpoint de ninguna: un campo que promete buscar
  // algo que no busca es peor que uno que promete menos.
  // DIVERGIA: esta clave ya existia con «Busca un club, un reto o una quedada» y NO la
  // usaba nadie, mientras la pantalla escribia «Buscar clubes, retos, quedadas y rutas»
  // a pelo en el JSX. Dos textos para el mismo campo, y el que se veia era el otro. Se
  // conserva EL DE LA PANTALLA: este cambio mueve copy de sitio, no la reescribe.
  buscar_placeholder: 'Buscar clubes, retos, quedadas y rutas',
  buscar_etiqueta: 'Buscar en la comunidad',
  muro_notificaciones: 'Novedades',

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

  // ── Retos ────────────────────────────────────────────────────────────────
  retos_titulo: 'Retos y ligas',
  retos_intro:
    'Competir es opcional: puedes salir de una liga cuando quieras y tu plan de entrenamiento no cambia.',
  // Se usa en la lista Y en el detalle: el mismo hecho, escrito una vez.
  retos_sin_avance: 'Este reto todavía no informa de tu avance.',
  retos_apuntarme: 'Apuntarme',
  retos_para_llegar: 'Para llegar',
  retos_para_llegar_ayuda:
    'Sale de tu avance y de la fecha de fin. No cuenta lo que tengas planificado y todavía no hayas hecho.',
  retos_no_disponible: 'Todavía no disponible',
  retos_no_disponible_detalle:
    'La clasificación, tu ritmo día a día, la actividad del reto y las fotos de quien participa llegarán cuando el servidor las guarde. De momento este reto sabe tu avance, cuánta gente hay dentro y cuándo termina.',
  retos_error: 'El reto no ha cargado',
  retos_reintentar: 'Reintentar',
  retos_como_funcionan: 'Cómo funcionan',
  retos_crear: 'Crear un reto',
  filtro_todas: 'Todas',
  filtro_quedadas_etiqueta: 'Filtrar quedadas',
  filtro_rutas_etiqueta: 'Filtrar rutas',
  filtro_rutas_cortas: 'Menos de 50 km',
  filtro_rutas_desnivel: 'Con desnivel',

  // ── Descubrir ────────────────────────────────────────────────────────────
  descubrir_titulo: 'Descubrir',
  descubrir_intro:
    'Gente que entrena como tú, clubes de tu zona y retos abiertos. Nada de esto ve tu plan de entrenamiento, y salir de un reto no lo cambia.',
  descubrir_recientes: 'Búsquedas recientes',
  descubrir_borrar: 'Borrar',

  // ── Quedadas ─────────────────────────────────────────────────────────────
  quedadas_titulo: 'Quedadas',
  quedadas_intro:
    'Carreras, salidas de grupo y clínicas. Apuntarte no cambia tu plan de entrenamiento: es sólo decir que vas.',

  // ── Progreso e insignias ─────────────────────────────────────────────────
  juego_titulo: 'Gamificación',
  juego_intro: 'Tu nivel, experiencia, insignias y racha de entrenamiento.',
  juego_error: 'No se pudo cargar tu progreso. Reintenta en unos segundos.',
  juego_vacio: 'Aún no hay datos de gamificación.',
  juego_insignias: 'Insignias',
  juego_sin_insignias: 'Todavía no has ganado insignias.',
  juego_bloqueada: 'Bloqueada',

  // ── Clubes ───────────────────────────────────────────────────────────────
  clubes_titulo: 'Clubes y grupetas',
  clubes_intro:
    'Gente que entrena parecido a ti: se comparten salidas, rutas y quedadas. Unirte a un club no cambia tu plan de entrenamiento.',

  // ── Rutas ────────────────────────────────────────────────────────────────
  rutas_titulo: 'Rutas',
  rutas_intro:
    'Trazados que comparte la gente. Guarda los que quieras repetir y los tendrás a mano cuando planifiques.',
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
