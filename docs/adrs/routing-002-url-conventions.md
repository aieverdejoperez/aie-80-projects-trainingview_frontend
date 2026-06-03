# ADR routing-002 · Convención de URLs: slugs en inglés + namespace `/auth/` + locale prefix

**Status:** Accepted · 2026-06-03
**Deciders:** Carles Siles (CTO)
**Relacionado:** `lib/routes/config.ts` (SSoT) · TV-468 (i18n prefijo locale) · TV-472 (slugs estables en inglés) · TV-646 (módulo /auth)

## Contexto

El registro canónico de URLs (`lib/routes/config.ts`, "SOLE SOURCE OF TRUTH") tenía dos incoherencias y un drift con la implementación física:

1. **Idioma de los slugs mezclado**: auth y onboarding en inglés (`/auth/sign-up`, `/onboarding/intro`), pero app y landing en español (`/inicio`, `/mensajes`, `/empresa`, `/soporte`).
2. **Namespace de auth**: el registro define `/auth/login`, pero la implementación física servía `/login` plano.
3. **Locale**: el registro declara `localePrefix: 'always'`, pero hasta TV-468 las rutas no llevaban prefijo.

## Decisión

### 1. Slugs en **inglés**, en TODAS las áreas (sin español)

- `/auth/login`, `/auth/sign-up`, `/auth/recovery`, `/auth/logout`
- `/home`, `/messages`, `/planning/calendar`, `/planning/activities`, `/planning/sessions`, `/planning/seasons`, `/planning/library`, `/planning/my-team`, `/planning/my-coaches`
- `/settings/profile`, `/settings/security`, `/settings/notifications`, `/settings/integrations`, `/settings/preferences`, `/settings/privacy`, `/settings/subscription`
- `/company`, `/support`, `/cases`, `/careers` (landing)
- `/onboarding/intro`, `/profile`, `/sport`, `/goals`, `/zones`, `/integrations`, `/finish`

**Razón:** los slugs son **identificadores estables, no contenido** (TV-472). No se traducen — el contenido se localiza vía diccionarios (`useDict`), las URLs no. Slugs en un único idioma neutro (inglés):
- evitan tener una URL distinta por idioma (mantenimiento × N locales),
- son SEO-estables (no rompen enlaces al cambiar idioma de la UI),
- espejan la convención del backend (`/api/v1/...` en inglés),
- eliminan la mezcla español/inglés que tenía el registro.

### 2. Namespace `/auth/` para el cluster de autenticación

`/{locale}/auth/login`, no `/{locale}/login`.

**Razón:** TrainingView no usa subdominio de auth (todo bajo `trainingview.es`), así que el namespacing vive en el path. `/auth/` agrupa el bounded context (login, sign-up, recovery, logout, sso, 2fa, magic-link, verify), hace el middleware uniforme (`pathname.includes('/auth/')`), espeja el backend (`/api/v1/auth/`), y separa del auth de admin (`/admin/auth/`). Es lo que el registro ya definía.

### 3. Locale prefix `always`

Toda URL pública lleva `/{locale}/` delante (TV-468). Entrada sin prefijo → negociación por `Accept-Language` (es/ca → es, otro → en).

### 4. Método: **middleware rewrite**, no `app/[locale]/`

El locale se resuelve en el middleware (rewrite + header `x-tv-locale`), sin mover las ~90 rutas físicas a `app/[locale]/`.

**Razón:** el rewrite logra las mismas URLs (`/es/auth/login`) sin duplicar estructura ni reescribir 90 rutas; el locale en SSR se propaga por header al layout (`<html lang>` correcto, sin hydration mismatch). Supera la nota original del registro que preveía `app/[locale]/` para Stage 2.

## Consecuencias

- **`config.ts` es la única fuente**: ningún slug se escribe suelto en el código. Cambiar una URL = cambiar el registro + `npm run routes:gen`.
- **Backend (Pedro)**: `routes.json` cambió (slugs en inglés). Los templates de email/SMS que referencian URLs deben regenerarse desde el `routes.json` nuevo.
- **Stage 2 pendiente**: migrar las rutas FÍSICAS (`app/(app)/inicio` → servir `/home`, etc.) y los slugs español → inglés en el sistema de archivos. Es un refactor grande (mover rutas + links + tests), planificado como tarea dedicada. El registro ya es el target; la implementación física converge en Stage 2.
- **Restricción permanente**: la regla "slugs en inglés, sin español" queda en `CLAUDE.md §6` (engineering rules) para que no se reintroduzcan slugs en español.

## Alternativas descartadas

- **Español-first**: coherente con el producto español, pero rompe la estabilidad SEO de los slugs y obliga a una URL por idioma. Descartado por TV-472.
- **Plano sin `/auth/`**: más corto, pero pierde el namespacing y la coherencia con backend/registro. Solo válido con subdominio de auth, que no usamos.
- **`app/[locale]/`**: canónico de Next.js, pero duplica/mueve 90 rutas sin beneficio sobre el rewrite ya validado.
