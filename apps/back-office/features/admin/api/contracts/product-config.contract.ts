// API contract: Themes admin + i18n editor (R025.C10 + C11 EJ-11).
// (La sección SIKU se movió a siku-admin.contract.ts — panel contra el motor real.)
//
// ENDURECIDO strict-by-default (réplica del patrón de referencia
// apps/web/features/account/api/contracts/profile.contract.ts).
//
// ── Verdad FE↔BE ────────────────────────────────────────────────────────────
//   FE-FIRST · No existen endpoints themes, i18n en BackofficeApi real
//     (backlog producto). → strict-match a los mocks (MOCK_THEMES_ADMIN, MOCK_I18N). camelCase, prefix backoffice/*.
//   NOTA: I18nEntry.values usa z.record (no .strict): claves dinámicas por locale.

import { apiClient } from '@shared/api';
import { z } from 'zod';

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
