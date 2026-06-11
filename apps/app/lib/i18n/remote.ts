// i18n remoto (híbrido) — TV-559 · conecta los diccionarios del app al backend.
//
// Modelo HÍBRIDO: los diccionarios estáticos tipados (`dictionaries/*.ts`) son la
// BASE/fallback bundled (type-safe, SSR, perf). Encima, el app hace fetch de los
// OVERRIDES que el admin editó en el apartado i18n del back-office (PATCH
// backoffice/i18n/{key}) y los mergea por clave. Si el backend falla o no hay
// override, el app sigue con la base estática (cero riesgo de pantalla sin copy).
//
// El backend deriva este endpoint del MISMO store i18n que gestiona el admin:
//   - Admin (back-office): GET/PATCH `backoffice/i18n` → edita por clave+locale.
//   - App (product, aquí):  GET `i18n/{locale}`        → lee los overrides del locale.
//
// Las claves son dotted y llevan el prefijo del namespace del diccionario, igual
// que en el back-office: "auth.topbar.no_account", "onboarding.welcome.title", …
// El merge (ver provider.useDict) aplica solo las claves del namespace pedido.

import { z } from 'zod';

import { apiClient } from '@/lib/api/client';

import type { Locale } from './locales';

export const I18nOverridesResponseSchema = z
  .object({
    locale: z.string(),
    /** Mapa clave-dotted → valor traducido, solo las claves con override para este locale. */
    overrides: z.record(z.string(), z.string()),
  })
  .strict();
export type I18nOverridesResponse = z.infer<typeof I18nOverridesResponseSchema>;

/** GET i18n/{locale} → overrides del locale gestionados por el admin. */
export async function fetchI18nOverrides(locale: Locale): Promise<I18nOverridesResponse> {
  const response = await apiClient
    .get(`i18n/${encodeURIComponent(locale)}`, { throwHttpErrors: false })
    .json();
  return I18nOverridesResponseSchema.parse(response);
}
