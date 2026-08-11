// i18n (back-office) — registro de locales. SSoT de idiomas soportados por el
// BACK-OFFICE de TrainingView. Sistema PROPIO, independiente del de la app
// principal (apps/web/lib/i18n): cookie distinta (`tv_admin_locale`) y, por
// ahora, solo español. La estructura espeja la del app para que añadir idiomas
// sea trivial (basta con extender `SUPPORTED_LOCALES` + rellenar `LOCALE_LABELS`
// y la clave nueva en cada diccionario).

export const SUPPORTED_LOCALES = ["es"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "es";

// Cookie PROPIA del back-office — distinta de la del app (`tv_locale`) para que
// el idioma del panel admin no se mezcle con el del producto.
export const LOCALE_COOKIE = "tv_admin_locale";

export const LOCALE_LABELS: Record<
	Locale,
	{ code: string; native: string; flag: string }
> = {
	es: { code: "ES", native: "Español", flag: "🇪🇸" },
};

export function isLocale(value: string | undefined | null): value is Locale {
	return !!value && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}
