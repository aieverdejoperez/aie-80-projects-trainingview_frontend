# Estado de `laurent` para integrar en `beta`

**Para Carles.** Escrito el 11-08-2026. Todo lo que se dice aquí está **medido**, y al lado va el
comando con el que se vuelve a medir. Si algo no cuadra, corre el comando antes que creerme.

---

## 1. Sí, está todo subido

```bash
git fetch origin laurent
git rev-list --left-right --count origin/laurent...laurent   # → 0  0
git status --short                                            # → vacío
```

**`origin/laurent` = mi árbol local, sin nada pendiente.** Nada se ha quedado sin commitear ni sin
subir. Lo que veas en GitHub es todo lo que hay.

---

## 2. Por qué «no aparece» Performance en beta

Tres cosas distintas que se confunden fácil. Ninguna es que falte el fichero.

### 2.1 · La pantalla EXISTE en las dos ramas

```bash
git ls-tree -r --name-only origin/beta -- apps/web/features/performance   # 13 ficheros
git ls-tree -r --name-only origin/laurent -- apps/web/features/performance # los mismos 13
```

La ruta está declarada en `lib/routes/config.ts` en ambas, y la página
`app/(app)/season/[seasonSlug]/performance/page.tsx` existe en ambas.

### 2.2 · Sin sesión, beta te manda al login

`https://beta.trainingview.es/es/season/<slug>/performance` devuelve **200**, pero lo que pinta es
la pantalla de acceso: `PERFORMANCE · Supera tus límites · USUARIO · CONTRASEÑA`. Es el
comportamiento correcto de una ruta protegida, no un fallo. Si estabas sin sesión, eso es lo que
viste.

### 2.3 · Lo que de verdad falta en beta son 47 commits

```bash
git rev-list --count origin/beta..origin/laurent   # → 47
git rev-list --count origin/laurent..origin/beta   # → 0
```

**Cero en el sentido contrario**: `laurent` ya tiene todo lo de `beta` integrado. El diseño de
Performance —y el de otras dieciséis pantallas— está en esos 47 commits y por eso no se ve en beta:
no están mergeados, no porque se hayan perdido.

Lo que tocan, en ficheros de vista:

```bash
git diff --name-only origin/beta...origin/laurent -- \
  "apps/web/features/*/components" "apps/web/features/*/*/components" "apps/web/components"
```

---

## 3. ⚠️ EL BLOQUEO: `beta` no compila hoy

Esto es lo importante y lo que hay que arreglar antes de nada.

`apps/web/features/user-profile/api/queries/use-sport-zones.ts` en `origin/beta` importa **cuatro
funciones que no existen en ninguna parte de la rama**:

```bash
git show origin/beta:apps/web/features/user-profile/api/queries/use-sport-zones.ts | sed -n '22,38p'
```

```ts
import {
  type ReplaceSportZonesInput,
  type SubzoneInput,
  type replaceSportZonesInput,   // ← no existe (minúscula)
  ...
  createSportSubzone,            // ← no existe
  createSportZoneGroup,          // ← no existe
  deleteSportSubzone,            // ← no existe
  deleteSportZoneGroup,          // ← no existe
  ...
  replaceSportZones,
  replaceSportZones,             // ← importado DOS VECES
} from '../contracts';
```

Comprobado con un patrón que busca **sólo definiciones**, no usos, en toda la rama:

```bash
git grep -nE "(export (async )?function|export const) (createSportSubzone|createSportZoneGroup|deleteSportSubzone|deleteSportZoneGroup)" origin/beta
# → sin resultados
```

Parece un buscar-y-reemplazar a medias del refactor de zonas a JSONB (`252bb638`).

### Dos avisos de método, porque este fallo engaña

1. **`tsc --noEmit` devuelve 0 sobre ese fichero.** No lo detecta. Quien lo dé por bueno con el
   typecheck se lo va a comer igual. Lo rechaza **SWC**, que es quien compila en Next: la app
   revienta al servir.
2. Cuando integré `origin/beta` en `laurent` con esos tres ficheros dentro, **las diez pantallas
   principales devolvieron 500**. Con los de `laurent`, las diez devuelven 200.

### Qué hice, y qué te toca a ti

