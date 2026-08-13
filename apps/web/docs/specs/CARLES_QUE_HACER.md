# Carles: qué hacer, en orden

## Registro de destrozos — qué encontré, y si te lo arreglé yo o te espera

Una línea por hallazgo, con el comando para reproducirlo. 🟢 = lo arreglé yo (mira cómo,
para la próxima) · 🔴 = sigue vivo, te toca. Sin reproche: son hechos, y están aquí para
que sepas qué se tocó y qué tener en cuenta.

| Fecha | Qué y dónde | Cómo se ve | Estado |
|---|---|---|---|
| 12-08 | `beta` no compilaba: `<GoalsTab />` sin `goals` (TS2741) en `performance-view.tsx:138`, del commit `720f426a` (push directo, sin CI) | `npx tsc --noEmit` sobre beta | 🟢 arreglado en laurent (`ae57ef4b^..`); tu App Router luego lo resolvió por props, y me quedé tu versión |
| 12-08 | 35 ficheros de `apps/web` reformateados con TABS y comillas dobles (biome desde la raíz), 12.127 inserciones de ruido | `git show origin/beta:<fichero> \| grep -cP '^\t'` | 🟢 normalizados al formato de `apps/web` en los merges; el guard `sync:check` ahora lo caza al llegar |
| 12-08 | `goals?: any[]` / `achievements?: any[]` en `performance-view-props.ts` y `GoalsTab({goals: any[]})` — **el `any` explícito tumba el pre-commit de todos** (noExplicitAny); reintroducido después de que ya lo tipara una vez | `npx biome check features/performance` | 🟢 tipados con `Goal`/`Achievement` del contrato (merge `9085540b`) |
| 12-08 | Dos `(val: any)` en `apps/back-office/.../intensity-profiles.contract.ts` — mismo motivo, bloqueaba el commit del merge. **Reincidió una 2ª vez** más tarde en la misma sesión: beta volvió a avanzar y trajo su versión sin el arreglo, encima de otro merge distinto | `npx biome check` desde back-office | 🟢 tipados `unknown` + estrechamiento, mismo comportamiento, dos veces — es tu contrato: revísalo para que no reincida una 3ª |
| 12-08 | `apps/back-office` no compilaba: `IntensityProfile` usado en `sports-catalog-intensity-zones-modal.tsx` **sin importar** (el tipo existe, en tu propio `intensity-profiles.contract.ts`) — arrastraba `profile.zones` a `any` implícito en cascada. Y 5 sitios más (`events`\/`kb`\/`moderation`\/`themes`\/`tickets` — todas las páginas admin con selección inicial) pasan `array[0]?.id` (`string \| undefined`) a un `useState<string \| null>` sin `?? null`. **`npm run typecheck` de la RAÍZ no lo ve** — solo cubre `apps/web`; hace falta `cd apps/back-office && npx tsc --noEmit` aparte | eso mismo, `npx tsc --noEmit` desde `apps/back-office`; confirmado también roto en `origin/beta` puro, no es cosa de mi merge | 🟢 arreglado en 6 ficheros — el import que faltaba, y `?? null` en los 5 sitios |
| 12-08 | 6 scripts `refactor*.py` commiteados en la raíz del repo | `git ls-tree --name-only origin/beta \| grep '\.py$'` | 🔴 siguen en beta: bórralos tú |
| 13-08 | Tu PR #170 («fix(ts): resolve type errors in web and back-office preventing build») fijó los mismos `!`→`?.`/`as any` de ayer con parches defensivos (`?? 0`, `?? Number.POSITIVE_INFINITY`, `biome-ignore … Temporary fix`) en vez de restaurar la garantía original — funciona, pero es la señal de un síntoma tapado, no la causa arreglada. Y el import de `IntensityProfile` en `sports-catalog-intensity-zones-modal.tsx` lo añadiste desde `sports-catalog.contract.ts`, que **no lo exporta** — commit roto | `git show origin/beta:apps/back-office/features/admin/api/contracts/sports-catalog.contract.ts \| grep IntensityProfile` → vacío | 🟢 arreglado en el merge de hoy: mantuve mi versión (garantías `!` documentadas) y el import correcto desde `intensity-profiles.contract.ts` |
| 13-08 | Al revés — algo tuyo SÍ tenía razón: `GoalStatus` en `lib/data/performance-mocks.ts` decía `'completed'`, pero el contrato real (`GoalSchema`) usa `'finished'`. Mi mock se había desviado de su propio contrato | `grep "status: z.enum" apps/web/features/performance/api/contracts/performance.contract.ts` → `'finished'` | 🟢 corregido a tu vocabulario, que era el correcto |
| 12-08 | Tu commit `d85ca277` («rename session status and show play button», 1.753 ficheros / 209k líneas) coló un find-replace mecánico de `!` a `?.` en `features/planning/seasons/**` y `lib/data/planning-store.ts` **sin comprobar que compilara**: cada sitio estaba guardado por un `.length > 0` justo antes, así que era seguro, y `?.` produjo `string \| undefined` donde el resto del código exige `string` — 25 errores de tsc. Mismo commit: renombró el vocabulario de estado de sesión (`completed`/`draft` → `finished`/`planned`) en `calendar-derive.ts`, `session-card.tsx`, `billing-view.tsx` y 3 ficheros más, sin actualizar las vistas que ya leían `=== 'completed'`/`=== 'draft'` ni sus fixtures/tests | `git show --stat d85ca277 \| tail -3` → 1753 files changed; `rm apps/web/tsconfig.tsbuildinfo && npx tsc --noEmit` sobre origin/beta | 🟢 arreglado en 14 ficheros (store.ts, planning-editor.tsx, micro-day-board.tsx, session-card.tsx, calendar-derive.ts, billing-view.tsx, sus fixtures y tests…); típico de correr un codemod de "quitar non-null assertions" en todo el repo sin `tsc` después |
| 12-08 | 6 tests fallan **en `origin/beta` puro**, sin ningún merge mío: `business-marketing.contract.test.ts`, `checkout.contract.test.ts`, `session-editor-mappers.test.ts`, `sessions.handlers.test.ts`, `weekly-planner-move.test.tsx`, `activities-create.handlers.test.ts` — enums de dominio (marketing/checkout/sesiones) que la fixture o el mapper todavía no siguen | `git worktree add /tmp/wt origin/beta && cd /tmp/wt/apps/web && npx vitest run <ficheros>` | 🔴 sigue vivo, verificado independiente de mi trabajo — no lo toqué: es tuyo por dominio |
| 12-08 | `feature/laurent-merge` viva a 80 commits de laurent, y 23 ramas remotas tuyas ya integradas sin borrar | `git rev-list --left-right --count origin/laurent...origin/feature/laurent-merge` | 🔴 te toca: `git push origin --delete` |
| 12-08 | Test `zones.handlers.test.ts` llama a 4 funciones que ya no existen (refactor JSONB) — `tsc` no lo ve, SWC revienta al servir | `git grep -cE "createSportZoneGroup\|deleteSportZoneGroup\|createSportSubzone\|deleteSportSubzone" origin/beta -- apps/web/.../zones.handlers.test.ts` → 12 | 🔴 sigue vivo |
| 12-08 | Tu `getMyNotifications` (NotifPanel + API real) revienta en consola con `ZodError: expected array, received object` — el backend devuelve un objeto envoltorio y el parser espera el array pelado | abre cualquier pantalla con el panel de notificaciones y mira la consola (`[tv-error] query ZodError`) | 🔴 sigue vivo, es de tu integración live |
| 12-08 | `--color-warning` NO existe en el tema (es `--color-warn`): la línea de Fatiga del PMC era invisible y dos avisos iban sin tinte | `grep -rn "color-warning[^-]" apps/web` | 🟢 barrido completo, 0 restantes (`9025fb7d`) |



