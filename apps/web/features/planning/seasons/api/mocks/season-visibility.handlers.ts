import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import { getSeasonVisibility, setSeasonVisibility } from './_seasons-store';

const API = getApiBaseUrl();
const wire = (seasonId: string, isPublic: boolean) => ({
  season_id: seasonId,
  is_public: isPublic,
});

export const seasonVisibilityHandlers = [
  http.get(`${API}/season/:id/visibility`, ({ params }) => {
    const seasonId = String(params.id);
    const isPublic = getSeasonVisibility(seasonId);
    return isPublic === undefined
      ? HttpResponse.json({ errorCode: 'season_not_found' }, { status: 404 })
      : HttpResponse.json(wire(seasonId, isPublic));
  }),
  http.put(`${API}/season/:id/visibility`, async ({ params, request }) => {
    const body = (await request.json()) as { is_public?: unknown };
    if (typeof body.is_public !== 'boolean') {
      return HttpResponse.json({ errorCode: 'visibility_invalid' }, { status: 400 });
    }
    const seasonId = String(params.id);
    const isPublic = setSeasonVisibility(seasonId, body.is_public);
    return isPublic === undefined
      ? HttpResponse.json({ errorCode: 'season_not_found' }, { status: 404 })
      : HttpResponse.json(wire(seasonId, isPublic));
  }),
];
