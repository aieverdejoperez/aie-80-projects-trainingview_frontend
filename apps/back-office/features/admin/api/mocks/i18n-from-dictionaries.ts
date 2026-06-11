// Aplanador de los diccionarios i18n REALES del producto → entries del editor admin.
//
// Fuente de verdad (solo lectura, NUNCA se mutan):
//   - Locales: apps/app/lib/i18n/locales.ts (`SUPPORTED_LOCALES`, 7 idiomas con `ca`).
//   - Módulos: apps/app/lib/i18n/dictionaries/{auth,register,recovery,magic-link,two-fa,onboarding}.ts
//     Cada módulo exporta `<MODULO>_DICTIONARIES: Record<Locale, NestedDict>`.
//
// Se importan vía el alias `@/lib/*` (tsconfig back-office mapea `@/*` → `./*` + `../app/*`).
//
// Cada módulo se aplana a keys con puntos y se prefija con el nombre del módulo
// (`auth.topbar.no_account`, …) para que el workbench las agrupe por módulo.
// El valor por locale se toma del dict real; si un locale no tiene esa key → null.
//
// El resultado conserva el shape EXACTO de I18nResponse / I18nEntry del contrato.

import type {
  I18nEntry,
  I18nResponse,
} from '@/features/admin/api/contracts/product-config.contract';
import { AUTH_DICTIONARIES } from '@/lib/i18n/dictionaries/auth';
import { MAGIC_LINK_DICTIONARIES } from '@/lib/i18n/dictionaries/magic-link';
import { ONBOARDING_DICTIONARIES } from '@/lib/i18n/dictionaries/onboarding';
import { RECOVERY_DICTIONARIES } from '@/lib/i18n/dictionaries/recovery';
import { REGISTER_DICTIONARIES } from '@/lib/i18n/dictionaries/register';
import { TWO_FA_DICTIONARIES } from '@/lib/i18n/dictionaries/two-fa';
import { DEFAULT_LOCALE, type Locale, SUPPORTED_LOCALES } from '@/lib/i18n/locales';

type NestedDict = { [key: string]: string | NestedDict };

/** Registro de módulos: prefijo de key (= nombre de módulo) → dict real por locale. */
const MODULES: ReadonlyArray<readonly [prefix: string, dict: Record<Locale, NestedDict>]> = [
  ['auth', AUTH_DICTIONARIES as unknown as Record<Locale, NestedDict>],
  ['register', REGISTER_DICTIONARIES as unknown as Record<Locale, NestedDict>],
  ['recovery', RECOVERY_DICTIONARIES as unknown as Record<Locale, NestedDict>],
  ['magic-link', MAGIC_LINK_DICTIONARIES as unknown as Record<Locale, NestedDict>],
  ['two-fa', TWO_FA_DICTIONARIES as unknown as Record<Locale, NestedDict>],
  ['onboarding', ONBOARDING_DICTIONARIES as unknown as Record<Locale, NestedDict>],
];

/** Timestamp estable por build — los diccionarios son la fuente, no llevan fecha propia. */
const FLATTENED_AT = '2026-06-08T00:00:00.000Z';

function isNested(value: string | NestedDict): value is NestedDict {
  return typeof value === 'object' && value !== null;
}

/** Aplana un objeto anidado a un mapa key-con-puntos → string. */
function flatten(node: NestedDict, prefix: string, out: Map<string, string>): void {
  for (const [segment, value] of Object.entries(node)) {
    const path = prefix ? `${prefix}.${segment}` : segment;
    if (isNested(value)) {
      flatten(value, path, out);
    } else {
      out.set(path, value);
    }
  }
}

/**
 * Construye las entries del editor a partir de los diccionarios reales.
 * Recorre la UNIÓN de todas las keys de todos los locales (el locale base
 * `es` suele tener todas; otros pueden faltar → null).
 */
export function buildI18nEntriesFromDictionaries(): I18nEntry[] {
  const entries: I18nEntry[] = [];

  for (const [moduleName, dict] of MODULES) {
    // Aplanar cada locale presente.
    const perLocale = new Map<Locale, Map<string, string>>();
    const allKeys = new Set<string>();

    for (const locale of SUPPORTED_LOCALES) {
      const localeDict = dict[locale];
      const flat = new Map<string, string>();
      if (localeDict) {
        flatten(localeDict, '', flat);
        for (const key of flat.keys()) allKeys.add(key);
      }
      perLocale.set(locale, flat);
    }

    // Orden estable: keys del locale base primero (orden de inserción), luego el resto.
    const baseFlat = perLocale.get(DEFAULT_LOCALE) ?? new Map<string, string>();
    const orderedKeys = [...baseFlat.keys(), ...[...allKeys].filter((k) => !baseFlat.has(k))];

    for (const innerKey of orderedKeys) {
      const values: Record<string, string | null> = {};
      for (const locale of SUPPORTED_LOCALES) {
        values[locale] = perLocale.get(locale)?.get(innerKey) ?? null;
      }
      entries.push({
        key: `${moduleName}.${innerKey}`,
        values,
        updatedAt: FLATTENED_AT,
      });
    }
  }

  return entries;
}

/** Respuesta i18n completa (7 locales reales + entries de los 6 módulos). */
export function buildI18nResponseFromDictionaries(): I18nResponse {
  return {
    supportedLocales: [...SUPPORTED_LOCALES],
    defaultLocale: DEFAULT_LOCALE,
    entries: buildI18nEntriesFromDictionaries(),
  };
}
