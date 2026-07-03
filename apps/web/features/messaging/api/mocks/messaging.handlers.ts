// MSW handlers — MESSAGING (mensajería coach ↔ atleta, R010).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️ El AppApi NO expone hoy endpoints de mensajería.
// El contrato Zod (.strict()) + estos mocks SON la spec ejecutable que permite
// desarrollar la pantalla /messages sin backend (NEXT_PUBLIC_MOCK_API=true). Los
// fixtures están construidos para validar contra los response schemas strict.
//
// Cubre los 4 endpoints declarados en features/messaging/api/contracts/.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import messagesFx from './fixtures/messages.json';
import threadsFx from './fixtures/threads.json';

const API = getApiBaseUrl();

type MessagesByThread = Record<string, { messages: unknown[] }>;
const messagesByThread = messagesFx as MessagesByThread;

export const messagingHandlers = [
  // GET messaging/threads → Thread[]
  http.get(`${API}/messaging/threads`, () => HttpResponse.json(threadsFx)),

  // GET messaging/threads/:threadId/messages → { messages: Message[] } (404 si no existe)
  http.get(`${API}/messaging/threads/:threadId/messages`, ({ params }) => {
    const thread = messagesByThread[params.threadId as string];
    if (!thread) {
      return HttpResponse.json({ message: 'Thread not found' }, { status: 404 });
    }
    return HttpResponse.json(thread);
  }),

  // POST messaging/threads/:threadId/messages → el mensaje creado (eco del body { text })
  http.post(`${API}/messaging/threads/:threadId/messages`, async ({ params, request }) => {
    const threadId = params.threadId as string;
    const { text } = (await request.json()) as { text: string };
    return HttpResponse.json(
      {
        id: `msg-${threadId}-${Date.now()}`,
        threadId,
        senderId: 'usr-me',
        text,
        sentAtUtc: new Date().toISOString(),
      },
      { status: 201 },
    );
  }),

  // POST messaging/threads/:threadId/read → { ok: true }
  http.post(`${API}/messaging/threads/:threadId/read`, () => HttpResponse.json({ ok: true })),
];