En el merge `da053976` **dejé fuera sólo tres ficheros de zonas** —contrato, query y panel, que van
juntos— y me quedé con la versión de `laurent`, que sí compila. Todo lo demás de beta entró.

**El refactor JSONB es tuyo y no lo completo yo:** habría tenido que adivinar si esas cuatro
operaciones desaparecen a favor de `replaceSportZones` o si faltan por escribir. Cuando lo cierres,
esos tres ficheros se reintegran sin más:

- `apps/web/features/user-profile/api/contracts/zones.contract.ts`
- `apps/web/features/user-profile/api/queries/use-sport-zones.ts`
- `apps/web/components/performance/intensity-zones-panel.tsx`

Ojo con el tercero: lleva diseño de `laurent` que hay que conservar —la columna de zona a 76 px, que
es lo que impide que «Factor de carga» se monte encima de «Zona», y la tinta invariante sobre los
colores de zona—. El resto de ese fichero ya está adaptado a tu forma de dato (`metricRanges`,
`sequenceOrder`).

---

## 4. Los otros dos conflictos del merge, y cómo los resolví

**`calendar-week-view.tsx`** → me quedé con `laurent` en los cuatro conflictos. Tu versión pintaba el
icono con `color: sportColor` sobre un fondo del 12 % de ese mismo color, y los rótulos con
`text-white` sobre fondo de color. Eso lo bloquea ahora un guard nuevo (`npm run ink:audit`): sobre
un fondo que es un dato, la tinta va invariante (`--color-on-primary` / `--color-on-zone`).

**`siku-monitoring-chat.tsx`** → **acepté tu borrado.** No lo importaba nadie en `laurent`
(comprobado con dos instrumentos: sólo quedaba una mención dentro de un comentario) y tu commit dice
*«delete duplicate green widget»*, que es justo el recuadro verde que el diseñador pidió quitar.

---

## 5. Cómo verificar que `laurent` está sano

Desde `frontend/apps/web`. **Lee el código de salida sin tubería** (`cmd | head; echo $?` devuelve el
de `head`, no el del comando — a mí me engañó hoy):

```bash
npx tsc --noEmit          ; echo "typecheck=$?"   # → 0
npm run --silent audit:all; echo "audit:all=$?"   # → 0  (0 ERROR · 816 WARNING)
```

`audit:all` es la puerta que corren el pre-push y CI: incluye rutas, sitemap, tinta sobre color,
diálogos nativos, tokens, fronteras, route-slice, view-authoring, typecheck y lint.

Y las diecisiete rutas de la app, servidas en local desde `laurent`, **todas en 200**:

```
/es/home · /es/messages · /es/athletes · /es/invitations · /es/business/billing · /es/library
/es/invite/[token]
/es/season/<slug>/ {performance, calendar, plan/[planId], my-coaches, my-team, sessions,
                    privacy, programming, activities, seasons}
```

---

## 6. Lo que te toca mirar, en orden

1. **Arreglar `use-sport-zones.ts`** en `beta` (§3). Sin eso, ni beta compila ni se puede reintegrar
   el panel de zonas.
2. **Mergear `laurent` → `beta`.** Va limpio: `laurent` ya contiene todo lo de beta (0 commits en
   sentido contrario).
3. **`docs/specs/ENDPOINTS_PENDIENTES_BACKEND.md`** — el inventario de lo que el frontend espera del
   backend, por dominio, con estado `existe` / `mock` / `falta modelo`. Su primera pregunta es para
   ti: `GET planning/my-coaches` y `GET planning/my-team` **responden 401 en beta-api**, o sea que
   EXISTEN, pero declaran `200: "OK"` sin schema y no están en `real-app-modules.ts`, así que el
   frontend los mockea siempre. Medido así:

   ```bash
   curl -s -o /dev/null -w "%{http_code}\n" https://beta-api.trainingview.es/api/v1/planning/my-coaches
   # 401 = existe (pide sesión) · 404 = no desplegado · 500 = roto
   ```

4. La sección **«Campos que hoy MIENTEN»** de ese mismo documento: 14 campos que la interfaz pinta y
   que **nadie actualiza nunca**. Son los que van a dar soporte dentro de tres meses.
