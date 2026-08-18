# Changelog · Frontend TrainingView

Bitácora cronológica de cambios en el frontend. Cada entrada incluye:

- **Fecha** (ISO).
- **Autor** (humano que aprobó / dirigió).
- **Ticket(s) Jira** o marca `· sin ticket` si no hubo (lo que **no** debería pasar — todo cambio debería tener ticket).
- **Resumen** corto de qué cambió.
- **Por qué** (1 línea con la motivación o decisión que lo origina).

> Formato: ver [Keep a Changelog 1.1](https://keepachangelog.com/en/1.1.0/). Versionado SemVer cuando aplique (todavía pre-1.0).

> **Norma:** todo PR debe añadir su entrada aquí antes del merge a `staging`. Si un cambio se mete sin ticket, registrarlo igualmente y abrir el ticket retroactivamente.

---

## [Unreleased]

### 2026-06-07 · Carles Siles

- **· sin ticket** — feat(seo+layout): header/footer **persistentes en el layout** de la landing (`app/(landing)/layout.tsx` renderiza TopBar + `<main>` + Footer + CookieBanner); eliminados de las 17 páginas del grupo (devuelven solo su contenido). No se re-renderizan al navegar (Next App Router layout persistente) → menos trabajo + landmarks semánticos (header/main/footer) para SEO/GEO. El área app ya lo tenía (AppShell en (app)/layout). (1 agente.)
- **· sin ticket** — feat(i18n+brand): arregladas las pantallas de auth que salían en español en `/en` y/o sin logo. **i18n** (dict es+en + fallback en para ca/fr/de/it/pt, vía `useDict`): `recovery-request`, `recovery-confirm`, `two-fa`, `two-fa-recovery`, `magic-link` (nuevos dicts `recovery.ts`/`two-fa.ts`/`magic-link.ts`). **Logo** `BrandLockup` enlazado a inicio añadido a las 6 que faltaban (recovery×2, two-fa×2, register-sso, sso-callback). El render helper de tests ahora envuelve con `LocaleProvider` (initial es) + fix del mock de next/navigation en logout-toast. (3 agentes.) Verificado: audit:all EXIT 0 + build OK + 611 tests. Pendiente: traducción real ca/fr/de/it/pt (hoy fallback en, marcado // TODO i18n).
- **· sin ticket** — perf+fix(landing): (1) **responsive** — convertidos los anchos fijos (w-[1280px]/880/410…) de TODOS los componentes de landing a `w-full max-w-[N]` + grids responsive + padding `px-6 md:px-12 lg:px-20`; cero overflow horizontal 320→1920px, desktop intacto (4 agentes). (2) Guard `overflow-x: clip` en html,body. (3) **Router Cache** — `experimental.staleTimes` (dynamic 180s / static 300s): revisitar una ruta ya vista NO re-pide al servidor ni re-muestra skeleton (arregla el gasto de servidor + parpadeo). Verificado: build prod OK.
- **· sin ticket** — feat(landing): alinear la landing al diseño Figma **"Landing (Moderna)"** (node `11117:311`). Añadidas 4 secciones que faltaban + reordenadas según el diseño: **Stats** (banda 4 KPIs), **HowItWorks** (Cómo funciona, 3 pasos Conecta/Planifica/Mejora), **Challenges** (Retos & Comunidad), **PricingSection** (planes Free/Pro/Elite inline). Nuevo orden: Hero · Stats · Deportes · Cómo funciona · Integraciones · Features · Retos · Pricing · Roles · Testimonios · CTA. Cada sección nueva = componente propio en `components/landing/`, tokenizada (cero hex), mismo lenguaje visual que `features.tsx`, CTAs a `/auth/sign-up`. Construidas con 4 agentes en paralelo + verificación. La landing ya estaba tokenizada (no se re-tokenizó nada); esto es maquetar las secciones nuevas del diseño Moderna. Verificado: `audit:all` EXIT 0 + build de producción OK + 611 tests.
- **· sin ticket** — refactor(brand): **logo único canónico `BrandLockup`** (isotipo real `BrandLogo` + wordmark "TRAININGVIEW" tokenizado, tomado de `/login`). Reemplaza 8 implementaciones divergentes: 3 lockups inline copy-pasteados (login/magic-link/register), el `Logo` legacy SVG dibujado a mano (auth-split-shell ×2, onboarding, landing top-bar/footer) y el badge "TV" del sidebar app. Borrado `components/ui/logo.tsx`. **Todos enlazan a inicio** (`<Link href="/">`) — antes varios no navegaban. `tone="inverse"` para fondos oscuros. Un solo componente shared: cambias el logo en un sitio, cambia en toda la app. Verificado: `audit:all` EXIT 0 + 611 tests.
- **· sin ticket** — refactor(tokens): fusionar el branding en un **set único** de tokens canónicos y eliminar el namespace `--brand-v2-*`. `themes.ts` (tema por defecto) + `globals.css @theme` toman los valores v2; `branding-v2-tokens.css` → `brand-tokens.css` (solo rol/medida). Codemods `merge-brandv2` (1612 refs) + `strip-v2-names` (141) + `on-primary-text` (token `--color-on-primary` para texto sobre lima). Cero rastro "v2". Por qué: dos sets de tokens = duplicidad; la marca nueva pasa a ser la única.
- **· sin ticket** — fix(nav): "Producto"/"Funcionalidades" → `ROUTES.landing.features()` (ruta inglesa) en vez de la ancla española `/#producto`.
- **· sin ticket** — docs: `DESIGN_IMPORT_GUIDE.md` §12 reescrita (sistema de tokens único + codemods + Figma→canónico = mecánica); doctrina movida al handbook. Borrados `BRANDING_V2_GUIDE.md` + `V2_DESIGN_IMPORT_RUNBOOK.md` (obsoletos). README actualizado a puntero.
- **· sin ticket** — style(lint): biome a 0 errores / 0 warnings (Fase 1 plan SDD, pre-push sin `--no-verify`). Orden de imports + formato en 3 scripts codemod; suppression muerta eliminada en `public-profile-view`; `biome-ignore` con razón en `otp-input` (array index key + ARIA group) y `card.test` (role="button" intencional). Verificado: `audit:all` verde + tests verdes.
- **· sin ticket** — chore(security): cierre y archivado del `SECURITY_AUDIT_2026-05-21` (Fase 0). 12/12 findings ✅ (cerrados 2026-06-04 vía TV-541…TV-678); verificado en código 2026-06-07 (C1 gate `NODE_ENV`, C2 token solo en memoria, C3/H1 cookies `httpOnly`, H2 CSP Report-Only + `productionBrowserSourceMaps:false`, H4 SSO sin token en URL). Tabla Summary corregida (0/3→3/3), doc movido a `docs/audits/archive/`, status board actualizado. `npm audit` = 0 vulns. Follow-up abierto = backend TV-679 (`challenge_token` SSO real). `security-reports/` añadido a `.gitignore`.
- **· sin ticket** — refactor(account): migrar **profile** + **security** al patrón view/container (Fase 2 plan SDD, vía agentes). `profile-{view-props,view,container}` + `security-{view-props,view,container}` + `avatar-upload` movido a `features/account/components/`. Nuevas mutations `useUpdateProfileMutation` + `useChangePasswordMutation`. Pages settings/profile y settings/security apuntan al barrel del feature. Borrados los 3 forms legacy de `components/settings/` (conservado `settings-shell`). 7 eventIds nuevos. Nota: birthdate/phone no se persisten vía el PATCH propio de account (gap §8 PATCH vs PUT — documentado).
- **· sin ticket** — refactor(onboarding): migrar los 6 steps del wizard atleta al patrón view/container (Fase 2, vía agentes). `step-{bienvenida,deportes,nivel,objetivos,perfil,preferencias}-{view-props,view,container}` + sub-componentes presentacionales (wizard-shell, sport-chip, skip-modal, value-prop, avatar-upload) movidos a `features/onboarding/components/`. Los containers consumen los hooks de `api/queries`. 7 pages apuntan al barrel. Borrados los 12 ficheros legacy de `components/onboarding/`. **B1 resuelto sin debilitar gobernanza**: el sync de perfil pasa de importar `user-profile` (cross-feature) a un contrato propio `sync-profile.contract.ts` (mismo endpoint PUT, patrón vertical-slice). Revertidas las exenciones B1/B4/B5 que un agente había metido en `audit-boundaries.mjs` (innecesarias). Verificado: `audit:all` EXIT 0 + 611 tests verdes.
- **· TV-705** — feat(account): cerrar el gap §8 del lado FE (mecánica frontend-first). El contrato de actualización de perfil de account ahora **incluye `birthdate` + `phone`** (antes editables pero descartados al guardar): añadidos a `UserProfileUpdateSchema`, enviados desde `profile-container` (birthdate solo si formato `YYYY-MM-DD`, phone vacío→null) y aceptados por el mock MSW (`birthdate`→`birthDate`, `phone`). El backend ya los soporta en `PUT /users/me/profile`; el alineamiento de verbo (PATCH↔PUT) + los extras FE-first siguen bajo TV-705 para Pedro. Verificado: `audit:all` EXIT 0 + 78 tests account verdes.
- **· sin ticket** — chore(auth): limpieza de legacy auth (los forms ya estaban migrados a `features/auth/`). Borrados 4 ficheros muertos sin importadores: `login-form`, `login-split`, `register-form`, `role-select` (verificado 0 refs reales). Limpiado comentario stale "branding v2" + ref a `login-split` en `login/page.tsx`. Eliminado el set muerto `LEGACY_FORM_FILES` de `audit-boundaries.mjs` (todos sus ficheros ya no existen → B6 sin exenciones). Queda `components/auth/locale-switcher.tsx` (usado por auth + onboarding); pendiente moverlo a `shared/i18n` cuando se decida el patrón Radix-trigger/Button (hoy audit-clean donde está). Verificado: `audit:all` EXIT 0 + 611 tests verdes.
- **· sin ticket** — chore(cleanup): barrido de código muerto legacy (Fase 5). Borrados 2 ficheros sin importadores reales: `components/dashboard/stub-page.tsx` (ya no hay StubPages; solo quedaba una ref en comentario, limpiada en `lib/routes/config.ts`) y `components/marketing/addon-modal.tsx` (`AddonModal`/`AddonData`/`COACH_PACK_ADDON` con 0 refs). Verificado: `audit:all` EXIT 0 + 611 tests verdes.
- **· sin ticket** — chore(cleanup): borrados 5 primitivas legacy muertas de `components/ui/` (0 importadores, sin barrel, verificado por path alias+relativo): `checkbox`, `divider`, `form-field`, `password-field`, `social-button` (las vivas están en `shared/ui`). `components/ui/` baja de 16 a 11 (el resto sigue en uso: icon, sport-icon, button, popover, select, logo, alert, badge, input, calendar, card). Verificado: `audit:all` EXIT 0.
- **· sin ticket** — perf(nav): añadidos `loading.tsx` a los 4 grupos de ruta (`(app)`, `(auth)`, `(landing)`, `(onboarding)`). Antes había **0 loading boundaries** → al navegar (rutas dynamic, sin CDN en deployed) la pantalla quedaba en blanco hasta que llegaba el RSC del origen Railway = el "~1s hasta que carga el contenido" reportado. Ahora Next muestra un spinner al instante (parte del shell prefetcheado por `<Link>`). Diagnóstico medido: render de servidor ~20ms en prod local (no es el cuello); el 1s del deployed es red al origen sin CDN + ausencia de feedback. Pendiente mayor (plan): hacer estáticas las páginas de contenido (hoy todo es `ƒ` dynamic por el `headers()` del root layout) para prefetch completo + cacheo CDN. Verificado: `typecheck` EXIT 0.
- **· sin ticket** — refactor(i18n): mover `LocaleSwitcher` de `components/auth/` (legacy) a `shared/i18n/` (capa canónica). Lo usan auth + onboarding (cross-feature) → su sitio es shared, no la carpeta de un feature. Exportado desde el barrel `@/shared/i18n`; los 2 importadores (auth-split-shell, wizard-shell) apuntan ahí. Con esto **`components/auth/` queda vacío**. El `<button>` del trigger Radix (DropdownMenu.Trigger asChild) mantiene su estilo propio (radius-md, sin pill ni eventId de Button) → exención B4 documentada en `audit-boundaries.mjs`, mismo criterio que promo-toggle/register-view. Sin cambio visual. Verificado: `audit:all` EXIT 0 + 611 tests.

### 2026-05-31 · Carles Siles

- **· sin ticket** — feat(branding-v2): 5 primitivas nuevas + migrar /login a v2 (piloto). Primer login con lima neón + Montserrat/Hanken + pill radius. Tokens viejos intactos en otras paginas. workflow branding-v2-primitives-and-login-migration.

- **· sin ticket** — docs: añadir nuevo branding v2 extraído de 32 nodos Figma. `app/branding-v2-tokens.css` + `docs/BRANDING_V2_GUIDE.md` + update `docs/DESIGN_IMPORT_GUIDE.md`. Tokens coexisten con los viejos. Migración página-a-página. Workflow `figma-new-branding-extract`. Por qué: nueva paleta de marca lista para adoptarse incrementalmente sin romper pantallas existentes.

### 2026-05-30 · Carles Siles

- **· sin ticket** — update: `CLAUDE.md` añade index a docs SDD del producto en `handbook/` (Charter, Constitution, Spec, Roadmap, doctrina Jira/branches/commits, vision, capabilities AI, constraints) + tabla de docs locales del repo + tabla de repos hermanos. Por qué: single source of truth en `handbook` (no duplicación entre repos), workflow SDD-docs-handbook-centric. Cambio meta-doctrinal iniciado por Carles, sin ticket Jira por convención (ver memoria `feedback_no_tickets_meta_doctrine`).

### 2026-05-24 · Carles Siles

- **TV-535** — Limpieza de 39 errores TypeScript legacy que bloqueaban pre-push. typecheck devuelve 0 errores; próximo push del frontend ya no necesita `--no-verify`.
  - **TV-539** (4 errores · deps + typos + React 19): eliminado `shared/analytics/adapters/posthog.ts` (dep `posthog-js` no instalada); typo `Macrocycle` añadido al import desde `@/features/r013/api/contracts` en season-roadmap; `JSX.Element` → `React.JSX.Element` en social-button; reparación cabecera de import rota por biome auto-fix en `flags-dicts-fixtures.ts`.
  - **TV-538** (2 errores · SSO callback drift): añadido `intent: 'register'` al payload `ssoCallbackRequest` + branch para todos los casos de la discriminated union de respuesta en `register-sso.tsx`.
  - **TV-537** (4 errores · SportType enum drift): purgados `yoga` y `climbing` de `performance-page.tsx` (SPORTS_WITH_DATA + SPORT_LABELS) y `performance-mocks.ts` (Partial<Record>). Decisión: no están en catálogo MVP; si vuelven se reintroducen con ticket dedicado coordinando enum DB con backend.
  - **TV-536** (30 errores · array nullsafety): guards + null coalescing en 8 archivos (`session.ts`, `cookie-banner`, `profile-form`, `session-card`, `planning-editor`, `calendar-header`, `performance-page`, `calendar-mocks`, `calendar-utils`). Cero cambios de comportamiento runtime — solo tipado.

### 2026-05-24 · Carles Siles

- **TV-533** — Eliminados los re-exports legacy de `lib/api/`.
  - Borrados 21 archivos `lib/api/contracts/*.contract.ts` + 2 `lib/api/queries/*.query.ts` + `lib/api/mocks/handlers.ts`.
  - 92 importadores reescritos vía sed regex masivo a `@/features/<x>/api/...`.
  - `lib/api/contracts/auth-admin.contract.ts` (que era un contract real, no shim) movido a `features/admin/api/contracts/` + añadido al barrel.
  - `lib/api/mocks/browser.ts` ahora combina handlers directo de cada feature (sin barrel intermedio).
  - Eliminado re-export muerto `AuthCurrentUser` en `features/account/api/contracts/index.ts` (rompía cross-feature import).
  - Por qué: cierre del refactor TV-526. Cero indirección legacy, cada feature autocontenida.

- **TV-534** — Documentación: añadida sección "Crear un feature nuevo (vertical slice completo)" en `CONTRIBUTING.md` con esqueleto + pasos + reglas + checklist PR. Actualizada tabla "Where things go" con paths canónicos (sin legacy).

- **TV-529** — Migración de mocks MSW al patrón vertical slicing.
  - Movidos `lib/api/mocks/account-handlers.ts` → `features/account/api/mocks/handlers.ts`.
  - Movidos `lib/api/mocks/admin-handlers.ts` + 10 fixtures admin → `features/admin/api/mocks/`.
  - Split de `lib/api/mocks/handlers.ts` → `features/auth/api/mocks/handlers.ts` + `features/onboarding/api/mocks/handlers.ts`.
  - JSON fixtures relocados a `features/<x>/api/mocks/fixtures/` (auth: 15, account: 9, onboarding: 6).
  - `lib/api/mocks/handlers.ts` reducido a barrel combinador (a borrar en TV-533).
  - `scripts/audit-boundaries.mjs`: actualizada whitelist de `product-config-fixtures.ts` con nueva ruta.
  - Por qué: cada feature gestiona su contrato + sus mocks juntos; refactor TV-526 vertical slicing.

### 2026-05-24 · Carles Siles

- **TV-528** — Migración de queries TanStack al patrón vertical slicing.
  - `lib/api/queries/auth-me.query.ts` → `features/auth/api/queries/use-current-user-query.ts`.
  - `lib/api/queries/me-profile.query.ts` → `features/account/api/queries/use-me-profile-query.ts`.
  - Legacy queda como re-export transparente (a borrar en TV-533).
  - Por qué: hooks de datos cohabitan con el contrato que consumen.

### 2026-05-24 · Carles Siles

- **TV-527** — Migración masiva de contratos Zod al patrón vertical slicing.
  - 57 archivos `*.contract.ts` movidos desde `lib/api/contracts/` a `features/<x>/api/contracts/`.
  - Features afectadas: `auth` (12 contratos), `account` (10), `onboarding` (8), `admin` (16), `r012-siku` (5), `r013` (4), `user-profile` (2).
  - Legacy queda como re-export transparente (a borrar en TV-533).
  - Por qué: ~4073 LOC reorganizadas para que cada feature sea autocontenida.

### 2026-05-24 · Carles Siles

- **TV-532** — Documentación del patrón view/container + vertical slicing `api/` en `frontend/CLAUDE.md` §10.
- **TV-531** — Migración de pantallas auth (login/register) al patrón view + container.
- **TV-530** — Regla B8 del audit de boundaries: `*-view.tsx` no puede importar desde `api/`.
- **TV-504** — Checkbox "Recordarme" en el formulario de login (primitiva `<Checkbox>` añadida a `@/shared/ui`).

---

## Convenciones

- **Una entrada por ticket** (no por commit). Si un ticket genera varios PRs, agrupar bajo la misma entrada.
- **Squash a `staging` cuenta como un cambio**, aunque haya N commits intermedios.
- **Backend (`backend/`) tiene su propio CHANGELOG**; este archivo solo registra cambios en `frontend/`.
- **Cambios sin ticket** se etiquetan con `· sin ticket` y deben justificarse (idealmente abrir ticket retro). Ejemplos válidos limitados: hotfix de seguridad fuera de horas, ajuste tipográfico trivial. Si dudas, abre ticket.
