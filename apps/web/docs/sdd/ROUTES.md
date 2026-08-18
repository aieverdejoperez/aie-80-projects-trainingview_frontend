# Routes — TrainingView Frontend

Resumen legible de la matriz de rutas + reglas de auth + convenciones mock.

> **SSoT = `lib/routes/config.ts`.** Esta tabla es un resumen humano; la fuente de
> verdad es el registro declarativo (`config.ts` → `lib/routes/gen.ts` vía
> `npm run routes:gen`). Si esta doc y el registro discrepan, **gana el registro**.
> Convención de slugs (inglés, `/auth/`, locale prefix): [`adrs/routing-002-url-conventions.md`](./adrs/routing-002-url-conventions.md).

## Convenciones globales (routing-002)

- **Slugs en INGLÉS.** Prohibido español (`/inicio`, `/mensajes`, `/empresa`…).
- **Prefijo de locale obligatorio.** Toda URL lleva `/{locale}/` delante en runtime
  (`/es/home`, `/en/auth/login`). El middleware redirige cualquier URL sin prefijo
  al locale negociado. Las rutas de abajo se listan **sin** el prefijo (forma canónica
  del registro); el builder `ROUTES.*()` o el `<Link>`/`useLocalizedRouter` localizado lo añaden.
- **Cero strings de URL en código.** Se usan builders `ROUTES.*` (enforce: `boundaries:audit` regla B9).

---

## 1. Rutas públicas (sin auth)

| Ruta | Frame Figma | Notas |
|---|---|---|
| `/` | `R001.C001` | Landing pública. `?logout=1` fuerza esta ruta aunque cookie default=true |
| `/auth/login` | `R002.C001` | Login email+password + OAuth Google/Apple/Microsoft. Split-screen, i18n 7 locales. Intent tabs persisten `users.initial_intent` |
| `/auth/login/2fa` | `R002.C002` | Reto 2FA tras login |
| `/auth/login/2fa/recovery` | `R002.C003` | Recuperación de 2FA |
| `/auth/login/sso` | `R002.C010` | SSO login callback — 4 paths: `logged_in` (→ `/home`) · `requires_2fa` (→ `/auth/login/2fa`) · `no_account` (→ `/auth/sign-up/sso`) · `error` |
| `/auth/login/magic-link` | `R002.C004` | Magic link login |
| `/auth/sign-up` | `R002.C006` | Registro Step 1 — account creation (intent + SSO + email + password + cupón + T&C) |
| `/auth/sign-up/verify` | `R002.C007` | Registro Step 2 — verificación email (OTP 6 dígitos + resend cooldown) |
| `/auth/sign-up/welcome` | `R002.C008` | Registro Step 3 — personalización (3 perfiles + skip → `/home`) |
| `/auth/sign-up/sso` | `R002.C009` | Flow SSO sign-up: callback exchange + completion form |
| `/auth/recovery` | `R002.C020` | Recuperación contraseña (solicitud) |
| `/auth/recovery/confirm` | `R01.C17` | Recuperación contraseña (confirmar con token) |
| `/legal/{terms,privacy,cookies,notice}` | R001.C040+ | Términos, privacidad, cookies, aviso legal |
| `/pricing` | `R001.C002` | 4 tabs (Deportistas/Entrenadores/Salud/Clubs-Centros) |
| `/features` | `R001.C003` | Funcionalidades |
| `/faq` | `R001.C004` | Preguntas frecuentes |
| `/company` | `R001.C015` | About / company |
| `/contact` | `R001.C004` | Formulario contacto |
| `/support` | `R001.C018` | **Canónica.** Middleware redirect 301 `/help` → `/support` (SEO PRD) |
| `/blog` | R001.C019 | Blog público |
| `/cases` | R001.C031 | Casos de éxito |
| `/press` | R001.C032 | Prensa |
| `/careers` | `R001.C016` | Careers (+ `/careers/[slug]` detalle de vacante) |
| `/siku` | R001.C034 | Landing SIKU AI |

> **Eliminado:** `/register/form` (redirect legacy R01.C07). El flujo unificado es
> `/auth/sign-up`. Las URLs en español nunca fueron públicas (app pre-launch), así que
> no se mantiene mapa de aliases ES→EN.

---

## 2. Rutas protegidas (requieren auth cookie)

