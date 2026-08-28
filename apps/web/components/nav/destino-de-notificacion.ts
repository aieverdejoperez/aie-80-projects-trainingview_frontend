// A DÓNDE LLEVA CADA NOTIFICACIÓN, y en qué bloque del día va.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL PROBLEMA, MEDIDO EN EL CÓDIGO
//
// `NotifRow` era un `<button>` cuyo único efecto era `markAsRead(id)`. O sea: **ninguna
// notificación llevaba a ningún sitio**. Te avisaba de algo y te dejaba ahí.
//
// Y la que más duele es justo la única que el producto genera de verdad. Barrido de
// `InAppNotification.Create(` en TODO el backend: **tres** llamadas, y solo dos son
// producto —`Broadcast` desde el back-office, y `team_invitation` desde
// `UserProfileNotificationGatewayAdapter.cs:47`, con el título «Tienes una invitación»—.
// Es decir: te invitan a un equipo, te llega el aviso, y no hay forma de aceptarlo desde
// ahí. La pantalla que lo resuelve YA EXISTE y está entera (`/invitations`, con su
// bandeja, su `accept` y su `reject`): lo único que faltaba era el enlace.
//
// ─────────────────────────────────────────────────────────────────────────────
// Y UN SEGUNDO FALLO EN EL MISMO CAMPO
//
// El panel usaba `group` como CABECERA DE BLOQUE, y la pintaba en versalitas. Pero el
// backend no manda ahí un bloque de fecha: manda el TIPO, la cadena literal
// `"team_invitation"`. Con lo cual una invitación real dibujaba un separador que ponía
// «TEAM_INVITATION» en mayúsculas. (El fixture de demo mandaba «Hoy» / «Ayer», así que en
// local se veía bien y en beta no: fallo silencioso de manual.)
//
// Aquí se separan las dos cosas, que nunca debieron ser una:
//   · `destinoDeNotificacion(group)` → el TIPO decide a dónde se va.
//   · `bloqueDeFecha(createdAt)`     → la FECHA decide en qué separador cae.

import { ROUTES } from '@/lib/routes/gen';

/**
 * Tipo de notificación → ruta.
 *
 * Mapa CERRADO y por valores que existen de verdad. Lo que no esté aquí devuelve `null`,
 * y entonces la fila no navega: mejor una notificación que no lleva a ningún sitio que una
 * que te lleva al sitio equivocado.
 *
 * Las claves se comparan en minúsculas porque el backend no normaliza: escribe
 * `"team_invitation"` en un sitio y `"Broadcast"` en otro.
 *
 * SOLO ENTRAN VALORES QUE EL BACKEND EMITE DE VERDAD. Aquí llegué a poner también
 * `invitation` e `invitations` «por si acaso», y eso es lo contrario de un mapa cerrado:
 * claves muertas que nadie puede disparar y que invitan a creer que hay más casos
 * cubiertos de los que hay. Se han quitado. Barrido de `InAppNotification.Create(` en todo
 * el backend: solo existen `"team_invitation"` y `"Broadcast"`.
 */
const RUTA_POR_TIPO: Record<string, (entityId: string | null) => string> = {
  // La invitación a un equipo. El único caso con acción pendiente de verdad: hay que
  // poder ver quién invita, a qué, y aceptar o rechazar.
  team_invitation: () => ROUTES.app.invitations(),

  // Una sesión lleva al CALENDARIO, no a una pantalla por sesión: no existe ninguna ruta
  // `sessions/[id]` (comprobado en `lib/routes/gen.ts`), y la sesión del día se ve en la
  // programación. Por eso este tipo no necesita id.
  session: () => ROUTES.app.season.programming(),

  // Un reto lleva a SU detalle, que existe por id desde el PR #376. SIN id no se lleva a
  // ninguna parte: mandar a la lista de retos a quien pulsa «Club Ciclista Palma ha
  // lanzado un reto» es hacerle buscar a mano lo que la notificación ya sabía.
  challenge: (entityId) =>
    entityId
      ? ROUTES.app.socialTraining.challenges.byChallenge().replace('[challengeId]', entityId)
      : '',

  // Comunicados del back-office. No hay ningún sitio al que ir: el mensaje ES el
  // contenido. Se declara explícitamente para que se vea que está pensado y no olvidado.
  broadcast: () => '',
};

/**
 * La ruta a la que lleva una notificación, o `null` si no lleva a ninguna.
 *
 * @param group el campo `group` del backend, que en realidad es el TIPO.
 */
export function destinoDeNotificacion(
  group: string | null | undefined,
  entityId?: string | null,
): string | null {
  if (!group) return null;
  // `construirRuta` y no `constructor`: ese nombre pisa una propiedad global de JavaScript
  // y Biome lo rechaza, con razón.
  const construirRuta = RUTA_POR_TIPO[group.trim().toLowerCase()];
  // UN TIPO DESCONOCIDO no lleva a ninguna parte, y no se cae a una ruta por defecto:
  // mandar una notificación de un tipo que no conocemos a una pantalla cualquiera es peor
  // que dejarla quieta.
  if (!construirRuta) return null;
  const ruta = construirRuta(entityId ?? null);
  return ruta === '' ? null : ruta;
}

/**
 * El bloque del panel en el que cae una notificación, por su fecha.
 *
 * Es lo que el separador tenía que decir desde el principio. Se calcula por DÍAS DE
 * CALENDARIO, no por horas transcurridas: algo de las 23:50 de anoche es «Ayer» aunque
 * hayan pasado veinte minutos, que es como lo lee una persona.
 *
 * @param createdAt fecha ISO del backend.
 * @param ahora     inyectable para poder probarlo sin depender del reloj.
 */
export function bloqueDeFecha(createdAt: string | null | undefined, ahora = new Date()): string {
  if (!createdAt) return 'Antes';
  const fecha = new Date(createdAt);
  if (Number.isNaN(fecha.getTime())) return 'Antes';

  const aMedianoche = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dias = Math.round((aMedianoche(ahora) - aMedianoche(fecha)) / 86_400_000);

  // El futuro se trata como «Hoy»: un reloj desajustado no debe mandar un aviso reciente
  // al fondo de la lista, que es donde nadie lo ve.
  if (dias <= 0) return 'Hoy';
  if (dias === 1) return 'Ayer';
  if (dias < 7) return 'Esta semana';
  return 'Antes';
}

/** Orden de los bloques en el panel: de lo más reciente a lo más viejo. */
export const ORDEN_DE_BLOQUES: readonly string[] = ['Hoy', 'Ayer', 'Esta semana', 'Antes'];