**12-08-2026, tarde.** Cada afirmación lleva el comando con el que la he medido — córrelo
antes que creerme. Están ordenadas por daño, no por culpa: la 1 está rota ahora mismo.

> **Sobre lo que comentaste por Discord.** Tienes razón en dos cosas y las he arreglado en mi
> lado: la rama por defecto del repo es `main` (§5) y mi `beta` local estaba 701 commits por
> detrás — la he borrado. Pero eso **no explica lo de abajo**: mis tres merges son de
> `origin/beta` recién traída (`git log --merges laurent` lo enseña), nunca de la local, y
> los cinco hallazgos viven en el contenido de `origin/beta`, no en mi máquina. Un puntero
> viejo sin usar en mi clon no puede meter un error de tipos en un fichero tuyo.

---

## 0 · (12-08, tarde) Lo que Laurent ve roto en beta.trainingview.es NO está en tu rama: revisa el DESPLIEGUE

Laurent reporta `/es/home` roto e incompleto y `/calendar/week` «destrozado» (chips de sesión
con otro color/tamaño, sin el estilo de Programación). Lo medí contra las ramas y **el código
correcto YA está en `origin/beta`**:

```bash
# home, my-team, my-coaches, messages: CERO diferencia de sustancia entre beta y laurent
git diff origin/beta origin/laurent -- apps/web/features/home apps/web/features/planning/my-team \
  apps/web/features/planning/my-coaches apps/web/features/messages
# → vacío

# el chip de la semana: AMBAS ramas usan SessionCard (texto blanco, glifo 24, fondo de deporte)
git grep -c "SessionCard" origin/beta -- apps/web/features/planning/calendar/components/calendar-session-chip.tsx
```

