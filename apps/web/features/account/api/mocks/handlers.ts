// MSW handlers — Account (perfil + seguridad + privacidad + notif + integraciones + suscripción + preferencias).
// Doctrina API-ready: cada componente llama función tipada del contrato; MSW resuelve aquí.
//
// Cubre todos los endpoints declarados en features/account/api/contracts/.
// Stateful en memoria por sesión (el cliente verá el cambio reflejado tras un PATCH).

import { getApiBaseUrl } from '@/lib/api/base-url';
import { ROUTES } from '@/lib/routes/gen';
import { http, HttpResponse } from 'msw';
import type { ProfileExtras, UserProfileView } from '../contracts';
import type { Integration } from '../contracts/integrations.contract';
import integrationsFx from './fixtures/integrations.json';
import notificationsFx from './fixtures/notifications.json';
import preferencesFx from './fixtures/preferences.json';
import privacyFx from './fixtures/privacy.json';
import profileExtrasFx from './fixtures/profile-extras.json';
import publicProfilePostsFx from './fixtures/public-profile-posts.json';
import publicProfileFx from './fixtures/public-profile.json';
import securityEventsFx from './fixtures/security-events.json';
import sessionsFx from './fixtures/sessions.json';
import subscriptionFx from './fixtures/subscription.json';
import userProfileFx from './fixtures/user-profile.json';

const API = getApiBaseUrl();

// Los fixtures llevan claves meta `_mock_id` / `_contract` para trazabilidad. Los
// contratos Zod ahora son `.strict()` → hay que quitarlas antes de responder, o
// el parse del cliente fallaría con "unrecognized key".
function stripMeta<T extends Record<string, unknown>>(
  obj: T,
): Omit<T, '_mock_id' | '_contract' | '_mockId'> {
  const { _mock_id, _contract, _mockId, ...rest } = obj;
  return rest;
}

/**
 * Las fechas de las integraciones se calculan AL SERVIR, no viven en el fixture.
 *
 * Estaban clavadas: `lastSyncAt: "2024-05-15T08:30:00Z"`. En pantalla se leía «Última
 * sincronización: 15 may 2024» — dos años atrás, en una tarjeta que dice CONECTADO. Un dato
 * que envejece solo es el mismo fallo que tenía el día del inicio, y aquí encima contradice
 * al estado que la propia tarjeta anuncia.
 *
 * El fixture guarda CUÁNTO HACE (`lastSyncMinutesAgo`, `connectedDaysAgo`) y aquí se
 * convierte a instante. Se hace en cada petición y no al importar el módulo: calcularlo una
 * sola vez volvería a congelarlo, sólo que en el arranque del proceso en vez de en 2024.
 */
export function conFechasVivas<T>(estado: T): T {
  const ahora = Date.now();
  const hace = (ms: number) => new Date(ahora - ms).toISOString();
  const lista = (estado as { integrations?: Record<string, unknown>[] }).integrations;
  if (!lista) return estado;
  return {
    ...estado,
    integrations: lista.map((i) => {
      const { lastSyncMinutesAgo, connectedDaysAgo, ...resto } = i as Record<string, number>;
      return {
        ...resto,
        lastSyncAt:
          typeof lastSyncMinutesAgo === 'number' ? hace(lastSyncMinutesAgo * 60_000) : null,
        connectedAt:
          typeof connectedDaysAgo === 'number' ? hace(connectedDaysAgo * 86_400_000) : null,
      };
    }),
  } as T;
}

// ── State stateful en memoria ─────────────────────────────────────────────
type ProfileState = UserProfileView;
type SessionsState = typeof sessionsFx;
type PrivacyState = typeof privacyFx;
type NotifState = typeof notificationsFx;
type IntegrationsState = { integrations: Integration[] };
type SubscriptionState = typeof subscriptionFx;
type PreferencesState = typeof preferencesFx;

