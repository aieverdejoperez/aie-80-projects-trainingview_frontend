# Merge de `laurent` a `beta` — estado y orden recomendado

Levantado el 2026-08-01 con `git fetch origin` y simulación `git merge-tree` (sin ejecutar
ningún merge). Sirve para que quien haga la integración sepa lo que se va a encontrar.

## 1. Situación de las ramas

| | |
|---|---|
| `laurent` por **detrás** de `origin/beta` | **82 commits** |
| `laurent` por **delante** de `origin/beta` | 32 commits |
| Ficheros en conflicto según simulación | **18** |

`laurent` **no contiene** a beta: se separó hace 82 commits. Cuanto más se tarde, peor.

## 2. Decisión recomendada: actualizar `laurent` desde beta ANTES de integrar

Mergear `beta → laurent` primero y resolver los 18 conflictos en la rama de trabajo, no en
beta. Beta queda intacta hasta que `laurent` esté al día y verde.

**No se ha hecho todavía, y a propósito**: el árbol de trabajo tiene ~229 ficheros sucios
que **no son de esta rama** (regeneración del contrato OpenAPI y de los clientes zod, más
trabajo a medias en las pestañas del detalle de calendario y en `new-session-modal.tsx`).
Un merge con ese árbol sucio o aborta o mezcla trabajo ajeno a medio hacer. Dos salidas:

1. Esperar a que esa tanda se cierre y entonces mergear con el árbol limpio.
2. Hacerlo en paralelo sin tocar este directorio:
   `git worktree add ../tv-merge-beta laurent && cd ../tv-merge-beta && git merge origin/beta`

## 3. Superficie de conflicto (18 ficheros)

**Ninguno es del trabajo de planificador/editor de esta tanda.** Vienen de commits
anteriores de `laurent` contra los 82 de beta:

- `app/not-found.tsx` · `components/landing/hero.tsx` · `components/ui/sport-icon.tsx`
- `components/planning/calendar/new-session-modal.tsx`
- `features/planning/calendar/**`: `calendar-container`, `calendar-month-view`,
  `calendar-week-view`, `calendar-view`, `calendar-view-props`, `session-detail-modal`,
  `session-detail-ui-mock`, `calendar-derive` (+ sus tests)
- `features/planning/mocks.ts` · `features/planning/seasons/**`
- `shared/ui/primitives/sport-glyph.test.tsx`

**Lo que beta ha tocado de lo mío es mínimo:** `lib/i18n/dictionaries/planning.ts` (+4
líneas). Conflicto mecánico: las dos ramas añaden claves al mismo diccionario, se quedan
las de ambas. `components/sesiones/sport-profile-bar.tsx` cambia en beta pero no se tocó
aquí.

**Estética:** beta trae `theme.css` (+47 líneas, tokens nuevos) y cambios en
`sport-glyph.tsx`. El trabajo de esta rama usa solo tokens ya existentes, así que no
compite con eso: al actualizar no debería moverse nada de lo diseñado.

## 4. Qué trae `laurent` de esta tanda

- `Sanear el planificador semanal y el editor de sesión` — lienzo gris de la app, semana con
  datos reales (filtro por semana que nunca se aplicaba, escala de barras, sin TSS
  inventado ni sesiones de maqueta), tirar sesiones arrastrando con confirmación y `DELETE`
  real, editor de sesión (cabecera, zonas, barra de SIKU, pestañas) y hover neutro sobre
  controles seleccionados en el primitivo `Button`.
- `Añadir los fixtures de la biblioteca de sesiones, que faltaban en git` — sin ese fichero
  el planificador **no compilaba en un clon limpio**; llevaba así desde antes.
- `Dejar el descanso sin fondo blanco en el planificador`.

## 5. Qué hay que revisar antes de integrar

1. **DESIGN LOCK.** 20 de los 24 ficheros del primer commit están **fuera de la capa de
   views** (contratos, `lib/data`, `lib/i18n`, `shared/` design system, containers y
   queries). Según `apps/web/CLAUDE.laurent.md` y CLAUDE.md §6.3 son territorio de Carles.
   Entraron por *fast-forward* desde una rama de feature, sin desactivar ningún guard, pero
   **el lock existe para que él los revise**. Que pase por ahí antes de beta.
2. **Sin red de seguridad en CI.** `apps/web/tests/unit/weekly-planner.test.tsx` **no está
   en git** (nunca se añadió) y sus 6 casos están en rojo, además de obsoletos: comprobaban
   las sesiones de maqueta que se han retirado. Hay que reescribirlos contra datos reales
   (semana con sesiones, semana vacía, filtro por semana, navegación) y añadirlos.
3. **Huecos de backend**: ver `docs/BACKEND_GAPS.md`. El más urgente es el **G4**: el alta
   desde el planificador escribe en `/activities` y la rejilla lee `training-sessions`, así
   que lo que se crea no aparece.

## 6. Orden sugerido

1. Cerrar la tanda de regeneración del contrato (árbol limpio).
2. `beta → laurent`, resolver los 18 conflictos, `npm run verify:all` + `vitest` en verde.
3. Revisión de Carles sobre los 20 ficheros fuera de la capa de views.
4. Reescribir y añadir el test del planificador.
5. `laurent → beta`.
