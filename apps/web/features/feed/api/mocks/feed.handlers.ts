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

export const feedHandlers = [
  // GET feed?cursor → FeedResponse (items[] + nextCursor?)
  // Mock transport: devuelve el fixture (no pagina por cursor; suficiente como spec).
  http.get(`${API}/feed`, () => HttpResponse.json(feedFx)),

  // GET feed/{itemId}/comments → FeedCommentsResponse (comments[])
  http.get(`${API}/feed/:itemId/comments`, () => HttpResponse.json(feedCommentsFx)),

  // POST feed/{itemId}/like → FeedLikeResponse ({ liked, likeCount })
  http.post(`${API}/feed/:itemId/like`, () => HttpResponse.json(feedLikeFx)),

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
