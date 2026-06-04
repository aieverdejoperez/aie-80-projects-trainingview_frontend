# ADR · Separación app / back-office y frontera `shared` explícita

> Estado: **propuesta** (pendiente de aprobación de Carles) · Fecha: 2026-06-04
> Tema: arquitectura de superficies del frontend (app de usuario vs back-office) y la frontera compartida.
> Relacionado: [`routing-002-url-conventions.md`](./routing-002-url-conventions.md) (ADMIN_ROUTES del back-office), `docs/DESIGN_IMPORT_GUIDE.md` (split-on-export).

---

## Contexto

El repo `frontend/` contiene **dos superficies** de producto:

- **app** — la aplicación de usuario (atletas/coaches). Vive en la **raíz** (`app/`, `features/`,
  `shared/`, `components/`, `lib/`). Route groups `(app)`, `(auth)`, `(landing)`, `(onboarding)`.
  **Cero páginas admin.**
- **back-office** — la aplicación de administración interna. Es una **app Next independiente** en
  `apps/backoffice/` (puerto 3200, `package.json`/`build`/`middleware` propios, 89 archivos admin).

Un análisis de la estructura (2026-06-04) confirmó que **las dos apps ya están separadas a nivel de
aplicación** — el back-office no está incrustado en la app. Pero detectó **4 problemas de frontera**:

1. **La frontera `shared` es implícita y porosa.** El back-office reusa infra de la app, pero
   **importando sus internos** vía el alias dual `@/* → ['./*', '../../*']`:
   `@/components/ui/icon` (¡legacy!), `@/lib/api/client`, `@/lib/theme/themes`, `@/lib/auth/session`,
   `@/lib/i18n/provider`. Solo `@/shared/ui` es correcto. **Ningún guard detecta cruces entre apps**,
   así que un refactor de la app rompe el back-office en silencio.
2. **Rutas admin duplicadas.** `lib/routes/config.ts` declara un módulo `admin` (genera `/admin/*` en
   `gen.ts`) cuyas páginas **no existen en la app** — viven en el back-office, que tiene **su propio**
   `ADMIN_ROUTES` (routing-002 / FASE 2D). Dos SSoT → drift.
3. **`components/` y `lib/` raíz son cubos legacy** que mezclan: UI de producto + en-migración +
   shared + infra, sin una capa **infra** explícita.
4. **Huérfano**: `components/admin/translation-workbench.tsx` es el único "admin" en la app
   (test-only) — pertenece al back-office.

---

## Decisión

Adoptar la **Opción B — frontera `shared` explícita, sin mover la app a `apps/`** (terminología
canónica: **app** y **back-office**). No se paga el coste de un monorepo `packages/` completo hasta
que aparezca una 3ª superficie o el equipo lo justifique; eso queda como evolución futura (Opción A).

Reglas de la decisión:

1. **`shared/` es la ÚNICA superficie que el back-office puede importar de la app.** Todo lo que el
   back-office reusa (api client, theme, i18n público, tipos de auth, icon) se cura en `shared/`.
   El back-office importa **solo** desde la superficie compartida; nunca de `lib/`, `components/` o
   `features/` de la app.
2. **Alias desambiguado.** El alias dual `@/*` que resuelve a `./*` **y** `../../*` es la causa raíz
   de la porosidad (un import no dice si es local o cross-app). El back-office usa:
   - `@/*` → **solo** `./*` (sus propios módulos).
   - `@shared/*` → `../../shared/*` (la frontera compartida de la app). *(Nombre `@shared` provisional;
     alternativa `@tv/*`.)*
   Así un import cross-app es **explícito y greppable**, y el guard puede exigir que todo `@shared/...`
   exista realmente en `shared/`.
3. **Guard cross-app (nuevo).** El back-office **no** puede importar internos de la app
   (`../../lib`, `../../components`, `../../features`); solo `../../shared`. La app **nunca** importa de
   `apps/back-office`. Se enforce con un audit propio del back-office (estilo B1-B10).
4. **El back-office es dueño de sus rutas.** Se **elimina** el módulo `admin` de `lib/routes/config.ts`
   de la app (o se reduce a solo lo que backend/emails consumen vía `routes.json`, documentándolo). El
   SSoT de rutas admin es `apps/back-office/lib/admin/routes.ts` (`ADMIN_ROUTES`).
