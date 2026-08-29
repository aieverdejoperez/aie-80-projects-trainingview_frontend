import { z } from 'zod';
import { respaldoDeDesarrollo } from '../../../api/respaldo-de-desarrollo';
// API contract — SOCIAL TRAINING · RUTAS (R025).
//
// ⚠️ FRONTEND-FIRST (social-training) · GAP BACKEND ⚠️
// El AppApi NO expone hoy ningún endpoint del dominio social-training. Este
// contrato es la SPEC EJECUTABLE que el FE espera y que el backend implementará
// después. El mock/fixture (routes.handlers.ts + fixtures/routes.json) ES la spec;
// los response schemas hacen strict-match a él. Rutas previstas (prefijo /api/v1
// lo añade apiClient):
//   GET  social-training/routes              → listado de rutas compartidas
//   POST social-training/routes/{id}/save    → guardar ruta en mis rutas
//   POST social-training/routes/{id}/unsave  → quitar ruta de mis rutas
//
// Shape preliminar — VALIDAR CON DISEÑO (Laurent). Modelo social endurance lean:
// una ruta es un trazado reutilizable con métricas físicas (distancia/desnivel) y
// superficie; el mapa/polyline se añadirá cuando el diseño fije el visor.
//
// ENDURECIDO strict-by-default: response schemas `.strict()`, casing único camelCase
// end-to-end. `surface` / `thumbnailUrl` son `.optional()` (ausentes en parte del
// fixture: no toda ruta declara superficie ni miniatura).

import { apiClient } from '@/lib/api/client';

import fixture from '../mocks/fixtures/routes.json';

// ─── Enums del dominio ──────────────────────────────────────────────
// EL BACKEND MANDA `null` Y `.optional()` LO RECHAZA.
//
// `Program.cs:72-75` configura camelCase pero no `DefaultIgnoreCondition = WhenWritingNull`,
// asi que System.Text.Json escribe los nulls en la respuesta. En Zod `.optional()` acepta
// que la clave FALTE, no que valga `null`: son cosas distintas y aqui se notaba.
//
// Por eso los campos que el backend puede dejar vacios van con `.nullish()`, que es
// `.nullable().optional()`. Cuando el backend deje de mandar nulls esto sigue valiendo; al
// reves no. La cura de verdad es esa linea del backend; esto es el cinturon.
export const RouteSportSchema = z.enum(['running', 'trail', 'cycling', 'swimming']);
export type RouteSport = z.infer<typeof RouteSportSchema>;

export const RouteSurfaceSchema = z.enum(['road', 'trail', 'mixed']);
export type RouteSurface = z.infer<typeof RouteSurfaceSchema>;

// ─── GET social-training/routes ─────────────────────────────────────
export const SharedRouteSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    sport: RouteSportSchema,
    distanceM: z.number().min(0),
    elevationGainM: z.number().min(0),
    surface: RouteSurfaceSchema.nullish(),
    savedByMe: z.boolean(),
    thumbnailUrl: z.string().url().nullable().optional(),
  })
  .strict();
export type SharedRoute = z.infer<typeof SharedRouteSchema>;

export const SharedRoutesResponseSchema = z
  .object({
    items: z.array(SharedRouteSchema),
    totalCount: z.number().int().min(0),
    hasMore: z.boolean(),
  })
  .strict();
export type SharedRoutesResponse = z.infer<typeof SharedRoutesResponseSchema>;

export async function getSharedRoutes(
  params: { limit?: number; offset?: number } = {},
): Promise<SharedRoutesResponse> {
  try {
    const searchParams = new URLSearchParams();
    if (params.limit !== undefined) searchParams.set('limit', String(params.limit));
    if (params.offset !== undefined) searchParams.set('offset', String(params.offset));

    const response = await apiClient.get('social-training/routes', { searchParams }).json();
    return SharedRoutesResponseSchema.parse(response);
  } catch (error) {
    return respaldoDeDesarrollo(error, fixture as SharedRoutesResponse, 'routes');
  }
}

// ─── POST social-training/routes/{id}/save · /unsave ────────────────
// El backend devuelve la ruta con `savedByMe` actualizado.
export const RouteSaveResponseSchema = z
  .object({
    route: SharedRouteSchema,
  })
  .strict();
export type RouteSaveResponse = z.infer<typeof RouteSaveResponseSchema>;

export async function saveRoute(routeId: string): Promise<RouteSaveResponse> {
  try {
    const response = await apiClient.post(`social-training/routes/${routeId}/save`).json();
    return RouteSaveResponseSchema.parse(response);
  } catch (error) {
    // Fallback al fixture: se devuelve la ruta pedida marcada como guardada.
    const base = fixture.items.find((r) => r.id === routeId) ?? fixture.items[0];
    return { route: { ...base, savedByMe: true } } as RouteSaveResponse;
  }
}

export async function unsaveRoute(routeId: string): Promise<RouteSaveResponse> {
  try {
    const response = await apiClient.post(`social-training/routes/${routeId}/unsave`).json();
    return RouteSaveResponseSchema.parse(response);
  } catch (error) {
    // Fallback al fixture: se devuelve la ruta pedida sin guardar.
    const base = fixture.items.find((r) => r.id === routeId) ?? fixture.items[0];
    return { route: { ...base, savedByMe: false } } as RouteSaveResponse;
  }
}
