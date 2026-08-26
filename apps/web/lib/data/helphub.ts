// Centro de ayuda — categorías y artículos destacados.
//
// POR QUÉ ESTE FICHERO CAMBIÓ DE FORMA
//
// Antes declaraba seis categorías con un `count` escrito a mano: 24 + 18 + 22 + 15 + 12
// + 19 = 110 artículos anunciados al usuario. No existía ninguno. Y cada tarjeta
// enlazaba a `/support/categoria/<slug>`, una ruta que no está en el filesystem ni
// declarada en el registro, así que los seis enlaces daban 404.
//
// Eso además tenía una consecuencia que no se veía: Next hace prefetch de los `<Link>`
// al entrar en pantalla, los seis 404 quedaban colgados, el capturador global de errores
// los reportaba y la cola de analítica reprogramaba temporizadores cada 5 s. Resultado:
// `/es/support` no alcanzaba estado ocioso de red NUNCA (Playwright agotaba 90 s).
//
// La corrección de raíz es que el recuento deje de ser un dato que alguien escribe y pase
// a ser un dato que se calcula. `contarPorCategoria` cuenta sobre `FAQ_ITEMS`, que es el
// contenido real y ya redactado. Si mañana se añaden preguntas, el número sube solo; si
// se quitan, baja solo. No puede volver a mentir.
//
// Y el destino de cada tarjeta pasa a ser `/faq?cat=<id>`, que existe, filtra de verdad
// y trae buscador con debounce ya implementado en `components/marketing/faq-accordion`.

import { FAQ_ITEMS, type FaqCategory } from './faq';

export type HelpCategoryIcon =
  | 'start'
  | 'siku'
  | 'calendar'
  | 'performance'
  | 'integrations'
  | 'billing'
  | 'privacy'
  | 'support';

export interface HelpCategory {
  /** Categoría real del dataset de FAQ. Es lo que se pasa como `?cat=`. */
  cat: Exclude<FaqCategory, 'all'>;
  icon: HelpCategoryIcon;
  title: string;
  desc: string;
  /** Derivado de FAQ_ITEMS. Nunca se escribe a mano. */
  count: number;
}

function contarPorCategoria(cat: Exclude<FaqCategory, 'all'>): number {
  return FAQ_ITEMS.filter((f) => f.category === cat).length;
}

const DEFINICIONES: ReadonlyArray<Omit<HelpCategory, 'count'>> = [
  {
    cat: 'cuenta',
    icon: 'start',
    title: 'Cuenta y primeros pasos',
    desc: 'Crea tu cuenta, verifica el email y completa el onboarding.',
  },
  {
    cat: 'siku-ai',
    icon: 'siku',
    title: 'SIKU AI',
    desc: 'Cómo generar sesiones con lenguaje natural y qué límites tiene.',
  },
  {
    cat: 'planes',
    icon: 'calendar',
    title: 'Entrenamientos',
    desc: 'Planifica, edita y comparte sesiones en tu calendario.',
  },
  {
    cat: 'integraciones',
    icon: 'integrations',
    title: 'Dispositivos y sensores',
    desc: 'Conecta Garmin y Strava, y resuelve problemas de sincronización.',
  },
  {
    cat: 'facturacion',
    icon: 'billing',
    title: 'Facturación y planes',
    desc: 'Planes, pagos, cambios de suscripción y facturas.',
  },
  {
    cat: 'train-link',
    icon: 'performance',
    title: 'Train-Link',
    desc: 'Encuentra profesionales verificados y entiende cómo se contratan.',
  },
  {
    cat: 'privacidad',
    icon: 'privacy',
    title: 'Privacidad y RGPD',
    desc: 'De quién son tus datos, cómo exportarlos y cómo borrarlos.',
  },
  {
    cat: 'soporte',
    icon: 'support',
    title: 'Soporte',
    desc: 'Cómo contactarnos y qué esperar de los tiempos de respuesta.',
  },
];

/** Solo se publican las categorías que tienen contenido de verdad. */
export const HELP_CATEGORIES: HelpCategory[] = DEFINICIONES.map((d) => ({
  ...d,
  count: contarPorCategoria(d.cat),
})).filter((c) => c.count > 0);

export interface PopularArticle {
  /** `id` de una FaqItem real: se usa como ancla en /faq. */
  id: string;
  title: string;
  category: string;
  cat: Exclude<FaqCategory, 'all'>;
}

/**
 * Preguntas destacadas. Cada una apunta a una `FaqItem` que EXISTE y tiene respuesta
 * escrita: se valida abajo al construir la lista, así que un id equivocado se cae al
 * importar y no llega a producción como enlace muerto.
 *
 * Se retiró el campo `views` ('12.4k', '9.8k'…): eran literales de vanidad sobre
 * artículos inexistentes, y no hay telemetría que los respalde.
 */
const DESTACADAS: ReadonlyArray<{
  id: string;
  category: string;
  cat: PopularArticle['cat'];
}> = [
  { id: 'como-creo-cuenta', category: 'Cuenta', cat: 'cuenta' },
  {
    id: 'dispositivos-soportados',
    category: 'Dispositivos',
    cat: 'integraciones',
  },
  { id: 'siku-que-es', category: 'SIKU AI', cat: 'siku-ai' },
  { id: 'cancelar-suscripcion', category: 'Facturación', cat: 'facturacion' },
  { id: 'propietario-datos', category: 'Privacidad', cat: 'privacidad' },
];

export const POPULAR_ARTICLES: PopularArticle[] = DESTACADAS.map((d) => {
  const item = FAQ_ITEMS.find((f) => f.id === d.id);
  return item ? { id: d.id, title: item.question, category: d.category, cat: d.cat } : null;
}).filter((a): a is PopularArticle => a !== null);
