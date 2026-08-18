# Plan de implementación · Frontera app / back-office + `shared` explícita

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) o superpowers:executing-plans para ejecutar task-by-task. Steps usan checkbox (`- [ ]`).

**Goal:** Materializar el ADR `docs/adrs/app-backoffice-shared-boundary.md`: el back-office solo depende de una superficie `shared` curada de la app (no de sus internos), con alias desambiguado y un guard que lo enforce; y quitar el drift de rutas admin + limpiar el huérfano.

**Architecture:** La app (raíz) y el back-office (`apps/backoffice/`) ya son apps Next separadas. Se define `shared/` como la **única** superficie cross-app; el back-office la consume por un alias propio `@shared/*` (→ `../../shared/*`) y deja de usar el alias dual `@/* → ../../*` para llegar a `lib/`, `components/`, `features/` de la app. Un guard del back-office prohíbe cualquier import cross-app que no sea `@shared/*`.

**Tech Stack:** Next.js 15 + TypeScript strict · Vitest · Biome · scripts Node (`scripts/audit-*.mjs`). Verificación: `npm run typecheck`, `npm run build`, `npm run audit:all` en la app; `npm --prefix apps/backoffice run typecheck`/`build` en el back-office.

**Orden (seguro, incremental):** alias aditivo → curar shared → migrar imports del back-office → cerrar el alias dual → guard → quitar admin de config → huérfano → (opcional) rename de dir. Cada paso verificado y commiteado a `beta`. Convención de commits: español por puntos, autor Carles.

> **Pre-requisito de descubrimiento (Task 0):** el inventario asumido viene del análisis 2026-06-04. Cada task que migra imports DEBE primero listar los imports reales con grep (no fiarse de esta lista) y actuar sobre lo encontrado.

---

### Task 0: Inventario exacto de imports cross-app del back-office

**Files:** ninguno (solo lectura, produce la lista que consumen las tasks siguientes).

- [ ] **Step 1: Listar todos los imports del back-office que resuelven a la app** (no a sus propios módulos).

Run:
```bash
cd c:/repos/TRAININGVIEW/frontend
grep -rnE "from '@/(lib|components|shared|features)/" apps/backoffice --include=*.ts --include=*.tsx | sort | uniq -c | sort -rn
```
Expected: una lista. Clasificar cada prefijo en:
- **Local del back-office** (existe `apps/backoffice/<path>`): p.ej. `@/features/admin/...`, `@/components/admin/...`, `@/lib/admin/...` → se quedan como `@/`.
- **Cross-app a la app** (NO existe en back-office, resuelve a `../../`): p.ej. `@/lib/api/client`, `@/lib/theme/themes`, `@/lib/i18n/provider`, `@/lib/auth/session`, `@/components/ui/icon`, `@/shared/ui` → estos migran a `@shared/`.

Guardar la lista de paths cross-app (la consumen Task 2 y 3). Confirmar con `ls apps/backoffice/<path>` cuáles son locales y cuáles no.

---

### Task 1: Alias `@shared/*` en el back-office (aditivo, no rompe nada)

**Files:**
- Modify: `apps/backoffice/tsconfig.json` (paths)
- Modify: `apps/backoffice/next.config.*` o el resolver de Vitest si hace falta (verificar)

- [ ] **Step 1: Añadir el alias `@shared/*` → `../../shared/*`** en `apps/backoffice/tsconfig.json`, SIN tocar el `@/*` existente todavía. Leer el `compilerOptions.paths` actual y añadir:

```jsonc
"paths": {
  "@/*": ["./*", "../../*"],        // se mantiene de momento (se cierra en Task 4)
  "@shared/*": ["../../shared/*"]   // NUEVO: superficie compartida explícita
}
```

- [ ] **Step 2: Verificar que el back-office sigue compilando** (alias aditivo).

Run: `npm --prefix apps/backoffice run typecheck`
Expected: sin errores (no cambió ningún import aún).

- [ ] **Step 3: Commit.**

```bash
git add apps/backoffice/tsconfig.json
git commit -m "build(back-office): añadir alias @shared/* para la frontera compartida (aditivo)"
```

---

