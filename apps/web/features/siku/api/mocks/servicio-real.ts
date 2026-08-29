// Intentar el servicio de SIKU de verdad, y si no está, servir el respaldo.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL FALLO QUE ESTA PIEZA ARREGLA
//
// Los handlers de SIKU no sirven un mock: hacen `bypass` al servicio real —que es otro
// origen— y sólo caen al respaldo si el `fetch` falla:
//
//     return fetch(bypass(request)).then((res) => res).catch(() => RESPALDO)
//
// Un `fetch` sólo RECHAZA cuando la petición no llega a ninguna parte. Un 404, un 500 o un
// 503 **resuelven** con `res.ok === false`, así que ese `.catch` no se dispara y el handler
// devuelve la respuesta mala tal cual. El respaldo parecía cubrir el caso y cubría sólo la
// mitad.
//
// Medido el 29-08-2026 en local: `GET /api/siku/daily` devolvía el HTML 404 de Next —el
// servicio no está levantado y no hay proxy en modo mock— y la banda del consejo del inicio
// no se ha podido ver NUNCA. Descartado antes, midiendo, que fuera MSW (un handler de
// prueba en `/api/siku/prueba` responde perfectamente), el orden de los handlers, el filtro
// selectivo o el fixture.
//
// `stream.handlers.ts` ya lo hacía bien (`if (!res.ok || !res.body) throw`). Este helper es
// ese mismo criterio, en un sitio, para los demás.

import { bypass } from 'msw';

/**
 * La respuesta del servicio real si ATENDIÓ, y el respaldo en cualquier otro caso.
 *
 * `respaldo` es una función y no un valor para no construir la respuesta de reserva —ni
 * parsear su fixture— cuando el servicio sí contesta.
 */
export async function servicioRealORespaldo(
  request: Request,
  respaldo: () => Response,
): Promise<Response> {
  try {
    // SIN `.clone()`. Lo hubo, con un comentario que decía que hacía falta para no
    // consumir el cuerpo original. Medido saboteándolo: quitarlo no pone roja ninguna
    // prueba, ni siquiera con un `fetch` que sí lee el cuerpo — `bypass()` construye su
    // propia petición y no toca la de entrada. Era un cinturón que no sujetaba nada y un
    // comentario que justificaba algo que no pasaba.
    const respuesta = await fetch(bypass(request));
    return respuesta.ok ? respuesta : respaldo();
  } catch {
    // Aquí sólo entra lo que NO llegó: sin red, DNS que no resuelve, CORS.
    return respaldo();
  }
}
