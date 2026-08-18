// API contract: Feature flags admin (R025.C07 EJ-10).
//
// ENDURECIDO strict-by-default (réplica del patrón de referencia
// apps/web/features/account/api/contracts/profile.contract.ts).
//
// ── Verdad FE↔BE ────────────────────────────────────────────────────────────
//   FE-FIRST · No existe endpoint de feature flags en BackofficeApi real. →
//     strict-match al mock (MOCK_FEATURE_FLAGS). camelCase, prefix backoffice/*.

import { apiClient } from '@shared/api';
import { z } from 'zod';

export const FeatureFlagScopeSchema = z.enum(['global', 'plan', 'user', 'region', 'cohort']);
export type FeatureFlagScope = z.infer<typeof FeatureFlagScopeSchema>;

export const FeatureFlagStatusSchema = z.enum(['off', 'staged', 'on']);
export type FeatureFlagStatus = z.infer<typeof FeatureFlagStatusSchema>;

export const FeatureFlagHistoryEntrySchema = z
  .object({
    at: z.string().datetime(),
    actor: z.string(),
    change: z.string(),
  })
  .strict();

export const FeatureFlagSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
    scope: FeatureFlagScopeSchema,
    /** Filtro asociado al scope (ej. plan="premium" o region="ES,FR"). */
    scopeFilter: z.string().nullable(),
    status: FeatureFlagStatusSchema,
    /** % rollout 0-100. */
    rolloutPct: z.number().min(0).max(100),
    /** Estimación usuarios afectados con este rollout. */
    estimatedAffectedUsers: z.number().int().nonnegative(),
    /** IDs de otros flags de los que depende (deben estar ON para activar). */
    dependencies: z.array(z.string()),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
    updatedBy: z.string(),
    history: z.array(FeatureFlagHistoryEntrySchema),
  })
  .strict();
export type FeatureFlag = z.infer<typeof FeatureFlagSchema>;

export async function fetchFeatureFlags(): Promise<FeatureFlag[]> {
  const response = await apiClient
    .get('backoffice/feature-flags', { throwHttpErrors: false })
    .json();
  return z.array(FeatureFlagSchema).parse(response);
}

export const FeatureFlagPatchRequestSchema = z
  .object({
    status: FeatureFlagStatusSchema.optional(),
    rolloutPct: z.number().min(0).max(100).optional(),
    scopeFilter: z.string().nullable().optional(),
    /** True = kill switch (skip maker-checker). False = activación normal (requeriría maker-checker prod). */
    killSwitch: z.boolean().optional(),
  })
  .strict();
export type FeatureFlagPatchRequest = z.infer<typeof FeatureFlagPatchRequestSchema>;

export async function patchFeatureFlag(id: string, body: FeatureFlagPatchRequest): Promise<void> {
  await apiClient.patch(`backoffice/feature-flags/${id}`, {
    json: FeatureFlagPatchRequestSchema.parse(body),
    throwHttpErrors: false,
  });
}