### Task 2: Curar `shared/` con lo que el back-office reusa

**Files (según Task 0 — ajustar a lo real):**
- Create: `shared/api/index.ts`, `shared/theme/index.ts`, `shared/i18n/index.ts`, `shared/auth/index.ts` (re-exports curados)
- Verify/Modify: `shared/ui/index.ts` (debe exportar `Icon`)

- [ ] **Step 1: Para cada módulo cross-app que el back-office usa, exponerlo en `shared/`** como superficie pública. Estrategia de bajo riesgo: **re-export** desde la ubicación actual (no mover físicamente aún, para no romper la app), creando el barrel curado.

Ejemplo `shared/api/index.ts`:
```ts
// shared/api — superficie pública del cliente HTTP para consumidores cross-app (back-office).
export { client } from '@/lib/api/client';
export { getApiBaseUrl } from '@/lib/api/base-url';
export { normalizeApiError } from '@/lib/api/api-error';
```
Análogo para `shared/theme/index.ts` (`applyTheme`, `getThemeById` desde `@/lib/theme/themes`),
`shared/i18n/index.ts` (`LocaleProvider`, helpers públicos desde `@/lib/i18n/*`),
`shared/auth/index.ts` (`type SessionPayload` desde `@/lib/auth/session`).

- [ ] **Step 2: Asegurar que `Icon` se sirve desde `shared/ui`.** Si `Icon` vive hoy en `components/ui/icon` (legacy), re-exportarlo desde `shared/ui` (`export { Icon } from '@/components/ui/icon';`) o moverlo a `shared/ui/primitives/icon.tsx` si no arrastra dependencias legacy. Verificar con grep quién lo usa en la app antes de mover.

- [ ] **Step 3: Verificar la app intacta.**

Run: `npm run typecheck && npm run audit:all`
Expected: verde (solo se añadieron barrels; nada de la app cambió de sitio).

- [ ] **Step 4: Commit.**

```bash
git add shared/api shared/theme shared/i18n shared/auth shared/ui
git commit -m "feat(shared): curar superficie compartida (api, theme, i18n, auth, icon) para cross-app"
```

---

### Task 3: Migrar los imports cross-app del back-office a `@shared/*`

**Files:** los archivos del back-office listados en Task 0 (cross-app).

- [ ] **Step 1: Reemplazar en `apps/backoffice/`** los imports cross-app por `@shared/*` (solo los que resuelven a la app; NO los locales `@/features/admin`, `@/lib/admin`, `@/components/admin`):
  - `@/lib/api/client` → `@shared/api`
  - `@/lib/theme/themes` → `@shared/theme`
  - `@/lib/i18n/provider` → `@shared/i18n`
  - `@/lib/auth/session` → `@shared/auth`
  - `@/components/ui/icon` → `@shared/ui`
  - `@/shared/ui` → `@shared/ui`
  (Mapeo final = el de Task 0.) Cambiar el nombre importado si el barrel curado lo renombra; mantener los símbolos.

- [ ] **Step 2: Verificar back-office.**

Run: `npm --prefix apps/backoffice run typecheck`
Expected: sin errores (todos los símbolos siguen resolviendo, ahora vía `@shared/`).

- [ ] **Step 3: Confirmar que NO quedan imports cross-app fuera de `@shared/`.**

Run:
```bash
grep -rnE "from '@/(lib|components)/" apps/backoffice --include=*.ts --include=*.tsx \
  | grep -vE "@/lib/admin|@/components/admin|@/components/providers"
```
Expected: vacío (todo lo cross-app ya es `@shared/`; lo que queda es local del back-office). Si aparece algo, migrarlo o justificarlo.

- [ ] **Step 4: Commit.**

```bash
git add apps/backoffice
git commit -m "refactor(back-office): consumir la app solo vía @shared/* (frontera explícita)"
```

---

### Task 4: Cerrar el alias dual del back-office

**Files:** `apps/backoffice/tsconfig.json`

- [ ] **Step 1: Quitar `../../*` del alias `@/*`** para que `@/*` resuelva SOLO a lo local del back-office:

```jsonc
"paths": {
  "@/*": ["./*"],                  // solo local (desambiguado)
  "@shared/*": ["../../shared/*"]  // único cruce a la app
}
```

