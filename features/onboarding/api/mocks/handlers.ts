// MSW handlers — Onboarding feature (R004 — onboarding atleta).
// Endpoints: progress, save-step, skip, skip-step, complete, oauth-start,
// + PUT /users/me/profile (step perfil del wizard).
//
// Migrado desde lib/api/mocks/handlers.ts en TV-529.

import { ROUTES } from '@/lib/routes/gen';
import { http, HttpResponse } from 'msw';
import onboardingComplete from './fixtures/complete-success.json';
import onboardingOauthGarmin from './fixtures/oauth-start-garmin.json';
import onboardingProgressEmpty from './fixtures/progress-empty.json';
import onboardingSaveStep from './fixtures/save-step-success.json';
import onboardingSkipStep from './fixtures/skip-step-success.json';
import onboardingSkip from './fixtures/skip-success.json';

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api';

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
  http.put(`${API}/onboarding/step/:step`, ({ params }) => {
    const step = String(params.step);
    const next: Record<string, string | null> = {
      perfil: 'deportes',
      deportes: 'nivel',
      nivel: 'objetivos',
      objetivos: 'preferencias',
      preferencias: null,
    };
    const badges = step === 'perfil' ? [{ code: 'profile_complete', points: 15 }] : [];
    return HttpResponse.json({
      ...onboardingSaveStep,
      step,
      next_step: next[step] ?? null,
      awarded_badges: badges,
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
    return HttpResponse.json({ ...onboardingSkipStep, step, next_step: next[step] ?? null });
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
];
