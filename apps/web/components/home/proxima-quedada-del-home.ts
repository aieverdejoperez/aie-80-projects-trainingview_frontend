// De las quedadas de social a la tarjeta «Próximo evento» del inicio.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTA PIEZA EXISTE
//
// La tarjeta está construida entera —caja de la fecha, título, lugar, pila de inscritos y
// su rótulo— y NUNCA ha enseñado nada. No es un fallo de la tarjeta: el mapper del
// dashboard escribe `nextEvent: null` a pelo (`dashboard.mapper.ts`), porque
// `HomeDashboardDto` no manda ningún evento — el compositor del backend devuelve periodo,
// semana, temporada, objetivos, entrenador e integraciones, y nada más.
//
// Pero las quedadas SÍ existen, con endpoint propio (`GET social-training/events`) y con
// datos que ya se pintan en otro sitio: la barra derecha del muro
// (`components/social/columna-del-muro.tsx`) lleva su bloque «Próxima quedada» funcionando.
// O sea, el mismo caso que los mensajes: el dato existe, sólo que no viaja por donde la
// tarjeta lo esperaba.
//
// Vive en `components/` y no en `features/home/` porque el guard B1 prohíbe que una feature
// importe de otra, con razón: son dos dominios. Mismo patrón que `mensajes-del-home.ts`.

import type { HomeNextEvent } from '@/features/home';
import type { TrainingEvent } from '@/features/social-training/events';

/**
 * La quedada más próxima que TODAVÍA NO HA PASADO, en la forma que pinta la tarjeta.
 *
 * Se filtra por futuro y se ordena aquí en vez de fiarse del orden de llegada: el contrato
 * no promete ninguno, y enseñar como «próximo evento» una quedada de la semana pasada es de
 * las cosas que más molestan de un panel.
 *
 * Devuelve `undefined` —no un objeto vacío— cuando no hay ninguna: así la tarjeta no se
 * pinta y el inicio no reserva sitio para un hueco.
 */
export function proximaQuedadaDelInicio(
  eventos: readonly TrainingEvent[] | undefined,
  ahora: Date = new Date(),
): HomeNextEvent | undefined {
  if (!eventos || eventos.length === 0) return undefined;

  const futuras = eventos
    .filter((e) => {
      const t = new Date(e.startAtUtc).getTime();
      return !Number.isNaN(t) && t >= ahora.getTime();
    })
    .sort((a, b) => a.startAtUtc.localeCompare(b.startAtUtc));

  const proxima = futuras[0];
  if (!proxima) return undefined;

  const cuando = new Date(proxima.startAtUtc);

  return {
    // El nodo (`19681:28807`) pone el día en cifra grande y el mes encima, abreviado.
    day: String(cuando.getDate()),
    month: cuando.toLocaleDateString('es-ES', { month: 'short' }).replace('.', ''),
    title: proxima.name,
    // `location` es opcional en el contrato (una quedada virtual no tiene sitio físico), y
    // el esquema del inicio pide una cadena. Vacía, no la palabra «null».
    location: proxima.location ?? '',
    // LA PILA DE CARAS SE QUEDA VACÍA, Y NO ES UN OLVIDO. `TrainingEvent` manda
    // `attendeeCount` —cuántos— pero no QUIÉNES: no hay lista de inscritos en el contrato.
    // Inventarse unas iniciales sería pintar personas que no existen.
    attendees: [],
    attendeesLabel: rotuloDeInscritos(proxima.attendeeCount),
    // Sólo se dice algo cuando hay algo que decir. Quien no está apuntado no necesita una
    // etiqueta que se lo recuerde: ya tiene el botón.
    statusLabel: proxima.attending ? 'Ya estás apuntado' : null,
  };
}

/** «1.820 apuntados» · «1 apuntado» · «Nadie apuntado todavía». */
function rotuloDeInscritos(n: number): string {
  if (n <= 0) return 'Nadie apuntado todavía';
  if (n === 1) return '1 apuntado';
  return `${n.toLocaleString('es-ES')} apuntados`;
}
