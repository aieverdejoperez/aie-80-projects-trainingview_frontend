# Carles: qué hacer, en orden

**12-08-2026.** Cuatro cosas. Cada afirmación lleva el comando con el que la he medido —
córrelo antes que creerme. Empieza por la 1: es la que ahora mismo hace daño.

---

## 1 · Deja de trabajar en `feature/laurent-merge`

Es lo único urgente.

```bash
git fetch origin
git rev-list --left-right --count origin/laurent...origin/feature/laurent-merge
# → 52   2      (52 commits de laurent que esa rama NO tiene)
```

Esa rama es **una foto de `laurent` de hace 52 commits**. Cada vez que la mezclas en `beta`,
metes versiones viejas de ficheros que ya han cambiado. No es teoría: su `home-view.tsx`
tiene 1.560 líneas y el de `laurent` 1.581.

```bash
for r in laurent feature/laurent-merge; do
  echo -n "$r: "; git show origin/$r:apps/web/features/home/components/home-view.tsx | wc -l
done
```

Es el mismo mecanismo que el 29-07 se llevó por delante Mensajes, Inicio y Negocio: el merge
sale limpio a nivel de texto y aun así borra pantallas, porque en un fichero que sólo tocó
tu rama gana tu versión.

**Qué hacer.** Tus dos commits del 11-08 ya están en `beta`, así que no hay nada que
rescatar de esa rama:

```bash
git merge-base --is-ancestor 2c742c26 origin/beta && echo "ya en beta"
git merge-base --is-ancestor 7481f08d origin/beta && echo "ya en beta"
```

Bórrala y trabaja desde `beta` o desde una rama nueva creada **hoy**:

```bash
git push origin --delete feature/laurent-merge
git switch -c <tu-rama-nueva> origin/beta
```

Si necesitas el diseño más reciente, tráelo de `origin/laurent`, que es donde vive. Nunca al
revés: `laurent` no se actualiza desde una rama que va por detrás.

---

## 2 · Los tests de zonas se quedaron atrás (12 llamadas huérfanas)

**Gracias por arreglar `use-sport-zones.ts`** — ayer importaba cuatro funciones inexistentes
y `beta` no compilaba. Ya está limpio.

Pero el test del mismo módulo sigue llamando a esas funciones, y no existen:

```bash
git grep -cE "createSportZoneGroup|deleteSportZoneGroup|createSportSubzone|deleteSportSubzone" \
  origin/beta -- apps/web/features/user-profile/api/mocks/zones.handlers.test.ts
# → 12

git grep -nE "export (async )?function (createSportZoneGroup|deleteSportZoneGroup|createSportSubzone|deleteSportSubzone)" \
  origin/beta -- apps/web
# → sin resultados
```

Con el refactor a JSONB esas cuatro operaciones desaparecen a favor de `replaceSportZones`.
Toca reescribir ese test contra la forma nueva, o borrar los casos que ya no aplican.

**Aviso de método, porque este fallo engaña:** `tsc --noEmit` devuelve **0** sobre un fichero
que importa un símbolo inexistente. No lo detecta. Lo rechaza SWC al servir, y entonces
revientan todas las pantallas a la vez. Cuando toques imports, abre una pantalla; el
typecheck no te va a avisar.

---

## 3 · Tres ficheros de zonas están fuera del merge, esperándote

Al integrar `beta` en `laurent` (commit `da053976`) dejé fuera tres ficheros porque con ellos
dentro **las diez pantallas principales daban 500**; con los de `laurent`, las diez dan 200.
Eran los del refactor JSONB a medias.

Ahora que lo has arreglado, se reintegran:

- `apps/web/features/user-profile/api/contracts/zones.contract.ts`
- `apps/web/features/user-profile/api/queries/use-sport-zones.ts`
- `apps/web/components/performance/intensity-zones-panel.tsx`

**Del tercero hay que conservar dos cosas de `laurent`**, que son diseño y no capa de datos:

1. La columna de zona a **76 px** (`gridTemplate`). A 48 px, «Factor de carga» se monta
   encima de «Zona» — es un arreglo pedido expresamente.
2. La tinta invariante sobre los colores de zona: `--color-on-zone`, nunca
   `--color-text-strong`. Ese token se vuelve **blanco** en los cuatro temas oscuros, y
   blanco sobre el verde de Z1 da 1,46:1 — texto invisible. Lo bloquea un guard nuevo:
   `npm run ink:audit`, que ya corre dentro de `audit:all`.

El resto de ese fichero ya está adaptado a tu forma de dato (`metricRanges`,
`sequenceOrder`).

---

## 4 · Lo que te espera en `laurent`, y cómo traerlo

```bash
git rev-list --left-right --count origin/beta...origin/laurent
# → 6   51     (6 commits tuyos que laurent no tiene / 51 de laurent que beta no tiene)
```

Esos 51 son el diseño de dieciséis pantallas. **`laurent` ya contiene todo lo que había en
`beta`**, así que el merge en tu dirección va limpio.

Antes de mezclar, corre esto — te dice qué ficheros de diseño ADELGAZAN con el merge, que es
la señal de una pantalla que se está vaciando:

```bash
npm run design-drift
```

Y dos guards nuevos que ahora fallan el pre-push y CI, para que no te pillen por sorpresa:

- **`npm run ink:audit`** — sobre un fondo que es un dato (marca, zona de intensidad, o los
  semánticos `danger`/`warn`/`success`/`info`), la tinta va invariante. Nunca
  `--color-text-*` ni `text-white`.
- **`npm run dialogs:audit`** — nada de `alert()`, `confirm()` ni `prompt()` del navegador.
  Hay tres diálogos de ejemplo en `features/planning/seasons/components/`.

---

## Y una pregunta que sólo puedes contestar tú

Dos endpoints **responden 401 en beta-api**, o sea que EXISTEN:

```bash
curl -s -o /dev/null -w "%{http_code}\n" https://beta-api.trainingview.es/api/v1/planning/my-coaches   # 401
curl -s -o /dev/null -w "%{http_code}\n" https://beta-api.trainingview.es/api/v1/planning/my-team      # 401
# 401 = existe (pide sesión) · 404 = no desplegado · 500 = roto
```

Pero declaran `200: "OK"` **sin schema** en `app-api.json` y no están en
`shared/auth/real-app-modules.ts`, así que el frontend los mockea siempre y sus tres
contratos siguen diciendo *«el AppApi no expone hoy ningún endpoint»*.

¿Están listos para consumirse? El inventario completo de lo que el frontend espera del
backend está en **`docs/specs/ENDPOINTS_PENDIENTES_BACKEND.md`**, por dominio y con estado
`existe` / `mock` / `falta modelo`. Su sección **«Campos que hoy MIENTEN»** lista 14 campos
que la interfaz pinta y que nadie actualiza nunca — son los que van a dar soporte dentro de
tres meses.
