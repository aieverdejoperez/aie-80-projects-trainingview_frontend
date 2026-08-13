// i18n diccionario TRAIN-LINK — copy de las pantallas del marketplace de coaching
// (R036 network · R037 proposals · R038 contracts · R039 payments · R040 reviews ·
// R041 config). Consumido por los `*-view.tsx` de features/train-link/* vía useDict.
//
// Estructura plana por pantalla; orden idéntico entre locales para que el typecheck
// detecte gaps. Los locales NO-es son copia honesta del español (fallback): TV-559
// rellenará las traducciones reales. NO inventar traducciones aquí.

import type { Locale } from '../locales';

export type TrainLinkDict = {
  /** Etiqueta de marca compartida por la cabecera de todas las pantallas. */
  brand: string;
  network: {
    title: string;
    subtitle: string;
    error: string;
    empty: string;
    verified: string;
    review_singular: string;
    review_plural: string;
    per_hour: string;
    contact: string;
  };
  proposals: {
    title: string;
    subtitle: string;
    create: string;
    error: string;
    empty: string;
    reject: string;
    accept: string;
    status_sent: string;
    status_accepted: string;
    status_rejected: string;
    status_expired: string;
  };
  contracts: {
    title: string;
    subtitle: string;
    error: string;
    empty: string;
    per_month: string;
    /** "Desde {date}" — prefijo de la fecha de inicio. */
    since: string;
    /** " · hasta {date}" — sufijo opcional de la fecha de fin. */
    until: string;
    status_active: string;
    status_paused: string;
    status_ended: string;
  };
  payments: {
    title: string;
    subtitle: string;
    balance_label: string;
    error: string;
    empty: string;
    /** "Comisión {amount}" — prefijo de la comisión por pago. */
    fee: string;
    status_pending: string;
    status_paid: string;
    status_failed: string;
    status_refunded: string;
  };
  reviews: {
    title: string;
    subtitle: string;
    create: string;
    error: string;
    empty: string;
    /** "{rating} de 5 estrellas" — aria-label de la fila de estrellas. */
    stars_aria: string;
  };
  config: {
    title: string;
    subtitle: string;
    error: string;
    accepting_label: string;
    accepting_hint: string;
    /** "Tarifa por hora ({currency})" — label con la divisa interpolada. */
    rate_label: string;
    sports_label: string;
    sports_placeholder: string;
    sports_hint: string;
    autoaccept_label: string;
    autoaccept_hint: string;
    save: string;
  };
};

const es: TrainLinkDict = {
  brand: 'Train-Link',
  network: {
    title: 'Red de coaches',
    subtitle: 'Descubre coaches certificados. Filtra por deporte, valoración y tarifa.',
    error: 'No se pudieron cargar los coaches. Reintenta en unos segundos.',
    empty: 'Aún no hay coaches disponibles en tu red.',
    verified: 'Verificado',
    review_singular: 'reseña',
    review_plural: 'reseñas',
    per_hour: '/h',
    contact: 'Contactar',
  },
  proposals: {
    title: 'Propuestas',
    subtitle: 'Propuestas de servicio entre coach y atleta. Acepta o rechaza las recibidas.',
    create: 'Nueva propuesta',
    error: 'No se pudieron cargar las propuestas. Reintenta en unos segundos.',
    empty: 'Aún no tienes propuestas.',
    reject: 'Rechazar',
    accept: 'Aceptar',
    status_sent: 'Enviada',
    status_accepted: 'Aceptada',
    status_rejected: 'Rechazada',
    status_expired: 'Caducada',
  },
  contracts: {
    title: 'Contratos',
    subtitle: 'Tus acuerdos de coaching activos, en pausa y finalizados.',
    error: 'No se pudieron cargar los contratos. Reintenta en unos segundos.',
    empty: 'Aún no tienes contratos de coaching.',
    per_month: '/mes',
    since: 'Desde {date}',
    until: ' · hasta {date}',
    status_active: 'Activo',
    status_paused: 'En pausa',
    status_ended: 'Finalizado',
  },
  payments: {
    title: 'Pagos',
    subtitle: 'Historial de cobros derivados de tus contratos y saldo disponible.',
    balance_label: 'Saldo disponible',
    error: 'No se pudieron cargar los pagos. Reintenta en unos segundos.',
    empty: 'Aún no tienes pagos registrados.',
    fee: 'Comisión {amount}',
    status_pending: 'Pendiente',
    status_paid: 'Cobrado',
    status_failed: 'Fallido',
    status_refunded: 'Reembolsado',
  },
  reviews: {
    title: 'Reseñas',
    subtitle: 'Valoraciones que los atletas dejan a sus coaches.',
    create: 'Escribir reseña',
    error: 'No se pudieron cargar las reseñas. Reintenta en unos segundos.',
    empty: 'Aún no hay reseñas.',
    stars_aria: '{rating} de 5 estrellas',
  },
  config: {
    title: 'Configuración',
    subtitle: 'Disponibilidad, tarifa por hora y preferencias de tu marketplace de coaching.',
    error: 'No se pudo cargar la configuración. Reintenta en unos segundos.',
    accepting_label: 'Aceptar nuevos clientes',
    accepting_hint: 'Tu perfil aparece en la red de coaches cuando está activo.',
    rate_label: 'Tarifa por hora ({currency})',
    sports_label: 'Deportes',
    sports_placeholder: 'ciclismo, running, natación',
    sports_hint: 'Separa los deportes por comas.',
    autoaccept_label: 'Aceptar propuestas automáticamente',
    autoaccept_hint: 'Las propuestas entrantes se aceptan sin revisión manual.',
    save: 'Guardar',
  },
};

// Fallback honesto: todos los locales no-es apuntan a `es` (alias) hasta que TV-559
// aporte las traducciones reales. NO inventar traducciones aquí. El alias deja la deuda
// visible en `npm run i18n:audit` (fallback:es) en lugar de fingir traducción.
export const TRAIN_LINK_DICTIONARIES: Record<Locale, TrainLinkDict> = {
  es,
  en: es,
  ca: es,
  fr: es,
  de: es,
  it: es,
  pt: es,
};

/** Helper de interpolación — sustituye `{key}` por vars[key] en strings traducidos.
 *  Mismo contrato que el de auth/register; duplicado aquí para que el view no dependa
 *  de otro diccionario. */
export function tInterpolate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
}
