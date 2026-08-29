// Handlers MSW de las notificaciones de la barra superior.
//
// ─────────────────────────────────────────────────────────────────────────────
// NO EXISTÍAN
//
// `notifications.contract.ts` declara `GET users/me/in-app-notifications` y
// `PATCH .../read` desde hace tiempo, y no había NADA que los sirviera. Medido en local:
// `FAIL http://localhost:5174/api/v1/users/me/in-app-notifications` en TODAS las
// pantallas de la aplicación, una vez por carga.
//
// Consecuencia: el panel de notificaciones sale siempre vacío, así que todo lo que se
// construyó encima —los destinos, los bloques por fecha, el contador de no leídas— no se
// podía ver funcionar. Un trabajo que no se puede ejercitar es un trabajo que no se sabe
// si está.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL FIXTURE TIENE LAS CUATRO COSAS QUE HACEN FALTA PARA VERLO
//
//   · Una `team_invitation` — el único tipo que hoy tiene destino, para poder comprobar
//     que la fila lleva a algún sitio.
//   · Un `broadcast` — un tipo SIN destino, que es el control: esa fila NO debe ser un
//     enlace.
//   · Cuatro fechas repartidas en hoy / ayer / esta semana / antes, para que se vean los
//     cuatro bloques.
//   · Leídas y no leídas, para que el filtro «sólo sin leer» tenga algo que filtrar.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';

import fixture from './fixtures/in-app-notifications.json';

const API = getApiBaseUrl();

/**
 * Estado en memoria: marcar como leída tiene que NOTARSE.
 *
 * Sin esto, `PATCH .../read` respondería 204 y el siguiente `GET` devolvería las mismas
 * sin leer: el contador volvería a su sitio y el gesto parecería no haber hecho nada. Es
 * el mismo fallo que tenían «Enviar» y «Cobrar» en Facturación.
 */
const leidas = new Set<string>();

/**
 * La fecha se calcula, no viene clavada.
 *
 * Con fechas fijas, los cuatro bloques —Hoy, Ayer, Esta semana, Antes— dejan de repartirse
 * a los pocos días y todas las notificaciones acaban en «Antes». Es el mismo arreglo que
 * necesitaron el muro, el perfil y los retos.
 */
function conFecha(n: (typeof fixture.items)[number]) {
  const { minutesAgo, ...resto } = n;
  return {
    ...resto,
    isRead: resto.isRead || leidas.has(resto.id),
    createdAt: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
  };
}

export const notificationsHandlers = [
  // GET users/me/in-app-notifications → InAppNotification[]
  //
  // Devuelve un ARRAY PELADO, no un objeto envuelto: es lo que dice el contrato
  // (`NotificationsResponseSchema = z.array(...)`). Envolverlo en `{ items }` dejaría
  // `.parse()` en rojo y la lista vacía sin un solo error visible en pantalla.
  http.get(`${API}/users/me/in-app-notifications`, () =>
    HttpResponse.json(fixture.items.map(conFecha)),
  ),

  // PATCH users/me/in-app-notifications/read → 204
  //
  // `notificationId: null` significa TODAS. Es el gesto de «marcar todas», y sin ese caso
  // el botón de la cabecera no haría nada.
  http.patch(`${API}/users/me/in-app-notifications/read`, async ({ request }) => {
    const body = (await request.json().catch(() => ({}))) as {
      notificationId?: string | null;
    };

    if (body.notificationId) leidas.add(body.notificationId);
    else for (const n of fixture.items) leidas.add(n.id);

    return new HttpResponse(null, { status: 204 });
  }),
];
