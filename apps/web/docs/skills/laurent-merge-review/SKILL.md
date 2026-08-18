---
name: laurent-merge-review
description: Review exhaustivo OBLIGATORIO antes de mergear la rama `laurent` (rol de diseño/re-export). Verifica que nada rompe diseño, que es 100% responsive, que mocks + integración con la BD están bien, que el trabajo backend mergea limpio y que no se cuela ninguna violación de doctrina. Úsalo SIEMPRE que se vaya a mergear `laurent` a `beta`/`main`.
when_to_use: Antes de aprobar/mergear cualquier PR o merge de la rama `origin/laurent` (o `design/*`, `view/*`, autor `Laurent-VP`).
---

# Skill · Laurent merge review (gate de merge del rol de diseño)

> **Por qué existe.** La rama `laurent` la genera el Claude del rol de diseño (`Laurent-VP`).
> Importa pantallas de Figma y **rompe doctrina con frecuencia**: toca mucho fuera de
> `*-view.tsx` (contratos, mocks, i18n, rutas, `globals.css`, hasta `CLAUDE.md` y workflows
> `.github`). **NUNCA mergear a ojo.** Esta es la lista completa de lo que hay que verificar
> para que el merge no rompa nada (diseño, responsive, mocks, integración BD, trabajo backend).
>
> Refuerza, no sustituye, la gobernanza existente: `apps/web/CLAUDE.laurent.md`
> (contrato del rol), `.github/workflows/view-scope-guard.yml`, `.github/CODEOWNERS`,
> y `npm run boundaries:audit` (B8/B10).

## Disparador

Cualquier intención de mergear `origin/laurent` (o una rama `design/*` / `view/*` / PR de
`Laurent-VP`) a `beta` o `main`. Si vas a mergear y NO has corrido este skill → PARA.

## Fase 0 · Alcance del diff

```bash
git fetch origin
base=$(git merge-base origin/beta origin/laurent)
git log --oneline origin/beta..origin/laurent          # commits
git diff --stat origin/beta...origin/laurent           # tamaño
# ¿Qué tocó FUERA de *-view.tsx? (lo que más riesgo tiene)
git diff --name-only origin/beta...origin/laurent | grep -vE '\-view\.tsx$'
```

Si el diff es grande (decenas de ficheros, +miles de líneas), las 4 fases siguientes son
obligatorias. Lanza las 3 dimensiones de la Fase 2 **en paralelo** (subagentes read-only que
leen vía `git show origin/laurent:<path>` — NO hagas checkout mientras los agentes leen).

## Fase 1 · Gates objetivos (verde obligatorio)

Checkout de la rama (`git checkout origin/laurent`) y correr. Restaura `beta` al terminar.

```bash
npm run routes:gen:check                       # rutas: config ↔ gen ↔ routes.json sin drift
(cd apps/web && npx tsc --noEmit)              # typecheck app  → 0
(cd apps/back-office && npx tsc --noEmit)      # typecheck back-office → 0
npm run audit:all                              # tokens + boundaries + LINT (biome) → 0
npm run build                                  # build de producción (ambos apps)
npm run test                                   # vitest
# Si existen en la rama: npm run view-authoring:audit ; npm run route-slice:audit
```

⚠️ **`audit:all` incluye `biome check` (lint). Lee el resultado de verdad** — el `$?` de un
pipe con `tail` MIENTE. Si biome dice "Found N errors", es **BLOCKER** (CI lint falla), aunque
el RC del pipe sea 0. Errores típicos de laurent: supresión `biome-ignore` sin usar
(reincidente en `features/onboarding/components/branch-topbar.tsx`), imports sin ordenar,
diffs de formato. Mecánicos pero **rojos** → arreglar en la rama antes de mergear
(`npx biome check --write` + quitar la supresión muerta).

⚠️ Los scripts de gobernanza (`view-authoring:audit`, `route-slice:audit`) **pueden no existir
en `laurent`** si ramificó antes de añadirlos en `beta`. No es blocker (el merge trae los de
beta), pero significa que esa rama no se auto-validó contra ellos → córrelos tras integrar.

## Fase 2 · Tres dimensiones en paralelo (subagentes read-only)

### 2A · Mocks + integración con la BD
- Cada endpoint **nuevo/cambiado** tiene su **MSW handler** (mismo URL + método). Ninguno sin mock (rompería `MOCK_API=true`).
- Contratos Zod casan el **backend real** para lo ya cableado (auth, onboarding, user-profile, backoffice — ver `CLAUDE.md §4`). Nada que vaya a BD real rompa `.parse()` con `MOCK_API=false` (casing, campos que el backend no devuelve, fechas).
- Contenedores nuevos **no inventan endpoints** sin contrato+mock; si una pantalla no tiene backend definido, su container difiere a un placeholder (cero llamadas de red), NO inventa la ruta.
- Sin `.passthrough()` ni laxitud nueva; ningún mock/fixture existente debilitado.
- **Cada fixture refleja la forma REAL del contrato** + hay caso en el test golden-parse (`features/<x>/api/contracts/*-mocks.contract.test.ts`).
- **Handoff backend (Pedro):** anota en el Jira los matices que el backend real debe respetar (ej.: SSO `access_cancelled`/`permissions_denied` = **HTTP 200**, no 4xx; casing snake/camel; PUT vs PATCH).