| Ruta | Frame Figma | Notas |
|---|---|---|
| `/home` | `R007` | Dashboard. Default entry post-login y default-dev (cookie undefined + `NEXT_PUBLIC_MOCK_AUTH_DEFAULT=true` → seed cookie + redirect aquí) |
| `/feed` | `R009` | Social feed |
| `/messages` | `R010` | Chat / mensajería |
| `/season/[seasonSlug]` | `R011` | Raíz del segmento de TEMPORADA · redirect a `…/calendar`. El slug es híbrido `slugify(nombre)-<sufijo de id>` y se resuelve SOLO por el sufijo (renombrar no rompe URLs; el layout del segmento canonicaliza slugs stale). Helpers en `features/planning/seasons/lib/season-slug.ts`; builders `ROUTES.app.season.bySeason.*()` devuelven el template con el token `[seasonSlug]` y se interpola con `withSeasonSlug()` |
| `/season/[seasonSlug]/calendar` | `R011.C001` | Calendario semanal + drag&drop + new-session-modal + weekly-summary + charts |
| `/season/[seasonSlug]/activities` | `R011.C002` | Catálogo actividades + search + return-to-calendar via `?date=&from=calendar` |
| `/season/[seasonSlug]/sessions` | `R011.C010` | Editor de sesión SIKU (+ `…/sessions/editor`) |
| `/season/[seasonSlug]/library` | `R011.C020` | Biblioteca personal: mis sesiones · favoritas · compartidas coach · plantillas SIKU |
| `/season/[seasonSlug]/plan` | `R013.C001` | PLANIFICACIÓN de la temporada (board macro/meso/micro). Antes `…/seasons` (renombrado 2026-07-09, doctrina Temporada≠Planificación — `SEASON_PLANNING_MODEL.md`); `…/seasons` queda como puente (`SeasonsToPlanRedirect`, preserva slug y query) |
| `/season/[seasonSlug]/performance` | `R012.C001` | Widgets agregados rendimiento |
| `/season/[seasonSlug]/my-team` | `R014.C001` | Gestión equipo atleta-coach |
| `/season/[seasonSlug]/my-coaches` | `R014.C010` | Directorio coaches activos |
| `/season`, `/season/{calendar,activities,sessions,library,plan,seasons,performance,my-team,my-coaches}` | — | Legacy SIN slug: páginas puente client (`SeasonPathRedirect`) que redirigen a la equivalente de la temporada ACTIVA (vive en el store client). Se mantienen por compatibilidad de deep-links (`seasons` redirige a `…/plan`) |
| `/monitoring/{devices,indoor,outdoor,streaming,test}` | R018-R022 | Live monitoring + análisis |
| `/social-training/{events,gamification,groups,challenges,routes}` | R023-R027 | Social training |
| `/business/{dashboard,clients,services,billing,reports,marketing}` | R029-R035 | Backoffice business_owner (PRO) |
| `/train-link/{network,proposals,contracts,payments,reviews,config}` | R036-R041 | Marketplace conexiones |
| `/marketplace` | Hub | Marketplace productos |
| `/settings/{profile,security,notifications,integrations,preferences,privacy,subscription}` | R047-R052 | Configuración cuenta |
| `/onboarding/{welcome,sports,level,goals,profile,preferences}` | R004 | Wizard onboarding atleta (raíz `/onboarding` → redirect a `/onboarding/welcome`) |
| `/u/[handle]` | R021 | Perfil público de usuario (FASE 2G). Namespace reservado + StubPage. Builder `ROUTES.app.publicProfile()` → `/u`; el handle se concatena (`${ROUTES.app.publicProfile()}/${handle}`). UI real **pendiente del mockup de Laurent**. Slug `u` provisional |

> **FASE 2G (perfil público):** la ruta `/u/[handle]` ya está modelada en el registro
> y reservada con un StubPage placeholder. La UI real (bio, deportes, logros, feed)
> está pendiente del mockup de Laurent (regla laurent-first). El slug `u` es provisional
> y reversible (una línea en `lib/routes/config.ts`). Hoy no tiene consumidor: el menú de
> avatar apunta a `/settings/profile` (perfil propio editable), no al público.

---

## 3. Rutas server-side especiales (infra, fuera del registro)

| Ruta | Tipo | Notas |
|---|---|---|
| `/logout` | Route handler | **SIEMPRE** se llega aquí para cerrar sesión. Limpia cookie HttpOnly + redirect a `/?logout=1` → Landing. **NUNCA** redirect directo a `/auth/login`. Vive fuera de `/auth/` y del prefijo de locale a propósito (hermana de `/api`, `/bff`) |
| `/api/*`, `/bff/*` | Route handlers | Infra; el middleware no las toca |

---

## 4. Backoffice separado

- El backoffice vive como app independiente en `apps/backoffice`.
- La app pública no sirve `/admin/*`; el backoffice se abre por su propia URL/subdominio y su propio entorno.
- El entrypoint de desarrollo recomendado es `npm run dev:all` para levantar web + backoffice a la vez.
- `admin.trainingview.dev` y `admin.trainingview.com` apuntan al backoffice, con login estricto y desktop only.
- Login estricto rechaza no-admins con error genérico (anti-enumeración).
- Super-admin único, insertado vía script init DB. Puede crear/eliminar otros admins.
- **Pendiente (FASE 2D):** la migración de slugs a inglés + builders del backoffice se hace en su propia fase; su nav aún no pasa por el guard B9.

---

## 5. Mock auth — convenciones triggers

`NEXT_PUBLIC_MOCK_API=true` activa MSW. Mock auth acepta cualquier email-válido + password-no-vacía. Para forzar respuestas específicas, usar estos patrones:

| Trigger | Endpoint | Respuesta |
|---|---|---|
| `wrong@*` | `POST /auth/login` | 401 Unauthorized |
| `blocked@*` | `POST /auth/login` | 429 Too Many Requests |
| `2fa@*` | `POST /auth/login` | 200 con `requires_2fa: true` |
| `exists@*` | `POST /auth/register` | 409 Conflict (email duplicado) |
| code `000000` | `POST /auth/2fa/verify` | 401 invalid code |
| token `expired*` | `POST /auth/recovery/reset` | 410 Gone (token expirado) |

Cualquier otro email + password no vacío → success.

> Los endpoints de API (arriba) van **sin** prefijo de locale y **sin** slash de página:
> son rutas de transporte (`auth/login`), no navegación.

### Cambio MSW ↔ backend real

```bash
# Modo mock (default dev)
NEXT_PUBLIC_MOCK_API=true

# Modo backend real
NEXT_PUBLIC_MOCK_API=false
```

Nada más cambia — los componentes consumen los contratos Zod con MSW interceptando solo cuando está activo.
