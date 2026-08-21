# CLAUDE.md — frontend TrainingView

Instrucciones para cualquier agente de IA (Claude Code, Antigravity, Codex…) o persona
que trabaje en este repo. **Léelo entero antes de tocar código.**

Doctrina de equipo completa en el repo hermano
[`handbook`](https://github.com/TrainingView/handbook). Este archivo es lo mínimo
imprescindible para no romper nada aquí.

---

## 0. Antes de nada: el working tree es compartido

Varios agentes escriben **a la vez** sobre el mismo directorio. Asume siempre que hay
trabajo ajeno sin commitear delante de ti.

**PROHIBIDO** sin permiso explícito del usuario:

```
git reset --hard     git clean -f/-fd     git checkout -- .     git restore .
git stash drop       git stash clear      git branch -D         git push --force
```

Destruyen cambios sin commitear: no se recuperan. Usa `git reset --soft`, `git revert`, o
`git checkout -- <ruta exacta>`. Si vas a tocar historia o cambiar de rama:
`git worktree add ../tv-<tarea> <rama>`.

Antes de cualquier operación amplia: `git status` y confirma que todo lo modificado es
tuyo. Norma completa y el incidente que la originó:
`handbook/specs/03-constraints/trabajo-multiagente-y-git.md`.

---

## 1. Estructura

Monorepo npm workspaces. La app de usuario es **`apps/web`**; hay también
`apps/back-office`, `apps/siku-service` y `apps/desktop`.

Arquitectura: **Feature-Sliced Design**.

```
apps/web/features/<dominio>/        (anida: planning/calendar, business/billing…)
├── api/{contracts,queries,mocks}/
├── components/                     ← pares <screen>-view.tsx / <screen>-container.tsx
└── index.ts                        ← barrel público
```

- **Sí** se usan carpetas `features/*/api` (20+, ~350 archivos). Es el patrón, no una excepción.
- Lectura de datos con `useQuery`, mutaciones con `useMutation` (react-query). **No** hay
  Server Actions: existe un único `actions.ts` en todo el repo y es la excepción.
- Los componentes de `components/` reciben datos por props; la lógica vive en el borde.

`.agents/AGENTS.md` (raíz del workspace) describe además una arquitectura *objetivo*
server-first **NO ADOPTADA**. No la uses para justificar refactors. Decisión:
`handbook/decisions/2026-07-001-arquitectura-frontend-real-vs-objetivo.md`.

---

## 2. Reglas que los guards hacen cumplir

`npm run verify:all` audita esto. Si lo incumples, no pasa ni el pre-push ni CI.

| Regla | Qué significa |
|---|---|
| **B1** | Una feature **no** puede importar de otra feature. El cableado entre features va en `components/` (capa de composición). Ejemplos: `components/seasons/siku-plan-chat.tsx`, `components/seasons/seasons-creator-with-auth.tsx` |
| **B9** | **Nada de rutas literales** (`/season/...`). Usa builders: `withSeasonSlug(ROUTES.app.season.bySeason.plan(), slug)`. Ojo: el guard también detecta la ruta dentro de un comentario |
| Registro de rutas | Es **declarativo**: `lib/routes/config.ts` es la fuente de verdad, **no** se escanea el filesystem. Ruta nueva → decláralas ahí y ejecuta `npm run routes:gen`. `lib/routes/gen.ts` NUNCA se edita a mano |
| route-slice | Una ruta declarada como `app-screen` **con `slice`** exige el trío view/container/contract. Si la pantalla aún no lo tiene, decláralla sin `slice` |
| Design system | `Button` acepta `primary \| secondary \| danger \| ghost \| link` — **no** `outline` ni `default`. `Text` usa `tone`, no `variant`. Y `eventId` debe existir en `shared/analytics/events.ts`, que es una unión tipada cerrada |

---

## 3. Trampas conocidas (cuestan horas si no las sabes)

**Biome.** No hay `biome.json` en la raíz del monorepo: si ejecutas `biome` desde ahí usa
los defaults (tabs, comillas dobles) y **destroza** el formato de `apps/web`, que usa
espacios y comillas simples. **Ejecuta siempre desde el subproyecto** (`apps/web`,
`apps/back-office`) o vía `npm run lint`.

**MSW y el Service Worker.** En beta, buena parte de la app la sirve MSW desde un Service
Worker. El navegador **mata un SW inactivo** (~30 s) y al revivir su registro de clientes
arranca vacío → las peticiones se escapan al backend real → 404 → *"No se pudo cargar…"*.
No basta con volver a llamar a `worker.start()`: MSW guarda su `readyState` en el JS de la
página y sale por la puerta de atrás con *"redundant worker.start()"*. Hay que re-anunciarse:
`(navigator.serviceWorker.controller ?? registration.active).postMessage('MOCK_ACTIVATE')`.
Ver `lib/api/mocks/browser.ts`.

**Mock vs real es selectivo por módulo.** `shared/auth/real-app-modules.ts` decide qué
rutas van al backend real. Los patrones **no están anclados por defecto**: `season/:id`
sin `$` captura también `season/:id/visibility`. Un patrón mal escrito manda al backend
real una ruta que debía mockearse (o al revés) y produce 404 fantasma.

**Handlers MSW y la URL base.** Deben resolver con `getApiBaseUrl()`, nunca leyendo
`process.env` directo; si no, MSW no intercepta en modo proxy.

**El grafo de graphify NO viene en el clon.** `graphify-out/` está gitignorado desde el
2026-08-02: es un artefacto derivado y versionarlo salía carísimo (13 commits suyos metieron
+2,8M/−0,9M líneas, ~18 veces más diff que TODO el código de producto del repo en 1265
commits; además bloqueaba `checkout` y `rebase` con *"your local changes would be
overwritten"*). Mismo criterio que Sourcegraph con sus índices SCIP: se generan, no se
versionan. En un clon nuevo, genéralo una vez:

```bash
graphify update .        # solo AST, sin coste de API
```

A partir de ahí el hook post-commit lo mantiene al día solo. Si `graphify-out/graph.json`
no existe, `graphify query` no funciona y toca volver a `grep` — no es un fallo, es que
falta ese comando.

**Un 500 del backend no debe tumbar la pantalla.** Ya pasó: la lista de temporadas devolvió
500, la app se quedó con lista vacía y el layout entró en bucle infinito de redirecciones
(React #185). Los estados de error tienen que ser estados, no excepciones.

**Integrar NUNCA es restaurar un snapshot.** El 2026-07-29 la rama
`feature/laurent-ui-integration` resolvió sus conflictos copiando versiones antiguas de
archivos enteros — tres commits *"restore exact pristine workspace state"* — y entró en
`beta` por **merge directo, sin PR**. Se llevó por delante trabajo ya mergeado: el botón
*Guardar como plantilla* del plan, el aviso *Completa tu perfil* del menú de avatar, la
reutilización de `/plan/active`, la validación de `copy_from_plan_id`. Nadie se enteró en
dos días: lo descubrió un usuario mirando la pantalla.

Por qué CI no lo vio, que es la parte que importa:

- **El código borrado no tenía test donde se veía.** `isProfileIncomplete` se quedó
  definida, exportada y con dos archivos de tests propios… y **sin un solo consumidor**.
  Cobertura intacta, función invisible en producto. Un test de contrato no detecta que
  nadie llama al contrato: la prueba tiene que vivir en la capa donde el usuario lo nota.
- **`view-scope-guard` no llegó a correr.** Su patrón era `head_ref == 'laurent'` exacto y
  la rama se llamaba `feature/laurent-ui-integration`. Además el merge no fue un PR.

Qué hacer al integrar una rama de diseño (y esto es *nuestro* trabajo, no del diseñador —
ver §"Reglas de Integración de Diseños" en el `CLAUDE.md` de la raíz):

1. Parte del archivo **vigente en `beta`** y vuelve a aplicar encima solo lo del diseño.
   Nunca al revés.
2. Antes de abrir el PR: `npm run snapshot-revert:audit` (`SNAPSHOT_BASE=origin/beta`).
   Te dice qué archivos son copia literal de una versión superada y **qué commits
   concretos** te llevarías por delante. En CI corre solo en todo PR a `beta`/`main`.
3. Si la vuelta atrás es deliberada, decláralo: `REVERT-OK` en el cuerpo del PR o en un
   commit, **con el motivo**. Revertir a propósito está bien; revertir sin enterarse, no.
4. Al restaurar algo perdido, añade la prueba **donde se ve** (la pantalla), no donde ya
   estaba verde (el contrato).

---

## 4. Gates obligatorios antes de subir

Desde `frontend/`:

```bash
npm run typecheck
npm run lint
npm run verify:all      # audits: tokens, boundaries, route-slice, rutas, view-authoring
npx vitest run          # desde apps/web
```

El hook de **pre-push** rechaza los pushes a `beta`/`main` (§5) y luego ejecuta
`verify:all` sobre **todo el árbol**, incluidos archivos que no son tuyos. Si falla por
trabajo ajeno en curso: **no lo borres ni lo apartes** — dilo, o trabaja en un worktree.

**Instalación de los hooks.** En un clon nuevo se instalan solos: `npm install` en
`frontend/` dispara el `prepare` (`husky`), que genera `.husky/_` y apunta ahí
`core.hooksPath`. **En un worktree recién creado NO**: `core.hooksPath` vale `.husky/_`
relativo, esa carpeta está gitignorada y no existe todavía, así que git no ejecuta ningún
hook **y no avisa de nada**. Actívalos a mano desde la raíz del worktree:

```bash
npx husky        # regenera .husky/_ ; requiere node_modules en el worktree
```

CI ejecuta esos mismos comandos **desde la raíz**: si añades un script en `apps/web`, añade
también su passthrough en el `package.json` raíz o CI morirá con *"Missing script"*.

---

## 5. Ramas, commits y despliegue

- Rama de integración: **`beta`**. **Nunca se pushea ni se mergea directo a `beta` ni a
  `main`**: siempre rama + PR + CI en verde antes de mergear (solo Pedro mergea beta→main).
  Un push directo se salta CI y con ella todos los guards. El 2026-07-29 entraron 16 commits
  en `beta` y solo 5 pasaron por PR: 7 errores de typecheck, 15 de lint, 39 de fronteras y
  32 tests en rojo, con las sesiones sin poder crearse. El hook de pre-push lo rechaza
  mirando el **destino** del push (`git push origin HEAD:beta` también cae). Salida
  deliberada y documentada: `git push --no-verify`. Norma completa:
  `handbook/specs/03-constraints/trabajo-multiagente-y-git.md` §3-ter.
- Una rama por User Story; las subtareas van como commits con su `TV-NNN`.
- Commits en español, imperativos, atómicos. **Nunca** añadas `Co-Authored-By: Claude`.
- Push a `beta` despliega beta automáticamente. Las variables `NEXT_PUBLIC_*` se **hornean
  en build**: cambiarlas exige redeploy.
- Si tu cambio depende de una migración de backend, ésta **no se aplica sola**:
  `handbook/specs/03-constraints/migraciones-y-despliegue.md`.

---

## 6. Verificar en beta

`https://beta.trainingview.es` (rutas con locale: `/es/...`) · API `https://beta-api.trainingview.es`.

Playwright con `py -3` (no `python`). Haz los fetch **dentro de la página**
(`page.evaluate` + `fetch`): Cloudflare bloquea clientes HTTP externos y devuelve 403
engañosos. Scripts de referencia en `.qa/` (raíz del workspace).

Al probar un endpoint sin sesión: **401 = existe** · **404 = no desplegado** · **500 = roto**.

---

## 7. Telemetría y Log Sink (Errores de Frontend)

Si un usuario reporta que "un botón no hace nada" pero no ves errores en el backend `.NET`, es probable que el frontend esté fallando en silencio o abortando la petición antes de enviarla. 
Para depurar estos errores invisibles en producción/beta, usamos un **Log Sink** nativo que vuelca los errores del navegador directamente en los logs de Railway del servicio frontend.

Para activarlo:
1. Añade la variable `ENABLE_FRONTEND_TELEMETRY=true` al servicio `beta` (frontend) en Railway.
2. Esto activará el endpoint `/api/telemetry` que captura excepciones del cliente (p.ej. fallos en `createActivityMutation`).
3. Verás un bloque `============ FRONTEND TELEMETRY LOG ============` en los logs de Railway del frontend.
4. Apágalo (`false` o bórralo) cuando termines para evitar spam en los logs.

---

## 8. Contratos Zod vs Backend DTOs (Regla de Serialización)

Al diseñar o modificar los contratos entre Frontend y Backend, rige el principio de **Single Source of Truth con Zod `.strict()`**:

- El serializador JSON del backend (.NET Minimal APIs) **transforma automáticamente** los campos `PascalCase` de C# a `camelCase` por la red.
- Zod en el frontend siempre debe esperar propiedades en `camelCase` (ej. `mrrCents`).
- Los esquemas Zod se definen con `.strict()`: el backend **no puede devolver objetos anidados si Zod espera una estructura plana**, y viceversa.
- Antes de dar un endpoint por completado, hay que comparar visualmente el esquema de Zod (`z.object({...})`) contra el Record o DTO de C#. Deben calzar al milímetro en estructura y nombres (salvo por el `PascalCase` inicial).