### 2B · Diseño / views + 100% responsive
- `*-view.tsx`: **solo visual**, sin import de `api/` (B8); copy por `useDict` (**cero strings hardcoded**); **solo tokens** `var(--color-*|--radius-*|--shadow-*)` (cero hex / sombra hardcoded / `bg-white`/`text-black` estático); contrato en `*-view-props.ts` + marcador `// figma-frame:` (B10); rutas por `ROUTES.*`.
- **Primitivas canónicas, nunca forks** (`docs/CANONICAL_COMPONENTS.md`): si una primitiva no cubre el caso, se amplía, no se replica con `<span>`+`style`.
- **Responsive de verdad:** cero overflow horizontal; `w-full max-w-[N]`; breakpoints (sm/md/lg) revisados; header/footer en el **layout del grupo** (no por page) para SEO/persistencia. Verificar en navegador real (mock mode) en móvil + desktop.
- `globals.css` / `brand-tokens.css`: ningún hex fuera del token layer; no rompe los 19 themes.
- Sin `<button>`/`<input>` crudos (usar primitivas).
- **Fidelidad Figma:** medidas/iconos 1:1 (no "a ojo"); logo `BrandLockup` presente en toda pantalla auth; sin wrappers de página que floten la vista (ver `CLAUDE.md §6.0`).

### 2C · Gobernanza / rutas / i18n / infra
- Rutas **solo** en `lib/routes/config.ts` (slugs en **inglés**) → `routes:gen` consistente con `gen.ts` + `routes.json`. Páginas nuevas (`app/(...)/.../page.tsx`) casan rutas declaradas.
- Cada `eventId` referenciado por views/containers está **registrado** en `shared/analytics/events.ts`.
- i18n: claves nuevas en los **7 locales** (es/en/ca/fr/de/it/pt) + interface tipado; ninguna view referencia una clave sin entrada.
- **¿Laurent editó `CLAUDE.md` u otra doctrina?** Revisar el diff de `apps/web/CLAUDE.md` palabra por palabra. El rol de diseño **no decide doctrina**; si añadió reglas (p.ej. una "ley de push" propia, checklists), evaluarlas y, si valen, formalizarlas por el canal correcto — no colarlas en el merge sin revisión. Vigilar colisiones de numeración de secciones.
- Workflows `.github` nuevos (`deploy-laurent.yml`…): ¿qué disparan, con qué secrets, despliegan en push? Seguros antes de mergear a beta.
- Barrels (`index.ts`, `shared/ui/primitives/index.ts`): sin exports colgando de símbolos borrados/renombrados.

## Fase 3 · Veredicto consolidado

Por cada dimensión, clasificar hallazgos en **BLOCKER / WARNING / OK** y decidir:
- **BLOCKERS** (lint rojo, contrato que romperá BD real, hardcode/hex en features/shared, B8/B10, ruta inconsistente, eventId sin registrar, i18n incompleto, doctrina alterada, CI insegura) → **NO mergear tal cual**. Debes actuar como SDD Engineer y **arreglar/adaptar tú mismo** estos problemas en la rama antes del merge. Recuerda el principio de **Adaptación Constructiva**: mapea sus colores estáticos a la BD, restaura la lógica, arregla el TypeScript, y luego haz el merge. No pidas al rol de diseño que lo corrija.
- **WARNINGS** (handoff backend, nits de legacy) → mergeable, pero **comentar en el Jira** correspondiente (los de handoff backend van a Pedro).
- **OK** → listo.

Solo se aprueba el merge cuando: gates verdes + 0 blockers en las 3 dimensiones + responsive verificado + handoffs backend anotados en Jira.

## Blockers recurrentes observados (revisar SIEMPRE primero)

Patrones que la rama `laurent` ha traído rotos más de una vez — empieza por estos:

1. **`<button>` crudo en views (B4 → `boundaries:audit` rojo → CI falla).** Las cards/acciones interactivas de las pantallas nuevas se renderizan como `<button type="button" …>` en vez del `Button` canónico de `@/shared/ui`. Visto en `org-tipo-view.tsx` y `pro-welcome-view.tsx`. Fix: usar `Button` (o exención documentada en `audit-boundaries.mjs` con razón, como `promo-toggle`/`register-view`).
2. **Supresión `biome-ignore` muerta en `features/onboarding/components/branch-topbar.tsx` → lint rojo.** Reincidente. Quitarla (`npx biome check --write` + borrar la línea de supresión sin uso).
3. **Edición de doctrina en `apps/web/CLAUDE.md` por el rol de diseño.** Suele añadir secciones (checklists, una "ley de push" propia atada a la cuenta `Laurent-VP`/Railway). **Excluir el diff de `CLAUDE.md` del merge**; si algo del contenido vale, reintroducirlo como PR revisado por Carles, no colado en la rama de diseño. Vigilar colisiones de numeración de secciones.
4. **Artefactos personales que ensucian el repo:** `.github/workflows/deploy-laurent.yml` + docs tipo `RECONCILIATION_LAURENT.md`/`DEPLOY_RAILWAY.md`. Inertes/fail-safe en beta, pero decidir conscientemente si entran.
5. **Literales arbitrarios de tipografía/radius** (`text-[15px]`, `rounded-[13px]`, `leading-[1.04]`) en views nuevas → WARNING (no bloquea), pero mapear a tokens `--text-*` con los codemods (`codemod-typescale.mjs`, `codemod-radius.mjs`).

## Recordatorio de propiedad
- **Frontend = Carles** mergea `laurent → beta`; **beta → main = solo Pedro**.
- El trabajo backend asociado (endpoints reales) lo mergea **Pedro**; el FE solo deja el stub `TV-NNN_MOCK_FRONTEND` + el contrato+mock (ver `CLAUDE.md §4`).