5. **Capa `infra` explícita.** `lib/{routes,i18n,theme,auth,env,nav}` se nombra "infra de plataforma":
   no es UI de feature ni se mezcla con ella. El burndown de `components/`/`lib/` legacy hacia
   `features/` + `shared/` sigue su curso (no es objeto de este ADR, pero lo encuadra).
6. **Naming**: la superficie de usuario se llama **app**; la de administración **back-office** (con
   guion). El directorio `apps/backoffice/` se renombra a `apps/back-office/` para alinear el nombre
   físico con el término (paso discreto, coordinando el deploy de Railway).

---

## Estructura objetivo (Opción B)

```text
frontend/                         ← la "app" (superficie de usuario)
├── app/                          rutas Next (orquestadores delgados)
├── features/<x>/                 bounded contexts de usuario (view/container + api)
├── shared/                       ⭐ FRONTERA COMPARTIDA (única superficie cross-app)
│   ├── ui/                       primitivas + composites (incluye icon)
│   ├── design/                   tokens
│   ├── api/                      client ky + base-url + error        (← desde lib/api)
│   ├── i18n/                     superficie pública i18n             (← desde lib/i18n)
│   ├── theme/                    applyTheme + paletas                (← desde lib/theme)
│   ├── auth/                     tipos de sesión compartidos         (← desde lib/auth)
│   ├── analytics/ · forms/ · utils/
│   └── index.ts                  API pública curada
├── lib/                          infra de plataforma de la app (routes, env, nav, stores…)
├── components/                   ⏳ legacy en migración → features/ + shared/ui
└── apps/
    └── back-office/              ← app admin independiente
        ├── app/admin/*           rutas admin
        ├── features/admin/ · components/admin/ · lib/admin/
        ├── scripts/audit-cross-app.mjs   guard: solo @shared/*
        └── (importa SOLO @shared/* de la app)
```

---

## Alternativas consideradas

- **Opción A — monorepo `packages/` + `apps/{app,back-office}`** (mover la raíz a `apps/app`, extraer
  `@tv/ui`, `@tv/api`, etc.). Es el gold standard de aislamiento, pero **coste alto** (mover miles de
  archivos + reconfigurar build/CI/deploy) para el tamaño actual (2 apps). Se descarta **ahora**;
  queda como evolución cuando haya una 3ª app o el equipo crezca. La Opción B es compatible: `shared/`
  curado se convierte mañana en `packages/ui|api|...` con poco roce.
- **Status quo (no hacer nada).** Rechazado: la porosidad de la frontera rompe el back-office en
  silencio ante cualquier refactor de la app, y las rutas admin driftan entre dos SSoT.
- **Solo un guard, sin curar `shared/` ni desambiguar el alias.** Insuficiente: sin una superficie
  compartida real ni alias explícito, el guard no tiene contra qué validar de forma estable.

---

## Consecuencias

**Positivas**
- El back-office solo depende de una **API pública** (`shared/`); refactorizar internos de la app deja
  de romperlo en silencio. El acoplamiento cross-app es **explícito, greppable y enforced**.
- Una sola fuente de rutas admin (sin drift).
- Camino directo a la Opción A (packages/) el día que se justifique.

**Costes / riesgos**
- Mover/re-exportar api-client, theme, i18n, auth-types, icon a `shared/` toca imports en ambas apps
  (mecánico, verificable por typecheck/build).
- Desambiguar el alias del back-office + migrar sus imports a `@shared/*` (mecánico).
- Renombrar `apps/backoffice` → `apps/back-office` requiere **coordinar el deploy de Railway** (path
  del servicio) — paso discreto y reversible.
- El burndown legacy de `components/`/`lib/` es trabajo continuo aparte (no bloquea este ADR).

**Enforcement**
- Guard cross-app en el back-office (solo `@shared/*` de la app).
- `boundaries:audit` de la app gana, opcionalmente, una regla que prohíba a la app importar de
  `apps/**`.

---

## Plan de implementación

Ver [`docs/superpowers/plans/2026-06-04-app-backoffice-shared-boundary.md`](../superpowers/plans/2026-06-04-app-backoffice-shared-boundary.md).
Orden por leverage: (1) guard cross-app que hace visible la deuda → (2) curar `shared/` + migrar
imports del back-office a `@shared/*` → (3) quitar `admin` de `config.ts` → (4) borrar/mover el
huérfano → (5) renombrar el directorio a `apps/back-office` (coordinando Railway).
