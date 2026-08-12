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
| 12-08 | Dos `(val: any)` en `apps/back-office/.../intensity-profiles.contract.ts` — mismo motivo, bloqueaba el commit del merge | `npx biome check` desde back-office | 🟢 tipados `unknown` + estrechamiento, mismo comportamiento — es tu contrato: revísalo |
| 12-08 | 6 scripts `refactor*.py` commiteados en la raíz del repo | `git ls-tree --name-only origin/beta \| grep '\.py$'` | 🔴 siguen en beta: bórralos tú |
| 12-08 | `feature/laurent-merge` viva a 80 commits de laurent, y 23 ramas remotas tuyas ya integradas sin borrar | `git rev-list --left-right --count origin/laurent...origin/feature/laurent-merge` | 🔴 te toca: `git push origin --delete` |
| 12-08 | Test `zones.handlers.test.ts` llama a 4 funciones que ya no existen (refactor JSONB) — `tsc` no lo ve, SWC revienta al servir | `git grep -cE "createSportZoneGroup\|deleteSportZoneGroup\|createSportSubzone\|deleteSportSubzone" origin/beta -- apps/web/.../zones.handlers.test.ts` → 12 | 🔴 sigue vivo |



**12-08-2026, tarde.** Cada afirmación lleva el comando con el que la he medido — córrelo
antes que creerme. Están ordenadas por daño, no por culpa: la 1 está rota ahora mismo.

> **Sobre lo que comentaste por Discord.** Tienes razón en dos cosas y las he arreglado en mi
> lado: la rama por defecto del repo es `main` (§5) y mi `beta` local estaba 701 commits por
> detrás — la he borrado. Pero eso **no explica lo de abajo**: mis tres merges son de
> `origin/beta` recién traída (`git log --merges laurent` lo enseña), nunca de la local, y
> los cinco hallazgos viven en el contenido de `origin/beta`, no en mi máquina. Un puntero
> viejo sin usar en mi clon no puede meter un error de tipos en un fichero tuyo.

---

## 1 · `beta` no compila ahora mismo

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