Si la rama lo tiene y la pantalla no lo enseña, **el navegador está sirviendo un build viejo**.
Encaja con lo de hoy: `beta` pasó horas sin compilar (TS2741) — cada push en esa ventana produjo
un **build fallido**, y el hosting se queda sirviendo el último bueno. Yo no puedo verificar tu
pipeline (no tengo acceso al hosting de TrainingView); tú sí:

1. Mira los builds de beta de hoy: ¿cuántos FAILED desde esta mañana?
2. Tras integrar `origin/laurent` (§0-bis), fuerza un redeploy y **verifica en el navegador**,
   no en el fuente: `/es/home`, `/calendar/week` (chips = estilo Programación), `/my-team`,
   `/my-coaches`, `/es/messages`, `/es/business`.
3. Recuerda que las `NEXT_PUBLIC_*` se hornean en build: cambiarlas exige redeploy.

**Matiz importante que Laurent pide respetar:** tu cableado de datos reales (hooks, endpoints,
`real-app-modules.ts`) es correcto y NO se toca. Si una pantalla se ve vacía porque el endpoint
real aún no da el dato, eso es trabajo de backend, no un fallo del diseño — pero el *estilo*
tiene que ser el nuestro igualmente.

## 0-bis · Lo que SÍ te falta por integrar: 15 commits, pantalla por pantalla

`laurent` contiene TODO beta (0 por detrás); el merge en tu dirección va limpio.

```bash
git rev-list --left-right --count origin/beta...origin/laurent   # → 6 15 (medido 12-08 ~15:00)
```

| Pantalla | Qué te falta (sustancia medida, sin ruido de formato) |
|---|---|
| **Calendario** | Al pulsar una sesión se abre su detalle (la copia de `toChip` perdía `sessionId`) · el detalle ya no revienta con «Rendered more hooks» (hooks antes de los `return`) · burbuja SIKU con canto onyx · tu copia de `calendar-session-chip.tsx` arrastra 29 líneas de cabecera/imports muertos de `calendar-view` que tu propio lint denunciará |
| **Rendimiento** | `goals`/`achievements` tipados del contrato (tu `any[]` tumba el pre-commit de todos, noExplicitAny) · tinta invariante cuando el fondo va por `style` inline · mejoras del panel de zonas (21 líneas: columna 76px, tinta `--color-on-zone`) |
| **Negocio** | 1 fix: el aviso de factura rectificada usaba `--color-text-strong` sobre ámbar — en los 4 temas oscuros esa tinta es BLANCA y el aviso desaparecía. Va `--color-warn-strong` |
| **Deportes** | La canoa tiene pictograma propio (kayak y canoa son deportes separados del catálogo y compartían dibujo) |
| **Planificación** | El aviso de cambios sin guardar salta también al cambiar de pantalla, no solo al cerrar |
| **Guards** | `sync:check` ampliado (ramas podridas, ficheros tabulados) — te avisará a ti también |

Y `/performance/zones-profile`: tu ruta App Router está bien; lo que le falta es lo de la fila
de Rendimiento de arriba. Zonas y perfil **funcionan sobre mock** — para que «funcione de
verdad» faltan tus endpoints de escritura (el inventario está en
`ENDPOINTS_PENDIENTES_BACKEND.md`).

