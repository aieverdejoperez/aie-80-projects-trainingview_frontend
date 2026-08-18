// API contract — perfiles deportivos del usuario autenticado.
//
//   GET /api/v1/users/me/profile → UserProfileView (campo `sports[]`)
//
// ── Por qué este archivo existe (y de dónde sale el sportProfileId) ────────────
// Las zonas de intensidad cuelgan de un PERFIL DEPORTIVO, no del usuario:
// `/users/me/sports/{sportProfileId}/zones`. Ese id NO se inventa ni se deduce del
// slug de deporte que usa la UI — hay que leerlo del backend. Comprobado en el C#
// (backend/src/Apps/AppApi/Endpoints/UserProfile/UserProfileEndpoints.cs):
//
//   · NO existe `GET /users/me/sports`. El grupo solo expone `POST /users/me/sports`
//     (alta) y `PUT /users/me/sports/{id}/primary`. Un GET a esa ruta da 404.
//   · La ÚNICA lectura de los perfiles deportivos es `GET /users/me/profile`, cuyo
//     `UserProfileView.Sports` es `IReadOnlyList<UserSportProfile>`: un usuario puede
//     tener VARIOS (uno por deporte; el onboarding con cuestionario multideporte los
//     crea de golpe) y como mucho uno con `isPrimary = true`
//     (`SetPrimarySportAsync` apaga el flag en todos los demás dentro de la misma
//     transacción). De ahí la regla de selección por defecto: el primario, y si no
//     hay ninguno marcado, el primero de la lista.
//
// El objeto raíz se parsea NO-estricto a propósito: de todo `UserProfileView` aquí
// solo interesa `sports`. El resto del perfil (nombre, teléfono, zona horaria…) es
// asunto de `features/account`, y la regla B1 prohíbe importarlo desde aquí; duplicar
// su schema entero solo para tirarlo sería ruido. Los elementos de `sports` sí van
// `.strict()`: son la parte que este contrato afirma conocer.

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

/** Espejo 1:1 de `UserSportProfile` (record C#, serializado camelCase). */
export const UserSportProfileSchema = z
  .object({
    sportProfileId: z.string().uuid(),
    sportId: z.number().int(),
    /** Código del catálogo: 'running', 'cycling', 'swimming'… */
    sportCode: z.string().min(1),
    isPrimary: z.boolean(),
    level: z.string().nullable(),
    weeklySessionsTarget: z.number().int().nullable(),
    preferredSessionDurationMin: z.number().int().nullable(),
    primaryGoal: z.string().nullable(),
    experienceYears: z.number().int().nullable(),
  })
  .strict();
export type UserSportProfile = z.infer<typeof UserSportProfileSchema>;

const SportProfilesEnvelopeSchema = z.object({
  sports: z.array(UserSportProfileSchema),
});

/** GET /users/me/profile → solo la lista de perfiles deportivos. */
export async function getUserSportProfiles(): Promise<UserSportProfile[]> {
  try {
    const response = await apiClient.get('users/me/profile').json();
    return SportProfilesEnvelopeSchema.parse(response).sports;
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

/**
 * Perfil deportivo a preseleccionar: el primario; si ninguno lo es, el primero.
 * Devuelve `null` con lista vacía (usuario sin deportes → no hay zonas que editar).
 */
export function pickDefaultSportProfile(
  sports: readonly UserSportProfile[],
): UserSportProfile | null {
  return sports.find((sport) => sport.isPrimary) ?? sports[0] ?? null;
}
