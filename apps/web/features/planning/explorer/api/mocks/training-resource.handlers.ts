import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';

const API = getApiBaseUrl();
const owner = '11111111-1111-4111-8111-111111111111';
const other = '22222222-2222-4222-8222-222222222222';
const ownSeasonId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const ownPlanificationId = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';

const seasons = [
  {
    id: ownSeasonId,
    name: 'Temporada propia 2026',
    sport: 'running',
    start_date: '2026-01-01',
    end_date: '2026-12-31',
    access_mode: 'owner',
    owner_user_id: owner,
    status: 'active',
  },
  {
    id: ownSeasonId,
    name: 'Temporada propia 2026',
    sport: 'running',
    start_date: '2026-01-01',
    end_date: '2026-12-31',
    access_mode: 'public',
    status: 'active',
  },
  {
    id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    name: 'Temporada pública',
    sport: 'cycling',
    start_date: '2026-02-01',
    end_date: '2026-10-31',
    access_mode: 'public',
    owner_user_id: other,
    status: 'active',
  },
  {
    id: '99999999-9999-4999-8999-999999999999',
    name: 'Temporada privada ajena',
    sport: 'running',
    start_date: '2026-03-01',
    end_date: '2026-04-01',
    access_mode: 'owner',
    owner_user_id: other,
    status: 'active',
  },
];

const planifications = [
  {
    id: ownPlanificationId,
    name: 'Planificación propia',
    access_mode: 'owner',
    owner_user_id: owner,
    season_id: ownSeasonId,
    season_name: 'Temporada propia 2026',
    cycles: [],
  },
  {
    id: ownPlanificationId,
    name: 'Planificación propia',
    access_mode: 'public',
    cycles: [{ name: 'Base', start_date: '2026-01-01', end_date: '2026-02-01' }],
  },
  {
    id: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
    name: 'Planificación pública',
    access_mode: 'public',
    owner_user_id: other,
    cycles: [{ name: 'Base', start_date: '2026-02-01', end_date: '2026-03-01' }],
  },
];

const activities = [
  {
    id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    name: 'Rodaje propio',
    sport: 'running',
    start_at_utc: '2026-07-28T07:00:00Z',
    access_mode: 'owner',
    owner_user_id: owner,
    season_id: ownSeasonId,
    planification_id: ownPlanificationId,
    summary: 'Rodaje aeróbico',
  },
  {
    id: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
    name: 'Sesión pública',
    sport: 'cycling',
    start_at_utc: '2026-07-29T07:00:00Z',
    access_mode: 'public',
    owner_user_id: other,
    summary: 'Resumen público',
  },
];

function isVisible(item: unknown, scope: string, ownerFilter: string | null) {
  const value = item as { access_mode: string; owner_user_id?: string };
  if (ownerFilter && value.owner_user_id !== ownerFilter) return false;
  if (scope === 'public') return value.access_mode === 'public' && value.owner_user_id !== owner;
  if (scope === 'all') {
    return value.access_mode === 'public' || value.owner_user_id === owner;
  }
  return value.access_mode === 'owner' && value.owner_user_id === owner;
}

export function preferOwner(items: unknown[]) {
  const unique = new Map<string, unknown>();
  for (const item of items) {
    const id = (item as { id: string }).id;
    const current = unique.get(id) as { access_mode?: string } | undefined;
    if (!current || current.access_mode === 'public') unique.set(id, item);
  }
  return [...unique.values()];
}

export function selectTrainingResourceItems(
  items: unknown[],
  scope = 'own',
  ownerFilter: string | null = null,
) {
  return preferOwner(items.filter((item) => isVisible(item, scope, ownerFilter)));
}

export function paginateTrainingResourceItems(items: unknown[], cursor: string | null = null) {
  const offset = cursor === 'page-2' ? 1 : 0;
  const current = items.slice(offset, offset + 1);
  return {
    items: current,
    next_cursor: offset + 1 < items.length ? 'page-2' : null,
  };
}

function page(items: unknown[], request: Request) {
  if (!isTrainingRequestAuthenticated(request)) return unauthorizedResponse();
  const url = new URL(request.url);
  const scope = url.searchParams.get('scope') ?? 'own';
  const ownerFilter = url.searchParams.get('owner_user_id');
  const visible = preferOwner(items.filter((item) => isVisible(item, scope, ownerFilter)));
  const offset = url.searchParams.get('cursor') === 'page-2' ? 1 : 0;
  const current = visible.slice(offset, offset + 1);
  return HttpResponse.json({
    items: current,
    next_cursor: offset + 1 < visible.length ? 'page-2' : null,
  });
}

export const trainingResourceHandlers = [
  http.get(`${API}/training/seasons`, ({ request }) => page(seasons, request)),
  http.get(`${API}/training/planifications`, ({ request }) => page(planifications, request)),
  http.get(`${API}/training/activities`, ({ request }) => page(activities, request)),
  http.get(`${API}/training/seasons/:id`, ({ params, request }) =>
    detail(seasons, String(params.id), request),
  ),
  http.get(`${API}/training/planifications/:id`, ({ params, request }) =>
    detail(planifications, String(params.id), request),
  ),
  http.get(`${API}/training/activities/:id`, ({ params, request }) =>
    detail(activities, String(params.id), request),
  ),
];

function detail(items: unknown[], id: string, request: Request) {
  if (!isTrainingRequestAuthenticated(request)) return unauthorizedResponse();
  const url = new URL(request.url);
  const scope = url.searchParams.get('scope') ?? 'own';
  const visible = preferOwner(items.filter((item) => isVisible(item, scope, null)));
  const item = visible.find((candidate) => (candidate as { id: string }).id === id);
  if (!item) return trainingResourceNotFoundResponse();
  return HttpResponse.json(item);
}

export function trainingResourceNotFoundResponse() {
  return HttpResponse.json(
    { error_code: 'resource_not_found', error_message: 'Resource not found.' },
    { status: 404 },
  );
}

export function isTrainingRequestAuthenticated(request: Request): boolean {
  const authorization = request.headers.get('authorization');
  if (authorization?.toLowerCase().startsWith('bearer ')) return true;
  return (
    request.headers
      .get('cookie')
      ?.split(';')
      .some((part) => part.trim() === 'tv_session=true') ?? false
  );
}

function unauthorizedResponse() {
  return HttpResponse.json(
    {
      error_code: 'authentication_required',
      error_message: 'Authentication required.',
    },
    { status: 401 },
  );
}