---

## 1 · ~~`beta` no compila ahora mismo~~ — RESUELTO por tu `6e4517b2` (12-08 tarde)

Tu migración a App Router acabó pasando `goals` por props y el build vuelve a estar verde.
Se queda escrito solo como historia de por qué los deploys de hoy fallaron. Lo que sigue
vigente de esta sección es el método: un push directo sin CI fue lo que dejó beta sin
compilar durante horas.

<details><summary>Texto original (histórico)</summary>

```bash
git fetch origin beta
git show origin/beta:apps/web/features/performance/components/performance-view.tsx | sed -n '138p;1539p'
# 138 :        {tab === 'goals' && <GoalsTab />}
# 1539: export function GoalsTab({ goals }: { goals: any[] }) {
```

Llamada sin `goals` + firma que lo exige = **TS2741 `Property 'goals' is missing`**.

Ya está arreglado en `laurent`: las pestañas Objetivos y Logros tienen ruta propia desde tu
migración a App Router, y cada página resuelve su `usePerformanceQuery` y le pasa los datos.
La vista es pura y no tiene de dónde sacarlos, así que ya no las pinta. De paso, `goals: any[]`
y `goal: any` pasan a `Goal` del contrato.

---

</details>

## 2 · La causa: `chore(sync)` directo a `beta`, sin PR

Los dos fallos gordos de este documento salen del mismo commit, **`720f426a chore(sync): sync
local frontend changes`**. Un volcado de cambios locales en bloque, empujado directo a `beta`.
Sin PR no hay CI, y sin CI el `typecheck` no llegó a correr.

No es un caso aislado:

```bash
git log --since='14 days ago' --no-merges --format='%h' origin/beta | wc -l   # → 429
git log --since='14 days ago' --merges  --format='%s' origin/beta | grep -c 'Merge pull request'  # → 21
git log -6 --format='%h %an %s' origin/beta   # los 3 de hoy: ninguno viene de un PR
```

Lo dice el `CLAUDE.md` del repo (§5) y hay hasta una rama tuya que se llamaba
`chore/bloquear-push-directo-a-beta`. **Es lo único de esta lista que, arreglado, evita que
vuelva a pasar todo lo demás.**

---

## 3 · 35 ficheros de `apps/web` con tabuladores

```bash
git ls-tree -r --name-only origin/beta -- apps/web | grep -E '\.tsx?$' | while read f; do
  git show "origin/beta:$f" | grep -qP '^\t' && echo "$f"; done | wc -l
# → 35
```

`apps/web/biome.json` manda `indentStyle: "space"` y comillas simples. Los tabuladores y las
comillas dobles son **los defaults de Biome**, que es lo que se aplica cuando lo ejecutas
desde la raíz del monorepo, donde no hay `biome.json`. Ya está documentado en `CLAUDE.md` §3.

El coste real no es estético: **12.127 inserciones y 10.579 borrados en un commit**, casi todo
ruido, y los cambios de verdad quedan enterrados. Yo tuve que normalizar formato en los dos
lados y comparar sólo la sustancia para poder fusionar sin tirarte trabajo — de cuatro
ficheros en conflicto, tres traían **cero** líneas reales.

Control, por si dudas de la medida: el formateador de `apps/web` cambia tu
`session-detail-modal.tsx` en 271 líneas y el de `laurent` no lo toca.

```bash
cd apps/web && npx biome format --write <ficheros>   # SIEMPRE desde apps/web, nunca desde la raíz
```

Ya lo caza un guard nuevo al llegar: `npm run sync:check` lista los tabulados (excluye
`generated/`, que no se formatea a mano).

---

## 4 · `feature/laurent-merge` sigue viva y ya va 80 commits por detrás

```bash
git rev-list --left-right --count origin/laurent...origin/feature/laurent-merge
# → 80   0
```

Cero commits propios: no hay nada que rescatar. Es una foto vieja de `laurent`, y cada vez que
se mezcla en `beta` mete versiones superadas de ficheros. Es el mismo mecanismo que el 29-07
se llevó Mensajes, Inicio y Negocio.

```bash
git push origin --delete feature/laurent-merge
```

