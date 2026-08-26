// A DÓNDE LLEVA la ficha de un atleta. Fuente única.
//
// Vivían dentro de `athletes-container.tsx`, así que el detalle de grupo —que enseña la
// MISMA ficha de la MISMA persona— no podía usarlos y habría acabado con su propia copia.
// Dos juegos de enlaces para las mismas cuatro pantallas es la forma garantizada de que
// dentro de un mes uno lleve el sujeto en la query y el otro no.
//
// Ninguno escribe una ruta literal: todos salen de los builders de `ROUTES` (regla B9),
// incluidos los comentarios — el guard también los caza ahí (CLAUDE.md §2).

import { subjectHref } from '@/lib/coaching/subject';
import { ROUTES } from '@/lib/routes/gen';
import { buildEntitySlug } from '@/lib/slug/entity-slug';

export type AthleteSlugInput = string | { id: string; name?: string | null };

function toSlug(input: AthleteSlugInput): string {
  return typeof input === 'string' ? input : buildEntitySlug(input);
}

/**
 * Ficha del atleta en el roster. El roster despliega en su propia lista, así que el
 * destino no es otra pantalla sino la misma con esa fila ya abierta: por eso el id viaja
 * en la query y no en el path.
 */
export function athleteHref(athlete: AthleteSlugInput): string {
  return `${ROUTES.app.athletes()}?athlete=${toSlug(athlete)}`;
}

/** Detalle de un grupo. El builder da la raíz y el id se cuelga detrás. */
export function groupHref(group: string | { id: string; name?: string | null }): string {
  const slug = typeof group === 'string' ? group : buildEntitySlug(group);
  return `${ROUTES.app.athletes.groups()}/${slug}`;
}

/**
 * Editor de UNA sesión. Se usa el builder SIN slug de temporada —el que redirige a la
 * activa— porque desde Atletas no se sabe en qué temporada vive esa sesión: el roster es
 * transversal a las temporadas y forzar un slug aquí sería inventárselo. La sesión se
 * identifica por `?id`, que es lo que lee el editor.
 */
export function sessionHref(sessionId: string): string {
  return `${ROUTES.app.season.sessions.editor()}?id=${encodeURIComponent(sessionId)}`;
}

/**
 * Las pantallas a las que lleva la fila de acciones, con el atleta como SUJETO
 * (`?athlete=<id>`, lib/coaching/subject.ts).
 *
 * SIN ENDPOINTS NI PANTALLAS NUEVAS: plan de temporada, calendario y rendimiento ya leen
 * ese parámetro y pintan los datos de esa persona. Lo único que hace falta desde aquí es
 * abrirlas apuntando a quien toca.
 *
 * Builders sin slug por el mismo motivo que `sessionHref`. Los puentes sin slug redirigen
 * a la temporada activa CONSERVANDO el query string, así que el sujeto sobrevive al salto.
 */
function subjectSearchHref(
  pathname: string,
  athlete: AthleteSlugInput,
  extra?: URLSearchParams,
): string {
  return subjectHref(pathname, extra ?? new URLSearchParams(), {
    kind: 'athlete',
    id: toSlug(athlete),
  });
}

export function assignPlanHref(athlete: AthleteSlugInput): string {
  return subjectSearchHref(ROUTES.app.season.plan(), athlete);
}

/**
 * Calendario del atleta CON el modal de nueva sesión ya abierto: `new=1` es lo que el
 * board mira para montarlo y `date` la fecha que precarga (los dos parámetros que usa su
 * propio botón "+"). Se manda la fecha de hoy porque es la suposición que el calendario
 * hace igualmente cuando no la recibe, y así el modal abre con algo visible.
 */
export function scheduleHref(athlete: AthleteSlugInput, todayISO: string): string {
  return subjectSearchHref(
    ROUTES.app.season.programming(),
    athlete,
    new URLSearchParams({ new: '1', date: todayISO }),
  );
}

export function reportHref(athlete: AthleteSlugInput): string {
  return subjectSearchHref(ROUTES.app.season.performance(), athlete);
}

/**
 * SUS FACTURAS: Facturación con el cliente ya seleccionado.
 *
 * POR QUÉ SE NAVEGA Y NO SE PINTAN AQUÍ. Las facturas viven en `features/business/billing`
 * y una feature no importa de otra (regla B1). Se podría haber cruzado en la capa de
 * composición —como se hizo con "Mensaje"—, pero ahí el motivo era otro: abrir un hilo es
 * una ESCRITURA que la ficha necesita hacer. Aquí no hay nada que escribir: la pantalla de
 * Facturación ya existe, ya sabe pintar una factura entera con su base, su IVA y su
 * retención, y ya tiene el panel de detalle y las cuatro acciones del ciclo de vida.
 * Duplicar aquí una lista de facturas sería un segundo sitio donde se leen los mismos
 * documentos, y el día que cambie el desglose sólo cambiará uno de los dos.
 *
 * El id que viaja es el del CLIENTE (`AthleteDetail.clientId`), no el del atleta: quien
 * factura es el cliente de la cartera y es la clave que `GET business/invoices` filtra
 * (`?clientId=`). Cruzar por nombre sería garantizar que un día se abren las facturas del
 * otro Marc Ferrer.
 */
export function invoicesHref(clientId: string): string {
  return `${ROUTES.app.business.billing()}?client=${encodeURIComponent(clientId)}`;
}

/**
 * Lunes de la semana SIGUIENTE a la que contiene `from`, en `YYYY-MM-DD`.
 *
 * Se calcula en UTC igual que lo hace el contrato (`weekStartUtc`): con horas locales, un
 * domingo por la noche en Madrid ya es lunes en UTC y la "semana siguiente" se saltaría una.
 */
export function nextMondayISO(from: Date): string {
  const d = new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate()));
  const dow = (d.getUTCDay() + 6) % 7; // 0 = lunes
  d.setUTCDate(d.getUTCDate() - dow + 7);
  return d.toISOString().slice(0, 10);
}
