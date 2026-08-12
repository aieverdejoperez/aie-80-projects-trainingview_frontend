import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import { RELATIONSHIP_CANDIDATES } from '../../components/relationship-candidates';
import fixture from './fixtures/relationships.json';

const API = getApiBaseUrl();
const CURRENT_USER_ID = '00000000-0000-4000-8000-000000000001';
const USERS = new Set([
  CURRENT_USER_ID,
  '00000000-0000-4000-8000-000000000002',
  '00000000-0000-4000-8000-000000000003',
  '00000000-0000-4000-8000-000000000004',
]);
let relations = fixture.map((item) => ({ ...item }));
export const normalizedPair = (left: string, right: string) => [left, right].sort().join(':');
export const hasLiveRelation = (
  items: Array<{
    requesterUserId: string;
    recipientUserId: string;
    status: string;
  }>,
  left: string,
  right: string,
) =>
  items.some(
    (item) =>
      (item.status === 'pending' || item.status === 'active') &&
      normalizedPair(item.requesterUserId, item.recipientUserId) === normalizedPair(left, right),
  );

export const relationshipsHandlers = [
  http.get(`${API}/users/search`, () => HttpResponse.json(RELATIONSHIP_CANDIDATES)),
  http.get(`${API}/user-relations`, () => HttpResponse.json(relations)),
  http.post(`${API}/user-relations`, async ({ request }) => {
    const body = (await request.json()) as { recipientUserId?: string };
    const recipient = body.recipientUserId;
    if (!recipient || !USERS.has(recipient) || recipient === CURRENT_USER_ID) {
      return HttpResponse.json(
        { errorCode: 'user_not_found', errorMessage: 'El usuario no existe.' },
        { status: 404 },
      );
    }
    if (
      relations.some(
        (item) =>
          (item.status === 'pending' || item.status === 'active') &&
          normalizedPair(item.requesterUserId, item.recipientUserId) ===
            normalizedPair(CURRENT_USER_ID, recipient),
      )
    ) {
      return HttpResponse.json(
        {
          errorCode: 'relation_already_exists',
          errorMessage: 'Ya existe una relación pendiente o activa.',
        },
        { status: 409 },
      );
    }
    const created = {
      id: crypto.randomUUID(),
      requesterUserId: CURRENT_USER_ID,
      recipientUserId: recipient,
      status: 'pending' as const,
      createdAt: new Date().toISOString(),
      respondedAt: null,
      terminalReason: null,
      version: 1,
    };
    relations = [created, ...relations];
    return HttpResponse.json(created, { status: 200 });
  }),
  http.post(`${API}/user-relations/:id/accept`, ({ params }) =>
    decide(String(params.id), 'active'),
  ),
  http.post(`${API}/user-relations/:id/reject`, ({ params }) =>
    decide(String(params.id), 'rejected'),
  ),
];

function decide(id: string, status: 'active' | 'rejected') {
  const relation = relations.find((item) => item.id === id);
  if (!relation || relation.recipientUserId !== CURRENT_USER_ID)
    return HttpResponse.json(
      {
        errorCode: 'relation_not_found',
        errorMessage: 'La relación no existe.',
      },
      { status: 404 },
    );
  if (relation.status === status) return HttpResponse.json(relation);
  if (relation.status !== 'pending')
    return HttpResponse.json(
      {
        errorCode: 'invalid_transition',
        errorMessage: 'La solicitud ya no está pendiente.',
      },
      { status: 409 },
    );
  relation.status = status;
  relation.respondedAt = new Date().toISOString();
  relation.terminalReason = status === 'rejected' ? 'rejected' : null;
  relation.version += 1;
  return HttpResponse.json(relation);
}
