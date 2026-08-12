// MSW handlers — Onboarding feature (R004 — onboarding atleta).
// Endpoints: progress, save-step, skip, skip-step, complete, oauth-start,
// + PUT /users/me/profile (step perfil del wizard).
//
// Migrado desde lib/api/mocks/handlers.ts en TV-529.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { ROUTES } from '@/lib/routes/gen';
import { http, HttpResponse } from 'msw';
import onboardingComplete from './fixtures/complete-success.json';
import onboardingOauthGarmin from './fixtures/oauth-start-garmin.json';
import onboardingProgressEmpty from './fixtures/progress-empty.json';
import onboardingSaveStep from './fixtures/save-step-success.json';
import onboardingSkipStep from './fixtures/skip-step-success.json';
import onboardingSkip from './fixtures/skip-success.json';

const API = getApiBaseUrl();

export const onboardingHandlers = [
  // ─── API-PUT-users-me-profile (paso perfil del wizard) ───────────────
  http.put(`${API}/users/me/profile`, async ({ request }) => {
    const body = (await request.json()) as {
      first_name?: string;
      last_name?: string;
      birthdate?: string;
      phone?: string | null;
      avatar_url?: string | null;
      time_zone?: string;
    };
    if (!body?.first_name || !body?.last_name || !body?.birthdate || !body?.time_zone) {
      return HttpResponse.json({ error: 'invalid_credentials' }, { status: 400 });
    }
    return HttpResponse.json({ success: true });
  }),

  // ─── API-GET-onboarding-progress ─────────────────────────────────────
  http.get(`${API}/onboarding/progress`, () => HttpResponse.json(onboardingProgressEmpty)),

  // ─── API-PUT-onboarding-step/:step ───────────────────────────────────
  // Devuelve OnboardingProgressView (camelCase), igual que el backend real.
  // Cubre los pasos atleta (R004) y los pasos coach con payload (R005).
  // NOTE(Carles): coach onboarding step contract/mock — datos-profesionales /
  // especializacion / servicios persisten contra el mismo endpoint.
  http.put(`${API}/onboarding/step/:step`, ({ params }) => {
    const step = String(params.step);
    const stepNumber: Record<string, number> = {
      // Atleta (R004)
      bienvenida: 1,
      perfil: 2,
      deportes: 3,
      nivel: 4,
      objetivos: 5,
      preferencias: 6,
      // Coach (R005) — pasos con payload de datos
      'datos-profesionales': 2,
      especializacion: 3,
      servicios: 6,
    };
    const isCoach = ['datos-profesionales', 'especializacion', 'servicios'].includes(step);
    return HttpResponse.json({
      ...onboardingSaveStep,
      onboardingType: isCoach ? 'pro' : onboardingSaveStep.onboardingType,
      totalSteps: isCoach ? 8 : onboardingSaveStep.totalSteps,
      currentStep: stepNumber[step] ?? onboardingSaveStep.currentStep,
    });
  }),

  // ─── API-POST-onboarding-skip ────────────────────────────────────────
  http.post(`${API}/onboarding/skip`, () => HttpResponse.json(onboardingSkip)),

  // ─── API-POST-onboarding-skip-step ───────────────────────────────────
  http.post(`${API}/onboarding/skip-step`, async ({ request }) => {
    const body = (await request.json()) as { step?: string };
    const step = body?.step ?? 'deportes';
    const next: Record<string, string | null> = {
      deportes: 'nivel',
      nivel: 'objetivos',
      objetivos: 'preferencias',
      preferencias: null,
    };
    return HttpResponse.json({
      ...onboardingSkipStep,
      step,
      next_step: next[step] ?? null,
    });
  }),

  // ─── API-POST-onboarding-complete ────────────────────────────────────
  http.post(`${API}/onboarding/complete`, () => HttpResponse.json(onboardingComplete)),

  // ─── API-POST-onboarding-integrations-oauth-start ────────────────────
  http.post(`${API}/onboarding/integrations/oauth-start`, async ({ request }) => {
    const body = (await request.json()) as { provider?: string };
    return HttpResponse.json({
      ...onboardingOauthGarmin,
      redirect_url: `${ROUTES.onboarding.preferences()}?oauth_callback=1&provider=${body?.provider ?? 'garmin'}&code=mock-success&state=mock`,
      state: `mock-${body?.provider ?? 'garmin'}-${Date.now().toString(36)}`,
    });
  }),

  // ─── R005 coach KYC (Stripe Identity) ────────────────────────────────
  // TODO(Pedro): backend transport-only stub (branch TV-NNN_MOCK_FRONTEND) per CLAUDE.md §4.
  // Submit → status 'processing'. El status read devuelve 'verified' para que el
  // flujo del wizard (C005 processing → C006 verified) sea recorrible end-to-end en mock.
  http.post(`${API}/onboarding/kyc/submit`, async ({ request }) => {
    const body = (await request.json()) as { documents?: Array<unknown> };
    if (!body?.documents || body.documents.length === 0) {
      return HttpResponse.json({ error: 'documents_required' }, { status: 400 });
    }
    return HttpResponse.json({
      status: 'processing',
      session_id: `vs_mock_${Date.now().toString(36)}`,
      certificate_id: null,
      verified_at: null,
      valid_until: null,
      estimated_hours: 48,
    });
  }),
  http.get(`${API}/onboarding/kyc/status`, () =>
    HttpResponse.json({
      status: 'verified',
      session_id: 'vs_mock_verified',
      certificate_id: 'TV-CERT-2026-04-24-MV-0891',
      verified_at: '2026-04-24',
      valid_until: '2028-04-24',
      estimated_hours: 0,
    }),
  ),

  // ─── R005 coach invite (primer deportista) ───────────────────────────
  // TODO(Pedro): backend transport-only stub (branch TV-NNN_MOCK_FRONTEND) per CLAUDE.md §4.
  // El enlace apuntaba a `https://trainingview.com/inv/{code}`, y esa URL NO EXISTÍA en la
  // aplicación: se copiaba, se mandaba por WhatsApp y terminaba en un 404. Era la vía de
  // alta más abierta del producto y no llevaba a ninguna parte
  // (docs/specs/PERSONAL_Y_TEAMS_ANALISIS.md §7, punto 15).
  //
  // Ahora sale del registro de rutas y resuelve de verdad contra la landing de token
  // (`features/invitations`). El código es uno de los tokens del fixture de invitaciones
  // recibidas, para que el enlace copiado se pueda pegar y abra la pantalla real.
  http.post(`${API}/onboarding/coach/invite-link`, () =>
    HttpResponse.json({
      invite_url: `https://trainingview.es${ROUTES.landing.invite.byToken('es').replace('[token]', 'laura-7be40d')}`,
      code: 'laura-7be40d',
      qr_data_url: 'mock-qr',
      expires_at: '2026-05-24',
      accepted_count: 6,
    }),
  ),
  http.post(`${API}/onboarding/coach/invite-email`, async ({ request }) => {
    const body = (await request.json()) as { email?: string };
    if (!body?.email || !body.email.includes('@')) {
      return HttpResponse.json({ error: 'invalid_email' }, { status: 400 });
    }
    return HttpResponse.json({ sent: true });
  }),
];
