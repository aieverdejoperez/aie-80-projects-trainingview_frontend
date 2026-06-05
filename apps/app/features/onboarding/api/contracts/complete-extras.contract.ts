// API contract FE-FIRST — extras de "completar onboarding" que el backend NO expone.
//
// Razón (CONTRACT_AUDIT §5, patrón "honesto + merge", igual que profile-extras):
// al endurecer complete.contract.ts a la verdad del backend (`OnboardingProgressView`),
// los campos `awarded_badges` y `redirect_to` quedaron huérfanos: el UI los usa
// (gamificación + destino tras completar) pero el backend `POST /onboarding/complete`
// solo devuelve el progreso. Este contrato les da una casa honesta y un default,
// hasta que Pedro los pliegue en la respuesta de complete. Ticket: TV-705.
//
// NO hay endpoint propio: son FE-first (derivados en el cliente). Cuando el backend
// los devuelva, se mergean desde el response y se borra este archivo.

import { z } from 'zod';

import { ROUTES } from '@/lib/routes/gen';

export const OnboardingAwardedBadgeSchema = z
  .object({
    code: z.enum(['welcome', 'profile_complete', 'ready_to_train']),
    points: z.number().int().positive(),
  })
  .strict();
export type OnboardingAwardedBadge = z.infer<typeof OnboardingAwardedBadgeSchema>;

export const OnboardingCompleteExtrasSchema = z
  .object({
    awarded_badges: z.array(OnboardingAwardedBadgeSchema),
    redirect_to: z.string().min(1),
  })
  .strict();
export type OnboardingCompleteExtras = z.infer<typeof OnboardingCompleteExtrasSchema>;

/** Default FE-first cuando el backend no aporta badges ni destino. */
export const defaultOnboardingCompleteExtras: OnboardingCompleteExtras = {
  awarded_badges: [],
  redirect_to: ROUTES.app.home(),
};
