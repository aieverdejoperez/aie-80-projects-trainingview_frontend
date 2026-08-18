# Plan de implementación · Import Figma re-import-safe (fases 0-2)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Materializar la doctrina del spec `2026-06-04-figma-reimport-safe-design.md`: contrato de props en archivo propio, exemplar `login` migrado, guard estructural B10 que hace imposible el monolito, ancla `code` en registry, y doctrina actualizada.

**Architecture:** Cada pantalla = `<screen>-view-props.ts` (contrato) + `<screen>-view.tsx` (regenerable, lleva marcador `// figma-frame:`) + `<screen>-container.tsx` (estable). El marcador es el **opt-in** del enforcement: B10 solo exige el trío a views que lo llevan, así la adopción es incremental (sin romper legacy). El registry (`frames[ID].code`) ancla el re-import; `registry:validate` lo verifica.

**Tech Stack:** Next.js 15 + TypeScript strict · Vitest · Biome · scripts Node (`scripts/audit-boundaries.mjs`, `scripts/validate-registry.ts`). Verificación: `npm run typecheck`, `npm run test`, `npm run audit:all`, `npm run registry:validate`.

**Orden (TDD-friendly):** primero migrar login (da un caso real compliant), luego el guard (verifica contra login + un caso roto), luego registry, luego doctrina (referencia lo ya real).

**Convención de commit:** español, por puntos, autor Carles (ver CLAUDE.md §6.1). Trabajar en `beta`.

---

### Task 1: Migrar `login` al formato de contrato (exemplar)

**Files:**
- Create: `features/auth/components/login-view-props.ts`
- Modify: `features/auth/components/login-view.tsx` (líneas 1, 55-70)
- Modify: `features/auth/components/login-container.tsx:25`

- [ ] **Step 1: Crear el archivo de contrato** con los tipos movidos verbatim de `login-view.tsx`:

Create `features/auth/components/login-view-props.ts`:

```ts
// login-view-props.ts — CONTRATO de la pantalla login (frame R002.C001).
// SSoT de la costura view↔container. El re-import NO sobrescribe este archivo:
// solo puede AÑADIR props (opcionales/con default) vía diff revisable.
// Reglas: campos nuevos opcionales; eliminar = @deprecated, no borrar.

export type SsoProvider = 'google' | 'apple' | 'microsoft' | 'facebook';

export interface LoginViewProps {
  email: string;
  password: string;
  remember: boolean;
  emailError?: string;
  passwordError?: string;
  serverError?: string;
  loading: boolean;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onRememberChange: (value: boolean) => void;
  onSubmit: () => void;
  onSsoClick: (provider: SsoProvider) => void;
}
```

- [ ] **Step 2: En `login-view.tsx`, borrar los tipos inline y añadir marcador + import.**

Borrar las líneas 55-70 (el `export type SsoProvider` + `export interface LoginViewProps`).
Añadir, justo después de `'use client';` (línea 1), el marcador de procedencia:

```tsx
'use client';
// figma-frame: R002.C001
```

Añadir el import del contrato junto a los demás imports `./` (lo ordenará Biome):

```tsx
import type { LoginViewProps, SsoProvider } from './login-view-props';
```

> Si tras quitar los tipos `SsoProvider` no se usa en el cuerpo de `login-view.tsx`, importar solo `LoginViewProps`. El `typecheck`/lint del Step 5 lo confirma (import no usado = error Biome).

- [ ] **Step 3: En `login-container.tsx`, importar `SsoProvider` del contrato, no del view.**

Cambiar la línea 25:

```tsx
// antes:
import { LoginView, type SsoProvider } from './login-view';
// después:
import { LoginView } from './login-view';
import type { SsoProvider } from './login-view-props';
```

- [ ] **Step 4: Ejecutar los tests del view (deben seguir verdes — el contrato no cambió).**

Run: `npx vitest run features/auth/components/login-view.test.tsx`
Expected: PASS (5 tests o los que tenga; el comportamiento es idéntico).

- [ ] **Step 5: Verificar typecheck + lint + build.**

Run: `npm run typecheck && npm run lint:fix && npm run lint`
Expected: typecheck sin errores; lint sin errores (Biome ordena imports).
Run: `npm run build`
Expected: compila; la ruta `/auth/login` aparece en la tabla.

- [ ] **Step 6: Commit.**

```bash
git add features/auth/components/login-view-props.ts features/auth/components/login-view.tsx features/auth/components/login-container.tsx
git commit -m "refactor(auth): extraer el contrato de login a login-view-props.ts (exemplar re-import-safe)"
```

---

### Task 2: Guard estructural B10 en `audit-boundaries.mjs`

**Files:**
- Modify: `scripts/audit-boundaries.mjs` (cabecera de reglas + función `scan()`)
- Test: ejecución manual contra el repo + un fixture roto temporal

- [ ] **Step 1: Documentar la regla** en el bloque de comentarios de reglas (arriba del archivo, junto a B8/B9):