- [ ] **Step 2: Verificar.** Si algún import local del back-office dependía de la resolución `../../`, ahora fallará el typecheck → migrarlo a `@shared/` (si era cross-app) o arreglar el path local.

Run: `npm --prefix apps/backoffice run typecheck && npm --prefix apps/backoffice run build`
Expected: verde. Esto **prueba** que el back-office ya no bucea en internos de la app.

- [ ] **Step 3: Commit.**

```bash
git add apps/backoffice/tsconfig.json
git commit -m "build(back-office): @/* resuelve solo a local; cruce a la app solo por @shared/*"
```

---

### Task 5: Guard cross-app del back-office

**Files:**
- Create: `apps/backoffice/scripts/audit-cross-app.mjs`
- Modify: `apps/backoffice/package.json` (script `audit:cross-app` + engancharlo en pre-push/CI)

- [ ] **Step 1: Escribir el test del guard primero (caso roto).** Crear un fixture temporal con un import cross-app prohibido y comprobar que el guard lo detecta:
```bash
printf "import { client } from '@/lib/api/client';\nexport const x = client;\n" > apps/backoffice/_tmp_bad.ts
```

- [ ] **Step 2: Escribir `apps/backoffice/scripts/audit-cross-app.mjs`.** Recorre `apps/backoffice/**/*.{ts,tsx}` (salta node_modules/.next). Para cada import:
  - Permitido: `@shared/*`, paquetes externos, paths relativos `./`/`../` dentro del back-office, y `@/*` **que exista localmente** en `apps/backoffice/`.
  - Prohibido: cualquier `@/<seg>` cuyo `apps/backoffice/<seg>` **no exista** (resuelve a la app) → violación "import cross-app fuera de @shared". También prohibir `../../` que escape de `apps/backoffice/` salvo hacia `shared/`.
  Acumula violaciones, `exit 1` si hay. Estilo y formato de `scripts/audit-boundaries.mjs` de la app.

- [ ] **Step 3: Ejecutar — debe cazar el fixture.**

Run: `node apps/backoffice/scripts/audit-cross-app.mjs`
Expected: FALLA señalando `_tmp_bad.ts` (`@/lib/api/client` cross-app). Borrar el fixture:
```bash
rm apps/backoffice/_tmp_bad.ts
node apps/backoffice/scripts/audit-cross-app.mjs
```
Expected: EXIT 0 (back-office ya migrado en Task 3-4 → limpio).

- [ ] **Step 4: Enganchar el script** en `apps/backoffice/package.json` (`"audit:cross-app": "node scripts/audit-cross-app.mjs"`) y en su pre-push/CI si existe.

- [ ] **Step 5: Commit.**

```bash
git add apps/backoffice/scripts/audit-cross-app.mjs apps/backoffice/package.json
git commit -m "feat(guard): audit cross-app del back-office — solo @shared/* cruza a la app"
```

---

### Task 6: Quitar el módulo `admin` de `lib/routes/config.ts` (app)

**Files:**
- Modify: `lib/routes/config.ts` (quitar el módulo `admin`)
- Regenera: `lib/routes/gen.ts`, `routes.json`, `sitemap.gen.ts`

- [ ] **Step 1: Verificar quién consume las rutas admin generadas.** Comprobar si `backend`/emails consumen `/admin/*` de `routes.json` (campo `backendConsumers` en `config.ts`). Si SÍ → no borrar; mover esas entradas a una sección `external`/`backend-only` documentada. Si NO → borrar el módulo `admin` entero.

Run: `grep -rn "admin" lib/routes/config.ts | head` y `grep -rn "ADMIN_PATHS\|/admin/" lib/routes/gen.ts middleware.ts | head`

- [ ] **Step 2: Quitar (o reducir) el módulo `admin`** de `config.ts`. El SSoT de rutas admin es `apps/backoffice/lib/admin/routes.ts`.

- [ ] **Step 3: Regenerar y verificar.**

Run: `npm run routes:gen && npm run typecheck && npm run audit:all`
Expected: verde. Confirmar que `gen.ts` ya no emite `/admin/*` (o solo lo que backend consume), y que el middleware de la app no referencia admin.

