// SSoT de URLs de assets estáticos de marca (logos, imágenes). El equivalente de
// `lib/routes` para las rutas: NINGÚN `src="/..."` suelto en componentes — se referencia
// `ASSETS.*` / `assetUrl()`. Un asset se declara UNA vez aquí y nunca apunta a un sitio
// equivocado (el bug que originó esto: el logo `src="/logo.svg"` se rompía en el back-office
// porque ese subdominio no servía el asset).
//
// Regla operativa: cada app DEBE servir estos assets en su propio `public/` (el back-office
// tiene su copia de trainingview-logo.svg). Así `ASSETS.logo` (ruta relativa) funciona en
// ambas con mismo-origen, sin acoplar dominios. `NEXT_PUBLIC_ASSET_BASE_URL` queda como
// override opcional para un CDN futuro (solo se inyecta en ficheros dentro del dir de la app,
// no en este shared — por eso el default es relativo).

const ASSET_BASE = (process.env.NEXT_PUBLIC_ASSET_BASE_URL ?? "").replace(
	/\/+$/,
	"",
);

/** URL completa de un asset del directorio public (mismo origen o, con override, un CDN). */
export function assetUrl(path: string): string {
	const clean = path.startsWith("/") ? path : `/${path}`;
	return `${ASSET_BASE}${clean}`;
}

/** SSoT de assets de marca. Añadir aquí cualquier asset nuevo (no hardcodear src). */
export const ASSETS = {
	/** Isotipo oficial multicolor de TrainingView. Lo usan BrandLogo/BrandLockup. */
	logo: assetUrl("/trainingview-logo.svg"),
} as const;