```js
//   B10 Toda pantalla con marcador `// figma-frame:` en su `<screen>-view.tsx`
//       DEBE tener `<screen>-view-props.ts` + `<screen>-container.tsx` hermanos,
//       y el view debe importar su tipo de props desde `./<screen>-view-props`.
//       El marcador es el opt-in: las pantallas legacy sin marcador no se enforce.
//       — hace imposible la "página única" monolítica (routing/design-import-safe).
```

- [ ] **Step 2: Añadir la lógica B10 dentro de `scan(file)`**, después del bloque B8 (que ya detecta `isViewFile`). Insertar:

```js
    // B10: view con marcador figma-frame → exige props + container hermanos + import del contrato.
    if (inFeatures && /-view\.tsx$/.test(rel) && !isTestFile) {
      const text2 = readFileSync(file, 'utf8');
      if (/^\/\/\s*figma-frame:/m.test(text2)) {
        const base = rel.replace(/-view\.tsx$/, '');
        const propsRel = `${base}-view-props.ts`;
        const containerRel = `${base}-container.tsx`;
        const exists = (r) => {
          try { statSync(join(ROOT, r)); return true; } catch { return false; }
        };
        if (!exists(propsRel)) {
          record('B10', file, 1, `falta el contrato hermano ${propsRel} (toda pantalla = view + props + container)`);
        }
        if (!exists(containerRel)) {
          record('B10', file, 1, `falta el container hermano ${containerRel} (no view sin container)`);
        }
        const baseName = base.split('/').pop();
        if (!new RegExp(`from ['"]\\./${baseName}-view-props['"]`).test(text2)) {
          record('B10', file, 1, `el view debe importar su tipo de props de ./${baseName}-view-props (contrato como SSoT)`);
        }
      }
    }
