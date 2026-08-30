// MSW handlers — feed (R009 · stream social).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
//
// FRONTEND-FIRST: el backend (AppApi) NO expone feed · feed/{itemId}/like ·
// feed/{itemId}/comment · feed/{itemId}/comments. El contrato Zod (.strict()) + estos
// mocks SON la spec ejecutable. Los fixtures están construidos para validar contra los
// response schemas strict de los contracts.
//
// Cubre los 4 endpoints declarados en features/feed/api/contracts/.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import feedCommentCreatedFx from './fixtures/feed-comment-created.json';
import feedCommentsFx from './fixtures/feed-comments.json';
import feedLikeFx from './fixtures/feed-like.json';
import feedFx from './fixtures/feed.json';

const API = getApiBaseUrl();

/**
 * Lo publicado en esta sesion del navegador.
 *
 * Vive en memoria a proposito: es un mock, no una base de datos. Lo que importa es
 * que el ciclo COMPLETO se pueda ejercitar en local —escribir, publicar, verlo
 * arriba del muro— porque si no, el compositor no se puede probar sin backend.
 */
const publicadas: unknown[] = [];

/**
 * La fecha del fixture ANCLADA a la mas reciente, y el conjunto desplazado hasta hoy.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * POR QUE, Y QUE PASABA SIN ESTO
 *
 * El fixture tiene fechas fijas de junio de 2026. Medido en pantalla el 28-08-2026: el
 * muro entero decia «hace 2 meses» y la tira de «hoy en tu muro» no salia nunca, porque
 * literalmente no habia publicado nadie hoy. Un muro social congelado en un dia concreto
 * no ejercita ninguna de las cosas que el muro hace —«hace 2 h», quien se ha movido hoy,
 * el pie de novedades— y las esconde justo cuando hay que revisarlas.
 *
 * NO se inventan datos: se conserva la SEPARACION entre publicaciones tal cual esta
 * escrita en el fixture y se desliza el bloque entero para que la mas nueva caiga hoy por
 * la manana. Las distancias relativas —lo unico que el fixture afirma de verdad sobre el
 * tiempo— quedan intactas.
 */
function conFechasVivas(): unknown[] {
  const items = (feedFx as { items: Array<{ createdAtUtc: string }> }).items;
  const marcas = items
    .map((i) => new Date(i.createdAtUtc).getTime())
    .filter((t) => !Number.isNaN(t));
  if (marcas.length === 0) return items;

  // La mas nueva del fixture pasa a ser HOY a las 08:30 locales. No «ahora mismo»: una
  // publicacion fechada dentro del mismo segundo en que se pinta la pantalla saldria como
  // «hace 0 min», que no se lee como un dato sino como un reloj roto.
  const hoy = new Date();
  hoy.setHours(8, 30, 0, 0);
  const desplazamiento = hoy.getTime() - Math.max(...marcas);

  return items.map((item) => {
    const t = new Date(item.createdAtUtc).getTime();
    if (Number.isNaN(t)) return item;
    return {
      ...item,
      createdAtUtc: new Date(t + desplazamiento).toISOString(),
    };
  });
}

export const feedHandlers = [
  // GET feed?cursor → FeedResponse (items[] + nextCursor?)
  // Mock transport: devuelve el fixture (no pagina por cursor; suficiente como spec).
  // `publicadas` va DELANTE: lo que se acaba de escribir tiene que salir arriba, o el
  // compositor parece que no ha hecho nada.
  http.get(`${API}/feed`, () =>
    HttpResponse.json({
      ...feedFx,
      items: [...publicadas, ...conFechasVivas()],
    }),
  ),

  // POST feed → el item creado. Devolver el ITEM y no un 204 es lo que permite ponerlo
  // arriba sin recargar y sin fabricarlo en el cliente: un item inventado en el navegador
  // lleva un `id` y una fecha que el servidor no conoce, y el primer refresco lo desmiente.
  http.post(`${API}/feed`, async ({ request }) => {
    const body = (await request.json().catch(() => ({}))) as { text?: string };
    const texto = (body.text ?? '').trim();
    if (!texto) {
      return HttpResponse.json({ error: 'El texto no puede estar vacío' }, { status: 400 });
    }
    const item = {
      id: `pub-${publicadas.length + 1}-${Math.random().toString(36).slice(2, 8)}`,
      author: (feedFx as { items: { author: unknown }[] }).items[0]?.author ?? {
        id: 'yo',
        name: 'Tú',
        avatarUrl: null,
      },
      kind: 'post',
      text: texto,
      activitySummary: null,
      createdAtUtc: new Date().toISOString(),
      likeCount: 0,
      commentCount: 0,
      likedByMe: false,
    };
    publicadas.unshift(item);
    return HttpResponse.json(item, { status: 201 });
  }),

  // GET feed/{itemId}/comments → FeedCommentsResponse (comments[])
  http.get(`${API}/feed/:itemId/comments`, () => HttpResponse.json(feedCommentsFx)),

  // POST feed/{itemId}/like → FeedLikeResponse ({ liked, likeCount })
  http.post(`${API}/feed/:itemId/like`, () => HttpResponse.json(feedLikeFx)),

  // POST feed/suggestions/:personId/follow → { following } y LO GUARDA.
  http.post(`${API}/feed/suggestions/:personId/follow`, ({ params }) => {
    const id = String(params.personId);
    const fx = feedFx as { suggestions?: Array<{ id: string; following: boolean }> };
    const persona = fx.suggestions?.find((s) => s.id === id);
    // UN ID QUE NO EXISTE ES UN 404, no un «ahora la sigues». Antes `!persona?.following`
    // daba `true` para cualquier id desconocido, asi que el mock respondia que habias
    // seguido a alguien que no esta en ninguna lista: el error mas silencioso posible,
    // porque la respuesta es la de exito.
    if (!persona) {
      return HttpResponse.json({ error: 'No hay ninguna sugerencia con ese id' }, { status: 404 });
    }
    persona.following = !persona.following;
    return HttpResponse.json({ following: persona.following });
  }),

  // POST feed/:itemId/save → { saved } y LO GUARDA.
  //
  // Persiste en el fixture a proposito. Ayer el rsvp de las quedadas devolvia el cambio y
  // no lo guardaba: el boton se pulsaba, la peticion salia bien, y al recargar la lista
  // todo seguia igual — sin ningun error que mirar. Un mock que no persiste no cumple la
  // especificacion que dice ser.
  http.post(`${API}/feed/:itemId/save`, ({ params }) => {
    const id = String(params.itemId);
    const items = (feedFx as { items: Array<{ id: string; savedByMe?: boolean }> }).items;
    const item = items.find((i) => i.id === id);
    const saved = !item?.savedByMe;
    if (item) item.savedByMe = saved;
    const publicada = (publicadas as Array<{ id: string; savedByMe?: boolean }>).find(
      (i) => i.id === id,
    );
    if (publicada) publicada.savedByMe = saved;
    return HttpResponse.json({ saved });
  }),

  // POST feed/{itemId}/comment → FeedComment (el comentario creado)
  // Refleja itemId de la ruta y el texto del body para una respuesta realista.
  http.post(`${API}/feed/:itemId/comment`, async ({ params, request }) => {
    const itemId = String(params.itemId);
    const body = (await request.json().catch(() => ({}))) as { text?: string };
    return HttpResponse.json({
      ...feedCommentCreatedFx,
      itemId,
      text: body.text ?? feedCommentCreatedFx.text,
    });
  }),
];