- [ ] **Step 4: Commit.**

```bash
git add lib/routes/config.ts lib/routes/gen.ts lib/routes/routes.json lib/routes/sitemap.gen.ts
git commit -m "refactor(routes): quitar el modulo admin del registro de la app (el back-office es su SSoT)"
```

---

### Task 7: Resolver el huérfano `translation-workbench`

**Files:** `components/admin/translation-workbench.tsx` (+ su test si existe)

- [ ] **Step 1: Verificar quién lo usa.**

Run: `grep -rn "translation-workbench\|TranslationWorkbench" app features components apps tests --include=*.ts --include=*.tsx | grep -v "components/admin/translation-workbench"`

- [ ] **Step 2: Decidir según el resultado:**
  - Si lo usa el **back-office** o es funcionalidad admin → moverlo (`git mv`) a `apps/backoffice/components/admin/` y arreglar imports.
  - Si **nadie** lo usa (solo un test) → borrarlo (`git rm`) junto a su test.

- [ ] **Step 3: Verificar.**

Run: `npm run typecheck && npm run audit:all` (y back-office si se movió allí).
Expected: verde.

- [ ] **Step 4: Commit.**

```bash
git add -A
git commit -m "chore: resolver el huerfano admin translation-workbench fuera de la app de usuario"
```

---

### Task 8 (OPCIONAL, coordinar deploy): renombrar `apps/backoffice` → `apps/back-office`

> ⚠️ Toca el path del servicio en **Railway** + scripts. NO ejecutar sin confirmar la coordinación del deploy con Carles. Es discreto y reversible, pero outward-facing.

**Files:**
- Rename: `apps/backoffice/` → `apps/back-office/`
- Modify: `package.json` (scripts `dev:backoffice`, `build:backoffice`, `start:backoffice`), `scripts/dev-with-backoffice.mjs`, cualquier CI/`railway.json`/Dockerfile que apunte al path.

- [ ] **Step 1:** `git mv apps/backoffice apps/back-office`.
- [ ] **Step 2:** Actualizar referencias al path en `package.json` (`npm --prefix apps/back-office ...`) y `scripts/dev-with-backoffice.mjs`. Grep: `grep -rn "apps/backoffice" --include=*.json --include=*.mjs --include=*.ts .`
- [ ] **Step 3:** Verificar: `npm --prefix apps/back-office run typecheck && npm --prefix apps/back-office run build`. Ajustar el servicio de Railway al nuevo path (acción en el dashboard, fuera de git).
- [ ] **Step 4: Commit + coordinar el redeploy.**

```bash
git add -A
git commit -m "chore(back-office): renombrar apps/backoffice a apps/back-office (alinear naming)"
```

---

## Self-Review

**Cobertura del ADR:**
- Decisión 1 (shared única superficie) → Task 2 + 3. ✅
- Decisión 2 (alias desambiguado) → Task 1 + 4. ✅
- Decisión 3 (guard cross-app) → Task 5. ✅
- Decisión 4 (back-office dueño de rutas admin) → Task 6. ✅
- Decisión 5 (capa infra explícita) → encuadrada; el burndown legacy es trabajo aparte (fuera de este plan, por diseño). ✅
- Decisión 6 (naming app/back-office + rename dir) → Task 8 (opcional, con coordinación Railway). ✅
- Huérfano (contexto del ADR) → Task 7. ✅

**Placeholder scan:** las listas de imports concretos dependen de Task 0 (descubrimiento real); cada task que migra dice "ajustar a lo real de Task 0" — no es un placeholder vago sino un gate de verificación deliberado (no fiarse de la lista asumida).

**Consistencia:** el alias `@shared/*` se introduce en Task 1, se consume en Task 3, y el `@/*` se cierra en Task 4 — orden correcto (aditivo → migrar → cerrar). El guard (Task 5) valida el estado final de Task 3-4.

**Riesgo controlado:** Tasks 1-3 son aditivas/reversibles; Task 4 es el primer punto donde algo puede romper (lo prueba el typecheck/build). Task 8 es opcional y gated por la coordinación de Railway.