```

> `statSync` y `join` ya están importados en el archivo (los usa `walk`). `readFileSync` también.

- [ ] **Step 3: Ejecutar el guard contra el repo — login (ya migrado en Task 1) debe pasar.**

Run: `npm run boundaries:audit`
Expected: sin violaciones B10 (login tiene el trío + el import). Exit 0.

- [ ] **Step 4: Probar que B10 detecta un caso roto (fixture temporal).**

Crear un view roto temporal: copiar el marcador a un view sin props file.
```bash
printf "'use client';\n// figma-frame: R999.C999\nexport function TmpView(){return null;}\n" > features/auth/components/tmp-broken-view.tsx
npm run boundaries:audit
```
Expected: FALLA con violaciones B10 para `tmp-broken-view.tsx` (falta props + container). Luego borrar el fixture:
```bash
rm features/auth/components/tmp-broken-view.tsx
npm run boundaries:audit
```
Expected: exit 0 de nuevo.

- [ ] **Step 5: Commit.**

```bash
git add scripts/audit-boundaries.mjs
git commit -m "feat(guard): regla B10 — toda pantalla con marcador figma-frame exige view+props+container"
```

---

### Task 3: Bloque `code` en `registry.json` + validación

**Files:**
- Modify: `docs/registry.json` (entrada `frames["R002.C001"]`)
- Modify: `scripts/validate-registry.ts` (añadir check de `code.*` paths)

- [ ] **Step 1: Añadir el bloque `code` a la entrada del frame de login.**

Localizar `"R002.C001"` dentro de `frames` en `docs/registry.json` y añadir el campo `code` (junto a `file`, `apis`, etc.):

```jsonc
"code": {
  "feature": "auth",
  "view": "features/auth/components/login-view.tsx",
  "props": "features/auth/components/login-view-props.ts",
  "container": "features/auth/components/login-container.tsx",
  "page": "app/(auth)/auth/login/page.tsx",
  "queries": ["features/auth/api/queries/use-login-mutation.ts"],
  "endpoints": ["auth/login"]
}
```

> Verificar que el path de `queries` existe (`ls features/auth/api/queries/`); si el hook se llama distinto, ajustar el nombre real. `page` debe coincidir con el frame migrado a `/auth/login`.

- [ ] **Step 2: Leer `scripts/validate-registry.ts`** para conocer su estructura (cómo itera `frames` y cómo reporta errores).

Run: `sed -n '1,60p' scripts/validate-registry.ts`

- [ ] **Step 3: Añadir la validación de `code.*`** dentro del loop que recorre `frames`. Para cada frame con `code`, comprobar que los paths (`view`, `props`, `container`, `page`, `queries[]`) existen en disco (relativos a la raíz del frontend). Patrón (adaptar a la API de errores del script):

```ts
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
// … dentro del loop `for (const [id, frame] of Object.entries(frames))`:
if (frame.code) {
  const root = resolve(__dirname, '..');
  const paths = [
    frame.code.view, frame.code.props, frame.code.container, frame.code.page,
    ...(frame.code.queries ?? []),
  ].filter(Boolean);
  for (const p of paths) {
    if (!existsSync(resolve(root, p))) {
      errors.push(`[${id}] code path no existe: ${p}`);
    }
  }
}
```

> Usar la variable de acumulación de errores que ya tenga el script (`errors`/`problems`/etc.). Si usa `tsx` con ESM, `__dirname` puede no existir → usar `process.cwd()` como raíz (el script se corre desde `frontend/`).

- [ ] **Step 4: Ejecutar la validación.**

Run: `npm run registry:validate`
Expected: verde. Si falla por un path mal escrito en el bloque `code`, corregir el path.

- [ ] **Step 5: Commit.**

```bash
git add docs/registry.json scripts/validate-registry.ts
git commit -m "feat(registry): bloque code por frame (ancla re-import) + validacion de paths · login R002.C001"
```

---

### Task 4: Doctrina — guía de import, CLAUDE.md y memoria

**Files:**
- Modify: `docs/DESIGN_IMPORT_GUIDE.md` (nueva sección protocolo re-import + plantilla)
- Modify: `CLAUDE.md` (regla en §6 + nota en §10)
- Modify (fuera del repo): memoria `feedback_laurent_first_workflow.md` + `MEMORY.md`

- [ ] **Step 1: Añadir a `docs/DESIGN_IMPORT_GUIDE.md`** una sección nueva "Protocolo de re-import (view/container con contrato estable)" que contenga: (a) la estructura canónica `<screen>-view-props.ts` + `-view.tsx` (con marcador) + `-container.tsx`; (b) los 6 pasos del algoritmo de re-import del spec §6; (c) la plantilla copy-paste del spec §4; (d) pointer a `docs/superpowers/specs/2026-06-04-figma-reimport-safe-design.md`. Mantener el documento en español.

- [ ] **Step 2: Añadir la regla a `CLAUDE.md` §6** (tabla de reglas de ingeniería), fila nueva:

```md
| **Split-on-export: ninguna pantalla sin `-view-props.ts` + `-view.tsx` + `-container.tsx`** | El diseño se re-exporta a menudo; el re-import regenera solo el view contra el contrato estable (`-view-props.ts`) y nunca toca `api/`. Marcador `// figma-frame:` = opt-in del guard B10. Ver [`docs/DESIGN_IMPORT_GUIDE.md`](./docs/DESIGN_IMPORT_GUIDE.md) + spec `docs/superpowers/specs/2026-06-04-figma-reimport-safe-design.md`. |
```

Y en §10, tras la plantilla mínima, una nota: "El contrato (`ScreenViewProps`) vive en `<screen>-view-props.ts` (archivo propio), no inline en el view — así el re-import no lo pisa (regla B10)."

- [ ] **Step 3: Verificar que la doctrina no rompe ningún script.**

Run: `npm run audit:all`
Expected: verde (los .md no afectan; confirma que no se tocó código por error).

- [ ] **Step 4: Commit doctrina.**

```bash
git add docs/DESIGN_IMPORT_GUIDE.md CLAUDE.md
git commit -m "docs(doctrina): split-on-export — protocolo re-import + plantilla + regla B10 + nota contrato en archivo propio"
```

- [ ] **Step 5: Reemplazar la memoria `laurent-first` por `split-on-export`** (fuera del repo, memoria privada). Editar `C:\Users\carle\.claude\projects\c--repos-TRAININGVIEW\memory\feedback_laurent_first_workflow.md`: el flujo ya no es "no empezar FE sin mockup", sino "el rol de diseño nunca exporta una pantalla completa; toda export = view+container separados con contrato; el mockup dispara el visual pero la estructura (contrato+container+mock) puede existir antes". Mantener el mapeo rol↔persona en privado; en docs del repo solo "rol de diseño". Actualizar la línea de índice en `MEMORY.md`. Avisar a Carles de que la memoria privada se actualizó.

- [ ] **Step 6: Push de todo a beta.**

```bash
git push origin beta
```

---

## Self-Review

**Spec coverage:**
- §2 invariantes 1 (contrato SSoT) → Task 1 (props file). ✅
- §2 inv. 2 (B8) → ya existe; Task 2 lo mantiene. ✅
- §2 inv. 3 (tripwires) → Task 1 Step 5 (typecheck/test), Task 2 (guard). ✅
- §2 inv. 6 (registry validado) → Task 3. ✅
- §3 estructura canónica → Task 1 + Task 4 (doc). ✅
- §4 plantilla → Task 4 Step 1 (en la guía). ✅
- §5 bloque code → Task 3. ✅
- §6 protocolo → Task 4 Step 1 (en la guía). ✅
- §7 guard B10 → Task 2. ✅
- §8 rollout (login ahora, resto on-touch) → Task 1 (login) + B10 opt-in por marcador. ✅
- §9 doctrina laurent→split → Task 4. ✅

**Placeholder scan:** los `<screen>`/`<Screen>` en la plantilla del spec son placeholders de la *plantilla* (intencionales). Los tasks usan paths/código reales de login. Sin TBD en pasos ejecutables.

**Type consistency:** `LoginViewProps` + `SsoProvider` se mueven verbatim (Task 1) y se referencian igual en container (Task 1 Step 3). El bloque `code` (Task 3) referencia los mismos paths que Task 1 crea. Guard B10 (Task 2) busca `-view-props.ts`/`-container.tsx` que Task 1 produce. Consistente.

**Ambigüedades resueltas:** marcador `figma-frame` = opt-in (no rompe legacy); B10 en audit-boundaries.mjs; `code` incremental (solo login ahora).
