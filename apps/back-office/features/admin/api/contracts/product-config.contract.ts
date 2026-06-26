// API contract: SIKU AI config + Themes admin + i18n editor (R025.C09 + C10 + C11 EJ-11).
//
// ENDURECIDO strict-by-default (réplica del patrón de referencia
// apps/web/features/account/api/contracts/profile.contract.ts).
//
// ── Verdad FE↔BE ────────────────────────────────────────────────────────────
//   FE-FIRST · No existen endpoints siku/config, themes, i18n en BackofficeApi real
//     (backlog producto). → strict-match a los mocks (MOCK_SIKU_CONFIG,
//     MOCK_THEMES_ADMIN, MOCK_I18N). camelCase, prefix backoffice/*.
//   NOTA: I18nEntry.values usa z.record (no .strict): claves dinámicas por locale.

import { apiClient } from '@shared/api';
import { z } from 'zod';

// ─── SIKU AI config ─────────────────────────────────────────────

export const SikuModelSchema = z.enum([
  'claude-opus-4-7',
  'claude-sonnet-4-6',
  'claude-haiku-4-5',
  'gpt-5',
  'gpt-5-mini',
]);
export type SikuModel = z.infer<typeof SikuModelSchema>;

export const SikuPromptVersionSchema = z
  .object({
    id: z.string(),
    version: z.string(),
    /** True si está activa en prod. Solo una versión por prompt key activa. */
    isActive: z.boolean(),
    /** True si está siendo testeada A/B. */
    isAbTesting: z.boolean(),
    /** % traffic asignado a esta versión (0-100). */
    trafficPct: z.number().min(0).max(100),
    body: z.string(),
    createdAt: z.string().datetime(),
    createdBy: z.string(),
  })
  .strict();

export const SikuPromptSchema = z
  .object({
    key: z.string(),
    description: z.string(),
    versions: z.array(SikuPromptVersionSchema),
  })
  .strict();
export type SikuPrompt = z.infer<typeof SikuPromptSchema>;

export const SikuTokenLimitSchema = z
  .object({
    plan: z.string(),
    dailyLimitTokens: z.number().int().nonnegative(),
    currentUsageTokens: z.number().int().nonnegative(),
  })
  .strict();

export const SikuConfigSchema = z
  .object({
    defaultModel: SikuModelSchema,
    killSwitchActive: z.boolean(),
    globalDailyLimitTokens: z.number().int().nonnegative(),
    globalUsageTodayTokens: z.number().int().nonnegative(),
    perPlanLimits: z.array(SikuTokenLimitSchema),
    prompts: z.array(SikuPromptSchema),
    /** Trace metrics últimas 24h. */
    metrics24h: z
      .object({
        requestsTotal: z.number().int().nonnegative(),
        avgLatencyMs: z.number().int().nonnegative(),
        p95LatencyMs: z.number().int().nonnegative(),
        errorRate: z.number().min(0).max(1),
        avgCostUsd: z.number().nonnegative(),
      })
      .strict(),
  })
  .strict();
export type SikuConfig = z.infer<typeof SikuConfigSchema>;

export async function fetchSikuConfig(): Promise<SikuConfig> {
  const response = await apiClient.get('backoffice/siku/config', { throwHttpErrors: false }).json();
  return SikuConfigSchema.parse(response);
}

export async function patchSikuConfig(
  body: Partial<{
    defaultModel: SikuModel;
    killSwitchActive: boolean;
    globalDailyLimitTokens: number;
  }>,
): Promise<void> {
  await apiClient.patch('backoffice/siku/config', {
    json: body,
    throwHttpErrors: false,
  });
}

// ─── Themes admin ───────────────────────────────────────────────

export const ThemeAdminEntrySchema = z
  .object({
    id: z.string(),
    name: z.string(),
    category: z.string(),
    description: z.string(),
    /** True si activo para usuarios (escogible). */
    isActive: z.boolean(),
    /** Activación A/B por cohorte. */
    abCohort: z.string().nullable(),
    /** % usuarios actuales con este tema. */
    adoptionPct: z.number().min(0).max(100),
    /** WCAG AA contrast ratio mínimo en pares text/bg críticos. */
    wcagAaPass: z.boolean(),
    primary: z.string(),
    accent: z.string(),
  })
  .strict();
export type ThemeAdminEntry = z.infer<typeof ThemeAdminEntrySchema>;

export async function fetchThemesAdmin(): Promise<ThemeAdminEntry[]> {
  const response = await apiClient.get('backoffice/themes', { throwHttpErrors: false }).json();
  return z.array(ThemeAdminEntrySchema).parse(response);
}

export async function patchTheme(id: string, body: { isActive?: boolean }): Promise<void> {
  await apiClient.patch(`backoffice/themes/${id}`, {
    json: body,
    throwHttpErrors: false,
  });
}

// ─── i18n editor ────────────────────────────────────────────────

export const I18nEntrySchema = z
  .object({
    key: z.string(),
    /** Valores por locale · null si missing. */
    values: z.record(z.string(), z.string().nullable()),
    /** Última modificación. */
    updatedAt: z.string().datetime(),
  })
  .strict();
export type I18nEntry = z.infer<typeof I18nEntrySchema>;

export const I18nResponseSchema = z
  .object({
    supportedLocales: z.array(z.string()),
    defaultLocale: z.string(),
    entries: z.array(I18nEntrySchema),
  })
  .strict();
export type I18nResponse = z.infer<typeof I18nResponseSchema>;

export async function fetchI18n(locale?: string): Promise<I18nResponse> {
  const path = locale ? `backoffice/i18n/${encodeURIComponent(locale)}` : 'backoffice/i18n';
  const response = await apiClient.get(path, { throwHttpErrors: false }).json();
  return I18nResponseSchema.parse(response);
}

export async function patchI18nEntry(key: string, locale: string, value: string): Promise<void> {
  await apiClient.patch(`backoffice/i18n/${encodeURIComponent(key)}`, {
    json: { locale, value },
    throwHttpErrors: false,
  });
}
