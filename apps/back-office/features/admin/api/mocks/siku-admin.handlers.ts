// MSW handlers · panel SIKU admin — interceptan el BFF same-origin `/bff-siku/*`.
//
// A diferencia del resto de handlers (que interceptan `${NEXT_PUBLIC_API_BASE_URL}/
// backoffice/*`), el panel SIKU habla con su proxy BFF (rutas RELATIVAS same-origin),
// así que aquí se interceptan esas rutas. En mock el proxy real nunca se ejecuta:
// MSW responde antes de que la request salga del browser. Con el módulo `siku` en
// NEXT_PUBLIC_REAL_BACKOFFICE_MODULES estos handlers se excluyen (browser.ts) y la
// request llega al BFF real → siku-service.
//
// Los shapes replican 1:1 el contrato acordado con siku-service (siku-admin.contract).

import { http, HttpResponse } from 'msw';
import {
  MOCK_SIKU_FEEDBACK_ROWS,
  MOCK_SIKU_HIT_RATE_WEEKLY,
  MOCK_SIKU_PATTERNS,
  MOCK_SIKU_PATTERN_CONFIG,
  MOCK_SIKU_TURN_DETAILS,
  MOCK_SIKU_USAGE_DAYS,
  MOCK_SIKU_USER_USAGE,
  mockSikuAgentConfigState,
  mockSikuMemoryState,
  mockSikuProfilesState,
  mockSikuSettingsState,
} from './siku-admin-fixtures';

const BASE = '/bff-siku/api/siku/admin';

/** Lista de turnos = detalle podado (sin raw_request/output_blocks/tool_calls/feedback). */
function toListItem(detail: (typeof MOCK_SIKU_TURN_DETAILS)[number]) {
  const {
    raw_request: _raw,
    output_blocks: _blocks,
    tool_calls: _tools,
    kb_version: _kb,
    prompt_hash: _hash,
    context_bucket: _bucket,
    feedback: _fb,
    ...listItem
  } = detail;
  return listItem;
}

