import type { Locale } from '@/lib/i18n/locales';

// Copy del dashboard de inicio del entrenador (Figma 19681:28040).
export interface HomeDict {
  blog_filter_category: string;
  blog_read_article: string;
  // Cabecera + SIKU
  siku_basis_prefix: string;
  siku_why_short: string;
  // Sesión de hoy
  today_title: string;
  action_view_plan: string;
  action_start: string;
  action_new_session: string;
  action_details: string;
  structure_title: string;
  /*
   * `plan.intensity` es un JUEGO CERRADO del dominio —`low | moderate | high | maximal`,
   * declarado en `activities.contract.ts:72`— y se estaba pintando CRUDO en la tarjeta: en
   * pantalla salia la palabra «moderate», en ingles.
   *
   * Traducir aqui y no en el mapper es la doctrina que el propio mapper ya sienta para
   * `devicesSyncLabel`: «el idioma y el formato son del cliente, y una cadena cocinada en
   * el mapper seria intraducible».
   *
   * REGLA DURA: un valor que NO este en el juego cerrado no se pinta. Un `maximal` sin
   * entrada tiene que ser un hueco, nunca un `maximal` en pantalla.
   */
  intensity_label: string;
  intensity_low: string;
  intensity_moderate: string;
  intensity_high: string;
  intensity_maximal: string;
  // Carga
  load_title: string;
  load_forma: string;
  load_fatiga: string;
  load_estado: string;
  load_ratio: string;
  load_neuromuscular: string;
  load_cardiovascular: string;
  load_metabolic: string;
  // Rendimiento
  performance_title: string;
  performance_marks_label: string;
  /** Rango del gráfico de carga: el nodo pone «6 semanas» en la cabecera. */
  load_range_label: string;
  /** Cabecera de las sesiones de hoy que NO son la principal. */
  schedule_rest_title: string;
  performance_zones_label: string;
  /** «polarizado: 73 % suave, 12 % duro» — se arma con los dos porcentajes calculados. */
  performance_zones_note: string;
  action_view_performance: string;
  // Feed
  feed_title: string;
  feed_following: string;
  feed_club: string;
  feed_popular: string;
  action_view_feed: string;
  /**
   * Rótulo accesible de la banda de indicadores. No se ve en pantalla —los cinco datos ya
   * se rotulan uno a uno—, pero sin él un lector de pantalla entra en una fila de cifras
   * sueltas sin saber qué es el bloque.
   */
  stats_label: string;
  // Atletas
  athletes_title: string;
  // Semana
  week_title: string;
  week_sessions: string;
  week_time: string;
  week_distance: string;
  week_plan_suffix: string;
  week_volume_label: string;
  action_view_month: string;
  // Temporada
  season_title: string;
  season_action: string;
  // Negocio
  business_title: string;
  action_view_summary: string;
  // Mensajes
  messages_title: string;
  msg_all: string;
  msg_coach: string;
  msg_clubs: string;
  msg_system: string;
  msg_placeholder: string;
  msg_send_aria: string;
  /** Sin ninguna conversacion todavia. */
  msg_empty: string;
  /** Con conversaciones, pero ninguna en el filtro elegido. */
  msg_empty_filter: string;
  // Banda inferior
  objectives_title: string;
  action_edit: string;
  event_title: string;
  action_discover: string;
  community_title: string;
  action_view_all_short: string;
  // Dispositivos
  devices_title: string;
  devices_add: string;
  devices_manage: string;
  /** «Última sincronización hace 6 min». `{when}` lo pone quien pinta. */
  devices_last_sync: string;
  // Genéricos
  action_view_all: string;
}

const es: HomeDict = {
  blog_filter_category: 'Filtrar por categoría',
  blog_read_article: 'Leer artículo',
  siku_basis_prefix: 'Basado en:',
  siku_why_short: 'Revisar',
  today_title: 'Sesión de hoy',
  action_view_plan: 'Ver plan',
  action_start: 'Iniciar sesión',
  action_new_session: 'Nueva sesión',
  action_details: 'Ver detalles',
  structure_title: 'Estructura',
  intensity_label: 'Intensidad',
  intensity_low: 'Suave',
  intensity_moderate: 'Moderada',
  intensity_high: 'Alta',
  intensity_maximal: 'Máxima',
  load_title: 'Carga de entrenamiento',
  load_forma: 'Carga crónica',
  load_fatiga: 'Fatiga aguda',
  load_estado: 'Readiness',
  load_ratio: 'Ratio agudo/crónico',
  load_neuromuscular: 'Neuromuscular',
  load_cardiovascular: 'Cardiovascular',
  load_metabolic: 'Metabólico',
  performance_title: 'Tu rendimiento',
  performance_marks_label: 'Marcas recientes',
  load_range_label: '6 semanas',
  schedule_rest_title: 'Lo que te queda hoy',
  performance_zones_label: 'Dónde has entrenado · últimas 4 semanas',
  performance_zones_note: 'polarizado: {suave} % suave, {duro} % duro',
  action_view_performance: 'Ver Performance',
  feed_title: 'Feed de entrenamiento',
  feed_following: 'Siguiendo',
  feed_club: 'Club',
  feed_popular: 'Popular',
  action_view_feed: 'Ver feed completo',
  stats_label: 'Indicadores',
  athletes_title: 'Mis atletas',
  week_title: 'Esta semana',
  week_sessions: 'Sesiones',
  week_time: 'Tiempo',
  week_distance: 'Distancia',
  week_plan_suffix: 'del plan',
  week_volume_label: 'Volumen por día (min)',
  action_view_month: 'Ver mes',
  season_title: 'Temporada',
  season_action: 'Ver plan',
  business_title: 'Negocio',
  action_view_summary: 'Ver resumen',
  messages_title: 'Mensajes',
  msg_all: 'Todos',
  msg_coach: 'Coach',
  msg_clubs: 'Clubs',
  msg_system: 'Sistema',
  msg_placeholder: 'Escribe un mensaje…',
  msg_send_aria: 'Enviar mensaje',
  msg_empty: 'Todavía no tienes ninguna conversación. Escribe abajo y empieza una.',
  msg_empty_filter: 'Ninguna conversación con ese filtro.',
  objectives_title: 'Objetivos de abril',
  action_edit: 'Editar',
  event_title: 'Próximo evento',
  action_discover: 'Descubrir',
  community_title: 'Comunidad',
  action_view_all_short: 'Ver todo',
  devices_title: 'Dispositivos',
  devices_add: 'Añadir',
  devices_manage: 'Gestionar',
  devices_last_sync: 'Última sincronización {when}',
  action_view_all: 'Ver todos',
};

// Fallback honesto: los 6 locales restantes apuntan a `es` (alias) hasta que el
// pipeline TV-559 inyecte las traducciones reales. No se traducen a máquina
// (decisión de Carles). `i18n:audit` los reporta como fallback pendiente.
export const HOME_DICTIONARIES: Record<Locale, HomeDict> = {
  es,
  en: es,
  ca: es,
  fr: es,
  de: es,
  it: es,
  pt: es,
};