let profileState: ProfileState = JSON.parse(JSON.stringify(userProfileFx));
// FE-first extras (handle/bio/city/country/locale/2fa/...): el backend aún no los expone
// en UserProfileView → viven en GET /users/me/profile-extras hasta TV-705.
let extrasState: ProfileExtras = JSON.parse(JSON.stringify(profileExtrasFx));
// email vive en auth/me (no en UserProfileView); para el label otpauth del 2FA basta el dev user.
const ACCOUNT_EMAIL = 'marti.verdejo@trainingview.es';
let sessionsState: SessionsState = JSON.parse(JSON.stringify(sessionsFx));
let privacyState: PrivacyState = JSON.parse(JSON.stringify(privacyFx));
const _notifState: NotifState = JSON.parse(JSON.stringify(notificationsFx));
let integrationsState: IntegrationsState = JSON.parse(JSON.stringify(integrationsFx));
let subscriptionState: SubscriptionState = JSON.parse(JSON.stringify(subscriptionFx));
let preferencesState: PreferencesState = JSON.parse(JSON.stringify(preferencesFx));

// 2FA enrollment in-flight
let pendingEnrollmentId: string | null = null;

// Data export request
let dataExportState: {
  status: 'idle' | 'pending' | 'ready' | 'expired';
  requested_at: string | null;
  ready_at: string | null;
  expires_at: string | null;
  download_url: string | null;
} = {
  status: 'idle',
  requested_at: null,
  ready_at: null,
  expires_at: null,
  download_url: null,
};

// Merge stateful del perfil, compartido por PUT (verbo real del contrato) y PATCH
// (compatibilidad). Devuelve el UserProfileView resultante, como el backend.
// El AppApi valida el DTO con DataAnnotations (RequestValidationFilter) y responde
// ValidationProblem con las claves en NOMBRE DE PROPIEDAD C#. Reproducirlo aquí evita
// que el mock acepte payloads que el backend real rechaza (nombre vacío, dataURL).
//   backend/src/Apps/AppApi/Endpoints/UserProfile/UserProfileEndpoints.cs
function validateProfilePut(body: Record<string, unknown>): Record<string, string[]> | null {
  const errors: Record<string, string[]> = {};
  const requiredText: Array<[string, string]> = [
    ['first_name', 'FirstName'],
    ['last_name', 'LastName'],
    ['time_zone', 'TimeZone'],
  ];
  for (const [key, member] of requiredText) {
    if (key in body && !String(body[key] ?? '').trim()) {
      errors[member] = ['The field is required.'];
    }
  }
  const avatarUrl = body.avatar_url;
  if (typeof avatarUrl === 'string' && !/^https?:\/\//i.test(avatarUrl)) {
    errors.AvatarUrl = ['The AvatarUrl field is not a valid fully-qualified http URL.'];
  }
  return Object.keys(errors).length > 0 ? errors : null;
}

async function mergeProfileUpdate({ request }: { request: Request }) {
  const body = (await request.json()) as Record<string, unknown>;
  const validationErrors = validateProfilePut(body);
  if (validationErrors) {
    return HttpResponse.json(
      {
        type: 'https://tools.ietf.org/html/rfc9110#section-15.5.1',
        title: 'One or more validation errors occurred.',
        status: 400,
        errors: validationErrors,
      },
      { status: 400 },
    );
  }
  // Campos del backend (UserProfileView)
  profileState = {
    ...profileState,
    firstName: (body.first_name as string) ?? profileState.firstName,
    lastName: (body.last_name as string) ?? profileState.lastName,
    birthDate: (body.birthdate as string) ?? profileState.birthDate,
    phone: body.phone !== undefined ? (body.phone as string | null) : profileState.phone,
    // El DTO del PUT usa time_zone (snake_case C#); el shape FE previo usa timezone.
    timeZone: (body.time_zone as string) ?? (body.timezone as string) ?? profileState.timeZone,
    avatarUrl:
      body.avatar_url !== undefined ? (body.avatar_url as string | null) : profileState.avatarUrl,
  };
  // Campos FE-first (profile-extras), pendientes de BE (TV-705)
  extrasState = {
    ...extrasState,
    handle: (body.handle as string) ?? extrasState.handle,
    bio: (body.bio as string) ?? extrasState.bio,
    city: (body.city as string) ?? extrasState.city,
    country: body.country !== undefined ? (body.country as string | null) : extrasState.country,
    locale: (body.locale as string) ?? extrasState.locale,
  };
  return HttpResponse.json(profileState);
}