export const sikuAdminHandlers = [
  http.get(`${BASE}/overview`, () => {
    const today = MOCK_SIKU_USAGE_DAYS.at(-1);
    return HttpResponse.json({
      today: {
        turns: today?.turns ?? 0,
        input_tokens: today?.input_tokens ?? 0,
        output_tokens: today?.output_tokens ?? 0,
        cache_hits: today?.cache_hits ?? 0,
        active_users: MOCK_SIKU_USER_USAGE.length,
      },
      budgets: {
        per_user_limit: 500_000,
        global_limit: null,
        global_spent_today: today?.output_tokens ?? 0,
      },
      kill_switch: mockSikuSettingsState.kill_switch,
      patterns: {
        active: MOCK_SIKU_PATTERNS.filter((p) => p.status === 'active').length,
        candidate: MOCK_SIKU_PATTERNS.filter((p) => p.status === 'candidate').length,
        retired: MOCK_SIKU_PATTERNS.filter((p) => p.status === 'retired').length,
      },
      memory: {
        enabled: mockSikuMemoryState.enabled,
        athletes: mockSikuMemoryState.athletes.length,
      },
    });
  }),

  http.get(`${BASE}/usage`, ({ request }) => {
    const days = Number(new URL(request.url).searchParams.get('days') ?? '30');
    return HttpResponse.json({ days: MOCK_SIKU_USAGE_DAYS.slice(-days) });
  }),

  http.get(`${BASE}/usage/users`, ({ request }) => {
    const limit = Number(new URL(request.url).searchParams.get('limit') ?? '20');
    return HttpResponse.json({ users: MOCK_SIKU_USER_USAGE.slice(0, limit) });
  }),

  http.get(`${BASE}/turns`, ({ request }) => {
    const params = new URL(request.url).searchParams;
    const userId = params.get('user_id');
    const surface = params.get('surface');
    const limit = Number(params.get('limit') ?? '50');
    const offset = Number(params.get('offset') ?? '0');

    let filtered = MOCK_SIKU_TURN_DETAILS;
    if (userId) filtered = filtered.filter((t) => t.user_id === userId);
    if (surface) filtered = filtered.filter((t) => t.surface === surface);

    return HttpResponse.json({
      total: filtered.length,
      items: filtered.slice(offset, offset + limit).map(toListItem),
    });
  }),

  http.get(`${BASE}/turns/:id`, ({ params }) => {
    const detail = MOCK_SIKU_TURN_DETAILS.find((t) => t.id === params.id);
    if (!detail) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
    return HttpResponse.json(detail);
  }),

  http.get(`${BASE}/feedback`, () => HttpResponse.json({ rows: MOCK_SIKU_FEEDBACK_ROWS })),

  http.get(`${BASE}/patterns`, ({ request }) => {
    const status = new URL(request.url).searchParams.get('status');
    const patterns = status
      ? MOCK_SIKU_PATTERNS.filter((p) => p.status === status)
      : MOCK_SIKU_PATTERNS;
    return HttpResponse.json({
      patterns,
      hit_rate_weekly: MOCK_SIKU_HIT_RATE_WEEKLY,
      config: MOCK_SIKU_PATTERN_CONFIG,
    });
  }),

  http.post(`${BASE}/patterns/retire`, async ({ request }) => {
    const body = (await request.json()) as { pattern_key?: string };
    const pattern = MOCK_SIKU_PATTERNS.find((p) => p.pattern_key === body?.pattern_key);
    if (!pattern) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
    pattern.status = 'retired';
    pattern.updated_at = new Date().toISOString();
    return HttpResponse.json({ retired: true });
  }),

  http.get(`${BASE}/memory`, () => HttpResponse.json(mockSikuMemoryState)),

  http.delete(`${BASE}/memory/:userId`, ({ params }) => {
    const idx = mockSikuMemoryState.athletes.findIndex((a) => a.user_id === params.userId);
    if (idx === -1) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
    mockSikuMemoryState.athletes.splice(idx, 1);
    return HttpResponse.json({ deleted: true });
  }),

  http.get(`${BASE}/settings`, () => HttpResponse.json(mockSikuSettingsState)),

  http.put(`${BASE}/settings`, async ({ request }) => {
    const body = (await request.json()) as {
      kill_switch?: boolean;
      reason?: string;
    };
    if (typeof body?.kill_switch !== 'boolean' || !body?.reason) {
      return HttpResponse.json({ error: 'invalid_body' }, { status: 400 });
    }
    mockSikuSettingsState.kill_switch = body.kill_switch;
    mockSikuSettingsState.updated_at = new Date().toISOString();
    mockSikuSettingsState.updated_reason = body.reason;
    return HttpResponse.json(mockSikuSettingsState);
  }),

  http.get(`${BASE}/agent-config`, () => HttpResponse.json(mockSikuAgentConfigState)),

  http.put(`${BASE}/agent-config`, async ({ request }) => {
    const body = (await request.json()) as {
      config?: NonNullable<typeof mockSikuAgentConfigState.config>;
      reason?: string;
    };
    if (!body?.config || !body?.reason) {
      return HttpResponse.json({ error: 'invalid_body' }, { status: 400 });
    }
    mockSikuAgentConfigState.config = body.config;
    mockSikuAgentConfigState.updated_at = new Date().toISOString();
    mockSikuAgentConfigState.updated_reason = body.reason;
    return HttpResponse.json(mockSikuAgentConfigState);
  }),

  // ─── Profiles ─────────────────────────────────────────────────────────────

  http.get(`${BASE}/profiles`, () => HttpResponse.json(mockSikuProfilesState)),

  http.post(`${BASE}/profiles`, async ({ request }) => {
    const profile = (await request.json()) as (typeof mockSikuProfilesState)[0];
    const idx = mockSikuProfilesState.findIndex((p) => p.id === profile.id);
    if (idx >= 0) {
      mockSikuProfilesState[idx] = profile;
    } else {
      mockSikuProfilesState.push(profile);
    }
    return HttpResponse.json(profile);
  }),

  http.delete(`${BASE}/profiles/:id`, ({ params }) => {
    const idx = mockSikuProfilesState.findIndex((p) => p.id === params.id);
    if (idx === -1) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
    mockSikuProfilesState.splice(idx, 1);
    return HttpResponse.json({ deleted: true });
  }),
];