De paso, hay **23 ramas remotas tuyas ya integradas** (cuatro son `rescate/stash-*`). No
molestan hasta el día que alguien coge una creyéndola buena.

---

## 5 · La rama por defecto: tenías razón

```bash
gh api repos/TrainingView/frontend --jq '.default_branch'   # → main
```

El trabajo se integra en `beta`, pero quien clone el repo aterriza en `main`, **1.034 commits
por detrás**. Es una trampa de verdad y la señalaste tú. Se cambia en Settings → Branches, y
es tuyo hacerlo.

(Ojo con el matiz: `origin/HEAD` en un clon es un símbolo **local** y no interviene en
`fetch`, `merge`, `push` ni CI. Lo que importa es el ajuste del servidor, que es este.)

---

## 6 · El test de zonas sigue llamando a cuatro funciones que ya no existen

```bash
git grep -cE "createSportZoneGroup|deleteSportZoneGroup|createSportSubzone|deleteSportSubzone" \
  origin/beta -- apps/web/features/user-profile/api/mocks/zones.handlers.test.ts   # → 12

git grep -nE "export (async )?function (createSportZoneGroup|deleteSportZoneGroup|createSportSubzone|deleteSportSubzone)" \
  origin/beta -- apps/web   # → sin resultados
```

Con el refactor a JSONB esas cuatro operaciones desaparecen a favor de `replaceSportZones`.
Toca reescribir el test contra la forma nueva o borrar los casos que ya no aplican.

**Aviso de método, porque este fallo engaña:** `tsc --noEmit` devuelve **0** sobre un fichero
que importa un símbolo inexistente. Lo rechaza SWC al servir, y entonces revientan todas las
pantallas a la vez. Cuando toques imports, abre una pantalla.

---

## 7 · Lo que te espera en `laurent`

```bash
git rev-list --left-right --count origin/beta...origin/laurent
# → 0   11     (laurent ya tiene TODO lo de beta; beta no tiene 11 cosas mías)
```

Como `laurent` ya contiene `beta` entera, el merge en tu dirección va limpio. De esos 11, dos
se ven en pantalla y llevan el día esperando:

- El detalle de sesión ya no revienta con *«Rendered more hooks than during the previous
  render»* — los hooks iban después de dos `return` condicionales.
- En Programación, pulsar una sesión abre su detalle. La copia de `toChip` perdía el
  `sessionId`. Tu `e.stopPropagation()` está conservado dentro del handler nuevo.

Antes de mezclar:

```bash
npm run design-drift    # qué ficheros de diseño ADELGAZAN: señal de pantalla vaciándose
npm run sync:check      # sin commitear · sin pushear · beta movida · ramas podridas · tabulados
```

Y tres guards que ahora fallan el pre-push y CI, para que no te pillen por sorpresa:

- **`npm run ink:audit`** — sobre un fondo que es un dato (marca, zona, o los semánticos
  `danger`/`warn`/`success`/`info`), la tinta va invariante. Nunca `--color-text-*` ni
  `text-white`: ese token se vuelve blanco en los temas oscuros, y blanco sobre el verde de
  Z1 da 1,46:1.
- **`npm run dialogs:audit`** — nada de `alert()`, `confirm()` ni `prompt()`.
- **`npm run sync:check`** — el de arriba.

---

## Y una pregunta que sólo puedes contestar tú

Dos endpoints **responden 401 en beta-api**, o sea que EXISTEN:

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://beta-api.trainingview.es/api/v1/planning/my-coaches   # 401
curl -s -o /dev/null -w "%{http_code}\n" https://beta-api.trainingview.es/api/v1/planning/my-team      # 401
# 401 = existe (pide sesión) · 404 = no desplegado · 500 = roto
```

Pero declaran `200: "OK"` **sin schema** en `app-api.json` y no están en
`shared/auth/real-app-modules.ts`, así que el frontend los mockea siempre y sus tres contratos
siguen diciendo *«el AppApi no expone hoy ningún endpoint»*.

¿Están listos para consumirse? El inventario completo está en
**`docs/specs/ENDPOINTS_PENDIENTES_BACKEND.md`**, por dominio y con estado `existe` / `mock` /
`falta modelo`. Su sección **«Campos que hoy MIENTEN»** lista 14 campos que la interfaz pinta
y que nadie actualiza nunca.