export const accountHandlers = [
  // ─── API-GET-users-handle-availability ─────────────────────────────────
  http.get(`${API}/users/handle-availability`, ({ request }) => {
    const url = new URL(request.url);
    const handle = (url.searchParams.get('handle') ?? '').toLowerCase();
    if (!/^[a-z0-9_-]{3,30}$/.test(handle)) {
      return HttpResponse.json({ handle, available: false, suggestions: [] });
    }
    const taken = ['marti', 'admin', 'pedro', 'carles', 'siku', 'training', 'trainingview'];
    const isTaken = taken.includes(handle);
    if (!isTaken) {
      return HttpResponse.json({ handle, available: true, suggestions: [] });
    }
    return HttpResponse.json({
      handle,
      available: false,
      suggestions: [
        `${handle}-tv`,
        `${handle}_${Math.floor(Math.random() * 99) + 1}`,
        `${handle}.es`,
      ],
    });
  }),

  // ─── GET/PUT/PATCH users/me/profile — strict UserProfileView (camelCase) ──
  // El contrato real escribe con PUT (updateUserProfile → apiClient.put); el PATCH
  // se conserva por compatibilidad. Misma lógica de merge en ambos verbos: acepta
  // el DTO snake_case del PUT (time_zone) y el shape FE previo (timezone).
  http.get(`${API}/users/me/profile`, () => HttpResponse.json(profileState)),
  http.put(`${API}/users/me/profile`, mergeProfileUpdate),
  http.patch(`${API}/users/me/profile`, mergeProfileUpdate),
  // ─── GET users/me/profile-extras (FE-first, TV-705) ─────────────────────
  http.get(`${API}/users/me/profile-extras`, () => HttpResponse.json(extrasState)),

  // ─── API-POST-auth-change-password ─────────────────────────────────────
  http.post(`${API}/auth/change-password`, async ({ request }) => {
    const body = (await request.json()) as {
      current_password?: string;
      new_password?: string;
    };
    if (!body?.current_password || !body?.new_password) {
      return HttpResponse.json({ error: 'invalid_credentials' }, { status: 400 });
    }
    if (body.current_password === 'wrong') {
      return HttpResponse.json({ error: 'invalid_credentials' }, { status: 401 });
    }
    if (body.new_password.length < 8) {
      return HttpResponse.json({ error: 'password_invalid' }, { status: 400 });
    }
    return HttpResponse.json({ ok: true, sessionsInvalidated: 2 });
  }),

  // ─── 2FA Enrollment / Management ───────────────────────────────────────
  http.get(`${API}/auth/2fa/status`, () =>
    HttpResponse.json({
      status: extrasState.two_factor_enabled
        ? 'enabled'
        : pendingEnrollmentId
          ? 'pending'
          : 'disabled',
      isEnabled: extrasState.two_factor_enabled,
      enabledAt: extrasState.two_factor_enabled ? new Date().toISOString() : null,
      enrollmentExpiresAt: pendingEnrollmentId
        ? new Date(Date.now() + 5 * 60 * 1000).toISOString()
        : null,
    }),
  ),

  http.post(`${API}/auth/2fa/enroll/start`, () => {
    pendingEnrollmentId = `enroll_${Date.now().toString(36)}`;
    const secret = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP';
    const issuer = 'TrainingView';
    const account = ACCOUNT_EMAIL;
    const uri = `otpauth://totp/${encodeURIComponent(`${issuer}:${account}`)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}`;
    // QR generado client-side en el componente. Aquí devolvemos un placeholder data-url
    // pequeño (1x1 transparente) que el componente sustituye con su renderer real.
    const transparentPx =
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNgAAIAAAUAAen63NgAAAAASUVORK5CYII=';
    return HttpResponse.json({
      enrollment_id: pendingEnrollmentId,
      qr_code_data_url: transparentPx,
      secret,
      uri,
    });
  }),

  http.post(`${API}/auth/2fa/enroll/verify`, async ({ request }) => {
    const body = (await request.json()) as {
      enrollment_id?: string;
      code?: string;
    };
    if (!body?.enrollment_id || body.enrollment_id !== pendingEnrollmentId) {
      return HttpResponse.json({ error: 'invalid_token' }, { status: 400 });
    }
    if (!body?.code || body.code === '000000') {
      return HttpResponse.json({ error: 'invalid_code' }, { status: 400 });
    }
    extrasState = { ...extrasState, two_factor_enabled: true };
    pendingEnrollmentId = null;
    const recovery_codes = Array.from({ length: 10 }).map(() =>
      Math.random().toString(36).substring(2, 12).padEnd(10, '0').toUpperCase().slice(0, 10),
    );
    return HttpResponse.json({ enrolled: true, recovery_codes });
  }),

  http.post(`${API}/auth/2fa/disable`, async ({ request }) => {
    const body = (await request.json()) as {
      current_password?: string;
      totp_code?: string;
    };
    if (!body?.current_password || body.current_password === 'wrong') {
      return HttpResponse.json({ error: 'invalid_credentials' }, { status: 401 });
    }
    if (!body?.totp_code || body.totp_code === '000000') {
      return HttpResponse.json({ error: 'invalid_code' }, { status: 400 });
    }
    extrasState = { ...extrasState, two_factor_enabled: false };
    return HttpResponse.json({ ok: true });
  }),

  http.post(`${API}/auth/2fa/regenerate-recovery`, () => {
    const recovery_codes = Array.from({ length: 10 }).map(() =>
      Math.random().toString(36).substring(2, 12).padEnd(10, '0').toUpperCase().slice(0, 10),
    );
    return HttpResponse.json({ enrolled: true, recovery_codes });
  }),

  // ─── Sessions activas ──────────────────────────────────────────────────
  http.get(`${API}/auth/sessions`, () => HttpResponse.json(stripMeta(sessionsState))),
  http.delete(`${API}/auth/sessions/:id`, ({ params }) => {
    const id = String(params.id);
    sessionsState = {
      ...sessionsState,
      sessions: sessionsState.sessions.filter((s) => s.id !== id),
    };
    return HttpResponse.json({ ok: true });
  }),
  http.post(`${API}/auth/sessions/revoke-others`, () => {
    const before = sessionsState.sessions.length;
    sessionsState = {
      ...sessionsState,
      sessions: sessionsState.sessions.filter((s) => s.is_current),
    };
    return HttpResponse.json({
      ok: true,
      revoked: before - sessionsState.sessions.length,
    });
  }),

  // ─── Security events ──────────────────────────────────────────────────
  http.get(`${API}/auth/security-events`, () => HttpResponse.json(stripMeta(securityEventsFx))),

  // ─── Privacidad ───────────────────────────────────────────────────────
  http.get(`${API}/users/me/privacy`, () => HttpResponse.json(stripMeta(privacyState))),
  http.patch(`${API}/users/me/privacy`, async ({ request }) => {
    const body = (await request.json()) as Partial<PrivacyState>;
    privacyState = { ...privacyState, ...body };
    return HttpResponse.json(stripMeta(privacyState));
  }),

  // ─── Data export (RGPD Art.20) ────────────────────────────────────────
  http.get(`${API}/users/me/data-export`, () => HttpResponse.json(dataExportState)),
  http.post(`${API}/users/me/data-export`, () => {
    dataExportState = {
      status: 'pending',
      requested_at: new Date().toISOString(),
      ready_at: null,
      expires_at: null,
      download_url: null,
    };
    return HttpResponse.json(dataExportState);
  }),

  // ─── Delete account ───────────────────────────────────────────────────
  http.post(`${API}/users/me/delete`, async ({ request }) => {
    const body = (await request.json()) as {
      current_password?: string;
      confirmation?: string;
    };
    if (!body?.current_password || body.current_password === 'wrong') {
      return HttpResponse.json({ error: 'invalid_credentials' }, { status: 401 });
    }
    if (body.confirmation !== 'ELIMINAR') {
      return HttpResponse.json({ error: 'invalid_confirmation' }, { status: 400 });
    }
    return HttpResponse.json({
      ok: true,
      effective_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    });
  }),

  // ─── Integraciones ────────────────────────────────────────────────────
  http.get(`${API}/api/v1/integrations`, () =>
    HttpResponse.json(conFechasVivas(stripMeta(integrationsState))),
  ),
  http.delete(`${API}/api/v1/integrations/:provider`, ({ params }) => {
    const provider = String(params.provider);
    integrationsState = {
      ...integrationsState,
      integrations: integrationsState.integrations.map((i) =>
        i.provider === provider
          ? {
              ...i,
              connected: false,
              connectedAt: null,
              lastSyncAt: null,
              scopes: [],
            }
          : i,
      ),
    };
    return HttpResponse.json(integrationsState.integrations.find((i) => i.provider === provider));
  }),
  http.get(`${API}/api/v1/integrations/:provider/auth-url`, ({ params, request }) => {
    const provider = String(params.provider);
    const url = new URL(request.url);
    const redirectUri =
      url.searchParams.get('redirectUri') || `${ROUTES.app.settings.integrations()}/callback`;
    return HttpResponse.json({
      url: `${redirectUri}?code=mock-code&state=mock-state-${provider}&provider=${provider}`,
      state: `mock-state-${provider}`,
    });
  }),
  http.post(`${API}/api/v1/integrations/:provider/link`, async ({ params }) => {
    const provider = String(params.provider);
    integrationsState = {
      ...integrationsState,
      integrations: integrationsState.integrations.map((i) =>
        i.provider === provider
          ? {
              ...i,
              connected: true,
              connectedAt: new Date().toISOString(),
              lastSyncAt: null,
              scopes: ['mock:scope'],
            }
          : i,
      ),
    };
    return HttpResponse.json(integrationsState.integrations.find((i) => i.provider === provider));
  }),

  // ─── Suscripción ──────────────────────────────────────────────────────
  http.get(`${API}/users/me/subscription`, () => HttpResponse.json(stripMeta(subscriptionState))),
  http.post(`${API}/users/me/subscription/pause`, () => {
    subscriptionState = {
      ...subscriptionState,
      subscription: { ...subscriptionState.subscription, status: 'paused' },
    };
    return HttpResponse.json(subscriptionState.subscription);
  }),
  http.post(`${API}/users/me/subscription/cancel`, () => {
    subscriptionState = {
      ...subscriptionState,
      subscription: {
        ...subscriptionState.subscription,
        cancel_at_period_end: true,
      },
    };
    return HttpResponse.json(subscriptionState.subscription);
  }),

  // ─── Preferencias ─────────────────────────────────────────────────────
  http.get(`${API}/users/me/preferences`, () => HttpResponse.json(stripMeta(preferencesState))),
  http.patch(`${API}/users/me/preferences`, async ({ request }) => {
    const body = (await request.json()) as Partial<PreferencesState>;
    preferencesState = { ...preferencesState, ...body };
    return HttpResponse.json(stripMeta(preferencesState));
  }),

  // ─── Perfil público (R17 — /perfil/[handle]) ──────────────────────────
  http.get(`${API}/users/by-handle/:handle`, ({ params }) => {
    const handle = String(params.handle);
    const isSelf = handle === extrasState.handle;
    return HttpResponse.json({
      ...stripMeta(publicProfileFx),
      handle,
      display_name: isSelf
        ? `${profileState.firstName} ${profileState.lastName}`.trim()
        : publicProfileFx.display_name,
      bio: isSelf ? extrasState.bio : publicProfileFx.bio,
      avatar_url: isSelf ? profileState.avatarUrl : publicProfileFx.avatar_url,
      is_self: isSelf,
    });
  }),
  // GET users/by-handle/{handle}/posts → las ultimas publicaciones de ese perfil.
  //
  // LA FECHA SE CALCULA, no viene clavada en el fixture. Un perfil cuya ultima salida es
  // de hace tres meses no ejercita nada de lo que la pantalla hace con el tiempo, y
  // ademas se lee como un perfil abandonado.
  http.get(`${API}/users/by-handle/:handle/posts`, () =>
    HttpResponse.json({
      total: publicProfilePostsFx.total,
      posts: publicProfilePostsFx.posts.map((post) => {
        const { minutesAgo, ...resto } = post;
        return {
          ...resto,
          date: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
        };
      }),
    }),
  ),

  http.post(`${API}/users/by-handle/:handle/follow`, () =>
    HttpResponse.json({ ok: true, following: true }),
  ),
  http.post(`${API}/users/by-handle/:handle/unfollow`, () =>
    HttpResponse.json({ ok: true, following: false }),
  ),

  // ─── Devices Telemetry Sync ──────────────────────────────────────────
  http.post(`${API}/devices/sync`, () => HttpResponse.json({ success: true })),
];
